/* Pruebas de los especiales de la semana: rotan en la portada con los datos de la carta. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { abrirTienda, cerrarComunicado } from "./ayuda.mjs";

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL("../js/data.js", import.meta.url), "utf8") + ";this.R = RESTAURANTES;", ctx);
const TODO_EL_DIA = Object.fromEntries(["lun", "mar", "mie", "jue", "vie", "sab", "dom"].map((d) => [d, { abre: "00:00", cierra: "23:59" }]));
const FOTO = "assets/doble-capricho/quesabirrias-x7.webp";

function filas(cambiar) {
  const lista = JSON.parse(JSON.stringify(ctx.R.filter((r) => ["doble-capricho", "croasan-bloom", "lucarnes"].includes(r.id))));
  const plato = (r, id) => lista.find((x) => x.id === r).carta.flatMap((s) => s.items).find((i) => i.id === id);
  plato("lucarnes", "lu-papa-loca").foto = FOTO;
  lista.push({ id: "atemporal", nombre: "Atemporal Coffee", cat: "Cafetería", tiempo: "30 min", carta: [{ sec: "Gingers", items: [
    { id: "at-manzana", n: "Et. Iced Manzana Ginger", p: 13000, foto: FOTO },
    { id: "at-cereza", n: "Et. Iced Cherry Ginger", p: 12000, foto: FOTO }] }] });
  lista.forEach((r, i) => Object.assign(r, { visible: true, abierto: true, horario: TODO_EL_DIA, orden: i }));
  cambiar?.(lista, plato);
  return lista;
}

async function portada(cambiar) {
  const t = await abrirTienda();
  await t.pagina.context().route(/\/rest\/v1\/restaurantes/, (r) =>
    r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(filas(cambiar)) }));
  await t.pagina.goto(t.url);
  await cerrarComunicado(t.pagina);
  await t.pagina.locator(".especial", { hasText: "Atemporal Coffee" }).waitFor();
  return t;
}

test("Especiales: salen los 4 locales con el precio de su carta y nada se desborda a 360 px", async () => {
  const t = await portada((_, plato) => { plato("croasan-bloom", "cb-jamon-queso").p = 41000; });
  const p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 740 });
    assert.deepEqual(await p.locator(".especial__titulo").allTextContents(),
      ["Combo familiar x7", "Croasan de jamón y queso", "Papa Loca", "Iced Manzana Ginger"]);
    assert.match(await p.locator(".especial", { hasText: "Croasan Bloom" }).locator(".especial__precio").textContent(), /41\.000/);
    const medidas = await p.evaluate(() => ({
      ancho: document.documentElement.scrollWidth,
      botones: [...document.querySelectorAll(".especial__boton,.especiales__puntos button")].map((b) => b.getBoundingClientRect().height),
      // El texto no se monta sobre la foto ni se corta. Con la foto a lo ancho (interfaz nueva),
      // el texto queda en la parte izquierda, lejos del precio.
      montados: [...document.querySelectorAll(".especial")].filter((e) => {
        const caja = e.getBoundingClientRect();
        const foto = e.classList.contains("especial--portada") ? caja.left + caja.width * 0.7 : e.querySelector(".especial__panel").getBoundingClientRect().left;
        return [...e.querySelectorAll(".especial__etiqueta,.especial__local,.especial__titulo,.especial__texto,.especial__boton")]
          .some((x) => x.getBoundingClientRect().right > foto + 1 || x.scrollWidth > x.clientWidth + 1 && x.clientWidth);
      }).map((e) => e.textContent),
    }));
    assert.equal(medidas.ancho, 360);
    assert.ok(medidas.botones.every((alto) => alto >= 44), "botones de 44 px o más");
    assert.deepEqual(medidas.montados, []);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Especiales: el botón abre la carta en el producto y volver regresa al inicio", async () => {
  const t = await portada();
  const p = t.pagina;
  try {
    await p.getByRole("button", { name: "Ver especial de Doble Capricho" }).click();
    await p.getByRole("button", { name: /^Ver producto: Combo familiar x7/ }).click();
    await p.waitForURL(/#r=doble-capricho/);
    await p.waitForFunction(() => {
      const plato = document.querySelector('#vistaCarta [data-dish][data-item="dc-qb-familiar"]')?.getBoundingClientRect();
      return plato && plato.top >= 0 && plato.top < innerHeight / 2;
    });
    assert.equal(await p.locator("#cartBar").isVisible(), false, "no agrega nada al pedido por su cuenta");
    await p.goBack();
    await p.locator("#especialAtemporal").waitFor();
  } finally { await t.cerrar(); }
});

test("Especiales: agotado no sale, y el local cerrado va al final con Consultar carta", async () => {
  const t = await portada((lista, plato) => {
    plato("lucarnes", "lu-papa-loca").agotado = true;
    lista.find((r) => r.id === "atemporal").abierto = false;
  });
  try {
    assert.deepEqual(await t.pagina.locator(".especial__titulo").allTextContents(),
      ["Combo familiar x7", "Croasan de jamón y queso", "Iced Manzana Ginger"]);
    assert.deepEqual((await t.pagina.locator(".especial__boton").allTextContents()).map((x) => x.replace(/\s+/g, " ")), ["$ 51.000", "$ 16.000", "Consultar carta"], "en la portada el botón muestra el precio");
  } finally { await t.cerrar(); }
});

test("Especiales: Atemporal conserva lo que elige en su panel y la portada muestra los estados de los locales", async () => {
  const t = await portada((lista) => {
    lista.find((r) => r.id === "atemporal").promo = { especialAtemporal: { activo: true, banner: true, recomendaciones: true, portada: "at-cereza", titulo: "Solo hoy", mensaje: "Con cereza" } };
  });
  try {
    const at = t.pagina.locator(".especial", { hasText: "Atemporal Coffee" });
    assert.match(await at.textContent(), /Solo hoy.*Iced Cherry Ginger.*Con cereza.*12\.000/s);
    assert.equal(await t.pagina.getByText("Recomendaciones Atemporal").count(), 0);
    assert.ok(await t.pagina.getByRole("button", { name: "Ver carta de Atemporal Coffee" }).first().isVisible());
    assert.ok(await t.pagina.locator("#estadosLocales").isVisible());
    assert.equal(await t.pagina.getByRole("heading", { name: "Estados" }).count(), 1);
  } finally { await t.cerrar(); }
});

test("Especiales: cambian solos y se detienen cuando el cliente los toca", async () => {
  const t = await portada();
  const p = t.pagina;
  const actual = () => p.locator("[data-especial][aria-current]").getAttribute("data-especial");
  try {
    await p.waitForFunction(() => document.querySelector("[data-especial][aria-current]")?.dataset.especial === "1", null, { timeout: 9000 });
    await p.getByRole("button", { name: "Ver especial de Piqueteadero Lucarnes" }).click();
    await p.waitForFunction(() => document.querySelector("[data-especial][aria-current]")?.dataset.especial === "2");
    await p.mouse.move(5, 5);
    await p.waitForTimeout(7000);
    assert.equal(await actual(), "2");
  } finally { await t.cerrar(); }
});
