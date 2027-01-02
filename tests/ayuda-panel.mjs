/* Abre el panel con datos de prueba, como administrador o como aliado. */
import { abrirTienda } from "./ayuda.mjs";

const copia = (x) => JSON.parse(JSON.stringify(x));
export const CARTA = [
  { sec: "Con licor", items: [{ id: "a", n: "Mango", d: "", p: 10000, agotado: false }, { id: "b", n: "Beso", d: "", p: 10000, agotado: false, oculto: true }] },
  { sec: "Limonadas", items: [{ id: "c", n: "Limonada", d: "", p: 12000, agotado: false,
    opciones: [{ nombre: "Sabor", opciones: [{ n: "Coco", foto: "assets/doble-capricho/limonada-coco.webp" }, { n: "Cereza", precio: 1000 }] }] }] },
];
const pedido = (id, estado) => ({ id, codigo: "GH-" + id, estado, total: 20000, creado_en: "2026-12-09T17:00:00Z",
  cliente: { nombre: "Prueba", telefono: "3001234567", domicilio: 3000 },
  items: [{ restaurante_id: "granizados-dbarrio", restaurante: "D'Barrio", plato: "Mango", plato_id: "a", cantidad: 2, precio_unit: 10000, subtotal: 20000 }] });

export async function abrirPanel(rol = "admin", almuerzo = null) {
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
  await t.pagina.goto(t.raiz + "admin.html");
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

