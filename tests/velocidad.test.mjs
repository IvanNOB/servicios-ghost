/* La tienda abre rápido: copia guardada, precios al día y portada liviana. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

const local = (precio) => ({ id: "tricarne", nombre: "Tricarne", cat: "Hamburguesas", visible: true, orden: 1,
  carta: [{ sec: "Hamburguesas", items: [{ id: "x1", n: "Hamburguesa de prueba", p: precio }] }] });

// Nube simulada: responde con el precio dado o se queda callada.
async function nube(t, estado) {
  await t.pagina.route(/\/rest\/v1\/(restaurantes|ajustes)/, async (ruta) => {
    if (estado.callada) return; // mala señal: nunca contesta
    const esLocales = /\/restaurantes/.test(ruta.request().url());
    const cuerpo = esLocales ? [local(estado.precio)] : /clave=eq/.test(ruta.request().url()) ? [] :
      [{ clave: "domicilios", valor: { barrios: [], horarios: [] } }];
    await ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(cuerpo) });
  });
}
const precio = (t) => t.pagina.locator("#vistaCarta .dish", { hasText: "Hamburguesa de prueba" }).locator(".dish__price");

test("quien ya entró ve la tienda al instante aunque la nube no conteste", async () => {
  const t = await abrirTienda();
  try {
    const estado = { precio: 16000 };
    await nube(t, estado);
    await t.pagina.goto(t.url + "#r=tricarne");
    await precio(t).filter({ hasText: "16.000" }).waitFor();
    estado.callada = true;
    await t.pagina.goto("about:blank");
    await t.pagina.goto(t.url + "#r=tricarne");
    await precio(t).filter({ hasText: "16.000" }).waitFor({ timeout: 2000 });
  } finally { await t.cerrar(); }
});

test("un precio nuevo reemplaza al guardado apenas llega la nube", async () => {
  const t = await abrirTienda();
  try {
    const estado = { precio: 16000 };
    await nube(t, estado);
    await t.pagina.goto(t.url + "#r=tricarne");
    await precio(t).filter({ hasText: "16.000" }).waitFor();
    estado.precio = 18000;
    await t.pagina.goto("about:blank");
    await t.pagina.goto(t.url + "#r=tricarne");
    await precio(t).filter({ hasText: "18.000" }).waitFor();
  } finally { await t.cerrar(); }
});

test("sin nube en la primera visita no se guarda el respaldo como si fuera la carta real", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.goto(t.url);
    await t.pagina.locator("#gridRestaurantes .card").first().waitFor();
    assert.equal(await t.pagina.evaluate(() => localStorage.getItem("ghost-copia-locales")), null);
  } finally { await t.cerrar(); }
});

test("repintar la portada no congela el celular", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.goto(t.url);
    await t.pagina.locator("#gridRecomendados [data-ir-item]").first().waitFor();
    // Volver a la pestaña (por ejemplo, desde WhatsApp) repinta la portada.
    const ms = await t.pagina.evaluate(() => {
      const tiempos = [1, 2, 3].map(() => {
        const a = performance.now(); document.dispatchEvent(new Event("visibilitychange")); return performance.now() - a;
      });
      return Math.min(...tiempos);
    });
    console.log("repintar portada:", Math.round(ms), "ms");
    assert.ok(ms < 40, "tardó " + Math.round(ms) + " ms");
  } finally { await t.cerrar(); }
});
