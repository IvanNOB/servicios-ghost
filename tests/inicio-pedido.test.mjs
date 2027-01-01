/* Orden de la portada y pedido completo en una sola pantalla. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { abrirTienda, agregarPlato, registrarOk, irAPaso } from "./ayuda.mjs";

const horarios = [{ desde: "08:00", hasta: "22:00", p: 3000 }];

async function conAjustes(t, populares = []) {
  const ajustes = [{ clave: "domicilios", valor: { barrios: [], horarios } }, { clave: "populares", valor: populares }];
  await t.pagina.route(/\/rest\/v1\/ajustes/, (r) => r.fulfill({ json: /clave=eq/.test(r.request().url()) ? [] : ajustes }));
}

test("el pedido va en 3 pasos (Carrito, Entrega, Resumen) y el botón lleva al dato que falta", async () => {
  const t = await abrirTienda({ supabase: { ghost_registrar_pedido: registrarOk } }), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await conAjustes(t);
    await p.goto(t.url + "#r=chino-el-fenix");
    await agregarPlato(p, "Arroz chino");
    await p.locator("#cartBar").click();
    const enviar = p.locator("#btnWhatsapp");
    // Paso 1: el carrito con su total y Continuar.
    assert.equal(await p.locator("#sheetBody").getAttribute("data-paso"), "1");
    assert.ok(await p.locator("[data-bolsa]").isVisible());
    assert.ok(!await p.locator("#fNombre").isVisible());
    await p.locator("[data-bolsa] .pedido-seguir").click();
    // Paso 2: entrega y datos.
    assert.ok(await p.locator("#fNombre").isVisible());
    await p.locator('[data-paso-de="2"] .pedido-seguir').click();
    // Paso 3: con datos por llenar el botón no se apaga: dice qué hacer y lleva al primer campo.
    assert.ok(await enviar.isVisible() && await enviar.isEnabled());
    assert.equal((await enviar.innerText()).trim(), "Completar mis datos");
    assert.notEqual(await enviar.getAttribute("data-falta"), null);
    assert.match(await p.locator("[data-total-enviar]").innerText(), /20\.000/);
    assert.match(await p.locator("#faltaInfo").innerText(), /falta tu nombre, tu WhatsApp y tu barrio/);
    const abajo = await enviar.evaluate((b) => b.getBoundingClientRect().bottom <= document.querySelector("#sheetBody").getBoundingClientRect().bottom);
    assert.ok(abajo, "el botón de enviar se ve sin bajar");
    await enviar.click();
    assert.equal(await p.locator("#sheetBody").getAttribute("data-paso"), "2", "vuelve al paso de los datos");
    assert.equal(await p.evaluate(() => document.activeElement?.id), "fBarrio", "lleva al primer dato que falta");
    assert.equal(await p.locator("#pedidoForm .field--falta").count(), 3, "marca barrio, nombre y WhatsApp");
    assert.equal(t.registro.rpc.filter((r) => r.nombre === "ghost_registrar_pedido").length, 0);
    await p.fill("#fBarrio", "Centro");
    await p.fill("#fNombre", "Cliente de prueba");
    await p.fill("#fTelefono", "3001234567");
    assert.equal(await enviar.getAttribute("data-falta"), null);
    assert.equal((await enviar.textContent()).trim(), "Enviar pedido por WhatsApp");
    assert.equal(await p.locator("#pedidoForm .field--falta").count(), 0, "lo marcado se quita al llenarlo");
    // Cambiar la cantidad vuelve a pintar el pedido: lo escrito no se pierde.
    await irAPaso(p, 1);
    await p.locator("#sheet .stepper__btn").last().click();
    await irAPaso(p, 2);
    assert.equal(await p.locator("#fNombre").inputValue(), "Cliente de prueba");
    assert.equal(await p.locator("#fBarrio").inputValue(), "Centro");
    await p.locator("[data-es-regalo]").check();
    assert.notEqual(await enviar.getAttribute("data-falta"), null, "un regalo pide quién recibe");
    assert.ok(await p.locator("#fRNombre").isVisible());
    await p.locator("[data-es-regalo]").uncheck();
    await p.locator(".pay__option", { hasText: "Para recoger" }).click();
    assert.ok(!await p.locator("#fBarrio").isVisible());
    await irAPaso(p, 3);
    assert.match(await p.locator("[data-total-enviar]").innerText(), /34\.000/);
    await enviar.click();
    await p.waitForURL(/wa\.me/);
    const pedido = t.registro.rpc.find((r) => r.nombre === "ghost_registrar_pedido").cuerpo;
    assert.equal(pedido.p_total, 34000);
    assert.equal(pedido.p_cliente.nombre, "Cliente de prueba");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("el botón Atrás cierra el pedido de una vez y conserva lo agregado", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await conAjustes(t);
    await p.goto(t.url + "#r=chino-el-fenix");
    await agregarPlato(p, "Arroz chino");
    await p.locator("#cartBar").click();
    await p.locator("#pedidoForm").waitFor();
    await p.goBack();
    await p.locator("#sheet").waitFor({ state: "hidden" });
    assert.ok(await p.locator("#vistaCarta").isVisible());
    assert.ok(await p.locator("#cartBar").isVisible());
  } finally { await t.cerrar(); }
});

test("el corrientazo dice qué hay hoy y se arma en una sola ventana", async () => {
  const t = await abrirTienda(), p = t.pagina, c = {};
  vm.createContext(c);
  vm.runInContext(readFileSync(new URL("../js/data.js", import.meta.url), "utf8") + ";this.R=RESTAURANTES;", c);
  const ops = (...n) => n.map((x) => ({ n: x, agotado: false }));
  const menu = { activo: true, titulo: "Corrientazo", desc: "", foto: "", fecha: "2026-12-09", precio: 12000, grupos: [
    { nombre: "Opción", tipo: "unico", opciones: [{ n: "Completo (con sopa)", precio: 12000 }, { n: "Sin sopa", precio: 10000 }] },
    { nombre: "Sopa", tipo: "unico", mostrarSi: { grupo: "Opción", valor: "Completo (con sopa)" }, opciones: ops("Sancocho") },
    { nombre: "Proteína", tipo: "unico", opciones: [...ops("Res", "Cerdo"), { n: "Pollo", agotado: true }] }] };
  const filas = c.R.map((r, i) => ({ ...r, visible: true, orden: i, desayuno: null, almuerzo: r.id === "donatello" ? menu : null }));
  try {
    await p.context().route(/\/rest\/v1\/restaurantes/, (r) => r.fulfill({ json: filas }));
    await p.setViewportSize({ width: 360, height: 780 });
    await conAjustes(t);
    await p.goto(t.url);
    const tarjeta = p.locator("#gridAlmuerzos .tarjeta-plato");
    await tarjeta.waitFor();
    assert.match(await tarjeta.innerText(), /Sancocho · Res, Cerdo[\s\S]*desde\s\$\s10\.000/, "dice qué hay hoy y desde cuánto, sin lo agotado");
    await tarjeta.click();
    const ventana = p.locator("#menuSheet");
    await ventana.getByText("Arma tu corrientazo").waitFor();
    assert.equal(await ventana.getByText("Pollo").count(), 0);
    assert.ok(!await ventana.getByText("Sancocho").isVisible(), "la sopa sale solo con el completo");
    await ventana.locator(".alm-op", { hasText: "Sin sopa" }).click();
    await ventana.locator(".alm-op", { hasText: "Res" }).click();
    await ventana.locator(".alm-op", { hasText: "Res" }).click();
    assert.equal(await ventana.locator("input:checked").count(), 1, "tocar otra vez lo quita");
    await ventana.locator(".alm-op", { hasText: "Res" }).click();
    await ventana.locator("[data-menu-add]").click();
    await p.locator('.sg-dock [data-destino="pedido"]').click();
    assert.match(await p.locator("#sheet").innerText(), /Corrientazo \(Sin sopa · Res\)/);
    assert.match(await p.locator("[data-total-enviar]").innerText(), /13\.000/);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("si la persona sale de la página, el pedido y lo que escribió siguen ahí", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await conAjustes(t);
    await p.goto(t.url + "#r=chino-el-fenix");
    await agregarPlato(p, "Arroz chino");
    assert.match(await p.locator("#cartBar").innerText(), /Terminar pedido/);
    await p.locator("#cartBar").click();
    await irAPaso(p, 2);
    await p.fill("#fNombre", "Cliente de prueba");
    await p.fill("#fTelefono", "3001234567");
    await p.reload();
    await p.locator("#cartBar").click();
    assert.equal(await p.locator("#sheet .cart-line").count(), 1);
    await irAPaso(p, 3);
    assert.equal(await p.locator("#fNombre").inputValue(), "Cliente de prueba");
    assert.equal(await p.locator("#fTelefono").inputValue(), "3001234567");
    assert.match(await p.locator("#faltaInfo").innerText(), /falta tu barrio/);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
