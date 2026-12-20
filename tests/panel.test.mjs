/* Panel: guardar sin perder datos ni pisar a otros, avisos livianos y ventas. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";
import "../js/cambios.js";

const { combinarCarta } = globalThis.GhostCambios;
const copia = (x) => JSON.parse(JSON.stringify(x));
const CARTA = [
  { sec: "Con licor", items: [{ id: "a", n: "Mango", d: "", p: 10000, agotado: false }, { id: "b", n: "Beso", d: "", p: 10000, agotado: false, oculto: true }] },
  { sec: "Limonadas", items: [{ id: "c", n: "Limonada", d: "", p: 12000, agotado: false,
    opciones: [{ nombre: "Sabor", opciones: [{ n: "Coco", foto: "assets/doble-capricho/limonada-coco.webp" }, { n: "Cereza", precio: 1000 }] }] }] },
];

test("juntar cartas: cada uno conserva lo que cambió y solo choca lo mismo", () => {
  const mia = copia(CARTA), otra = copia(CARTA);
  mia[0].items[0].p = 11000; otra[0].items[0].agotado = true; otra[1].items[0].p = 13000;
  let r = combinarCarta(CARTA, mia, otra);
  assert.deepEqual(r.choques, []);
  assert.deepEqual([r.carta[0].items[0].p, r.carta[0].items[0].agotado, r.carta[1].items[0].p], [11000, true, 13000]);
  otra[0].items[0].p = 9000;
  assert.deepEqual(combinarCarta(CARTA, mia, otra).choques, ["Mango"]);
  // Yo agrego un plato y el otro cambia un precio: se conservan los dos.
  const conNuevo = copia(CARTA), precio = copia(CARTA);
  conNuevo[0].items.push({ id: "n", n: "Nuevo", p: 5000 }); precio[0].items[0].p = 8000;
  r = combinarCarta(CARTA, conNuevo, precio);
  assert.deepEqual([r.choques.length, r.carta[0].items.length, r.carta[0].items[0].p], [0, 3, 8000]);
  // Quitar un plato que el otro acaba de cambiar se pregunta.
  const sinMango = copia(CARTA); sinMango[0].items.shift();
  assert.deepEqual(combinarCarta(CARTA, sinMango, precio).choques, ["Mango"]);
});

const pedido = (id, estado) => ({ id, codigo: "GH-" + id, estado, total: 20000, creado_en: "2026-12-09T17:00:00Z",
  cliente: { nombre: "Prueba", telefono: "3001234567", domicilio: 3000 },
  items: [{ restaurante_id: "granizados-dbarrio", restaurante: "D'Barrio", plato: "Mango", plato_id: "a", cantidad: 2, precio_unit: 10000, subtotal: 20000 }] });

async function abrirPanel(rol = "admin", almuerzo = null) {
  const t = await abrirTienda(), usuario = { id: "u1", aud: "authenticated", role: "authenticated", email: "a@b.co" };
  const perfil = { rol, user_id: "u1", restaurante_id: rol === "aliado" ? "granizados-dbarrio" : null };
  const nube = { id: "granizados-dbarrio", nombre: "D'Barrio", cat: "Granizados", tiempo: "30 min", abierto: true, visible: true, color: "#111111", descripcion: "",
    logo: "", logo_ajuste: "foto", promo: null, whatsapp: "573001112233", transferencia: null, almuerzo, desayuno: null, horario: null, orden: 1, carta: copia(CARTA) };
  const pedidos = [pedido("AAAAA1", "recibido"), pedido("AAAAA2", "entregado"), pedido("AAAAA3", "cancelado")];
  Object.assign(t, { nube, cambios: [], sondeos: [], listas: 0, dialogos: [], aceptar: true });
  await t.pagina.route(/\.supabase\.co\//, async (ruta) => {
    const q = ruta.request(), u = decodeURIComponent(q.url());
    const json = (b) => ruta.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, body: JSON.stringify(b) });
    if (q.method() === "OPTIONS") return json({});
    if (/auth\/v1\/token/.test(u)) return json({ access_token: "a.b.c", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, user: usuario });
    if (/auth\/v1/.test(u)) return json(usuario);
    if (/rpc\/mi_perfil|\/perfiles/.test(u)) return json(/rpc/.test(u) || /object/.test(q.headers().accept || "") ? perfil : [perfil]);
    if (/\/pedidos/.test(u)) {
      if (q.method() === "PATCH") { const p = pedidos.find((x) => u.includes(x.id)); Object.assign(p, q.postDataJSON()); return json([p]); }
      if (/estado=eq\.recibido/.test(u)) { t.sondeos.push(u); return json(pedidos.filter((p) => p.estado === "recibido")); }
      t.listas++;
      return json(pedidos);
    }
    if (/\/restaurantes/.test(u)) {
      if (q.method() !== "GET") { t.cambios.push({ metodo: q.method(), cuerpo: q.postDataJSON() }); Object.assign(nube, q.postDataJSON()); }
      return json([nube]);
    }
    return json([]);
  });
  t.pagina.on("dialog", (d) => { t.dialogos.push(d.message()); return t.aceptar ? d.accept() : d.dismiss(); });
  await t.pagina.goto(t.url + "admin.html");
  await t.pagina.locator("#loginEmail").fill("a@b.co");
  await t.pagina.locator("#loginForm input[type=password]").fill("clave-de-prueba");
  await t.pagina.locator("#btnEntrar").click();
  await t.pagina.locator("#vistaPanel").waitFor({ state: "visible" });
  t.ir = (tab) => t.pagina.evaluate((x) => document.querySelector('.panel-nav [data-tab="' + x + '"]').click(), tab);
  t.editar = async () => {
    await t.ir("vitrina");
    await t.pagina.locator("#tabRestaurantes button", { hasText: "Editar" }).first().click();
    await t.pagina.locator("#btnGuardar").waitFor({ state: "attached" });
  };
  t.poner = (sel, v) => t.pagina.evaluate(([s, x]) => { document.querySelector(s).value = x; }, [sel, v]);
  t.guardar = () => t.pagina.evaluate(() => document.querySelector("#btnGuardar").click());
  t.cerrado = () => t.pagina.waitForFunction(() => document.querySelector("#editorSheet").hidden);
  return t;
}

test("editar un precio conserva los platos ocultos y las fotos de las opciones", async () => {
  const t = await abrirPanel();
  try {
    await t.editar();
    await t.poner('[data-plato-p="0-0"]', "11000");
    await t.poner('[data-plato-p="1-0"]', "12500");
    await t.guardar(); await t.cerrado();
    assert.deepEqual(Object.keys(t.cambios[0].cuerpo), ["carta"], "solo se envía lo que cambió");
    const [licor, limonadas] = t.cambios[0].cuerpo.carta;
    assert.equal(licor.items[0].p, 11000);
    assert.equal(licor.items[1].oculto, true, "el sabor sigue oculto");
    const grupo = limonadas.items[0].opciones[0];
    assert.equal(grupo.opciones[0].foto, "assets/doble-capricho/limonada-coco.webp");
    assert.equal(grupo.opciones[1].precio, 1000);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("guardar no pisa lo que otra persona cambió; si es lo mismo, pregunta", async () => {
  const t = await abrirPanel();
  try {
    await t.editar();
    t.nube.carta[1].items[0].p = 15000; t.nube.horario = { lun: { abre: "10:00", cierra: "20:00" } };
    await t.poner('[data-plato-p="0-0"]', "11000");
    await t.guardar(); await t.cerrado();
    assert.deepEqual([t.nube.carta[0].items[0].p, t.nube.carta[1].items[0].p, t.nube.horario.lun.abre], [11000, 15000, "10:00"]);
    assert.equal(t.dialogos.length, 0);

    await t.editar();
    t.nube.carta[0].items[0].p = 9000;
    await t.poner('[data-plato-p="0-0"]', "12000");
    t.aceptar = false;
    await t.guardar();
    await t.pagina.waitForFunction(() => !document.querySelector("#btnGuardar").disabled);
    assert.match(t.dialogos.at(-1), /Otra persona acaba de cambiar Mango/);
    assert.equal(t.nube.carta[0].items[0].p, 9000, "al cancelar no se guarda");
    t.aceptar = true;
    await t.guardar(); await t.cerrado();
    assert.equal(t.nube.carta[0].items[0].p, 12000);
  } finally { await t.cerrar(); }
});

test("el aviso de pedidos pide solo la última semana y pocos datos", async () => {
  const t = await abrirPanel();
  try {
    // El aviso consulta por detrás: se le da tiempo antes de revisar.
    for (let i = 0; i < 50 && !t.sondeos.length; i++) await t.pagina.waitForTimeout(100);
    assert.ok(t.sondeos.length >= 1);
    assert.match(t.sondeos[0], /creado_en=gte\.2026-12-03/);
    assert.match(t.sondeos[0], /select=id,codigo,total,creado_en,nombre:cliente->>nombre/);
  } finally { await t.cerrar(); }
});

test("ventas muestra todo lo pedido y aparte lo confirmado; entregar es un toque", async () => {
  const t = await abrirPanel();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await t.ir("ventas");
    const kpi = (n) => t.pagina.locator("#tabVentas .kpi", { hasText: n }).locator(".kpi__val");
    await kpi("Valor de los pedidos").waitFor();
    assert.match(await kpi("Valor de los pedidos").innerText(), /40\.000/);
    assert.match(await kpi("Entregas confirmadas").innerText(), /^1 · \$\s?20\.000/);

    await t.ir("pedidos");
    const ficha = t.pagina.locator('.ped-tarjeta[data-ped="AAAAA1"]');
    await ficha.getByRole("button", { name: "Detalle" }).click();
    const ancho = await t.pagina.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(ancho[0] <= ancho[1], "el pedido abierto cabe en el celular: " + ancho);
    const antes = t.listas;
    await ficha.getByRole("button", { name: "Entregado", exact: true }).click();
    await ficha.waitFor({ state: "detached" });
    assert.equal(t.listas, antes, "no vuelve a bajar todos los pedidos");
  } finally { await t.cerrar(); }
});

test("al aliado no se le dice que llame al negocio", async () => {
  const t = await abrirPanel("aliado");
  try {
    await t.pagina.clock.setFixedTime(new Date("2026-12-09T12:40:00-05:00"));
    await t.ir("pedidos");
    await t.pagina.locator(".op-alerta").first().waitFor();
    const aviso = t.pagina.locator(".op-alerta").first();
    assert.match(await aviso.innerText(), /sin responder/);
    assert.doesNotMatch(await t.pagina.locator("#listaPedidos").innerText(), /llama al negocio|Escribirle/);
  } finally { await t.cerrar(); }
});

test("un pedido se atiende desde la lista, se puede deshacer y se encuentra buscando", async () => {
  const t = await abrirPanel();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await t.ir("pedidos");
    const ficha = t.pagina.locator('.ped-tarjeta[data-ped="AAAAA1"]');
    await ficha.getByRole("button", { name: "Aceptar" }).click();
    await t.pagina.locator('.ped-tarjeta.estado-preparando[data-ped="AAAAA1"]').waitFor();
    await t.pagina.getByRole("button", { name: "Deshacer" }).click();
    await t.pagina.locator('.ped-tarjeta.estado-recibido[data-ped="AAAAA1"]').waitFor();
    for (const b of await ficha.locator(".ped-tarjeta__pie :is(button, a)").all())
      assert.ok(Math.round((await b.boundingBox()).height) >= 44, "botón de 44 px o más");
    await t.pagina.locator("#pedBuscar").fill("zzz no existe");
    await ficha.waitFor({ state: "detached" });
    await t.pagina.locator("#pedBuscar").fill("AAAAA1");
    await ficha.waitFor();
  } finally { await t.cerrar(); }
});

test("el panel no usa emojis ni símbolos de relleno", async () => {
  for (const rol of ["admin", "aliado"]) {
    const t = await abrirPanel(rol);
    try {
      for (const tab of ["pedidos", rol === "admin" ? "ajustes" : "restaurantes", "almuerzos"]) {
        await t.ir(tab);
        assert.doesNotMatch(await t.pagina.locator("body").innerText(), /\p{Emoji_Presentation}|[↗▤▦⌂☰]/u, rol + ": " + tab);
      }
    } finally { await t.cerrar(); }
  }
});

test("el pedido abierto usa todo el ancho y separa productos, entrega y cliente", async () => {
  const t = await abrirPanel();
  try {
    await t.pagina.setViewportSize({ width: 1280, height: 800 });
    await t.ir("pedidos");
    const ficha = t.pagina.locator('.ped-tarjeta[data-ped="AAAAA1"]');
    await ficha.getByRole("button", { name: "Detalle" }).click();
    const [f, l] = [await ficha.boundingBox(), await t.pagina.locator("#listaPedidos").boundingBox()];
    assert.ok(Math.abs(f.width - l.width) < 2, "ocupa todo el ancho de la lista");
    const cajas = await Promise.all((await ficha.locator(".ped-bloque").all()).map((b) => b.boundingBox()));
    assert.ok(cajas.length >= 2 && cajas.every((c) => Math.abs(c.y - cajas[0].y) < 2), "los bloques van en la misma fila");
  } finally { await t.cerrar(); }
});

test("el menú Más del administrador muestra las secciones una debajo de otra", async () => {
  const t = await abrirPanel();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await t.pagina.locator("[data-ga-menu]").click();
    const cajas = await t.pagina.evaluate(() => [...document.querySelectorAll(".ga-nav-group")].map((g) => {
      const c = g.getBoundingClientRect(); return [Math.round(c.left), Math.round(c.top), Math.round(c.bottom), Math.round(c.width)];
    }));
    assert.ok(cajas.length >= 5 && cajas.every((c) => c[0] === cajas[0][0] && c[3] > 180), "una sola columna: " + JSON.stringify(cajas));
    for (let i = 1; i < cajas.length; i++) assert.ok(cajas[i][1] >= cajas[i - 1][2], "sin encimarse");
    await t.pagina.mouse.click(340, 300);
    assert.equal(await t.pagina.evaluate(() => document.body.classList.contains("ga-menu-open")), false, "tocar afuera lo cierra");
  } finally { await t.cerrar(); }
});

test("el aliado tiene su menú fijo abajo y llega a Empaques desde Mi negocio", async () => {
  const t = await abrirPanel("aliado");
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    const tabs = t.pagina.locator(".panel-nav .tab:visible");
    assert.deepEqual((await tabs.allInnerTexts()).map((x) => x.replace(/\s*\d+\s*/g, "").trim()), ["Pedidos", "Mi negocio", "Menú del día"]);
    for (const b of await tabs.all()) { const c = await b.boundingBox(); assert.ok(c.y > 700 && c.y + c.height <= 800 && c.width > 90); }
    await t.ir("restaurantes");
    await t.pagina.locator('.tile[data-tab-ir="empaques"]').click();
    await t.pagina.locator("#tabEmpaques").waitFor();
  } finally { await t.cerrar(); }
});

