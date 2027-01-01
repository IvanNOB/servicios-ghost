/* Lo que un cliente desconfiado revisa: domicilio, licor, buscador, categorías y seguimiento. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { abrirTienda, AHORA, irAPaso } from "./ayuda.mjs";
createRequire(import.meta.url)("../js/negocios.js");
const { llevaLicor, nombreClaro } = globalThis.GhostNegocios;

const plato = (id, n, p, extra) => ({ id, n, p, ...extra });
const FILAS = [
  { id: "uno", nombre: "Local Uno", cat: "Hamburguesas", carta: [
    { sec: "Hamburguesas", items: [1, 2, 3, 4].map((i) => plato("u" + i, "Hamburguesa " + i, 10000 + i, { d: "Con queso y papas" })) },
    { sec: "Dorilocos", items: [plato("dp", "Pequeño", 12000), plato("dg", "Grande", 23000)] },
    { sec: "Con licor", items: [plato("ron", "Uva", 10000, { d: "Preparado con ron." })] },
    ...["Arepas", "Perros", "Jugos", "Carnes"].map((sec, k) => ({ sec, items: [1, 2, 3, 4, 5].map((i) => plato(sec + i, sec + " " + i, 9000 + k)) }))] },
  { id: "dos", nombre: "Local Dos", cat: "Hamburguesas", carta: [{ sec: "Hamburguesas", items: [plato("d1", "Hawaiana", 20000)] }] },
].map((r, i) => ({ tiempo: "30 min", visible: true, abierto: true, orden: i, ...r }));

async function tienda(opciones) {
  const t = await abrirTienda(opciones), p = t.pagina;
  await p.setViewportSize({ width: 360, height: 740 });
  await p.context().route(/\/rest\/v1\/restaurantes/, (r) => r.fulfill({ json: FILAS }));
  await p.context().route(/\/rest\/v1\/ajustes/, (r) => r.fulfill({ json: /clave=eq/.test(r.request().url()) ? [] : [
    { clave: "promos", valor: [] }, { clave: "vitrina", valor: { activo: true, ids: ["uno", "dos"], gestionarCartas: true } },
    { clave: "domicilios", valor: { barrios: [], horarios: [{ desde: "08:00", hasta: "22:00", p: 3000 }] } }] }));
  return t;
}
async function agregar(p, id) {
  await p.locator(`[data-dish][data-item="${id}"] .add-btn`).click();
  await p.getByRole("button", { name: /Agregar al pedido/ }).click();
}

test("reglas: licor y nombres sueltos", () => {
  assert.ok(llevaLicor("Con licor", { n: "Uva" }) && llevaLicor("Fríos", { n: "Aloha", d: "Preparado con tequila." }));
  assert.ok(!llevaLicor("Sin licor", { n: "Maracuyá", d: "Sin alcohol." }) && !llevaLicor("Carnes", { n: "Churrón", d: "Macarrón" }));
  assert.equal(nombreClaro("Dorilocos", "Pequeño"), "Dorilocos: Pequeño");
  assert.equal(nombreClaro("Hamburguesas (pan o plátano)", "Sencilla (Res)"), "Hamburguesas: Sencilla (Res)");
  assert.equal(nombreClaro("Arepas", "Arepa grande"), "Arepa grande");
});

test("inicio: precio del domicilio a la vista, sin campana vacía, y el buscador alterna locales", async () => {
  const t = await tienda(), p = t.pagina;
  try {
    await p.goto(t.url);
    await p.locator("#domicilioInicio", { hasText: "3.000" }).waitFor();
    assert.equal(await p.locator(".header .sg-alertas").isVisible(), false);
    await p.fill("#buscador", "hamburguesa");
    await p.locator("#resultadosPlatos .res").first().waitFor();
    const dos = (await p.locator("#resultadosPlatos .res__rest").allTextContents()).slice(0, 2);
    assert.equal(new Set(dos.map((x) => x.slice(0, 9))).size, 2, "los dos primeros son de locales distintos");
    assert.ok((await p.locator("#resultadosPlatos .res__rest").allTextContents()).includes("Local Dos · Hamburguesas"));
    await p.fill("#buscador", "sushi");
    await p.getByText("No encontramos “sushi” en los locales de hoy.").waitFor();
    await p.locator("[data-idea]").first().click();
    assert.ok(await p.locator("#gridRestaurantes .card").count() > 0);
    assert.equal(await p.locator("#buscador").inputValue(), "");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("carta: las categorías siguen a la vista al bajar y cambiar de una vuelve al comienzo", async () => {
  const t = await tienda(), p = t.pagina;
  try {
    await p.goto(t.url + "#r=uno");
    await p.locator(".carta-chips").waitFor();
    await p.evaluate(() => scrollTo(0, 1500));
    const arriba = await p.locator(".carta-chips").evaluate((x) => x.getBoundingClientRect().top);
    const encabezado = await p.locator(".header").evaluate((x) => x.getBoundingClientRect().bottom);
    assert.ok(Math.abs(arriba - encabezado) <= 2, `chips ${arriba} / encabezado ${encabezado}`);
    await p.locator("[data-categoria-carta]", { hasText: "Dorilocos" }).click();
    const top = await p.locator(".carta-grupo:visible").first().evaluate((x) => x.getBoundingClientRect().top);
    assert.ok(top > 40 && top < 370, "la categoría elegida queda a la vista: " + top);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 360);
  } finally { await t.cerrar(); }
});

test("licor: avisa, pide confirmar la edad y el pedido sin licor no la pide", async () => {
  const t = await tienda(), p = t.pagina;
  try {
    await p.goto(t.url + "#r=uno");
    assert.match(await p.locator("#vistaCarta .aviso-licor").innerText(), /menores de edad/);
    await agregar(p, "dp");
    await p.locator("#cartBar").click();
    assert.equal(await p.locator("#sheet .cart-line__name").innerText(), "Dorilocos: Pequeño");
    assert.equal(await p.locator("input[name=mayor]").count(), 0);
    await p.locator("[data-sheet-close]").click();
    await agregar(p, "ron");
    await p.locator("#cartBar").click();
    await irAPaso(p, 2);
    await p.locator(".pay__option", { hasText: "Para recoger" }).click();
    await p.fill("input[name=nombre]", "Cliente de prueba");
    await p.fill("input[name=telefono]", "3001234567");
    await irAPaso(p, 3);
    assert.match(await p.locator("#faltaInfo").innerText(), /mayor de 18/);
    assert.notEqual(await p.locator("#btnWhatsapp").getAttribute("data-falta"), null);
    await p.locator("input[name=mayor]").check();
    assert.equal(await p.locator("#btnWhatsapp").getAttribute("data-falta"), null);
  } finally { await t.cerrar(); }
});

test("seguimiento: un pedido que nadie movió no finge estar recibido, y no hay que recordar el código", async () => {
  const hace = (h) => new Date(AHORA.getTime() - h * 3600000).toISOString();
  const pedido = (h) => ({ codigo: "GH-ABCDE1", estado: "recibido", creado_en: hace(h), actualizado: hace(h), items: [], total: 12000 });
  for (const [horas, espera] of [[5, /Sin novedades[\s\S]*no ha actualizado/], [0.2, /Recibido[\s\S]*Preparando/]]) {
    const t = await tienda(), p = t.pagina;
    try {
      await p.context().route(/\/rpc\/[a-z_]*(estado|seguimiento)[a-z_]*/, (r) => r.fulfill({ json: pedido(horas) }));
      await p.goto(t.url);
      await p.locator("footer [data-track-open]").click();
      await p.fill("#trackCodigo", "GH-ABCDE1");
      await p.locator("#trackForm button[type=submit]").click();
      await p.locator(".track-card").waitFor();
      assert.match(await p.locator(".track-card").innerText(), espera);
    } finally { await t.cerrar(); }
  }
});
