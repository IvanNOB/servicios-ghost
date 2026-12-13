/* La barra del navegador solo muestra la dirección de la tienda, aunque haya
   una carta abierta. La carta viaja en el historial (history.state). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

const cartaVisible = (p) => p.evaluate(() => !document.getElementById("vistaCarta").hidden);
const inicioVisible = (p) => p.evaluate(() => !document.getElementById("vistaInicio").hidden);

async function esperar(cond, msg, ms = 5000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await cond()) return; await new Promise((r) => setTimeout(r, 100)); }
  throw new Error(msg);
}

test("un enlace compartido abre la carta y deja la barra limpia; atrás, adelante y recargar funcionan", async () => {
  const t = await abrirTienda();
  const p = t.pagina;
  try {
    // Así llega quien toca el enlace compartido (página con portada para WhatsApp).
    await p.goto(t.url + "cartas/chino-el-fenix.html");
    await esperar(() => cartaVisible(p), "no abrió la carta");
    await esperar(async () => p.url() === t.url, "la barra no quedó limpia: " + p.url());
    await p.getByText("Arroz chino").first().waitFor();

    // Recargar deja la misma carta.
    await p.reload();
    await esperar(() => cartaVisible(p), "al recargar no volvió la carta");
    await p.getByText("Arroz chino").first().waitFor();
    assert.equal(p.url(), t.url);

    // Atrás lleva al inicio, adelante vuelve a la carta.
    await p.goBack();
    await esperar(() => inicioVisible(p), "atrás no llevó al inicio");
    assert.equal(p.url(), t.url);
    await p.goForward();
    await esperar(() => cartaVisible(p), "adelante no volvió a la carta");
    assert.equal(p.url(), t.url);

    // Desde la tienda: abrir otra carta tocando su tarjeta tampoco cambia la barra.
    await p.goBack();
    await esperar(() => inicioVisible(p), "atrás no llevó al inicio (2)");
    await p.locator('.card[data-rest]').filter({ visible: true }).first().click();
    await esperar(() => cartaVisible(p), "no abrió la carta desde la tienda");
    assert.equal(p.url(), t.url);
    await p.goBack();
    await esperar(() => inicioVisible(p), "atrás desde la carta no llevó al inicio");
    assert.equal(p.url(), t.url);

    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("el enlace viejo con #r= también deja la barra limpia", async () => {
  const t = await abrirTienda();
  const p = t.pagina;
  try {
    await p.goto(t.url + "#r=granizados-dbarrio");
    await p.locator(".gd-anuncio").first().waitFor();
    await esperar(async () => p.url() === t.url, "la barra no quedó limpia: " + p.url());
    await p.reload();
    await p.locator(".gd-anuncio").first().waitFor();
    assert.equal(p.url(), t.url);
  } finally { await t.cerrar(); }
});
