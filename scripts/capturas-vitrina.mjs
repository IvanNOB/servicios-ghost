#!/usr/bin/env node
/* =====================================================================
   Capturas lado a lado: el HTML de Ivan contra vitrina.html
   ---------------------------------------------------------------------
       node scripts/capturas-vitrina.mjs capturas/

   Abre las dos páginas con el mismo celular (360 y 390 px de ancho) y la
   misma hora, recorre las mismas pantallas con los mismos botones
   (data-a) y guarda cada pantalla de las dos, y una imagen con las dos
   juntas. vitrina.html usa los datos reales de la nube, pero aquí no se
   guarda ningún pedido, no se abre ninguna cuenta de chat ni se cuenta
   la visita: esas llamadas se responden sin salir a internet.
   ===================================================================== */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { iniciarServidor } from "../tests/servidor.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");
const SALIDA = process.argv[2] || "capturas";
const REFERENCIA = process.env.REFERENCIA || "tests/referencia/ivan.html";
const AHORA = new Date(process.env.HORA || "2027-01-02T12:30:00-05:00");
mkdirSync(SALIDA, { recursive: true });

// Pantallas: nombre y pasos (clics por data-a, iguales en las dos páginas).
const PANTALLAS = [
  ["01-inicio", []],
  ["02-locales", ["all"]],
  ["03-carta-atemporal", ["all", "menu:0"]],
  ["04-carta-doble-capricho", ["all", "menu:6"]],
  ["05-producto", ["all", "menu:6", "item:@primero"]],
  ["06-carrito", ["all", "menu:6", "item:@primero", "add"]],
  ["07-entrega", ["all", "menu:6", "item:@primero", "add", "checkout"]],
  ["08-chat", ["chats"]],
  ["09-chat-local", ["chats", "thread:1"]],
  ["10-pedidos", ["orders"]],
  ["11-cuenta", ["profile"]],
];

async function pasos(p, lista) {
  for (const paso of lista) {
    let sel = '[data-a="' + paso + '"]';
    if (paso === "item:@primero") sel = '.picks [data-a^="item:"]';
    await p.locator(sel).first().click();
    await p.waitForTimeout(500);
  }
}

async function abrir(navegador, ancho, url, real) {
  const contexto = await navegador.newContext({ serviceWorkers: "block", viewport: { width: ancho, height: 800 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: "es-CO", timezoneId: "America/Bogota" });
  if (real) {
    // Nada que escriba: pedidos, cuentas de chat, visitas, reacciones.
    await contexto.route(/\.supabase\.co\/(functions\/v1\/|rest\/v1\/rpc\/(?!ghost_chat_disponible|estado_pedido))/, (r) =>
      r.request().url().includes("ghost_registrar_pedido")
        ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(r.request().postDataJSON().p_codigo) })
        : r.fulfill({ status: 204, body: "" }));
  }
  await contexto.route(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<title>WhatsApp</title>" }));
  const p = await contexto.newPage();
  await p.clock.setFixedTime(AHORA);
  p.on("pageerror", (e) => console.error((real ? "rama" : "ivan") + " " + ancho + ": " + e.message));
  await p.goto(url);
  await p.locator("nav button").first().waitFor({ timeout: 30000 });
  await p.waitForLoadState("networkidle").catch(() => {});
  return { contexto, p };
}

// Las dos capturas una al lado de la otra (Ivan a la izquierda), en tramos
// del alto de la pantalla para poder mirarlas de a una.
async function juntar(fotos, nombre) {
  const [a, b] = await Promise.all(fotos.map((f) => sharp(f).metadata()));
  const alto = Math.max(a.height, b.height), hueco = 16, TRAMO = 800;
  for (let k = 0, y = 0; y < alto && k < 8; k++, y += TRAMO) {
    const h = Math.min(TRAMO, alto - y);
    const trozo = async (f, m) => y >= m.height ? null : sharp(f).extract({ left: 0, top: y, width: m.width, height: Math.min(h, m.height - y) }).toBuffer();
    const [ta, tb] = await Promise.all([trozo(fotos[0], a), trozo(fotos[1], b)]);
    await sharp({ create: { width: a.width + b.width + hueco, height: h, channels: 3, background: "#ff00ff" } })
      .composite([ta && { input: ta, left: 0, top: 0 }, tb && { input: tb, left: a.width + hueco, top: 0 }].filter(Boolean))
      .jpeg({ quality: 72 }).toFile(join(SALIDA, "lado-" + nombre + "-" + (k + 1) + ".jpg"));
  }
}

const servidor = await iniciarServidor();
const navegador = await chromium.launch();
try {
  for (const ancho of [360, 390]) {
    for (const [nombre, lista] of PANTALLAS) {
      const fotos = [];
      for (const [quien, ruta, real] of [["ivan", REFERENCIA, false], ["rama", "vitrina.html", true]]) {
        const { contexto, p } = await abrir(navegador, ancho, servidor.url + ruta, real);
        try {
          await pasos(p, lista);
          await p.waitForLoadState("networkidle").catch(() => {});
          await p.waitForTimeout(800);
          const archivo = join(SALIDA, nombre + "-" + ancho + "-" + quien + ".png");
          await p.screenshot({ path: archivo, fullPage: true });
          fotos.push(archivo);
        } catch (e) {
          console.error(quien + " " + nombre + " " + ancho + ": " + e.message.split("\n")[0]);
        } finally { await contexto.close(); }
      }
      if (fotos.length === 2) await juntar(fotos, nombre + "-" + ancho);
    }
  }
} finally {
  await navegador.close();
  await servidor.cerrar();
}
console.log("Capturas en " + SALIDA);