test("desde el resumen se abre el pedido exacto", async () => {
  const t = await abrirPanel();
  try {
    await t.pagina.setViewportSize({ width: 1280, height: 800 });
    await t.ir("resumen");
    const ojo = t.pagina.locator("[data-ped-abrir]").first();
    await ojo.waitFor();
    const codigo = await ojo.getAttribute("data-ped-abrir");
    await ojo.click();
    await t.pagina.locator("#tabPedidos .ped-tarjeta").first().waitFor();
    const textos = await t.pagina.locator("#tabPedidos .ped-tarjeta__estado").allInnerTexts();
    assert.ok(textos.length >= 1 && textos.every((x) => x.includes(codigo)), codigo + ": " + textos);
  } finally { await t.cerrar(); }
});

test("las tarjetas de una misma fila quedan parejas, con los botones a la misma altura", async () => {
  const t = await abrirPanel();
  try {
    await t.pagina.setViewportSize({ width: 1440, height: 900 });
    await t.ir("pedidos");
    await t.pagina.locator(".ped-tarjeta").first().waitFor();
    const filas = await t.pagina.evaluate(() => {
      const g = {};
      document.querySelectorAll(".ped-tarjeta").forEach((c) => {
        const a = c.getBoundingClientRect(), pie = c.querySelector(".ped-tarjeta__pie").getBoundingClientRect();
        const anchos = [...c.querySelectorAll(".ped-pasos button")].map((b) => b.getBoundingClientRect().width);
        (g[Math.round(a.top)] ||= []).push([Math.round(a.height), Math.round(pie.bottom), Math.round(Math.max(0, ...anchos) - Math.min(...anchos, Infinity))]);
      });
      return Object.values(g);
    });
    // Cada pedido va debajo de su propio día, nunca de otro.
    const orden = await t.pagina.evaluate(() => {
      let y = 0, x = 0;
      return [...document.querySelectorAll("#listaPedidos > *")].every((e) => {
        const c = e.getBoundingClientRect(), bien = c.top > y || (c.top === y && c.left > x); y = c.top; x = c.left; return bien;
      });
    });
    assert.ok(orden, "los pedidos siguen el orden de los días");
    for (const f of filas) for (const c of f) {
      assert.ok(Math.abs(c[0] - f[0][0]) <= 1 && Math.abs(c[1] - f[0][1]) <= 1, "misma altura: " + JSON.stringify(f));
      assert.ok(!(c[2] > 1), "Aceptar y Entregado del mismo ancho");
    }
  } finally { await t.cerrar(); }
});

