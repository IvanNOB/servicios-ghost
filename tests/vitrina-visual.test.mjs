// Detalles visuales de la vitrina en celular: especial a todo el ancho y Locales como el archivo de Ivan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

test("Vitrina: el especial ocupa todo el ancho y el siguiente no asoma", async () => {
  const t = await abrirTienda();
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await p.locator("#especialAtemporal .especial").first().waitFor();
    const medidas = await p.evaluate(() => {
      const pista = document.querySelector("#especialAtemporal .especiales__pista");
      return [...pista.children].map((n) => Math.round(n.getBoundingClientRect().width) - pista.clientWidth);
    });
    assert.ok(medidas.every((d) => Math.abs(d) <= 1), "cada especial mide lo mismo que la pista: " + medidas.join(", "));
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Locales: buscador de locales y platos, Todos / Más rápidos / Favoritos y corazón", async () => {
  const t = await abrirTienda();
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await p.locator("#gridRestaurantes .card").first().waitFor();
    await p.locator('.sg-dock [data-destino="restaurantes"]').click();
    await p.locator("#localesLista .sg-local").first().waitFor();
    assert.deepEqual(await p.locator("#explorador [data-locales-filtro]").allInnerTexts(), ["Todos", "Más rápidos", "Favoritos"]);
    await p.locator("#localesBuscar").fill("quesabirria");
    assert.ok(await p.locator('#localesLista [data-explorar-carta="doble-capricho"]').isVisible(), "encuentra el local por un plato");
    await p.locator('#explorador .sg-chat-filtros [data-locales-filtro="todos"]').click();
    assert.equal(await p.locator("#localesBuscar").inputValue(), "", "Todos limpia la búsqueda");
    await p.locator('#explorador .sg-chat-filtros [data-locales-filtro="favoritos"]').click();
    await p.getByText("Aún no tienes favoritos").waitFor();
    await p.locator('#explorador .sg-chat-filtros [data-locales-filtro="todos"]').click();
    await p.locator('#localesLista [data-favorito="doble-capricho"]').click();
    await p.locator('#explorador .sg-chat-filtros [data-locales-filtro="favoritos"]').click();
    assert.equal(await p.locator("#localesLista .sg-local").count(), 1);
    const fila = await p.locator("#localesLista .sg-local").first().evaluate((n) => {
      const tiempo = n.querySelector(".sg-local__meta > span").getBoundingClientRect(), estado = n.querySelector(".sg-local__meta .state").getBoundingClientRect();
      return { junto: estado.left - tiempo.right, borde: getComputedStyle(n.querySelector(".sg-favorito")).borderTopWidth };
    });
    assert.ok(fila.junto >= 0 && fila.junto <= 16, "el estado va pegado al tiempo: " + fila.junto);
    assert.equal(fila.borde, "0px", "el corazón va sin borde");
    for (const b of await p.locator("#explorador .sg-chat-filtros button, #localesLista .sg-favorito").all())
      assert.ok((await b.boundingBox()).height >= 44);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    await p.locator('#localesLista [data-explorar-carta="doble-capricho"]').click();
    await p.locator("#vistaCarta .rest-head__name").waitFor();
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
