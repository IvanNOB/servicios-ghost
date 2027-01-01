/* Detalles de la vitrina que ya fallaron una vez: precios partidos, portadas corridas, botones chicos. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

// Como en producción: cada local con su logo ancho acomodado (--a) y platos en "Lo más pedido".
async function conDatos(t) {
  await t.pagina.route(/\/js\/data\.min\.js/, async (ruta) => {
    const original = await (await ruta.fetch()).text();
    await ruta.fulfill({ status: 200, contentType: "text/javascript", body: original +
      ';RESTAURANTES.forEach(function(r){r.logo="assets/inicio/ghost.webp";r.logoPos={a:2.7,z:1,x:50,y:50}});' });
  });
  await t.pagina.goto(t.url);
  const populares = await t.pagina.evaluate(() => ["tricarne", "lucarnes"].flatMap((id) =>
    RESTAURANTES.find((r) => r.id === id).carta.flatMap((c) => c.items).filter((it) => it.p > 9999).slice(0, 2).map((it) => ({ rest: id, item: it.id, veces: 3 }))));
  const ajustes = [{ clave: "domicilios", valor: { barrios: [], horarios: [{ desde: "08:00", hasta: "22:00", p: 3000 }] } }, { clave: "populares", valor: populares }];
  await t.pagina.route(/\/rest\/v1\/ajustes/, (ruta) => ruta.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify(/clave=eq/.test(ruta.request().url()) ? [] : ajustes) }));
}
const ABIERTO = new Date("2026-12-09T18:30:00-05:00"), CERRADO = new Date("2026-12-09T05:00:00-05:00");

for (const [momento, hora] of [["abiertos", ABIERTO], ["cerrados", CERRADO]]) {
  test("portada con locales " + momento + ": precios enteros, portadas llenas y barra pareja", async () => {
    const t = await abrirTienda();
    try {
      await t.pagina.clock.setFixedTime(hora);
      await conDatos(t);
      for (const width of [320, 360, 768]) {
        await t.pagina.setViewportSize({ width, height: 800 });
        await t.pagina.goto("about:blank");
        await t.pagina.goto(t.url);
        await t.pagina.locator("#gridPopulares .tarjeta-plato__pie b").first().waitFor();
        await t.pagina.locator("#gridRestaurantes .card__cover").first().waitFor();
        assert.equal(await t.pagina.locator("#gridPopulares .tarjeta-plato").count(), 4);
        const r = await t.pagina.evaluate(() => {
          const caja = (n) => n.getBoundingClientRect();
          const renglones = (n) => { const x = document.createRange(); x.selectNodeContents(n); return new Set([...x.getClientRects()].map((c) => Math.round(c.top))).size; };
          const todos = (s) => [...document.querySelectorAll(s)];
          return {
            precios: todos("#gridPopulares .tarjeta-plato__pie b").map((b) => ({ n: renglones(b), fuera: caja(b).right - caja(b.closest(".tarjeta-plato")).right })),
            // La imagen de cada portada cubre su marco de lado a lado.
            portadas: todos("#gridRestaurantes .card__cover .lg-img--exacta").map((i) => {
              const f = caja(i), m = caja(i.parentElement), z = parseFloat(getComputedStyle(i).getPropertyValue("--z")) || 1;
              return z < 1 || (f.left <= m.left + 1 && f.right >= m.right - 1 && f.top <= m.top + 1 && f.bottom >= m.bottom - 1);
            }),
            estados: todos("#gridRestaurantes .card__meta").map((m) => caja(m).height),
            barra: new Set(todos("body > .sg-dock button span").map((n) => Math.round(caja(n).top))).size,
            ancho: document.documentElement.scrollWidth,
          };
        });
        assert.ok(r.precios.length && r.precios.every((p) => p.n === 1 && p.fuera <= 0), width + " px, precio en un renglón: " + JSON.stringify(r.precios));
        assert.ok(r.portadas.length && r.portadas.every(Boolean), width + " px, portadas llenas: " + r.portadas);
        assert.ok(r.estados.every((h) => h < 32), width + " px, el estado del local va en un renglón: " + r.estados);
        assert.equal(r.barra, 1, width + " px, los cinco nombres de la barra a la misma altura");
        assert.equal(r.ancho, width);
      }
      assert.deepEqual(t.registro.errores, []);
    } finally { await t.cerrar(); }
  });
}

test("carta y plato: el logo no tapa el tiempo y los botones de cantidad miden 44 px", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.clock.setFixedTime(ABIERTO);
    await conDatos(t);
    for (const width of [320, 360]) {
      await t.pagina.setViewportSize({ width, height: 780 });
      await t.pagina.goto("about:blank");
      await t.pagina.goto(t.url + "#r=doble-capricho");
      await t.pagina.locator("#vistaCarta .carta-rest-logo").waitFor();
      const logo = await t.pagina.locator("#vistaCarta .carta-rest-logo").boundingBox();
      const datos = await t.pagina.locator("#vistaCarta .rest-head__meta").boundingBox();
      assert.ok(logo.y + logo.height <= datos.y, width + " px, el logo termina antes de los datos del local");
      const todas = await t.pagina.locator("#vistaCarta .carta-chips .chip").first().boundingBox();
      assert.ok(todas.x >= 8, "la primera categoría no se pega al borde");
    }
    await t.pagina.locator("#vistaCarta .dish .add-btn").first().click();
    for (const nombre of ["Quitar uno", "Agregar uno"]) {
      const b = await t.pagina.locator("#productoDetalle").getByRole("button", { name: nombre }).boundingBox();
      assert.ok(b.width >= 44 && b.height >= 44, nombre + ": " + b.width + "x" + b.height);
    }
    assert.equal(await t.pagina.evaluate(() => document.documentElement.scrollWidth), 360);
  } finally { await t.cerrar(); }
});
