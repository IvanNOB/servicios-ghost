/* Muestra privada para Fecturenza: funciona sola, no envía pedidos y no sale en Google ni en la tienda. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { abrirTienda } from "./ayuda.mjs";

test("la muestra de Fecturenza arma un pedido sin enviarlo", async () => {
  const t = await abrirTienda(), p = t.pagina, fallidos = [], fuera = [];
  try {
    p.on("response", (r) => { if (r.status() >= 400) fallidos.push(r.url()); });
    p.on("request", (r) => { if (!r.url().startsWith(t.raiz) && !/^(data|blob):/.test(r.url())) fuera.push(r.url()); });
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.raiz + "muestra/fecturenza/");
    await p.getByText("Muestra.", { exact: true }).waitFor();
    assert.equal(await p.locator("[data-dish]").count(), 49);
    const fotos = await p.evaluate(() => Promise.all([...document.querySelectorAll(".dish__foto")].map((i) => fetch(i.src).then((r) => r.ok))));
    assert.ok(fotos.every(Boolean), "todas las fotos existen");
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    await p.getByRole("button", { name: "Agregar Fectuburger" }).click();
    await p.locator("#detAgregar").click();
    await p.locator("#cartBar").click();
    await p.getByRole("button", { name: "Enviar pedido por WhatsApp" }).click();
    await p.getByText("no se envió ningún mensaje").waitFor();
    assert.match(await p.locator(".sim-burbuja").innerText(), /24\.000/);
    assert.deepEqual(fallidos, []);
    assert.deepEqual(fuera, []);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("la muestra no aparece en Google ni en la tienda", () => {
  const leer = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
  assert.match(leer("muestra/fecturenza/index.html"), /name="robots" content="noindex/);
  for (const f of ["index.html", "sitemap.xml"]) assert.doesNotMatch(leer(f), /muestra\/fecturenza/);
});
