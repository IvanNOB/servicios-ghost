/* La tienda no usa emojis ni flechas en botones, títulos ni avisos (los videos de "web hecha con IA"). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, agregarPlato, cerrarComunicado } from "./ayuda.mjs";

// El ✕ de cerrar es un ícono de botón, no un adorno.
const ADORNO = /(?!\u2715)[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B05}-\u{2B07}]/u;

test("el menú del fantasma usa íconos de línea y textos sin emojis", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await cerrarComunicado(p);
    await p.locator('.sg-dock [data-destino="cuenta"]').click();
    await p.locator("#explorador [data-mas-acciones]").first().click();
    const menu = p.locator("#fabMenu");
    await menu.locator(".fab__op").first().waitFor();
    const texto = await menu.innerText();
    assert.ok(!ADORNO.test(texto), "sin emojis en el menú: " + texto.match(ADORNO));
    const iconos = await menu.locator(".fab__ico").count();
    assert.equal(await menu.locator(".fab__ico svg use").count(), iconos, "cada opción con su ícono de línea");
    const faltan = await menu.evaluate(m => [...m.querySelectorAll("use")].map(u => u.getAttribute("href")).filter(h => !document.querySelector(h)));
    assert.deepEqual(faltan, [], "todos los íconos existen en la página");
    const bajos = await menu.evaluate(m => [...m.querySelectorAll(".fab__op")].filter(b => b.getBoundingClientRect().height < 44).length);
    assert.equal(bajos, 0, "opciones de 44 px o más");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

// Las reacciones a los estados (corazón, risa…) son el contenido de esa función, no un adorno.
test("agregar un plato avisa sin chulos ni emojis", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await p.goto(t.url + "#r=chino-el-fenix");
    await cerrarComunicado(p);
    await agregarPlato(p, "Arroz chino");
    const avisos = await p.evaluate(() => [...document.querySelectorAll("button, h1, h2, h3, .toast, .copy-msg")]
      .filter(e => !e.closest(".gh-reactions")).map(e => e.textContent).join(" | "));
    assert.ok(!ADORNO.test(avisos), "sin adornos: " + avisos.match(ADORNO));
  } finally { await t.cerrar(); }
});
