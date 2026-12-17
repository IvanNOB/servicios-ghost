/* Sabores ocultos: un producto con oculto: true sigue en la carta guardada,
   pero el cliente no lo ve ni lo encuentra en el buscador. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

const TAMANO = [{ nombre: "Tamaño", opciones: [{ n: "8 oz" }, { n: "12 oz", precio: 3000 }, { n: "16 oz", precio: 7000 }] }];
const sabor = (id, n, extra = {}) => ({ id, n, d: "", p: 10000, agotado: false, opciones: TAMANO, ...extra });
const FILA = {
  id: "granizados-dbarrio", nombre: "Granizados D’Barrio", cat: "Granizados", tiempo: "20-30 min", abierto: true,
  visible: true, promo: null, whatsapp: "573227395428", carta: [
    { sec: "Con licor", items: [sabor("gd-mango-tequila", "Mango Tequila"), sabor("gd-beso-negro", "Beso Negro", { oculto: true, agotado: true })] },
    { sec: "Sin licor", items: [sabor("gd-mora-azul", "Mora Azul", { oculto: true, agotado: true })] },
  ],
};

test("los sabores ocultos no se ven en la carta y las secciones vacías desaparecen", async () => {
  const t = await abrirTienda();
  const p = t.pagina;
  try {
    await p.route(/\/rest\/v1\/restaurantes/, (ruta) =>
      ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([FILA]) }));
    await p.goto(t.url + "#r=granizados-dbarrio");
    await p.getByText("Mango Tequila").first().waitFor();
    await p.waitForTimeout(800);
    const texto = await p.locator("#vistaCarta").innerText();
    assert.ok(!texto.includes("Beso Negro"), "Beso Negro está oculto");
    assert.ok(!texto.includes("Mora Azul"), "Mora Azul está oculto");
    assert.ok(!/Sin licor/i.test(texto), "la sección sin sabores visibles no aparece");
    // La lógica pura también se puede usar sola.
    const visibles = await p.evaluate((fila) => window.GhostNegocios.sinOcultos(fila).carta.flatMap((s) => s.items.map((i) => i.id)), FILA);
    assert.deepEqual(visibles, ["gd-mango-tequila"]);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
