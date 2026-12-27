/* TEMPORAL: capturas del pedido en celular para revisarlas. Se borra antes de unir la rama. */
import { test } from "node:test";
import { abrirTienda, agregarPlato } from "./ayuda.mjs";

const horarios = [{ desde: "08:00", hasta: "22:00", p: 3000 }];
function imprimir(nombre, png) {
  const b = png.toString("base64");
  console.log("CAPTURA-INICIO " + nombre);
  for (let i = 0; i < b.length; i += 3000) console.log("CAPTURA-PARTE " + b.slice(i, i + 3000));
  console.log("CAPTURA-FIN " + nombre);
}

test("capturas del pedido en celular", { skip: !process.env.GITHUB_ACTIONS }, async () => {
  const t = await abrirTienda(), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 760 });
    const ajustes = [{ clave: "domicilios", valor: { barrios: [], horarios } }, { clave: "populares", valor: [] }];
    await p.route(/\/rest\/v1\/ajustes/, (r) => r.fulfill({ json: /clave=eq/.test(r.request().url()) ? [] : ajustes }));
    await p.goto(t.url + "#r=chino-el-fenix");
    await agregarPlato(p, "Arroz chino");
    await p.waitForTimeout(400);
    imprimir("1-carta", await p.screenshot());
    await p.locator("#cartBar").click();
    await p.waitForTimeout(400);
    imprimir("2-pedido", await p.screenshot());
    await p.locator("#btnWhatsapp").click();
    await p.waitForTimeout(900);
    imprimir("3-completar", await p.screenshot());
    await p.fill("#fBarrio", "Centro");
    await p.fill("#fNombre", "Cliente de prueba");
    await p.fill("#fTelefono", "3001234567");
    await p.locator("#fTelefono").blur();
    await p.waitForTimeout(400);
    imprimir("4-listo", await p.screenshot());
  } finally { await t.cerrar(); }
});
