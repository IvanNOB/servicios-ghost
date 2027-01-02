// vitrina.html: la interfaz de Ivan tal cual, con los datos y el pedido reales.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, registrarOk } from "./ayuda.mjs";

async function abrir(t, ancho = 360) {
  const p = t.pagina;
  await p.setViewportSize({ width: ancho, height: 780 });
  // Tarifas de domicilio como las del panel: sin ellas el diseño muestra todo cerrado.
  await p.route(/\/rest\/v1\/ajustes/, (r) => r.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify([{ clave: "domicilios", valor: { horarios: [{ p: 3000, desde: "08:00", hasta: "20:59" }, { p: 4000, desde: "21:00", hasta: "00:00" }] } }]) }));
  await p.goto(t.raiz);
  await p.locator('nav [data-a="home"]').waitFor();
  return p;
}

test("Vitrina nueva: arranca sin errores, sin aviso de demo y con las cartas reales", async () => {
  const t = await abrirTienda();
  try {
    const p = await abrir(t);
    assert.equal(await p.locator(".notice, .badge").count(), 0, "sin 'Vista previa' ni etiqueta DEMO");
    assert.deepEqual(await p.locator("nav button span").allInnerTexts(), ["Inicio", "Locales", "Chat", "Pedidos", "Carrito"]);
    await p.locator('nav [data-a="all"]').click();
    assert.ok(await p.locator("#directory .localCard").count() > 3, "lista los locales de la nube o del respaldo");
    await p.locator("#localQ").fill("tacos tradicionales");
    assert.equal(await p.locator("#directory .localCard").count(), 1, "busca por plato");
    await p.locator("#directory .seeCarta").first().click();
    await p.getByText("Tacos Tradicionales").first().waitFor();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    for (const b of await p.locator("nav button").all()) assert.ok((await b.boundingBox()).height >= 44);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Vitrina nueva: el pedido se guarda con líneas válidas y abre WhatsApp con el código", async () => {
  const t = await abrirTienda({ supabase: { ghost_registrar_pedido: registrarOk } });
  try {
    const p = await abrir(t);
    await p.locator('nav [data-a="all"]').click();
    await p.locator("#localQ").fill("tacos tradicionales");
    await p.locator("#directory .seeCarta").first().click();
    await p.locator('.pick [data-a^="item:"]', { hasText: "Tacos Tradicionales" }).first().click();
    await p.locator('[data-a="add"]').click();
    await p.locator('[data-a="checkout"]').click();
    await p.locator('[data-a="pickup"]').click();
    await p.locator("input[name=me]").fill("Cliente de prueba");
    await p.locator("input[name=phone]").fill("3001234567");
    await p.locator("form .cta").click();
    await p.locator('[data-a="confirm"]').click();
    await p.waitForURL(/wa\.me/);
    const rpc = t.registro.rpc.find((r) => r.nombre === "ghost_registrar_pedido");
    assert.ok(rpc, "llama a la base");
    const linea = rpc.cuerpo.p_items[0];
    assert.equal(linea.restaurante_id, "lucarnes");
    assert.equal(linea.plato_id, "lu-tacos");
    assert.equal(linea.precio_unit * linea.cantidad, linea.subtotal);
    assert.equal(rpc.cuerpo.p_total, linea.subtotal);
    assert.equal(rpc.cuerpo.p_cliente.entrega, "recoger");
    assert.match(rpc.cuerpo.p_codigo, /^GH-[A-Z0-9]{10}$/);
    const wa = decodeURIComponent(t.registro.whatsapp.at(-1));
    assert.ok(wa.includes(rpc.cuerpo.p_codigo), "el mensaje lleva el código");
    assert.ok(/TACOS TRADICIONALES/.test(wa));
    await p.goBack();
    await p.locator('nav [data-a="orders"]').click();
    await p.getByText(rpc.cuerpo.p_codigo).waitFor();
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Vitrina nueva: el chat de un local sin Ghost Chat abre WhatsApp y no crea cuentas", async () => {
  const t = await abrirTienda();
  try {
    const p = await abrir(t);
    await p.locator('nav [data-a="chats"]').click();
    await p.locator(".conversationRow").first().click();
    await p.locator("#chatInput").fill("Hola, ¿tienen domicilio?");
    await p.locator("#messageForm .send").click();
    await p.waitForURL(/wa\.me/);
    assert.ok(decodeURIComponent(t.registro.whatsapp.at(-1)).includes("tienen domicilio"));
    assert.ok(!t.registro.rpc.some((r) => /ghost_chat_(abrir|acceder_invitado|enviar)/.test(r.nombre)), "no abre el chat real");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Vitrina nueva: Locales en tarjetas con foto y Estados con platos de la carta, como los videos de Ivan", async () => {
  const t = await abrirTienda();
  try {
    const p = await abrir(t, 390);
    await p.locator(".statusRail button").first().waitFor();
    await p.locator(".statusRail button").first().click();
    await p.locator(".storyFrame").waitFor();
    await p.getByText("De la carta").first().waitFor();
    assert.match(await p.locator(".storyActions .orderNow").innerText(), /Pedir · \$/);
    await p.locator('[data-a="back"]').last().click();
    await p.locator('nav [data-a="all"]').click();
    const tarjeta = p.locator("#directory .localCard").first();
    assert.ok((await tarjeta.locator(".localTag").innerText()).length > 0, "categoría arriba");
    assert.match(await tarjeta.locator(".meta b").innerText(), /^\d+$/, "número de platos");
    assert.ok((await tarjeta.locator(".seeCarta").boundingBox()).height >= 44);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
