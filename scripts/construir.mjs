#!/usr/bin/env node
/* =====================================================================
   Servicios Ghost — Construcción
   ---------------------------------------------------------------------
   Ejecuta esto después de cambiar cualquier HTML, CSS o JS
   (la primera vez: npm install):

       node scripts/construir.mjs           (escribe los cambios)
       node scripts/construir.mjs --check   (solo comprueba; falla si
                                             falta ejecutarlo)

   Hace, en orden:
   0. Une las partes de js/app/ en js/app.js y las de js/admin/ en
      js/admin.js. Se editan SIEMPRE las partes, nunca el archivo unido.
   1. Genera la copia del laboratorio (js/laboratorio-app.js y el cuerpo
      de laboratorio-vista.html) a partir de js/app.js e index.html.
   2. Genera las copias minificadas (.min.js / .min.css) que usa la
      tienda: el cliente descarga menos. Se editan SIEMPRE los originales.
      Pone en cada ?v= de archivos locales una huella de su contenido.
      Así nunca hay que subir números a mano y el navegador nunca usa
      una copia vieja.
   3. Cambia el nombre de la caché del service worker (sw.js) cuando
      cambia cualquier archivo que guarda.
   4. Recalcula los hashes de la Content-Security-Policy de cada página
      (scripts en línea y atributos on...= del HTML y de su JS).
   ===================================================================== */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { generarLaboratorio } from "./laboratorio.mjs";

let esbuild;
try { esbuild = await import("esbuild"); }
catch { console.error("Falta esbuild. Ejecuta una vez: npm install"); process.exit(1); }

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGINAS = ["index.html", "admin.html", "laboratorio-vista.html", "clasica.html"];

// Archivos de la tienda (index.html) que se sirven minificados. El panel
// y el laboratorio usan los originales para que sea fácil depurarlos.
const MINIFICAR = [
  "js/comun.js", "js/data.js", "js/logo.js", "js/store.js", "js/visitas.js", "js/mantenimiento.js", "js/negocios.js", "js/app.js", "js/vitrina-nueva.js",
  "css/carga.css", "css/fuentes.css", "css/style.css", "css/barra-dbarrio.css", "css/distribucion.css",
  "css/estados.css", "css/portada.css", "css/dorado.css", "css/dorado-vistas.css", "css/locales.css", "css/platos.css", "css/especiales.css", "css/carta-portada.css", "css/vitrina.css", "css/escritorio.css", "css/pedido.css", "css/checkout-atemporal.css",
  "css/vitrina-nueva.css",
];
const minificado = (ruta) => ruta.replace(/\.(js|css)$/, ".min.$1");

// Hashes de la CSP que no salen de ningún archivo del repositorio pero
// que ya estaban permitidos. Se conservan para no romper nada.
const CSP_EXTRA = {
  "admin.html": ["'sha256-VulzXYaAhxeIS5FthwVaVTJj3JePeOOcHqTzk5djizU='"],
};

/* ------------------------- Archivos en memoria ------------------------ */
const archivos = new Map();
const originales = new Map();
function leer(ruta) {
  if (!archivos.has(ruta)) {
    const texto = existsSync(join(RAIZ, ruta)) ? readFileSync(join(RAIZ, ruta), "utf8") : null;
    archivos.set(ruta, texto);
    originales.set(ruta, texto);
  }
  return archivos.get(ruta);
}
function escribir(ruta, texto) { leer(ruta); archivos.set(ruta, texto); }
const existe = (ruta) => (archivos.has(ruta) ? archivos.get(ruta) !== null : existsSync(join(RAIZ, ruta)));
function bytes(ruta) {
  return archivos.has(ruta) ? Buffer.from(archivos.get(ruta), "utf8") : readFileSync(join(RAIZ, ruta));
}
const sha = (datos, formato = "hex") => createHash("sha256").update(datos).digest(formato);
const huella = (ruta) => sha(bytes(ruta)).slice(0, 10);

