#!/usr/bin/env node
/* =====================================================================
   Servicios Ghost — Logos livianos
   ---------------------------------------------------------------------
       node scripts/logos.mjs

   Los logos que suben los negocios pesan entre 50 y 200 KB y la portada
   muestra una docena. Aquí se crea una copia de 320 px (unos 10 KB) en
   assets/logos/ y la lista js/logos-livianos.js que usa la tienda.
   Si un logo falla o aún no tiene copia, la tienda usa el original.
   ===================================================================== */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { datosPublicados } from "./datos-publicados.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const CARPETA = join(RAIZ, "assets/logos");
export const nombreLogo = (url) => /\/fotos\/(?:.*\/)?([\w-]+)\.(?:jpe?g|png|webp)$/i.exec(url || "")?.[1];

let datos;
try { datos = await datosPublicados(); }
catch (e) { console.log("Sin conexión (" + e.message + "): se conservan los logos actuales."); process.exit(0); }

mkdirSync(CARPETA, { recursive: true });
const hechos = new Set(readdirSync(CARPETA).map((f) => f.replace(/\.webp$/, "")));
const vigentes = new Set();
for (const r of datos.locales) {
  const nombre = nombreLogo(r.logo);
  if (!nombre) continue;
  try {
    if (!hechos.has(nombre)) {
      const res = await fetch(r.logo, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error("respondió " + res.status);
      await sharp(Buffer.from(await res.arrayBuffer())).rotate()
        .resize(320, 320, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 })
        .toFile(join(CARPETA, nombre + ".webp"));
    }
    vigentes.add(nombre);
  } catch (e) { console.log("Logo de " + r.id + " sin copia: " + e.message); }
}
for (const viejo of hechos) if (!vigentes.has(viejo) && datos.locales.every((r) => nombreLogo(r.logo) !== viejo)) rmSync(join(CARPETA, viejo + ".webp"));
writeFileSync(join(RAIZ, "js/logos-livianos.js"), "/* Generado por scripts/logos.mjs. No editar a mano. */\nwindow.LOGOS_LIVIANOS = " +
  JSON.stringify([...vigentes].sort()) + ";\n");
console.log(vigentes.size + " logos livianos listos.");
