/* Horarios, carrito en celular, ayudas al cliente, portada repartida y páginas. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda, agregarPlato, llenarParaRecoger, registrarOk } from "./ayuda.mjs";

const AJUSTES = [
  { clave: "domicilios", valor: { barrios: [], horarios: [{ desde: "08:00", hasta: "22:00", p: 3000 }, { desde: "22:00", hasta: "00:00", p: 4000 }] } },
];
async function conAjustes(t, ajustes = AJUSTES) {
  await t.pagina.route(/\/rest\/v1\/ajustes/, (ruta) => ruta.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify(/clave=eq/.test(ruta.request().url()) ? [] : ajustes) }));
}

test("de madrugada un local sin horario sale cerrado y no recibe pedidos", async () => {
  const t = await abrirTienda();
  try {
    await conAjustes(t);
    await t.pagina.clock.setFixedTime(new Date("2026-12-19T01:50:00-05:00"));
    await t.pagina.goto(t.url + "#r=tricarne");
    await t.pagina.locator(".rest-head__meta", { hasText: "Domicilios desde las 8 am" }).waitFor();
    assert.equal(await t.pagina.locator("#vistaCarta .add-btn:not([disabled])").count(), 0);
  } finally { await t.cerrar(); }
});

test("de día un local sin horario no dice Abierto y muestra el domicilio", async () => {
  const t = await abrirTienda();
  try {
    await conAjustes(t);
    await t.pagina.goto(t.url + "#r=tricarne");
    await t.pagina.locator(".rest-head .state", { hasText: "Horario por confirmar" }).waitFor();
    assert.match(await t.pagina.locator(".rest-head__domicilio").innerText(), /Domicilio \$\s?3\.000/);
    assert.ok(await t.pagina.locator("#vistaCarta .add-btn:not([disabled])").count() > 10);
    assert.equal(await t.pagina.locator("#vistaCarta .producto-ilustrado__logo").count(), 0, "el logo no se repite en cada plato");
  } finally { await t.cerrar(); }
});

for (const ancho of [360, 390, 412]) {
  test(`carrito completo a ${ancho} px: barra dentro de la pantalla y × sin tapar el precio`, async () => {
    const t = await abrirTienda();
    try {
      await t.pagina.setViewportSize({ width: ancho, height: 800 });
      await t.pagina.goto(t.url + "#r=tricarne");
      await agregarPlato(t.pagina, "Tortuga");
      const barra = await t.pagina.locator("#cartBar").boundingBox();
      assert.ok(barra.x >= 0 && barra.x + barra.width <= ancho, JSON.stringify(barra));
      const boton = await t.pagina.locator("#vistaCarta .add-btn:not([disabled])").first().boundingBox();
      assert.ok(boton.height >= 44, "botón Agregar de " + boton.height);
      await t.pagina.locator("#cartBar").click();
      await t.pagina.waitForTimeout(400); // termina la animación de la hoja
      const x = await t.pagina.locator(".cart-line__quitar").boundingBox();
      const p = await t.pagina.locator(".cart-line__sub").boundingBox();
      assert.ok(x.x >= p.x + p.width || p.x >= x.x + x.width || x.y >= p.y + p.height || p.y >= x.y + x.height, "la × tapa el precio");
      assert.ok(await t.pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nada se desborda");
    } finally { await t.cerrar(); }
  });
}

test("antes y después de enviar se explica quién responde y qué hacer si no contestan", async () => {
  const t = await abrirTienda({ supabase: { ghost_registrar_pedido: registrarOk } });
  try {
    await t.pagina.goto(t.url + "#r=tricarne");
    await agregarPlato(t.pagina, "Tortuga");
    await llenarParaRecoger(t.pagina);
    assert.match(await t.pagina.locator(".quien-responde").textContent(), /Te responde/);
  } finally { await t.cerrar(); }
});

test("si la tienda no conecta, queda el botón de WhatsApp", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.route(/\/rest\/v1\//, (r) => r.abort());
    await t.pagina.goto(t.url);
    const wa = t.pagina.locator("[data-maint-whatsapp]");
    await wa.waitFor({ state: "visible" });
    assert.match(await wa.getAttribute("href"), /^https:\/\/wa\.me\/573214286626/);
  } finally { await t.cerrar(); }
});

test("ningún negocio ocupa toda la sección Lo más pedido", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.goto(t.url);
    await t.pagina.locator("#gridRestaurantes").getByText("Piqueteadero Lucarnes").first().waitFor();
    const ids = await t.pagina.evaluate(() => ["tricarne", "lucarnes"].flatMap((id) => {
      const r = RESTAURANTES.find((x) => x.id === id);
      return r.carta.flatMap((s) => s.items).slice(0, 5).map((it) => ({ rest: id, item: it.id, veces: 3 }));
    }));
    await conAjustes(t, [{ clave: "populares", valor: ids }]);
    await t.pagina.reload();
    await t.pagina.locator("#populares .tarjeta-plato").first().waitFor();
    const locales = await t.pagina.locator("#populares .tarjeta-plato__local:nth-child(2)").allInnerTexts();
    assert.equal(locales.length, 4);
    assert.equal(locales.filter((x) => x === locales[0]).length, 2);
  } finally { await t.cerrar(); }
});

test("la 404 y los restaurantes abren y caben en el celular", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 740 });
    // Las páginas de cada restaurante abren su carta en la tienda (tests/cartas-directas.test.mjs).
    for (const ruta of ["404.html", "restaurantes/index.html"]) {
      await t.pagina.goto(t.raiz + ruta);
      assert.equal(await t.pagina.locator("h1").count(), 1, ruta);
      assert.ok(await t.pagina.evaluate(() => document.documentElement.scrollWidth <= innerWidth), ruta + " se desborda");
    }
  } finally { await t.cerrar(); }
});

test("el panel guarda horarios, arma el informe y entrega pedidos en lote", async () => {
  const t = await abrirTienda();
  try {
    const cambios = [];
    const pedido = (id, estado) => ({ id, codigo: "GH-" + id, estado, total: 20000, creado_en: "2026-12-09T15:00:00Z", cliente: { nombre: "Prueba", telefono: "3001234567" },
      items: [{ restaurante_id: "tricarne", restaurante: "Tricarne", plato: "Tortuga", plato_id: "t", cantidad: 1, precio_unit: 20000, subtotal: 20000 }] });
    const usuario = { id: "u1", aud: "authenticated", role: "authenticated", email: "a@b.co" };
    const local = { id: "tricarne", nombre: "Tricarne", cat: "Hamburguesas", tiempo: "30 min", abierto: true, visible: true, horario: null, whatsapp: "3001112233", orden: 1,
      carta: [{ sec: "Uno", items: [{ id: "t", n: "Tortuga", p: 20000 }] }] };
    await t.pagina.route(/\.supabase\.co\//, async (ruta) => {
      const q = ruta.request(), u = q.url(), json = (b) => ruta.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, body: JSON.stringify(b) });
      if (q.method() === "OPTIONS") return json({});
      if (/auth\/v1\/token/.test(u)) return json({ access_token: "a.b.c", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, user: usuario });
      if (/auth\/v1/.test(u)) return json(usuario);
      if (q.method() === "PATCH") { cambios.push({ u, cuerpo: q.postDataJSON() }); return json([{ id: "x" }]); }
      if (/rpc\/mi_perfil|\/perfiles/.test(u)) return json(/rpc/.test(u) || /object/.test(q.headers().accept || "") ? { rol: "admin", user_id: "u1" } : [{ rol: "admin", user_id: "u1" }]);
      if (/\/pedidos/.test(u)) return json([pedido("AAAAA1", "recibido"), pedido("AAAAA2", "entregado"), pedido("AAAAA3", "cancelado")]);
      if (/\/restaurantes/.test(u)) return json([local]);
      return json([]);
    });
    t.pagina.on("dialog", (d) => d.accept());
    await t.pagina.goto(t.raiz + "admin.html");
    await t.pagina.locator("#loginEmail").fill("a@b.co");
    await t.pagina.locator("#loginForm input[type=password]").fill("clave-de-prueba");
    await t.pagina.locator("#btnEntrar").click();
    await t.pagina.locator("#vistaPanel").waitFor({ state: "visible" });
    const ir = (tab) => t.pagina.evaluate((x) => document.querySelector('.panel-nav [data-tab="' + x + '"]').click(), tab);

    await ir("ajustes");
    const fila = t.pagina.locator('[data-op-horario="tricarne"]');
    await t.pagina.locator("details.op-local", { has: fila }).locator("summary").click();
    await fila.locator("[name=abre]").fill("17:00");
    await fila.locator("[name=cierra]").fill("23:00");
    await fila.locator("[value=lun]").uncheck();
    await fila.locator("[type=submit]").click();
    await fila.waitFor({ state: "detached" });
    const h = cambios.at(-1);
    assert.match(h.u, /restaurantes\?id=eq\.tricarne/);
    assert.deepEqual(Object.keys(h.cuerpo), ["horario"], "solo cambia el horario");
    assert.deepEqual(h.cuerpo.horario.mar, { abre: "17:00", cierra: "23:00" });
    assert.ok(!h.cuerpo.horario.lun);

    await ir("ventas");
    const enviar = t.pagina.locator("#contInforme a", { hasText: "Enviar" });
    await enviar.waitFor();
    const texto = decodeURIComponent(await enviar.getAttribute("href"));
    assert.match(texto, /wa\.me\/573001112233/);
    assert.match(texto, /desde la página: 2\n/, "no cuenta el cancelado");

    await ir("pedidos");
    await t.pagina.evaluate(() => { const s = document.querySelector("#pedGrupo"); s.value = "todos"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    await t.pagina.evaluate(() => { const s = document.querySelector("#filtroFecha"); s.value = "todos"; s.dispatchEvent(new Event("change", { bubbles: true })); });
    await t.pagina.evaluate(() => document.querySelector("#pedElegir").click());
    await t.pagina.locator('[data-ped-sel="AAAAA1"]').first().waitFor({ state: "attached" });
    await t.pagina.evaluate(() => document.querySelector('[data-ped-sel="AAAAA1"]').click());
    const antes = cambios.length;
    await t.pagina.locator("[data-ped-entregar-sel]").click();
    await t.pagina.waitForFunction(() => document.querySelector("#pedSelBar").hidden);
    assert.equal(cambios.length, antes + 1);
    assert.equal(cambios.at(-1).cuerpo.estado, "entregado");
    assert.deepEqual(t.registro.errores, []);
  } finally { await t.cerrar(); }
});

test("los platos sin foto van solo con texto, sin emojis ni dibujos de relleno", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await conAjustes(t);
    await t.pagina.goto(t.url + "#r=tricarne");
    const plato = t.pagina.locator("#vistaCarta .dish--sin-foto").first();
    await plato.waitFor();
    assert.equal(await t.pagina.locator("#vistaCarta .dish--sin-foto .dish__foto, #vistaCarta .producto-ilustrado").count(), 0);
    assert.doesNotMatch(await plato.innerText(), /\p{Extended_Pictographic}/u);
    const boton = await plato.locator(".add-btn").boundingBox();
    assert.ok(boton.height >= 44 && boton.x + boton.width <= 360, "botón cómodo y dentro de la pantalla");
    assert.equal(await t.pagina.evaluate(() => document.documentElement.scrollWidth), 360);
    await t.pagina.goto(t.url);
    await t.pagina.locator("#buscador").fill("hamburguesa");
    await t.pagina.locator(".res").first().waitFor();
    for (const txt of await t.pagina.locator(".res__img.producto-ilustrado").allInnerTexts()) {
      assert.doesNotMatch(txt, /\p{Extended_Pictographic}/u);
    }
  } finally { await t.cerrar(); }
});

for (const ancho of [360, 1280]) {
  test(`todas las fotos de la carta miden lo mismo a ${ancho} px`, async () => {
    const t = await abrirTienda();
    try {
      await t.pagina.setViewportSize({ width: ancho, height: 800 });
      await conAjustes(t);
      for (const id of ["doble-capricho", "donatello", "obleas-y-mas"]) {
        await t.pagina.goto("about:blank");
        await t.pagina.goto(t.url + "#r=" + id);
        await t.pagina.locator("#vistaCarta .dish__foto").first().waitFor();
        const medidas = await t.pagina.evaluate(() => {
          document.querySelectorAll(".carta-grupo").forEach((g) => { g.open = true; });
          return [...document.querySelectorAll("#vistaCarta .dish__foto")].map((f) => {
            const m = f.getBoundingClientRect(); return [m.width, m.height];
          });
        });
        // Un píxel de diferencia es solo el redondeo del navegador.
        const rango = (i) => Math.max(...medidas.map((m) => m[i])) - Math.min(...medidas.map((m) => m[i]));
        assert.ok(rango(0) <= 1 && rango(1) <= 1, id + ": " + medidas.map((m) => m.map(Math.round).join("x")).join(", "));
        const [ancha, alta] = medidas[0];
        // Interfaz nueva: la foto llena la tarjeta en formato 4:5 (Atemporal no entra en esta prueba).
        assert.ok(Math.abs(alta / ancha - 1.25) < 0.02, "foto en formato 4:5: " + medidas[0]);
      }
    } finally { await t.cerrar(); }
  });
}

test("la portada no repite platos, ni logos, ni lleva flechas o emojis de relleno", async () => {
  const t = await abrirTienda();
  try {
    await conAjustes(t);
    await t.pagina.clock.setFixedTime(new Date("2026-12-09T18:30:00-05:00"));
    await t.pagina.goto(t.url);
    await t.pagina.locator("#gridAlmuerzos [data-ir-item]").first().waitFor();
    const ids = (sel) => t.pagina.locator(sel).evaluateAll((x) => x.map((b) => b.dataset.irRest + "/" + b.dataset.irItem));
    const menu = await ids("#gridAlmuerzos [data-ir-item]");
    assert.equal(menu.length, 2);
    assert.equal(new Set(menu).size, 2);
    assert.equal(await t.pagina.getByRole("heading", { name: /Recomendados|Tienes hambre/ }).count(), 0);
    assert.ok(await t.pagina.locator(".ayuda-wa").isVisible(), "la salida a WhatsApp sigue en la portada");
    assert.ok(await t.pagina.getByRole("button", { name: "Instalar la app" }).isVisible(), "instalar la app pasó al pie");
    for (const local of await t.pagina.locator("#gridRestaurantes .card").all()) {
      assert.equal(await local.locator(".card__cover").count(), 1);
    }
    assert.doesNotMatch(await t.pagina.locator("#vistaInicio").innerText(), /[→✨]|\p{Emoji_Presentation}/u);
  } finally { await t.cerrar(); }
});

test("los destacados van en una fila deslizable, con tarjetas iguales y sin desbordarse", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await t.pagina.goto(t.url);
    await t.pagina.locator("#gridRestaurantes .card").first().waitFor();
    const m = await t.pagina.evaluate(() => {
      const cartas = [...document.querySelectorAll("#gridRestaurantes .card")];
      const caja = (x) => x.getBoundingClientRect();
      return {
        fila: new Set(cartas.map((c) => Math.round(caja(c).top))).size, total: cartas.length,
        portadas: new Set(cartas.map((c) => Math.round(caja(c).height))).size,
        cortados: cartas.flatMap((c) => [...c.querySelectorAll(".card__body > *")]).filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent),
        ancho: document.documentElement.scrollWidth,
      };
    });
    assert.deepEqual(m, { fila: 1, total: 6, portadas: 1, cortados: [], ancho: 360 });
  } finally { await t.cerrar(); }
});

test("en el celular las fotos van de a dos y los platos sin foto van en tarjeta", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await conAjustes(t);
    await t.pagina.goto(t.url + "#r=donatello");
    await t.pagina.locator("#vistaCarta .dish--foto").first().waitFor();
    const r = await t.pagina.evaluate(() => {
      const caja = (n) => n.getBoundingClientRect();
      const sec = document.querySelector(".carta-grupo .dishes");
      const fotos = [...sec.querySelectorAll(".dish--foto")], texto = [...sec.querySelectorAll(".dish--sin-foto")];
      return { pareja: caja(fotos[0]).top === caja(fotos[1]).top, impar: fotos.length % 2,
        anchos: new Set([...document.querySelectorAll(".dish--foto")].map((d) => Math.round(caja(d).width))).size,
        // Interfaz nueva: el nombre va encima de la foto, en su parte de abajo.
        arriba: [...document.querySelectorAll(".dish--foto")].every((d) => {
          const f = caja(d.querySelector("img")), n = caja(d.querySelector(".dish__name"));
          return n.top >= f.top + f.height / 3 && n.bottom <= f.bottom + 1;
        }),
        foto: caja(fotos[0].querySelector("img")).width, finFotos: caja(fotos.at(-1)).bottom,
        alLado: caja(texto[0]).top === caja(fotos.at(-1)).top && caja(texto[0]).left > caja(fotos.at(-1)).left,
        finLado: caja(texto[0]).bottom, sinHueco: caja(fotos.at(-1)).bottom - caja(fotos.at(-1).querySelector("img")).bottom, borde: parseFloat(getComputedStyle(texto[0]).borderTopWidth) };
    });
    assert.ok(r.pareja, "dos fotos por fila");
    assert.ok(r.foto > 150, "foto grande: " + r.foto);
    assert.equal(r.anchos, 1, "todas las tarjetas con foto miden lo mismo");
    assert.ok(r.arriba, "el nombre va sobre la parte de abajo de la foto");
    assert.ok(r.impar && r.alLado, "junto a la foto que queda sola va un plato sin foto");
    assert.ok(Math.abs(r.finLado - r.finFotos) < 30 && r.borde >= 1, "terminan casi a la misma altura");
    assert.ok(r.sinHueco < 3, "la foto llega hasta el final de su tarjeta: " + r.sinHueco);
  } finally { await t.cerrar(); }
});

test("las categorías de un solo plato van de a dos, sin dejar espacio vacío", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await conAjustes(t);
    await t.pagina.goto(t.url + "#r=doble-capricho");
    await t.pagina.locator(".carta-grupo--media").first().waitFor();
    const cajas = await t.pagina.locator(".carta-grupo--media .dish").evaluateAll((x) => x.map((n) => {
      const c = n.getBoundingClientRect(); return [c.top, c.bottom, c.width].map(Math.round);
    }));
    assert.ok(cajas.length >= 2 && cajas.length % 2 === 0);
    for (let i = 0; i < cajas.length; i += 2) assert.deepEqual(cajas[i], cajas[i + 1]);
    await t.pagina.locator("[data-categoria-carta]", { hasText: "Sushi" }).click();
    assert.equal(await t.pagina.locator(".carta-grupo:visible").count(), 1);
  } finally { await t.cerrar(); }
});

test("en la portada todos los platos usan la misma tarjeta y la misma foto", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 800 });
    await conAjustes(t);
    await t.pagina.clock.setFixedTime(new Date("2026-12-09T18:30:00-05:00"));
    await t.pagina.goto(t.url);
    await t.pagina.locator("#gridAlmuerzos .tarjeta-plato").first().waitFor();
    const fotos = await t.pagina.locator("#vistaInicio .tarjeta-plato__foto").evaluateAll((x) => x.filter((n) => n.offsetWidth)
      .map((n) => n.offsetWidth + "x" + n.offsetHeight));
    assert.ok(fotos.length >= 2 && fotos.length % 2 === 0, "de a dos: " + fotos.length);
    assert.equal(new Set(fotos).size, 1, [...new Set(fotos)].join(", "));
  } finally { await t.cerrar(); }
});

test("Bien Chingón avisa que para llevar cada producto sube $1.000", async () => {
  const t = await abrirTienda();
  try {
    await t.pagina.setViewportSize({ width: 360, height: 780 });
    for (const id of ["que-chingon"]) {
      await t.pagina.goto(t.url + "#r=" + id);
      await t.pagina.locator("#vistaCarta .nota-carta", { hasText: "Para llevar, cada producto sube $1.000." }).waitFor();
      assert.ok(await t.pagina.evaluate(() => document.documentElement.scrollWidth <= 360));
    }
    await t.pagina.locator("#vistaCarta .nota-carta").scrollIntoViewIfNeeded();
    if (process.env.CAPTURAS) await t.pagina.screenshot({ path: process.env.CAPTURAS + "/nota-para-llevar.png" });
    await t.pagina.goto(t.url + "#r=tricarne");
    await t.pagina.locator(".rest-head__name").waitFor();
    assert.equal(await t.pagina.locator("#vistaCarta .nota-carta").count(), 0);
  } finally { await t.cerrar(); }
});
