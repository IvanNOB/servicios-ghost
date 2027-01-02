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

test("pegar el mensaje de WhatsApp del local llena el corrientazo sin publicarlo solo", async () => {
  const t = await abrirPanel("aliado", copia(MENU_VIEJO)), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await t.ir("almuerzos");
    await p.locator("[data-alm-publicar]").click();
    await p.getByText("Pegar el menú que el local manda por WhatsApp").click();
    await p.getByLabel("Mensaje de WhatsApp del local").fill([
      "ALMUERZOS DESDE $12.000", "SOPAS", "🔥 Sopa De Pasta y Caldo de Pajarilla.", "PRINCIPIO", "🔥 Frijoles y Arvejas.",
      "🔥 Proteína", "Res ,cerdo, pechuga ala plancha carne molida, desmechada",
      "🎊ESPECIAL DEL DÍA", "🔥MOJARRA FRITA", "ARROZ, PATACÓN, ENSALADA $ 16000",
      "🎊PLATOS A LA CARTA", "🔥 Bandeja paisa 35k", "Domicilio 3001234567",
    ].join("\n"));
    const antes = t.cambios.length;
    await p.locator("#btnLeerWhatsapp").click();
    await p.getByText("Listo: revisa el precio").waitFor();
    assert.equal(t.cambios.length, antes, "llenar no guarda nada");
    assert.equal(await p.inputValue("#pubPrecio"), "12000");
    assert.equal(await p.isChecked("#pubSinSopa"), false, "la marca sin sopa del menú viejo se quita");
    assert.match(await p.inputValue("#pubDesc"), /^Especial del día: mojarra frita, arroz/);
    assert.match(await p.locator("#pubWhatsappMsg").innerText(), /Bandeja paisa/);
    await p.getByRole("button", { name: "Carne molida", exact: true }).waitFor();
    assert.ok(await p.evaluate(() => document.querySelector("#almSheetBody").scrollWidth <= 360));
    await p.locator("#btnPublicarAlm").click();
    await p.waitForFunction(() => document.querySelector("#almSheet").hidden);
    const a = t.cambios.at(-1).cuerpo.almuerzo;
    assert.deepEqual([a.activo, a.fecha, a.precio], [true, "2026-12-09", 12000]);
    assert.deepEqual(a.grupos.map((g) => g.nombre), ["Plato", "Sopa", "Principio", "Proteína"]);
    assert.deepEqual(a.grupos[0].opciones.map((o) => [o.n, o.precio]), [["Corriente", 12000], ["Especial del día", 16000]]);
    assert.deepEqual(a.grupos[3].mostrarSi, { grupo: "Plato", valor: "Corriente" });
    assert.deepEqual(a.grupos[3].opciones.map((o) => o.n), ["Res", "Cerdo", "Pechuga a la plancha", "Carne molida", "Desmechada"]);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
