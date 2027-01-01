// Calificaciones reales: el promedio sale solo con 5 o más, y el cliente califica
// su pedido entregado desde el seguimiento, una sola vez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

const json = (ruta, datos) => ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(datos) });
const CODIGO = "GH-ABCDE12345";

test("Calificaciones: promedio en Destacados y en la carta, y calificar un pedido entregado", async () => {
  const t = await abrirTienda({ supabase: {
    promedios_calificaciones: (r) => json(r, [
      { restaurante_id: "lucarnes", promedio: 4.8, total: 12 },
      { restaurante_id: "tricarne", promedio: 3.9, total: 3 },
    ]),
    estado_pedido: (r) => json(r, [{ codigo: CODIGO, estado: "entregado", creado_en: new Date().toISOString(), actualizado: new Date().toISOString(), total: 26000, items: [] }]),
    calificar_pedido: (r) => json(r, 1),
  } });
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    const calif = p.locator('#gridRestaurantes [data-rest="lucarnes"] .card__calif');
    await calif.waitFor();
    assert.equal(await calif.textContent(), "4,8");
    assert.equal(await p.locator('#gridRestaurantes [data-rest="tricarne"] .card__calif').count(), 0, "con menos de 5 no sale");
    await p.goto(t.url + "#r=lucarnes");
    await p.locator("#vistaCarta .rest-head__calif", { hasText: "4,8" }).waitFor();

    await p.goto(t.url + "#pedido=" + CODIGO);
    const estrellas = p.locator(".sg-calificar [data-calificar]");
    await estrellas.first().waitFor();
    assert.equal(await estrellas.count(), 5);
    for (const b of await estrellas.all()) assert.ok((await b.boundingBox()).height >= 44);
    await p.locator('[data-calificar="5"]').click();
    await p.getByText("Gracias. Tu calificación ayuda").waitFor();
    const llamada = t.registro.rpc.find((x) => x.nombre === "calificar_pedido");
    assert.deepEqual(llamada.cuerpo, { p_codigo: CODIGO, p_estrellas: 5 });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
