// Temporal: capturas de Locales y Estados de index.html con datos reales (se borra antes de unir).
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { iniciarServidor } from "../tests/servidor.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
mkdirSync("capturas", { recursive: true });
const s = await iniciarServidor(), b = await chromium.launch();
for (const ancho of [360, 390]) {
  const c = await b.newContext({ serviceWorkers: "block", viewport: { width: ancho, height: 800 }, isMobile: true, hasTouch: true, locale: "es-CO", timezoneId: "America/Bogota" });
  await c.route(/\.supabase\.co\/(functions\/v1\/|rest\/v1\/rpc\/(?!ghost_chat_disponible|estado_pedido))/, (r) => r.fulfill({ status: 204, body: "" }));
  const p = await c.newPage();
  await p.clock.setFixedTime(new Date("2027-01-02T05:51:00-05:00"));
  await p.goto(s.url);
  await p.locator("nav button").first().waitFor({ timeout: 30000 });
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.locator(".statusRail").scrollIntoViewIfNeeded();
  await p.waitForTimeout(800);
  await p.screenshot({ path: `capturas/inicio-estados-${ancho}.png` });
  await p.locator(".statusRail button").first().click();
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `capturas/estado-${ancho}.png` });
  await p.locator('[data-a="back"]').last().click();
  await p.locator('nav [data-a="all"]').click();
  await p.waitForLoadState("networkidle").catch(() => {});
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `capturas/locales-${ancho}.png` });
  await c.close();
}
await b.close(); await s.cerrar();
