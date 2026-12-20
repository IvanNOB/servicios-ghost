/* Orden de la portada y pedido completo en una sola pantalla. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { abrirTienda, agregarPlato, registrarOk } from "./ayuda.mjs";

const horarios = [{ desde: "08:00", hasta: "22:00", p: 3000 }];

async function conAjustes(t, populares = []) {
  const ajustes = [{ clave: "domicilios", valor: { barrios: [], horarios } }, { clave: "populares", valor: populares }];
  await t.pagina.route(/\/rest\/v1\/ajustes/, (r) => r.fulfill({ json: /clave=eq/.test(r.request().url()) ? [] : ajustes }));
}

test("la portada empieza por lo que se pide y lleva los negocios de a dos", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    const populares = await p.evaluate(() => ["donatello", "tricarne"].flatMap((id) =>
      RESTAURANTES.find((r) => r.id === id).carta.flatMap((s) => s.items).slice(0, 2).map((it) => ({ rest: id, item: it.id, veces: 3 }))));
    await conAjustes(t, populares);
    await p.reload();
    await p.locator("#populares .tarjeta-plato").first().waitFor();
    const r = await p.evaluate(() => {
      const caja = (s) => document.querySelector(s).getBoundingClientRect();
      const locales = [...document.querySelectorAll("#gridRestaurantes .card")].map((c) => c.getBoundingClientRect());
      return { orden: caja("#chips").top < caja("#populares").top && caja("#populares").top < caja("#restaurantes").top,
        precio: document.querySelector("#populares .tarjeta-plato").getBoundingClientRect().bottom,
        pares: locales.every((c, i) => i % 2 || !locales[i + 1] || (c.top === locales[i + 1].top && c.height === locales[i + 1].height)),
        ocultos: ["#recomendado", "#estadosLocales", "#almuerzos"].map((s) => document.querySelector(s).hidden),
        ancho: document.documentElement.scrollWidth };
    });
    assert.ok(r.orden, "categorías, lo más pedido y después los negocios");
    assert.ok(r.precio < 700, "el primer plato con precio se ve sin bajar: " + r.precio);
    assert.ok(r.pares, "los negocios van de a dos y parejos");
    assert.deepEqual(r.ocultos, [true, true, true], "no se anuncia lo que no se ha publicado ni se repiten platos");
    assert.ok(r.ancho <= 360);
    await p.locator("#chips .chip").nth(1).click();
    await p.locator("#vistaInicio.inicio--filtrado").waitFor();
    assert.ok(!await p.locator("#populares").isVisible());
    assert.ok(await p.locator("#gridRestaurantes .card").first().isVisible());
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("el pedido se llena en una sola pantalla, con el total y el botón siempre a la vista", async () => {
  const t = await abrirTienda({ supabase: { ghost_registrar_pedido: registrarOk } }), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await conAjustes(t);
    await p.goto(t.url + "#r=chino-el-fenix");
    await agregarPlato(p, "Arroz chino");
    await p.locator("#cartBar").click();
    const enviar = p.locator("#btnWhatsapp");
    assert.ok(await enviar.isVisible() && await enviar.isDisabled());
    assert.match(await p.locator("[data-total-enviar]").innerText(), /20\.000/);
    assert.match(await p.locator("#faltaInfo").innerText(), /falta tu nombre/);
    const abajo = await enviar.evaluate((b) => b.getBoundingClientRect().bottom <= document.querySelector("#sheetBody").getBoundingClientRect().bottom);
    assert.ok(abajo, "el botón de enviar se ve sin bajar");
    await p.fill("#fBarrio", "Centro");
    await p.fill("#fNombre", "Cliente de prueba");
    await p.fill("#fTelefono", "3001234567");
    assert.ok(await enviar.isEnabled());
    // Cambiar la cantidad vuelve a pintar el pedido: lo escrito no se pierde.
    await p.locator("#sheet .stepper__btn").last().click();
    assert.equal(await p.locator("#fNombre").inputValue(), "Cliente de prueba");
    assert.equal(await p.locator("#fBarrio").inputValue(), "Centro");
    await p.locator("[data-es-regalo]").check();
    assert.ok(await enviar.isDisabled(), "un regalo pide quién recibe");
    assert.ok(await p.locator("#fRNombre").isVisible());
    await p.locator("[data-es-regalo]").uncheck();
    await p.locator(".pay__option", { hasText: "Para recoger" }).click();
    assert.ok(!await p.locator("#fBarrio").isVisible());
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

test("el corrientazo sale de primero al mediodía y se arma en una sola ventana", async () => {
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
    assert.ok(await p.evaluate(() => document.querySelector("#almuerzos").getBoundingClientRect().top < document.querySelector("#recomendado").getBoundingClientRect().top));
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
