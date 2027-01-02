// Chat de la barra como la vitrina de Ivan: bandeja con buscador, "Sin leer" y contadores reales.
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, AHORA } from "./ayuda.mjs";

// Sesión de invitado como la deja ghost-chat.html en el celular.
const sesion = {
  access_token: "prueba", refresh_token: "prueba", token_type: "bearer", expires_in: 3600,
  expires_at: Math.floor(AHORA.getTime() / 1000) + 3600,
  user: { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated" },
};
const bandeja = (r, cuerpo) => r.fulfill({ json: cuerpo.p_restaurante === "doble-capricho"
  ? [{ id: "c1", nombre: "Cliente", ultimo: "Sí, tenemos el combo familiar", ultimo_lado: "restaurante", ultimo_en: AHORA.toISOString(), sin_leer: 2 }]
  : [] });

test("Chat: bandeja con el último mensaje, no leídos en la barra, filtro y buscador", async () => {
  const t = await abrirTienda({ supabase: { ghost_chat_disponible: (r) => r.fulfill({ json: true }), ghost_chat_bandeja: bandeja } });
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.addInitScript((s) => localStorage.setItem("ghost-chat-invitado-auth-v1", JSON.stringify(s)), sesion);
    await p.goto(t.url);
    const chat = p.locator('.sg-dock [data-destino="chats"]');
    await p.waitForFunction(() => document.querySelector('.sg-dock [data-destino="chats"]')?.dataset.cantidad === "2");
    assert.equal(await chat.getAttribute("aria-label"), "Chat, 2 sin leer");
    await chat.click();
    const fila = p.locator('.sg-conversa[data-abrir-chat="doble-capricho"]');
    await fila.waitFor();
    assert.match(await fila.innerText(), /Sí, tenemos el combo familiar/);
    assert.equal(await fila.locator("b").innerText(), "2");
    assert.ok(await p.getByRole("link", { name: /WhatsApp/ }).first().isVisible(), "la salida a WhatsApp sigue");
    await p.locator('.sg-chat-filtros [data-chat-filtro="sinleer"]', { hasText: "Sin leer · 2" }).click();
    assert.equal(await p.locator("#chatLista .sg-conversa").count(), 1, "solo el local con mensajes nuevos");
    await p.locator('.sg-chat-filtros [data-chat-filtro="todos"]').click();
    await p.locator("#chatBuscar").fill("capricho");
    assert.equal(await p.locator("#chatLista .sg-conversa").count(), 1);
    await p.locator("#chatBuscar").fill("zzzz");
    await p.getByText("Sin coincidencias").waitFor();
    for (const b of await p.locator(".sg-chat-filtros button").all()) assert.ok((await b.boundingBox()).height >= 44);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Chat: sin sesión de invitado no crea cuentas y muestra Iniciar conversación", async () => {
  const t = await abrirTienda({ supabase: { ghost_chat_disponible: (r) => r.fulfill({ json: true }), ghost_chat_bandeja: bandeja } });
  try {
    const p = t.pagina;
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await p.locator('.sg-dock [data-destino="chats"]').click();
    await p.locator('.sg-conversa[data-abrir-chat]').first().waitFor();
    assert.match(await p.locator("#chatLista").innerText(), /Iniciar conversación/);
    assert.ok(!t.registro.rpc.some((x) => x.nombre === "ghost_chat_bandeja"), "no lee bandejas sin sesión");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
