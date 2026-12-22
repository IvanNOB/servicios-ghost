/* Menú del día en el panel: publicar tocando y repetir el último. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirPanel } from "./ayuda-panel.mjs";

const copia = (x) => JSON.parse(JSON.stringify(x));
const MENU_VIEJO = { activo: false, titulo: "Almuerzo del día", desc: "", foto: "", fecha: "2026-12-08", precio: 12000, grupos: [
  { nombre: "Opción", tipo: "unico", opciones: [{ n: "Completo (con sopa)", precio: 12000 }, { n: "Sin sopa", precio: 10000 }] },
  { nombre: "Sopa", tipo: "unico", opciones: [{ n: "Sancocho" }, { n: "Mazamorra" }] },
  { nombre: "Plato fuerte", tipo: "unico", opciones: [{ n: "Res" }, { n: "Cerdo" }] }] };

test("el local publica su corrientazo tocando, sin escribir códigos", async () => {
  const t = await abrirPanel("aliado", copia(MENU_VIEJO)), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await t.ir("almuerzos");
    await p.locator("[data-alm-publicar]").click();
    assert.deepEqual([await p.inputValue("#pubPrecio"), await p.inputValue("#pubPrecioSinSopa")], ["12000", "10000"]);
    await p.getByRole("button", { name: "Mazamorra", exact: true }).click();
    await p.getByLabel("Agregar a Plato fuerte").fill("Pollo, Costilla 15000");
    assert.ok(await p.evaluate(() => document.querySelector("#almSheetBody").scrollWidth <= 360));
    await p.locator("#btnPublicarAlm").click();   // lo escrito sin tocar "Agregar" también entra
    await p.waitForFunction(() => document.querySelector("#almSheet").hidden);
    const a = t.cambios.at(-1).cuerpo.almuerzo;
    assert.deepEqual([a.activo, a.fecha, a.precio], [true, "2026-12-09", 12000]);
    assert.deepEqual(a.grupos.map((g) => g.nombre), ["Opción", "Sopa", "Plato fuerte"]);
    assert.deepEqual(a.grupos[1].mostrarSi, { grupo: "Opción", valor: "Completo (con sopa)" });
    assert.equal(a.grupos[1].opciones[1].agotado, true, "lo que hoy no hay queda guardado para otro día");
    assert.deepEqual(a.grupos[2].opciones.map((o) => [o.n, o.precio || 0]), [["Res", 0], ["Cerdo", 0], ["Pollo", 0], ["Costilla", 15000]]);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("repetir el último corrientazo lo publica hoy con un toque", async () => {
  const t = await abrirPanel("aliado", copia(MENU_VIEJO)), p = t.pagina;
  try {
    await t.ir("almuerzos");
    await p.locator("[data-alm-repetir]").click();
    await p.locator("#listaAlmuerzos .estado-badge--entregado").waitFor();
    const a = t.cambios.at(-1).cuerpo.almuerzo;
    assert.deepEqual([a.activo, a.fecha, a.grupos.length], [true, "2026-12-09", 3]);
    assert.equal(a.grupos[1].mostrarSi.valor, "Completo (con sopa)");
  } finally { await t.cerrar(); }
});
