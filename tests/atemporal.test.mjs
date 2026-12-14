/* Pruebas del pedido de Atemporal: va directo a su WhatsApp, con su formato. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { abrirTienda, registrarOk, cerrarComunicado } from "./ayuda.mjs";

const NUMERO_ATEMPORAL = "573232277727";
const NUMERO_GHOST = "573214286626";

// Atemporal está oculto en data.js (su carta vive en Supabase): la prueba
// simula la fila publicada en la nube con la misma carta de respaldo.
function filaAtemporal() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8") + ";this.R = RESTAURANTES;", ctx);
  return { ...ctx.R.find((r) => r.id === "atemporal"), visible: true, whatsapp: NUMERO_ATEMPORAL, orden: 1 };
}

async function tiendaConAtemporal() {
  const t = await abrirTienda({ supabase: { ghost_registrar_pedido: registrarOk } });
  const fila = filaAtemporal();
  await t.pagina.context().route(/\/rest\/v1\/restaurantes/, (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([fila]) }));
  return t;
}

async function agregarPrimero(p, nota) {
  await p.getByRole("button", { name: /Agregar/ }).first().click();
  await p.getByRole("button", { name: /Agregar al pedido/ }).click();
  await p.locator("#cartBar").click();
  if (nota) {
    await p.getByPlaceholder("Ej: Sin cebolla, extra queso, etc.").fill(nota);
    await p.getByRole("button", { name: "Guardar", exact: true }).click();
  }
  await p.getByRole("button", { name: /Finalizar pedido/ }).click();
}

test("Atemporal: un regalo va a su WhatsApp con mensaje, indicación sin duplicar y quien pide", async () => {
  const t = await tiendaConAtemporal();
  const p = t.pagina;
  try {
    await p.goto(t.url + "#r=atemporal");
    await cerrarComunicado(p);
    await agregarPrimero(p, "Sin hielo");
    await p.getByRole("button", { name: /^Regalo/ }).click();
    await p.fill("input[name=nombre]", "Cliente de prueba");
    await p.fill("input[name=telefono]", "3001234567");
    await p.fill("input[name=r_nombre]", "María Gómez");
    await p.fill("input[name=r_telefono]", "3109876543");
    const mensaje = p.locator("textarea[name=r_mensaje]");
    assert.equal(await mensaje.getAttribute("maxlength"), "60", "el mensaje en vaso o tarjeta admite máximo 60 caracteres");
    await mensaje.fill("Feliz cumpleaños");
    await p.locator("label.pay__option", { hasText: "Para recoger" }).first().click();
    await p.getByRole("button", { name: /Enviar pedido por WhatsApp/ }).click();
    await esperar(() => t.registro.whatsapp.length === 1, "no se abrió WhatsApp");

    const wa = new URL(t.registro.whatsapp[0]);
    assert.equal(wa.pathname.slice(1), NUMERO_ATEMPORAL, "el pedido de Atemporal va a su propio WhatsApp");
    const texto = wa.searchParams.get("text");
    assert.match(texto, /Tipo: Regalo/);
    assert.ok(texto.includes("“Feliz cumpleaños”"), "lleva el mensaje del vaso o tarjeta");
    assert.equal(texto.split("Sin hielo").length - 1, 1, "la indicación aparece una sola vez");
    assert.ok(texto.includes("Quien recibe: María Gómez"));
    assert.ok(texto.includes("Quien pide: Cliente de prueba · 3001234567"), "el local sabe quién encarga el regalo");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("pedido mixto: Atemporal y otro local se envían por separado, Atemporal primero", async () => {
  const t = await tiendaConAtemporal();
  const p = t.pagina;
  try {
    await p.goto(t.url + "#r=chino-el-fenix");
    await cerrarComunicado(p);
    const tarjeta = p.locator("article, li, div")
      .filter({ has: p.getByText("Arroz chino", { exact: true }) })
      .filter({ has: p.getByRole("button", { name: /Agregar/ }) }).last();
    await tarjeta.getByRole("button", { name: /Agregar/ }).click();
    await p.getByRole("button", { name: /Agregar al pedido/ }).click();
    await p.goto(t.url + "#r=atemporal");
    await cerrarComunicado(p);
    await p.getByRole("button", { name: /Agregar/ }).first().click();
    await p.getByRole("button", { name: /Agregar al pedido/ }).click();
    await p.locator("#cartBar").click();
    await p.getByRole("button", { name: /Finalizar pedido/ }).click();
    await p.locator("input[name=entrega][value=recoger]").check({ force: true });
    await p.getByRole("button", { name: /Continuar con el pedido/ }).click();
    await p.fill("input[name=nombre]", "Cliente de prueba");
    await p.fill("input[name=telefono]", "3001234567");
    await p.locator("#btnWhatsapp").click();

    const primero = p.getByRole("link", { name: /1\. Enviar a Atemporal/ }).or(p.getByRole("button", { name: /1\. Enviar a Atemporal/ }));
    const segundo = p.getByRole("link", { name: /2\. Enviar a Servicios Ghost/ }).or(p.getByRole("button", { name: /2\. Enviar a Servicios Ghost/ }));
    await primero.first().waitFor();
    await segundo.first().waitFor();
    const registros = t.registro.rpc.filter((r) => r.nombre === "ghost_registrar_pedido");
    assert.equal(registros.length, 1, "se registra un solo pedido");
    const restaurantes = new Set(registros[0].cuerpo.p_items.map((i) => i.restaurante_id));
    assert.deepEqual([...restaurantes].sort(), ["atemporal", "chino-el-fenix"]);
    const enlaces = await p.locator("a[href*='wa.me']").evaluateAll((as) => as.map((a) => a.href));
    assert.ok(enlaces.some((h) => h.includes(NUMERO_ATEMPORAL)), "hay un envío a Atemporal");
    assert.ok(enlaces.some((h) => h.includes(NUMERO_GHOST)), "hay un envío a Servicios Ghost");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

async function esperar(condicion, mensaje, ms = 10000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (condicion()) return; await new Promise((r) => setTimeout(r, 100)); }
  throw new Error(mensaje);
}
