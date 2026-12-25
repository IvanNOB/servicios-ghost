/* "Mi negocio": horario, fotos que faltan y primeros pasos, sin entrar a editar la carta. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { abrirPanel } from "./ayuda-panel.mjs";

const foto = readFileSync(new URL("../assets/icon-192.png", import.meta.url));
const captura = (p, nombre, todo) => process.env.CAPTURAS && p.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png`, fullPage: !!todo });

async function miNegocio(ancho = 360) {
  const t = await abrirPanel("aliado"), p = t.pagina;
  await p.setViewportSize({ width: ancho, height: 800 });
  await t.ir("restaurantes");
  await p.locator(".tablero").waitFor();
  return t;
}

test("el aliado pone su horario desde Mi negocio y deja de salir en rojo", async () => {
  const t = await miNegocio(), p = t.pagina;
  try {
    await captura(p, "tablero", true);
    await p.locator(".tile--falta", { hasText: "Mi horario" }).click();
    await p.locator("[data-hor-guardar]").click();
    assert.equal(t.cambios.length, 0, "sin días marcados no guarda");
    await p.locator("#horTodosAbre").fill("16:00");
    await p.locator("#horTodosCierra").fill("21:00");
    await p.getByRole("button", { name: "Poner en los 7 días" }).click();
    await p.locator('[data-hor-cierra="vie"]').fill("22:00");
    await p.locator('[data-hor-abre-dia="dom"]').uncheck();
    assert.ok(await p.locator('[data-hor-abre="dom"]').isDisabled());
    assert.ok(await p.evaluate(() => document.querySelector("#aliBody").scrollWidth <= document.querySelector("#aliBody").clientWidth));
    await captura(p, "horario");
    await p.locator("[data-hor-guardar]").click();
    await p.locator("#aliSheet").waitFor({ state: "hidden" });
    assert.deepEqual(t.nube.horario.lun, { abre: "16:00", cierra: "21:00" });
    assert.deepEqual(t.nube.horario.vie, { abre: "16:00", cierra: "22:00" });
    assert.equal(t.nube.horario.dom, null);
    assert.equal(await p.locator(".tile--falta").count(), 0);
  } finally { await t.cerrar(); }
});

test("las fotos que faltan se suben una por una y quedan guardadas", async () => {
  const t = await miNegocio(), p = t.pagina;
  try {
    await p.locator(".tile", { hasText: "Fotos de productos" }).click();
    const filas = p.locator("[data-sin-foto]"), n = await filas.count();
    assert.ok(n >= 2);
    for (const f of [filas.nth(0), filas.nth(1)]) await f.locator("input").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: foto });
    await p.locator(".sin-foto__fila--ok").nth(1).waitFor();
    await captura(p, "fotos");
    assert.equal(t.nube.carta.flatMap((s) => s.items).filter((i) => i.foto).length >= 2, true);
    assert.equal(t.cambios.length, 2);
    assert.match(t.nube.carta[0].items[0].foto, /aliados\/granizados-dbarrio\/platos\//);
  } finally { await t.cerrar(); }
});

test("Mi negocio no repite accesos y los primeros pasos llevan a lo que falta", async () => {
  const t = await miNegocio(), p = t.pagina;
  try {
    assert.equal(await p.getByRole("button", { name: "Editar mi carta", exact: true }).count(), 1);
    assert.equal(await p.locator(".tablero__rotulo + .tablero__grid .tile strong").first().innerText(), "Agotados y precios");
    const [pasos, cuadros] = await p.evaluate(() => [".bienvenida", ".tablero__grid"].map((s) => document.querySelector(s).getBoundingClientRect().top));
    assert.ok(pasos < cuadros, "los pasos van antes que los cuadros");
    await p.locator(".bienvenida__pasos li", { hasText: "horario" }).getByRole("button").click();
    await p.locator("#horTodosAbre").waitFor();
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    await p.locator("[data-ali-close]").last().click();
    await p.setViewportSize({ width: 1280, height: 900 });
    await captura(p, "computador", true);
  } finally { await t.cerrar(); }
});
