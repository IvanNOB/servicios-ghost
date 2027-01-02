/* Las páginas cargan sin errores de JavaScript ni bloqueos de la CSP. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, agregarPlato, llenarParaRecoger } from "./ayuda.mjs";

test("la tienda carga sus restaurantes sin errores", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.goto(t.url);
    await t.pagina.locator("#gridRestaurantes").getByText("Piqueteadero Lucarnes").first().waitFor();
    assert.equal(await t.pagina.locator('#sgContinuidad').count(), 0, "la tienda abre sin el comunicado temporal");
    assert.equal(await t.pagina.evaluate(() => document.documentElement.dataset.ghostMaintenance), "public");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("el panel muestra el inicio de sesión sin errores", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.goto(t.raiz + "admin.html");
    await t.pagina.locator("#loginEmail").waitFor({ state: "visible" });
    assert.ok(await t.pagina.evaluate(() => typeof window.Store === "object"), "store.js cargó");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("un local entra a su negocio desde la tienda, sin que le manden el enlace", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await p.goto(t.url);
    await p.locator('.header .sg-perfil').click();
    await p.getByRole("link", { name: "Entrar a mi negocio" }).click();
    await p.locator("#loginEmail").waitFor({ state: "visible" });
    await p.getByRole("link", { name: "Volver a la tienda" }).click();
    // La tienda ahora es la interfaz de Ivan: los negocios entran desde Mi cuenta.
    await p.locator('header [data-a="profile"]').click();
    await p.getByRole("link", { name: "Para negocios" }).click();
    await p.waitForURL(/negocios\/$/);
    assert.match(await p.getByRole("link", { name: "No puedo entrar" }).getAttribute("href"), /wa\.me\/573214286626/);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
    await p.getByRole("link", { name: "Entrar a mi negocio" }).click();
    await p.locator("#loginEmail").waitFor({ state: "visible" });
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("el laboratorio simula el pedido sin registrarlo ni abrir WhatsApp", async () => {
  const t = await abrirTienda();
  try {
    // Página anfitriona igual a la del panel: iframe aislado y catálogo por mensaje.
    await t.pagina.route(/\/anfitrion-lab\.html$/, (ruta) => ruta.fulfill({ contentType: "text/html", body: `<!doctype html>
      <script src="js/data.js"></script>
      <iframe id="lab" sandbox="allow-scripts allow-forms" style="width:390px;height:800px"></iframe>
      <script>
        window.mensajes = [];
        addEventListener("message", (e) => {
          if (e.data?.ghostLab !== 1) return;
          mensajes.push(e.data);
          if (e.data.type === "ready") e.source.postMessage({ ghostLab: 1, type: "snapshot",
            value: { catalogo: RESTAURANTES.map((r) => ({ ...r, abierto: true, horario: null, visible: true })), ajustes: {} } }, "*");
        });
        document.getElementById("lab").src = "laboratorio-vista.html#r=chino-el-fenix";
      </script>` }));
    await t.pagina.goto(t.raiz + "anfitrion-lab.html");
    const lab = t.pagina.frameLocator("#lab");
    await agregarPlato(lab, "Arroz chino");
    await llenarParaRecoger(lab);
    await lab.locator("#btnWhatsapp").click();
    await t.pagina.waitForFunction(() => window.mensajes.some((m) => m.type === "message"), null, { timeout: 10000 });

    const mensajes = await t.pagina.evaluate(() => window.mensajes);
    const pedido = mensajes.find((m) => m.type === "order").value;
    assert.match(pedido.codigo, /^GH-TEST[A-Z0-9]{6}$/);
    assert.equal(pedido.total, 17000);
    const simulado = mensajes.find((m) => m.type === "message").value;
    assert.equal(simulado.codigo, pedido.codigo);
    assert.ok(simulado.destinos[0].texto.includes(pedido.codigo));
    assert.equal(t.registro.rpc.length, 0, "el laboratorio no habla con Supabase");
    assert.equal(t.registro.whatsapp.length, 0, "el laboratorio no abre WhatsApp");
    // Dos avisos propios del entorno de pruebas, no de la página: Playwright
    // toca navigator.serviceWorker en el iframe aislado, y el servidor local
    // sirve las imágenes por http (la CSP del laboratorio solo admite https).
    const reales = t.registro.errores.filter((e) => !/serviceWorker.*sandboxed|img-src https:/.test(e));
    assert.deepEqual(reales, []);
  } finally { await t.cerrar(); }
});

test("la carta de D'Barrio (usa js/negocios.js) abre sin errores", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.goto(t.url + "#r=granizados-dbarrio");
    await t.pagina.locator(".gd-anuncio").first().waitFor();
    await t.pagina.setViewportSize({ width: 360, height: 780 });
    const alto = await t.pagina.locator(".gd-anuncio").evaluate((n) => n.getBoundingClientRect().height);
    assert.ok(alto < 200, "el afiche es una franja: " + alto);
    await t.pagina.locator(".gd-anuncio button").click();
    await t.pagina.locator("#fotoVisor img").waitFor();
    await t.pagina.locator("#fotoVisor .visor__x").click();
    await t.pagina.getByText("Terros de Barrio").first().waitFor();
    await t.pagina.waitForTimeout(1500);
    assert.ok(await t.pagina.evaluate(() => typeof window.GhostNegocios?.prepararCatalogo === "function"));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
