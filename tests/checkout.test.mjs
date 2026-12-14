/* Pruebas del checkout: total, registro en Supabase y mensaje de WhatsApp. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, agregarPlato, llenarParaRecoger, registrarOk, cerrarComunicado } from "./ayuda.mjs";

const NUMERO_GHOST = "573214286626";

test("un pedido se registra con el precio de la carta y abre WhatsApp con su código", async () => {
  const t = await abrirTienda({ supabase: { ghost_registrar_pedido: registrarOk } });
  try {
    await t.pagina.goto(t.url + "#r=chino-el-fenix");
    await cerrarComunicado(t.pagina);
    await agregarPlato(t.pagina, "Arroz chino");
    await agregarPlato(t.pagina, "Arroz chino");
    await llenarParaRecoger(t.pagina);
    await t.pagina.locator("#btnWhatsapp").click();
    await assert.doesNotReject(() => esperar(() => t.registro.whatsapp.length === 1, "no se abrió WhatsApp"));

    const registros = t.registro.rpc.filter((r) => r.nombre === "ghost_registrar_pedido");
    assert.equal(registros.length, 1, "se registra una sola vez");
    const { p_codigo, p_items, p_total, p_cliente, p_huella } = registros[0].cuerpo;
    assert.match(p_codigo, /^GH-[A-Z0-9]{5,10}$/);
    assert.match(p_huella, /^[a-f0-9]{64}$/);
    assert.equal(p_items.length, 1);
    assert.equal(p_items[0].plato_id, "fx-ar-chino");
    assert.equal(p_items[0].restaurante_id, "chino-el-fenix");
    assert.equal(Number(p_items[0].cantidad), 2);
    assert.equal(Number(p_items[0].precio_unit), 17000);
    assert.equal(Number(p_items[0].subtotal), 34000);
    assert.equal(p_total, 34000);
    assert.equal(p_cliente.nombre, "Cliente de prueba");

    const wa = new URL(t.registro.whatsapp[0]);
    assert.equal(wa.pathname.slice(1), NUMERO_GHOST);
    const texto = wa.searchParams.get("text");
    assert.ok(texto.includes(p_codigo), "el mensaje lleva el código del pedido");
    assert.ok(texto.includes("*ARROZ CHINO* ×2"), "el mensaje lleva el plato y la cantidad");
    assert.match(texto, /TOTAL A PAGAR: \$\s34\.000/, "el mensaje lleva el total");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("si el registro falla por la red, no abre WhatsApp y el reintento usa el mismo código", async () => {
  let fallar = true;
  const t = await abrirTienda({ supabase: {
    ghost_registrar_pedido: (ruta, cuerpo) => fallar
      ? ruta.fulfill({ status: 503, contentType: "application/json", body: '{"message":"caído"}' })
      : registrarOk(ruta, cuerpo),
  } });
  try {
    await t.pagina.goto(t.url + "#r=chino-el-fenix");
    await cerrarComunicado(t.pagina);
    await agregarPlato(t.pagina, "Arroz chino");
    await llenarParaRecoger(t.pagina);
    await t.pagina.locator("#btnWhatsapp").click();
    await esperar(() => t.registro.rpc.filter((r) => r.nombre === "ghost_registrar_pedido").length >= 2, "no reintentó");
    await t.pagina.waitForTimeout(500);
    assert.equal(t.registro.whatsapp.length, 0, "sin registro confirmado no se abre WhatsApp");
    await t.pagina.locator("#btnWhatsapp").waitFor({ state: "visible" });

    fallar = false;
    await t.pagina.locator("#btnWhatsapp").click();
    await esperar(() => t.registro.whatsapp.length === 1, "no se abrió WhatsApp tras el reintento");
    const codigos = new Set(t.registro.rpc.filter((r) => r.nombre === "ghost_registrar_pedido").map((r) => r.cuerpo.p_codigo));
    assert.equal(codigos.size, 1, "todos los intentos usan el mismo código");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

async function esperar(condicion, mensaje, ms = 10000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (condicion()) return; await new Promise((r) => setTimeout(r, 100)); }
  throw new Error(mensaje);
}
