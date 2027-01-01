// Vitrina de enero 2027: la portada en celular como la imagen de Ivan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

test("Vitrina: cabecera, pestañas, destacados, novedades al final y barra de 4 botones", async () => {
  const t = await abrirTienda();
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await p.locator("#gridRestaurantes .card").first().waitFor();
    assert.deepEqual(await p.locator(".sg-dock button").allInnerTexts(), ["Inicio", "Locales", "Pedidos", "Carrito"]);
    assert.ok(await p.locator(".header .sg-favs").isVisible());
    assert.ok(await p.locator(".header .sg-perfil").isVisible(), "Mi cuenta sigue en la cabecera");
    assert.equal(await p.locator("#tituloRestaurantes").textContent(), "Destacados");
    const orden = await p.evaluate(() => ["especialAtemporal", "buscadorFijo", "restaurantes", "estadosLocales"]
      .map((id) => document.getElementById(id).getBoundingClientRect().top + scrollY));
    assert.ok(orden[0] < orden[1] && orden[1] < orden[2] && orden[2] < orden[3], "especial, buscador, destacados y novedades en orden");
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    for (const b of await p.locator(".sg-dock button, .header .sg-favs, .search__filtros").all())
      assert.ok((await b.boundingBox()).height >= 44);
    await p.locator('.sg-dock [data-destino="seguimiento"]').click();
    await p.locator("#trackSheet:not([hidden]) #trackCodigo").waitFor();
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Vitrina: la carta con foto abre a pantalla completa, con volver y favorito encima", async () => {
  const t = await abrirTienda();
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url + "#r=doble-capricho");
    await p.locator("#vistaCarta .carta-rest-head--portada").waitFor();
    assert.ok(await p.locator(".header").isHidden(), "sin cabecera encima de la foto");
    const volver = p.locator("#vistaCarta .carta-foto-volver");
    assert.ok((await volver.boundingBox()).height >= 44);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    await volver.click();
    await p.locator("#vistaInicio:not([hidden]) #gridRestaurantes .card").first().waitFor();
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
