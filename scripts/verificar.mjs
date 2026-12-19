#!/usr/bin/env node
/* =====================================================================
   Servicios Ghost — Verificación rápida (sin navegador)
   ---------------------------------------------------------------------
       node scripts/verificar.mjs

   1. Sintaxis de todo el JavaScript propio.
   2. Que scripts/construir.mjs esté al día (versiones, CSP, laboratorio).
   3. Que las migraciones estén numeradas sin huecos y que cada una tenga
      su comprobación en supabase/verificar.sql.
   4. Que no haya enlaces ni imágenes locales rotos.
   5. Si faltan datos en los textos legales (solo avisa).
   Las pruebas del checkout en navegador van aparte: npm test.
   ===================================================================== */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { enlacesRotos } from "./enlaces.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const fallos = [];

// 1. Sintaxis.
const js = [
  ...readdirSync(join(RAIZ, "js")).filter((f) => f.endsWith(".js")).map((f) => "js/" + f),
  ...readdirSync(join(RAIZ, "scripts")).filter((f) => f.endsWith(".mjs")).map((f) => "scripts/" + f),
  "sw.js",
];
for (const archivo of js) {
  const r = spawnSync(process.execPath, ["--check", join(RAIZ, archivo)], { encoding: "utf8" });
  if (r.status !== 0) fallos.push("Sintaxis en " + archivo + ":\n" + r.stderr.trim());
}

// 2. Construcción al día.
{
  const r = spawnSync(process.execPath, [join(RAIZ, "scripts/construir.mjs"), "--check"], { encoding: "utf8" });
  if (r.status !== 0) fallos.push((r.stderr || r.stdout).trim());
}

// 3. Migraciones.
{
  const carpeta = join(RAIZ, "supabase/migraciones");
  const migraciones = readdirSync(carpeta).filter((f) => f.endsWith(".sql")).sort();
  const verificacion = readFileSync(join(RAIZ, "supabase/verificar.sql"), "utf8");
  migraciones.forEach((archivo, i) => {
    const esperado = String(i + 1).padStart(3, "0") + "_";
    if (!archivo.startsWith(esperado)) fallos.push(`Migración fuera de orden: ${archivo} (se esperaba ${esperado}…)`);
    const nombre = archivo.replace(/\.sql$/, "");
    if (!verificacion.includes("'" + nombre)) fallos.push(`supabase/verificar.sql no comprueba ${nombre}.`);
  });
}

// 4. Enlaces e imágenes locales.
const enlaces = enlacesRotos(RAIZ);
if (enlaces.rotos.length) fallos.push("Enlaces rotos:\n  " + enlaces.rotos.join("\n  "));

// 5. Textos legales sin terminar: avisa, no bloquea.
for (const f of ["privacidad.html", "terminos.html"]) {
  if (!existsSync(join(RAIZ, f))) continue; // aún sin publicar (rama textos-legales)
  const faltan = (readFileSync(join(RAIZ, f), "utf8").match(/\[COMPLETAR/g) || []).length;
  if (faltan) console.warn(`⚠ ${f}: faltan ${faltan} datos por completar antes de publicarlo.`);
}

if (fallos.length) {
  console.error("✗ Verificación con problemas:\n\n" + fallos.join("\n\n"));
  process.exit(1);
}
console.log(`✓ ${js.length} archivos JS sin errores de sintaxis, construcción al día, migraciones en orden y ${enlaces.total} enlaces revisados.`);
