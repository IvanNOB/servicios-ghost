// Vitrina de enero 2027 (segunda versión): la tienda en celular como la imagen y el archivo de Ivan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

test("Vitrina: cabecera, especial, buscador, categorías, estados, promociones, establecimientos y barra de 5 botones", async () => {
  const t = await abrirTienda();
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await p.locator("#gridRestaurantes .card").first().waitFor();
    assert.deepEqual(await p.locator(".sg-dock button").allInnerTexts(), ["Inicio", "Locales", "Chat", "Pedidos", "Carrito"]);
    assert.ok(await p.locator(".header .sg-favs").isVisible());
    assert.ok(await p.locator(".header .sg-perfil").isVisible(), "Mi cuenta sigue en la cabecera");
    assert.equal(await p.locator("#tituloRestaurantes").textContent(), "Establecimientos");
    const orden = await p.evaluate(() => ["especialAtemporal", "buscadorFijo", "categoriasInicio", "estadosLocales", "restaurantes"]
      .map((id) => document.getElementById(id).getBoundingClientRect().top + scrollY));
    assert.ok(orden.every((y, i) => !i || orden[i - 1] < y), "especial, buscador, categorías, estados y establecimientos en orden");
    assert.ok(await p.locator(".ayuda-wa").isVisible(), "la salida a WhatsApp sigue en la portada");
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

test("Vitrina: el Chat de la barra lista los locales con chat y la salida a WhatsApp", async () => {
  const t = await abrirTienda({ supabase: { ghost_chat_disponible: (r) => r.fulfill({ json: true }) } });
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await p.locator('.sg-dock [data-destino="chats"]').click();
    await p.getByRole("heading", { name: "Ghost Chat" }).waitFor();
    assert.ok(await p.getByRole("link", { name: /WhatsApp/ }).first().isVisible());
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