/* ------------------------- 0. Unir las partes ------------------------ */
// Cada parte es un trozo del mismo bloque (comparten variables), en orden
// alfabético: 01-…, 02-…. Así cada tema vive en su archivo.
const UNIDOS = {
  "js/app.js": "js/app", "js/admin.js": "js/admin",
  "js/barra-dbarrio.js": "js/barra-dbarrio", "js/ghost-chat.js": "js/ghost-chat",
  "js/ghost-chat-pedidos.js": "js/ghost-chat-pedidos", "js/importar.js": "js/importar",
  // Interfaz de Ivan (index.html): su hoja de estilos y su código, por partes.
  "js/vitrina-nueva.js": "js/vitrina-nueva", "css/vitrina-nueva.css": "css/vitrina-nueva",
};
for (const [salida, carpeta] of Object.entries(UNIDOS)) {
  const extension = salida.slice(salida.lastIndexOf("."));
  const partes = readdirSync(join(RAIZ, carpeta)).filter((f) => f.endsWith(extension)).sort();
  if (!partes.length) throw new Error("No hay partes en " + carpeta);
  escribir(salida, "/* ARCHIVO GENERADO: no editar. Edita las partes de " + carpeta + "/ y ejecuta node scripts/construir.mjs. */\n" +
    partes.map((f) => readFileSync(join(RAIZ, carpeta, f), "utf8")).join(""));
}

/* ------------------------- 1. Laboratorio ---------------------------- */
const lab = generarLaboratorio({
  app: leer("js/app.js"),
  index: leer("clasica.html"), // el laboratorio sigue la tienda anterior (js/app/)
  labHtml: leer("laboratorio-vista.html"),
});
escribir("js/laboratorio-app.js", lab.app);
escribir("laboratorio-vista.html", lab.html);

/* ------------------------- 2. Versiones ?v= -------------------------- */
const jsPropios = readdirSync(join(RAIZ, "js")).filter((f) => f.endsWith(".js") && !f.endsWith(".min.js")).map((f) => "js/" + f);
const CON_REFERENCIAS = [...PAGINAS, "sw.js", ...jsPropios];
const REF = /([A-Za-z0-9_\-./]+\.(?:js|css|html))\?v=([A-Za-z0-9_.\-]+)/g;

function versionar(ruta) {
  const base = dirname(ruta);
  const texto = leer(ruta);
  const nuevo = texto.replace(REF, (todo, ref) => {
    // import("./x.js") es relativo al archivo; las URL que usa la página
    // (iframe, <link>) son relativas a la raíz del sitio.
    const destino = [join(base, ref), ref]
      .map((r) => normalize(r).replace(/\\/g, "/"))
      .find((r) => !r.startsWith("..") && existe(r));
    if (!destino) return todo;
    return ref + "?v=" + huella(destino);
  });
  if (nuevo !== texto) escribir(ruta, nuevo);
  return nuevo !== texto;
}
function minificar(ruta) {
  const salida = minificado(ruta);
  const cabecera = "/* Generado por scripts/construir.mjs desde " + ruta + ". No editar. */\n";
  const codigo = cabecera + esbuild.transformSync(leer(ruta), {
    loader: ruta.endsWith(".css") ? "css" : "js", minify: true, legalComments: "none", charset: "utf8",
  }).code;
  if (leer(salida) === codigo) return false;
  escribir(salida, codigo);
  return true;
}
// Repite hasta que nada cambie: si app.js cambia por la versión de un
// módulo que importa, también cambia la versión de app.js en el HTML.
for (let vuelta = 0; ; vuelta++) {
  if (vuelta > 20) throw new Error("Las versiones no se estabilizan (¿importación circular?).");
  let cambio = false;
  for (const ruta of CON_REFERENCIAS) cambio = versionar(ruta) || cambio;
  for (const ruta of MINIFICAR) cambio = minificar(ruta) || cambio;
  if (!cambio) break;
}

