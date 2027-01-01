/* Interfaz nueva: portada de la carta con foto, platos con la foto llena y especial a lo ancho. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

test("la carta con fotos abre con una portada; sin fotos queda el encabezado de siempre", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await t.pagina.goto(t.url + "#r=doble-capricho");
    await t.pagina.locator("#vistaCarta .carta-rest-head").waitFor();
    assert.equal(await t.pagina.locator("#vistaCarta .carta-rest-head--portada .carta-portada__foto").count(), 1);
    const plato = t.pagina.locator("#vistaCarta .dish--foto").first();
    const boton = await plato.locator(".add-btn").boundingBox();
    const tarjeta = await plato.boundingBox();
    assert.ok(boton.width >= 44 && boton.height >= 44, "botón de agregar de 44 px");
    assert.ok(boton.y + boton.height <= tarjeta.y + tarjeta.height + 1, "el botón queda dentro de la tarjeta");
    assert.equal(await plato.locator(".add-btn").getAttribute("aria-label") ?? await plato.locator(".add-btn").innerText(), "Agregar");
    assert.equal(await t.pagina.evaluate(() => document.documentElement.scrollWidth), 360);
    await t.pagina.goto("about:blank");
    await t.pagina.goto(t.url + "#r=tricarne");
    await t.pagina.locator("#vistaCarta .carta-rest-head").waitFor();
    assert.equal(await t.pagina.locator("#vistaCarta .carta-rest-head--portada").count(), 0);
    await t.pagina.goto("about:blank");
    await t.pagina.goto(t.url + "#r=atemporal");
    await t.pagina.locator("#vistaCarta .carta-rest-head").waitFor();
    assert.equal(await t.pagina.locator("#vistaCarta .carta-rest-head--portada").count(), 0, "Atemporal sin portada");
  } finally { await t.cerrar(); }
});
