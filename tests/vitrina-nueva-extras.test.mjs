// vitrina.html: lo que Ivan eligió traer de la página actual (adiciones, empaques,
// tarjeta por unidad, menú del día, barrio, transferencia y calificar el pedido).
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, registrarOk } from "./ayuda.mjs";

const LOCAL = {
  id: "prueba", nombre: "Local de Prueba", cat: "Comida rápida", tiempo: "30-45 min", abierto: true, visible: true, orden: 0,
  logo: "", transferencia: "Nequi 300 111 2233",
  promo: { empaques: { activo: true, ids: ["pr-caja"] } },
  carta: [
    { sec: "Hamburguesas", adiciones: [{ n: "Queso extra", precio: 2000 }], items: [
      { id: "pr-h1", n: "Hamburguesa", d: "Carne y queso", p: 15000, ded: { max: 40 }, opciones: [{ nombre: "Pan", opciones: [{ n: "Pan" }, { n: "Plátano" }] }] },
    ] },
    { sec: "Otros", items: [{ id: "pr-caja", n: "Caja", p: 1000 }] },
  ],
  almuerzo: { activo: true, fecha: "", titulo: "Almuerzo del día", precio: 12000, grupos: [{ nombre: "Principio", opciones: [{ n: "Fríjoles" }, { n: "Lentejas" }] }] },
};
const AJUSTES = [{ clave: "domicilios", valor: { barrios: [{ n: "Centro", p: 3000 }], horarios: [{ p: 3000, desde: "08:00", hasta: "20:59" }] } }];

async function abrir(t, hash = "") {
  const p = t.pagina;
  await p.setViewportSize({ width: 360, height: 780 });
  await p.route(/\/rest\/v1\/restaurantes/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([LOCAL]) }));
  await p.route(/\/rest\/v1\/ajustes/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(AJUSTES) }));
  await p.goto(t.url + "vitrina.html" + hash);
  await p.locator('nav [data-a="home"]').waitFor();
  return p;
}

test("Vitrina nueva: adiciones, empaque, tarjeta por unidad, barrio y transferencia llegan bien a la base y a WhatsApp", async () => {
  let estado = "recibido";
  const t = await abrirTienda({ supabase: {
    ghost_registrar_pedido: registrarOk,
    estado_pedido: (r, c) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ codigo: c.p_codigo, estado }]) }),
    calificar_pedido: (r) => r.fulfill({ status: 200, contentType: "application/json", body: "true" }),
  } });
  try {
    const p = await abrir(t, "#r=prueba");
    await p.locator('.pick [data-a^="item:"]', { hasText: "Hamburguesa" }).first().click();
    await p.locator("[data-adic]").check();
    await p.locator("[data-pack]").selectOption("pr-caja");
    await p.locator('[data-a="plus:new"]').click();
    assert.equal(await p.locator("[data-ded]").count(), 2, "un mensaje por unidad");
    await p.locator('[data-ded="0"]').fill("Feliz día");
    assert.equal(await p.locator("#price").innerText(), "$36.000");
    await p.locator('[data-a="add"]').click();
    await p.locator('[data-a="checkout"]').click();
    await p.locator("input[name=me]").fill("Cliente de prueba");
    await p.locator("input[name=address]").fill("Calle 1 # 2-3");
    await p.locator("select[name=barrio]").selectOption("Centro");
    await p.locator("input[name=phone]").fill("3001234567");
    await p.locator("select[name=pay]").selectOption("Transferencia");
    await p.locator("form .cta").click();
    await p.locator('[data-a="confirm"]').click();
    await p.waitForURL(/wa\.me/);
    const rpc = t.registro.rpc.find((r) => r.nombre === "ghost_registrar_pedido");
    const l = rpc.cuerpo.p_items[0];
    assert.equal(l.plato_id, "pr-h1--pan-mas-queso-extra");
    assert.equal(l.plato, "Hamburguesa (Pan) + Queso extra + Empaque: Caja");
    assert.equal(l.precio_unit, 18000);
    assert.deepEqual(l.empaque, { id: "pr-caja", nombre: "Caja", precio_unit: 1000, cantidad: 2 });
    assert.deepEqual(l.tarjeta.map((x) => x.msg), ["Feliz día"]);
    assert.equal(rpc.cuerpo.p_total, 36000);
    assert.equal(rpc.cuerpo.p_cliente.barrio, "Centro");
    const wa = decodeURIComponent(t.registro.whatsapp.at(-1));
    assert.ok(wa.includes("DATOS PARA TRANSFERENCIA") && wa.includes("pay.nequi.com/co/pagar/3001112233"), "datos de transferencia");
    assert.ok(wa.includes("“Feliz día”") && wa.includes("Empaque: Caja ×2"));
    // Entregado: se puede calificar.
    estado = "entregado";
    await p.goBack();
    await p.locator('nav [data-a="orders"]').click();
    await p.locator('[data-a="view:0"]').click();
    await p.locator('[data-a="rate:5"]').click();
    await p.getByText("Gracias por calificar tu pedido.").waitFor();
    assert.ok(t.registro.rpc.some((r) => r.nombre === "calificar_pedido" && r.cuerpo.p_estrellas === 5));
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("Vitrina nueva: el almuerzo del día del panel se arma y se guarda con sus elecciones", async () => {
  const t = await abrirTienda({ supabase: { ghost_registrar_pedido: registrarOk } });
  try {
    const p = await abrir(t);
    await p.locator('[data-a="lunch"]').click();
    await p.locator(".menuDay").first().waitFor();
    await p.locator('.menuDay [data-a^="menuAdd:"]').click();
    await p.getByText("Falta escoger").waitFor({ state: "detached" }).catch(() => {});
    await p.locator('[data-menu-op][value="Lentejas"]').check();
    await p.locator('.menuDay [data-a^="menuAdd:"]').click();
    await p.locator('[data-a="checkout"]').click();
    await p.locator('[data-a="pickup"]').click();
    await p.locator("input[name=me]").fill("Cliente de prueba");
    await p.locator("input[name=phone]").fill("3001234567");
    await p.locator("form .cta").click();
    await p.locator('[data-a="confirm"]').click();
    await p.waitForURL(/wa\.me/);
    const l = t.registro.rpc.find((r) => r.nombre === "ghost_registrar_pedido").cuerpo.p_items[0];
    assert.match(l.plato_id, /^almuerzo-[a-z0-9]+$/);
    assert.equal(l.plato, "Almuerzo del día (Lentejas)");
    assert.equal(l.precio_unit, 12000);
    assert.deepEqual(l.menu_selecciones, [{ indice: 0, grupo: "Principio", valores: ["Lentejas"] }]);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});
