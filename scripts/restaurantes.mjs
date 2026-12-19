#!/usr/bin/env node
/* =====================================================================
   Servicios Ghost — Páginas de restaurantes para Google
   ---------------------------------------------------------------------
       node scripts/restaurantes.mjs            usa la carta publicada
       node scripts/restaurantes.mjs --local    usa js/data.js (sin red)

   Crea restaurantes/<id>.html, restaurantes/index.html y sitemap.xml.
   - cartas/<id>.html sigue igual: abre la tienda al instante (es el
     enlace que se manda por WhatsApp).
   - restaurantes/<id>.html es la que Google puede leer: carta en texto y
     botón para pedir. No lleva precios porque cambian en el panel y aquí
     quedarían viejos.
   Los locales son los de la vitrina; si no hay red, los de
   scripts/restaurantes.json.
   ===================================================================== */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITIO = "https://servicioghost.es/";
const leer = (r) => readFileSync(join(RAIZ, r), "utf8");
const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function datosPublicados() {
  const caja = { window: {} };
  vm.createContext(caja);
  vm.runInContext(leer("js/supabase-config.js") + ";this.U=SUPABASE_URL;this.K=SUPABASE_ANON_KEY;", caja);
  const pedir = async (ruta) => {
    const r = await fetch(caja.U + "/rest/v1/" + ruta, { headers: { apikey: caja.K, Authorization: "Bearer " + caja.K }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error("Supabase respondió " + r.status);
    return r.json();
  };
  const [locales, ajuste] = await Promise.all([
    pedir("restaurantes?select=id,nombre,cat,descripcion,logo,carta,visible"),
    pedir("ajustes?select=valor&clave=eq.vitrina"),
  ]);
  const vitrina = ajuste[0]?.valor;
  if (!locales.length) throw new Error("no llegaron locales");
  const ids = vitrina?.activo && vitrina.ids?.length ? vitrina.ids : locales.filter((r) => r.visible !== false).map((r) => r.id);
  return { locales: locales.map((r) => ({ ...r, desc: r.descripcion })), ids };
}
function datosLocales() {
  const caja = { window: {} };
  vm.createContext(caja);
  vm.runInContext(leer("js/data.js") + ";this.R=RESTAURANTES;", caja);
  return { locales: JSON.parse(JSON.stringify(caja.R)), ids: JSON.parse(leer("scripts/restaurantes.json")) };
}

let datos;
if (process.argv.includes("--local")) datos = datosLocales();
else {
  try { datos = await datosPublicados(); }
  catch (e) {
    // Sin red no se tocan las páginas buenas que ya existen.
    if (existsSync(join(RAIZ, "restaurantes/index.html"))) {
      console.log("Sin conexión con la carta publicada (" + e.message + "): se conservan las páginas actuales.");
      process.exit(0);
    }
    datos = datosLocales();
  }
}
const lista = datos.ids.map((id) => datos.locales.find((r) => r.id === id)).filter((r) => r && /^[a-z0-9-]+$/.test(r.id));
if (!lista.length) throw new Error("No hay restaurantes para publicar.");

function pagina({ titulo, desc, ruta, cuerpo, datosGoogle }) {
  return `<!doctype html>
<html lang="es-CO">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITIO}${ruta}">
<meta name="theme-color" content="#0B0B0B">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITIO}${ruta}">
<meta property="og:image" content="${SITIO}assets/og.jpg">
<link rel="icon" type="image/png" sizes="192x192" href="../assets/icon-192.png">
<link rel="stylesheet" href="../css/fuentes.css">
<link rel="stylesheet" href="../css/paginas.css">
<script type="application/ld+json">${JSON.stringify(datosGoogle).replace(/</g, "\\u003c")}</script>
</head>
<body>
<div class="pag">
<a class="pag-marca" href="../"><img src="../assets/inicio/ghost.webp" alt="" width="51" height="37"><span>Servicios <b>Ghost</b></span></a>
<main>
${cuerpo}
</main>
<footer><a href="../">Ir a la tienda</a><a href="./">Todos los restaurantes</a></footer>
</div>
</body>
</html>
`;
}
const limpio = (t) => String(t || "").replace(/\s+/g, " ").trim();

const carpeta = join(RAIZ, "restaurantes");
mkdirSync(carpeta, { recursive: true });
const nuevos = new Map();
for (const r of lista) {
  const ruta = `restaurantes/${r.id}.html`;
  const secciones = (r.carta || []).map((s) => ({ sec: s.sec, items: (s.items || []).filter((it) => it.n && !it.oculto) }))
    .filter((s) => s.items.length && !/^empaques$/i.test(limpio(s.sec))); // los empaques son internos: la tienda tampoco los muestra
  const muestra = secciones.flatMap((s) => s.items).slice(0, 4).map((it) => limpio(it.n)).join(", ");
  nuevos.set(`${r.id}.html`, pagina({
    titulo: `${r.nombre} · Carta y domicilios en Cartagena del Chairá`,
    desc: `${r.cat ? r.cat + ". " : ""}Pide a domicilio en ${r.nombre}: ${muestra} y más. Cartagena del Chairá, Caquetá.`,
    ruta,
    datosGoogle: { "@context": "https://schema.org", "@type": "Restaurant", name: r.nombre, servesCuisine: r.cat || undefined,
      url: SITIO + ruta, hasMenu: SITIO + ruta,
      address: { "@type": "PostalAddress", addressLocality: "Cartagena del Chairá", addressRegion: "Caquetá", addressCountry: "CO" } },
    cuerpo: `<h1>${esc(r.nombre)}</h1>
<p class="suave">${esc(limpio(r.cat))}${r.cat ? " · " : ""}Domicilios en Cartagena del Chairá</p>
${limpio(r.desc) ? `<p>${esc(limpio(r.desc))}</p>\n` : ""}<div class="botones"><a class="boton" href="../#r=${r.id}">Ver precios y pedir</a></div>
${secciones.map((s) => `<h2>${esc(limpio(s.sec))}</h2>
<ul class="platos">
${s.items.map((it) => `<li><h3>${esc(limpio(it.n))}</h3>${limpio(it.d) ? `<p>${esc(limpio(it.d))}</p>` : ""}</li>`).join("\n")}
</ul>`).join("\n")}
<div class="botones"><a class="boton" href="../#r=${r.id}">Ver precios y pedir</a></div>`,
  }));
}
nuevos.set("index.html", pagina({
  titulo: "Restaurantes con domicilio en Cartagena del Chairá | Servicios Ghost",
  desc: "Mira las cartas de los restaurantes de Cartagena del Chairá y pide a domicilio con Servicios Ghost.",
  ruta: "restaurantes/",
  datosGoogle: { "@context": "https://schema.org", "@type": "ItemList", itemListElement: lista.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.nombre, url: `${SITIO}restaurantes/${r.id}.html` })) },
  cuerpo: `<h1>Restaurantes con domicilio en Cartagena del Chairá</h1>
<p class="suave">Elige uno para ver su carta.</p>
<ul class="locales">
${lista.map((r) => `<li><a href="${r.id}.html">${esc(r.nombre)}<span>${esc(limpio(r.cat))}</span></a></li>`).join("\n")}
</ul>`,
}));
for (const f of readdirSync(carpeta)) if (f.endsWith(".html") && !nuevos.has(f)) rmSync(join(carpeta, f)); // local que salió de la vitrina
for (const [f, html] of nuevos) writeFileSync(join(carpeta, f), html);
writeFileSync(join(RAIZ, "scripts/restaurantes.json"), JSON.stringify(lista.map((r) => r.id)).replace(/,/g, ", ") + "\n");
writeFileSync(join(RAIZ, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", "restaurantes/", ...lista.map((r) => `restaurantes/${r.id}.html`)].map((u) => `  <url><loc>${SITIO}${u}</loc></url>`).join("\n")}
</urlset>
`);
console.log(`${lista.length} restaurantes y el mapa del sitio, al día.`);
