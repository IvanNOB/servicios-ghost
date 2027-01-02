/* Entrada a la central de despacho. Si el centro de operaciones (mapa.servicioghost.es) responde,
   la página lleva allá; si no, queda el acceso de respaldo que se prueba aquí: solo una cuenta de administrador recibe la llave
   y con ella se descifra y abre la central. Aquí todo es simulado: llave y central de prueba. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";
import { abrirTienda } from "./ayuda.mjs";

const LLAVE = randomBytes(32).toString("hex");
const CENTRAL = '<!doctype html><title>Central de prueba</title><h1 id="ok">Central abierta</h1>' +
  "<script>document.getElementById('ok').dataset.url = window.ghostCentral && window.ghostCentral.url;</script>";

function cifrado() {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", Buffer.from(LLAVE, "hex"), iv);
  return Buffer.concat([iv, c.update(CENTRAL, "utf8"), c.final(), c.getAuthTag()]);
}

// El mapa real nunca se toca: aquí responde (o no) uno simulado.
const PIXEL = Buffer.from("R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==", "base64");
async function simularMapa(p, disponible) {
  await p.context().route(/^https:\/\/mapa\.servicioghost\.es\//, (r) => {
    if (!disponible) return r.abort();
    return /disponible3012\.webp/.test(r.request().url())
      ? r.fulfill({ status: 200, contentType: "image/gif", body: PIXEL })
      : r.fulfill({ status: 200, contentType: "text/html", body: '<h1 id="operaciones">Centro de operaciones simulado</h1>' });
  });
}

async function preparar(t, { admin = true } = {}) {
  const p = t.pagina;
  await simularMapa(p, false);
  const ingresos = [];
  await p.context().route(/\.supabase\.co\/auth\/v1\/token/, (r) => {
    const cuerpo = r.request().postDataJSON() || {};
    ingresos.push(cuerpo.email);
    if (cuerpo.password !== "correcta") return r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "invalid_grant", error_description: "Invalid login credentials", msg: "Invalid login credentials" }) });
    const ahora = Math.floor(Date.now() / 1000);
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
      access_token: "token-prueba", token_type: "bearer", expires_in: 3600, expires_at: ahora + 3600, refresh_token: "r",
      user: { id: "00000000-0000-0000-0000-000000000001", aud: "authenticated", role: "authenticated", email: cuerpo.email } }) });
  });
  await p.context().route(/\.supabase\.co\/rest\/v1\/central_llave/, (r) => {
    const fila = admin ? [{ llave: LLAVE }] : [];
    const objeto = /vnd\.pgrst\.object/.test(r.request().headers().accept || "");
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(objeto ? (fila[0] || null) : fila) });
  });
  await p.context().route(/\/central\/central\.enc/, (r) => r.fulfill({ status: 200, contentType: "application/octet-stream", body: cifrado() }));
  await p.setViewportSize({ width: 360, height: 780 });
  return ingresos;
}

test("si el centro de operaciones responde, la central lleva allá", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await simularMapa(p, true);
    await p.goto(t.raiz + "central/");
    await p.locator("#operaciones").waitFor();
    assert.equal(p.url(), "https://mapa.servicioghost.es/#tienda");
  } finally { await t.cerrar(); }
});

test("sin el centro de operaciones, la central pide entrar, rechaza una clave mala y con la cuenta de administrador se abre", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await preparar(t);
    await p.goto(t.raiz + "central/");
    await p.locator("#centralForm").waitFor();
    await p.getByText("Centro de operaciones sin respuesta").waitFor();
    assert.equal(await p.getByRole("link", { name: "Reintentar" }).getAttribute("href"), "https://mapa.servicioghost.es/#tienda");
    const alturas = await p.evaluate(() => [...document.querySelectorAll("button:not([hidden]), input, .central-volver")].filter(e => e.offsetParent).map(e => e.getBoundingClientRect().height));
    assert.ok(alturas.every(h => h >= 44), "todo se toca en 44 px: " + alturas);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.fill("#centralCorreo", "admin@prueba.co");
    await p.fill("#centralClave", "mala");
    await p.click("#centralForm button");
    await p.locator(".central-estado--error").getByText("Correo o contraseña incorrectos.").waitFor();
    await p.fill("#centralClave", "correcta");
    await p.click("#centralForm button");
    await p.locator("#ok").waitFor();
    assert.equal(await p.locator("#ok").getAttribute("data-url"), await p.evaluate(() => SUPABASE_URL));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("una cuenta que no es de administrador no abre la central", async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await preparar(t, { admin: false });
    await p.goto(t.raiz + "central/");
    await p.fill("#centralCorreo", "aliado@prueba.co");
    await p.fill("#centralClave", "correcta");
    await p.click("#centralForm button");
    await p.locator(".central-estado--error").getByText(/no es de administrador/).waitFor();
    assert.equal(await p.locator("#ok").count(), 0);
    assert.ok(await p.locator("#centralSalir").isVisible());
  } finally { await t.cerrar(); }
});