const MENU_VIEJO = { activo: false, titulo: "Almuerzo del día", desc: "", foto: "", fecha: "2026-12-08", precio: 12000, grupos: [
  { nombre: "Opción", tipo: "unico", opciones: [{ n: "Completo (con sopa)", precio: 12000 }, { n: "Sin sopa", precio: 10000 }] },
  { nombre: "Sopa", tipo: "unico", opciones: [{ n: "Sancocho" }, { n: "Mazamorra" }] },
  { nombre: "Plato fuerte", tipo: "unico", opciones: [{ n: "Res" }, { n: "Cerdo" }] }] };

test("el local publica su corrientazo tocando, sin escribir códigos", async () => {
  const t = await abrirPanel("aliado", copia(MENU_VIEJO)), p = t.pagina;
  try {
    await p.setViewportSize({ width: 360, height: 780 });
    await t.ir("almuerzos");
    await p.locator("[data-alm-publicar]").click();
    assert.deepEqual([await p.inputValue("#pubPrecio"), await p.inputValue("#pubPrecioSinSopa")], ["12000", "10000"]);
    await p.getByRole("button", { name: "Mazamorra", exact: true }).click();
    await p.getByLabel("Agregar a Plato fuerte").fill("Pollo, Costilla 15000");
    assert.ok(await p.evaluate(() => document.querySelector("#almSheetBody").scrollWidth <= 360));
    await p.locator("#btnPublicarAlm").click();   // lo escrito sin tocar "Agregar" también entra
    await p.waitForFunction(() => document.querySelector("#almSheet").hidden);
    const a = t.cambios.at(-1).cuerpo.almuerzo;
    assert.deepEqual([a.activo, a.fecha, a.precio], [true, "2026-12-09", 12000]);
    assert.deepEqual(a.grupos.map((g) => g.nombre), ["Opción", "Sopa", "Plato fuerte"]);
    assert.deepEqual(a.grupos[1].mostrarSi, { grupo: "Opción", valor: "Completo (con sopa)" });
    assert.equal(a.grupos[1].opciones[1].agotado, true, "lo que hoy no hay queda guardado para otro día");
    assert.deepEqual(a.grupos[2].opciones.map((o) => [o.n, o.precio || 0]), [["Res", 0], ["Cerdo", 0], ["Pollo", 0], ["Costilla", 15000]]);
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("repetir el último corrientazo lo publica hoy con un toque", async () => {
  const t = await abrirPanel("aliado", copia(MENU_VIEJO)), p = t.pagina;
  try {
    await t.ir("almuerzos");
    await p.locator("[data-alm-repetir]").click();
    await p.locator("#listaAlmuerzos .estado-badge--entregado").waitFor();
    const a = t.cambios.at(-1).cuerpo.almuerzo;
    assert.deepEqual([a.activo, a.fecha, a.grupos.length], [true, "2026-12-09", 3]);
    assert.equal(a.grupos[1].mostrarSi.valor, "Completo (con sopa)");
  } finally { await t.cerrar(); }
});
