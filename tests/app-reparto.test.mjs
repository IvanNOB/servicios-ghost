// App Android Ghost Reparto: dentro de la app la ubicación sale del servicio nativo
// (simulado aquí), el acceso se guarda en el celular y las ofertas avisan con el celular bloqueado.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { iniciarServidor } from "./servidor.mjs";

function capacitorFalso(fallaPermiso) {
  window.__nativo = { vigilando: 0, quitados: 0, avisos: [], ajustes: 0 };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    BackgroundGeolocation: {
      async addWatcher(opciones, cb) {
        window.__nativo.vigilando++; window.__nativo.opciones = opciones;
        setTimeout(() => fallaPermiso ? cb(null, { code: "NOT_AUTHORIZED" })
          : cb({ latitude: 1.3355, longitude: -74.8445, accuracy: 12 }), 50);
        return "v1";
      },
      async removeWatcher() { window.__nativo.quitados++; },
      async openSettings() { window.__nativo.ajustes++; },
    },
    LocalNotifications: {
      async checkPermissions() { return { display: "granted" }; },
      async schedule({ notifications }) { window.__nativo.avisos.push(...notifications); },
    },
  } };
}

async function abrir(t, fallaPermiso = false) {
  const server = await iniciarServidor(), browser = await chromium.launch();
  t.after(async () => { await browser.close(); await server.cerrar(); });
  const context = await browser.newContext({ viewport: { width: 360, height: 760 } });
  const state = { nombre: "Moto local", turno: false, avisos: false, pedido: null, ahora: new Date().toISOString(), vence: new Date(Date.now() + 6e5).toISOString() };
  const ops = [];
  await context.addInitScript(capacitorFalso, fallaPermiso);
  await context.route("**/*", async (route) => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin === new URL(server.url).origin) return route.continue();
    if (!url.pathname.startsWith("/rest/v1/rpc/sg_")) return route.abort();
    const { op, d } = req.postDataJSON(); ops.push({ op, d });
    if (op === "entrar") state.turno = true;
    if (op === "salir") state.turno = false;
    if (op === "abrir" || op === "lote") {
      assert.equal(url.pathname, "/rest/v1/rpc/sg_gps_turno");
      assert.equal(state.turno, true);
      const turno = "4b5d57a2-47ac-4fbc-b84b-d45f77e34560";
      const ms = Date.now();
      if (op === "abrir") return route.fulfill({ json: { turno, ms, inicio: ms-10000, vence: ms+600000 } });
      assert.equal(d.turno, turno);
      assert.ok(d.puntos.length > 0 && d.puntos.length <= 90);
      return route.fulfill({ json: { ok: true, turno, recibidos: d.puntos.length, ultimo: d.puntos.at(-1)[0] } });
    }
    return route.fulfill({ json: op === "config" ? { publicKey: "B" + "A".repeat(86) } : state });
  });
  const p = await context.newPage(); p.setDefaultTimeout(6000);
  const errores = []; p.on("pageerror", (e) => errores.push(e.message));
  await p.goto(server.url + "reparto/index.html#alta=" + "a".repeat(64));
  await p.locator("[data-op=vincular]").click();
  await p.locator("[data-op=entrar]").click();
  return { p, ops, state, errores };
}

test("En la app la ubicación sale del servicio nativo y el acceso queda guardado", async (t) => {
  const { p, ops, errores } = await abrir(t);
  await p.getByText(/Posición confirmada/).waitFor();
  const gps = ops.find((o) => o.op === "lote");
  assert.ok(ops.some((o) => o.op === "abrir"));
  assert.ok(!ops.some((o) => o.op === "gps"), "sin duplicar el envío al canal anterior");
  assert.equal(gps.d.puntos.length, 1);
  assert.ok(Number.isSafeInteger(gps.d.puntos[0][0]));
  assert.deepEqual(gps.d.puntos[0].slice(1), [1.3355, -74.8445, 12]);
  const n = await p.evaluate(() => window.__nativo);
  assert.equal(n.vigilando, 1);
  assert.match(n.opciones.backgroundMessage, /mientras estás en turno/);
  assert.ok(await p.evaluate(() => /^[a-f0-9]{64}$/.test(localStorage.getItem("sg.turno.v1"))), "acceso guardado en el celular");
  assert.ok(await p.locator("#bateria").isVisible());
  await p.locator("#bateria").click();
  assert.equal(await p.evaluate(() => window.__nativo.ajustes), 1);
  await p.locator("#out").click();
  await p.locator("[data-op=entrar]").waitFor();
  assert.equal(await p.evaluate(() => window.__nativo.quitados), 1, "al salir del turno se apaga la ubicación");
  assert.deepEqual(errores, []);
});

test("En la app, sin permiso de ubicación se pide Permitir todo el tiempo", async (t) => {
  const { p } = await abrir(t, true);
  await p.getByText(/Permitir todo el tiempo/).first().waitFor();
  await p.locator("#gps", { hasText: "Abrir ajustes de ubicación" }).click();
  assert.equal(await p.evaluate(() => window.__nativo.ajustes), 1);
});

test("La app Android abre la página de reparto con permisos de segundo plano", () => {
  const c = JSON.parse(readFileSync("app-reparto/capacitor.config.json", "utf8"));
  assert.equal(c.appId, "es.servicioghost.reparto");
  assert.equal(c.server.url, "https://servicioghost.es/reparto/");
  const m = readFileSync("app-reparto/patch-manifest.mjs", "utf8");
  for (const p of ["ACCESS_BACKGROUND_LOCATION", "FOREGROUND_SERVICE_LOCATION", "POST_NOTIFICATIONS"]) assert.match(m, new RegExp(p));
  assert.doesNotMatch(m, /RECORD_AUDIO/, "sin micrófono");
});

test("En la app el repartidor pega el enlace de invitación", async (t) => {
  const server = await iniciarServidor(), browser = await chromium.launch();
  t.after(async () => { await browser.close(); await server.cerrar(); });
  const context = await browser.newContext({ viewport: { width: 360, height: 760 } });
  await context.addInitScript(capacitorFalso, false);
  const ops = [];
  await context.route("**/*", async (route) => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin === new URL(server.url).origin) return route.continue();
    if (!url.pathname.startsWith("/rest/v1/rpc/sg_")) return route.abort();
    const { op, token } = req.postDataJSON(); ops.push({ op, token });
    return route.fulfill({ json: { nombre: "Moto local", turno: false, avisos: false, pedido: null, ahora: new Date().toISOString(), vence: new Date(Date.now() + 6e5).toISOString() } });
  });
  const p = await context.newPage(); p.setDefaultTimeout(6000);
  await p.goto(server.url + "reparto/index.html");
  await p.locator("#enlace").fill("hola");
  await p.locator("[data-op=pegar]").click();
  await p.getByText(/Ese no es un enlace de invitación/).waitFor();
  await p.locator("#enlace").fill("Tu enlace: https://servicioghost.es/reparto/#alta=" + "b".repeat(64));
  await p.locator("[data-op=pegar]").click();
  await p.locator("[data-op=vincular]").click();
  await p.locator("[data-op=entrar]").waitFor();
  assert.equal(ops.find((o) => o.op === "vincular").token, "b".repeat(64));
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 360));
});