/* ------------------------- 3. Caché del service worker --------------- */
{
  const sw = leer("sw.js");
  const lista = sw.match(/var BASICOS = \[([\s\S]*?)\];/);
  if (!lista) throw new Error("sw.js: no encuentro la lista BASICOS.");
  const entradas = [...lista[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const h = createHash("sha256");
  for (const entrada of entradas) {
    h.update(entrada + "\n");
    const ruta = entrada === "./" ? "index.html" : entrada.replace(/\?.*$/, "");
    if (!existe(ruta)) throw new Error("sw.js guarda un archivo que no existe: " + entrada);
    h.update(bytes(ruta));
  }
  const nombre = "ghost-" + h.digest("hex").slice(0, 10);
  const nuevo = sw.replace(/var CACHE = "[^"]*";/, 'var CACHE = "' + nombre + '";');
  if (nuevo === sw && !sw.includes('var CACHE = "' + nombre + '"')) throw new Error("sw.js: no encuentro var CACHE.");
  escribir("sw.js", nuevo);
}

/* ------------------------- 4. Content-Security-Policy --------------- */
const hashCsp = (texto) => "'sha256-" + sha(Buffer.from(texto, "utf8"), "base64") + "'";
const desescapar = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

function manejadoresEnJs(ruta) {
  // Atributos on...="..." que el JS escribe dentro de su HTML.
  return [...leer(ruta).matchAll(/\son[a-z]+=\\?"([^"\\]*)\\?"/g)].map((m) => m[1]);
}

for (const pagina of PAGINAS) {
  const html = leer(pagina);
  const meta = html.match(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/);
  if (!meta) continue;
  const enLinea = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => hashCsp(m[1]));
  const scripts = [...html.matchAll(/<script[^>]*\bsrc="([^"?#]+)/g)].map((m) => m[1]).filter(existe);
  const atributos = [
    ...[...html.matchAll(/\son[a-z]+="([^"]*)"/g)].map((m) => desescapar(m[1])),
    ...scripts.flatMap(manejadoresEnJs),
  ].map(hashCsp);
  const unicos = (lista) => [...new Set(lista)];
  const hashesScript = unicos([...enLinea, ...atributos, ...(CSP_EXTRA[pagina] || [])]);
  const hashesAtributo = unicos(atributos);

  const directivas = meta[2].split(";").map((d) => d.trim()).filter(Boolean).map((d) => {
    const [nombre, ...valores] = d.split(/\s+/);
    const fuentes = valores.filter((v) => !/^'sha256-/.test(v) && v !== "'unsafe-hashes'");
    if (nombre === "script-src") {
      const extra = hashesAtributo.length ? ["'unsafe-hashes'"] : [];
      return [nombre, ...fuentes, ...extra, ...hashesScript].join(" ");
    }
    if (nombre === "script-src-attr") {
      return hashesAtributo.length ? [nombre, "'unsafe-hashes'", ...hashesAtributo].join(" ") : nombre + " 'none'";
    }
    return d;
  });
  escribir(pagina, html.replace(meta[0], meta[1] + directivas.join("; ") + meta[3]));
}

/* ------------------------- Resultado -------------------------------- */
const cambiados = [...archivos.keys()].filter((r) => archivos.get(r) !== originales.get(r));
if (process.argv.includes("--check")) {
  if (cambiados.length) {
    console.error("Falta ejecutar: node scripts/construir.mjs\nArchivos desactualizados:\n  " + cambiados.join("\n  "));
    process.exit(1);
  }
  console.log("Construcción al día.");
} else {
  for (const ruta of cambiados) writeFileSync(join(RAIZ, ruta), archivos.get(ruta));
  console.log(cambiados.length ? "Actualizados:\n  " + cambiados.join("\n  ") : "Nada que actualizar.");
}
