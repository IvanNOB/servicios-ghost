/* "Tu pedido" no repite información y siempre deja una salida si algo falla. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, cerrarComunicado, llenarParaRecoger, irAPaso } from "./ayuda.mjs";

async function conUnPlato(opciones) {
  const t = await abrirTienda(opciones), p = t.pagina;
  await p.setViewportSize({ width: 360, height: 740 });
  await p.clock.setFixedTime(new Date("2026-12-09T18:30:00-05:00")); // Doble Capricho abre a las 4 pm
  await p.goto(t.url + "#r=doble-capricho");
  await cerrarComunicado(p);
  await p.locator('[data-item="dc-bi-birriamen"] .add-btn, .add-btn[data-item="dc-bi-birriamen"]').first().click();
  await p.locator("[data-producto-nota]").fill("Sin cebolla");
  await p.getByRole("button", { name: /Agregar al pedido/ }).click();
  return t;
}

test("el aviso de agregado no tapa la barra Tu pedido", async () => {
  const t = await conUnPlato();
  try {
    await t.pagina.locator(".toast-app--ver").waitFor();
    await t.pagina.waitForTimeout(400);
    const [aviso, barra] = await t.pagina.evaluate(() => [".toast-app", "#cartBar"].map((s) => document.querySelector(s).getBoundingClientRect().toJSON()));
    assert.ok(aviso.bottom <= barra.top, `aviso ${aviso.bottom} / barra ${barra.top}`);
  } finally { await t.cerrar(); }
});

test("Tu pedido muestra el total una vez, sin descripción, y conserva la nota del plato", async () => {
  const t = await conUnPlato(), p = t.pagina;
  try {
    await p.locator("#cartBar").click();
    assert.equal(await p.locator("#sheet .cart-line__desc").count(), 0);
    assert.match(await p.locator("[data-editor-resumen]").innerText(), /Sin cebolla/);
    await irAPaso(p, 3);
    assert.match(await p.locator("[data-total-enviar]").innerText(), /23\.000/);
    assert.doesNotMatch(await p.locator("#resumenTotales").innerText(), /23\.000/);
    assert.equal(await p.getByRole("button", { name: "Copiar el pedido" }).isVisible(), false);
    // Con domicilio en cero (recoger) sigue habiendo un solo total a pagar.
    await irAPaso(p, 2);
    await p.locator(".pay__option", { hasText: "Para recoger" }).click();
    await irAPaso(p, 3);
    assert.match(await p.locator("[data-total-enviar]").innerText(), /Total a pagar[\s\S]*23\.000/);
    assert.equal(await p.locator("#sheet").getByText("Total a pagar").filter({ visible: true }).count(), 1);
  } finally { await t.cerrar(); }
});

test("si el pedido no se puede registrar, aparece Copiar el pedido y no se pierde nada", async () => {
  const t = await conUnPlato({ supabase: { ghost_registrar_pedido: (ruta) => ruta.fulfill({ status: 500, contentType: "application/json", body: "{}" }) } });
  const p = t.pagina;
  try {
    await llenarParaRecoger(p);
    await p.getByRole("button", { name: "Enviar pedido por WhatsApp" }).click();
    await p.getByRole("button", { name: "Copiar el pedido" }).waitFor({ timeout: 20000 });
    assert.equal(t.registro.whatsapp.length, 0);
    assert.match(await p.locator("#sheet .cart-line__name").first().innerText(), /Birriamen/);
  } finally { await t.cerrar(); }
});
