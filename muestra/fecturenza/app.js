// Simulador: usa los estilos reales de la tienda. Nada se envía ni se guarda en el sistema de Servicios Ghost.
{
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const norm = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const money = n => "$\u00a0" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const ico = n => `<svg class="sg-icon" aria-hidden="true"><use href="#sg-${n}"/></svg>`;
const ITEMS = Object.fromEntries(CARTA.flatMap(s => s.items).map(i => [i.f, i]));
const DOMICILIO = 3000, CLAVE = "sim_fecturenza_v1";
let cart = [], favorito = false, cat = "todas", chip = "todos", toastT;
try { cart = (JSON.parse(localStorage.getItem(CLAVE)) || []).filter(l => ITEMS[l.f] && l.q > 0); } catch {}
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(cart)); } catch {} };
const total = () => cart.reduce((n, l) => n + ITEMS[l.f].p * l.q, 0);
const cantidad = () => cart.reduce((n, l) => n + l.q, 0);
const productos = n => n === 1 ? "1 producto" : n + " productos";
const nombre = l => ITEMS[l.f].n + (l.op ? " (" + l.op + ")" : "");
const antes = i => i.a ? ` <s class="sim-antes">${money(i.a)}</s>` : "";

function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("toast-app--ver");
  clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("toast-app--ver"), 2400);
}

/* Carta */
function plato(i, eager) {
  return `<div class="dish dish--foto" data-dish data-f="${i.f}"><img class="dish__foto" src="img/${i.f}.webp" alt="${esc(i.n)}" width="128" height="128" loading="${eager ? "eager" : "lazy"}" decoding="async" data-abrir="${i.f}">
    <div class="dish__info"><div class="dish__name">${esc(i.n)}</div>${i.d ? `<div class="dish__desc">${esc(i.d)}</div>` : ""}</div>
    <div class="dish__pie"><div class="dish__price">${money(i.p)}${antes(i)}</div><div class="dish__action"><button type="button" class="add-btn" data-abrir="${i.f}" aria-label="Agregar ${esc(i.n)}">Agregar</button></div></div></div>`;
}
function pintarCarta() {
  $("#vistaCarta").innerHTML = `<div class="carta-nav" id="cartaNav"><div class="carta-nav__buscar">${ico("buscar")}<input type="search" id="buscaCarta" placeholder="Buscar en Fecturenza…" aria-label="Buscar en toda la carta" autocomplete="off" enterkeyhint="search"></div></div>
  <div class="rest-head carta-rest-head"><img class="carta-rest-logo" src="img/logo.webp" alt="" width="128" height="128"><div>
    <h1 class="rest-head__name">Fecturenza</h1><button type="button" class="sg-favorito" id="fav" aria-pressed="false" aria-label="Guardar en favoritos">${ico("favoritos")}</button>
    <p class="rest-head__desc">Restaurante</p>
    <div class="rest-head__meta"><span class="state state--open"><span class="state__dot"></span>Abierto<span class="state__det"> · Hasta las 10:30 pm</span></span></div></div></div>
  <div class="previa-aviso sim-aviso"><strong>Muestra.</strong> Así se vería la carta de Fecturenza en servicioghost.es. Los pedidos de aquí no se envían.</div>
  <nav class="carta-chips" aria-label="Categorías de la carta">${[["todas", "Todas"], ...CARTA.map((s, i) => [String(i), s.sec])].map(([id, n]) => `<button type="button" class="chip" data-cat="${id}" aria-pressed="${id === cat}">${esc(n)}</button>`).join("")}</nav>
  <div class="carta-secciones">${CARTA.map((s, i) => {
    const t = `<span class="carta-grupo__nombre">${esc(s.sec)}</span>`, d = `<div class="dishes">${s.items.map((x, k) => plato(x, !i && k < 2)).join("")}</div>`;
    return s.items.length === 1
      ? `<section class="section carta-grupo carta-grupo--media" data-sec="${i}"><h3 class="section__title carta-grupo__titulo">${t}</h3>${d}</section>`
      : `<details class="section carta-grupo" data-sec="${i}" open><summary class="section__title carta-grupo__titulo">${t}</summary>${d}</details>`;
  }).join("")}</div>
  <p class="empty" id="cartaVacia" role="status" hidden>No encontramos ese producto. <button type="button" class="btn-link" data-limpiar>Ver toda la carta</button></p>`;
}
function filtrar() {
  const raiz = w => w.length < 5 ? w : w.replace(/(es|s)$/, "").replace(/[aeo]$/, "");
  const q = norm($("#buscaCarta").value.trim()).split(/\s+/).filter(Boolean).map(raiz);
  let vis = 0;
  document.querySelectorAll(".carta-grupo").forEach(g => {
    const s = CARTA[g.dataset.sec], enSec = q.length && q.every(w => norm(s.sec).includes(w));
    let n = 0;
    g.querySelectorAll("[data-dish]").forEach(d => {
      const i = ITEMS[d.dataset.f], ok = !q.length || enSec || q.every(w => norm(i.n + " " + i.d).includes(w));
      d.hidden = !ok; n += ok;
    });
    g.hidden = q.length ? !n : cat !== "todas" && g.dataset.sec !== cat;
    if (q.length && n) g.open = true;
    vis += n;
  });
  $("#cartaVacia").hidden = vis > 0;
  document.querySelectorAll("[data-cat]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
}

/* Detalle del producto */
const det = $("#productoDetalle");
function abrir(f) {
  const i = ITEMS[f];
  det.innerHTML = `<div class="sg-dialog-head"><button type="button" class="sg-iconbtn" data-det-cerrar aria-label="Volver">${ico("atras")}</button><img src="assets/inicio/ghost.webp" alt="" width="43" height="36"><span>Servicios <b>Ghost</b></span></div>
  <img class="detalle-foto" src="img/${f}.webp" alt="${esc(i.n)}"><h2 id="productoDetalleTitulo">${esc(i.n)}</h2>${i.d ? `<p class="detalle-desc">${esc(i.d)}</p>` : ""}
  <div class="detalle-precio"><strong>${money(i.p)}${antes(i)}</strong><div class="detalle-cantidad"><span class="detalle-stepper"><button type="button" data-paso="-1" aria-label="Quitar uno">−</button><input id="detQ" type="number" min="1" max="99" value="1" inputmode="numeric" aria-label="Cantidad"><button type="button" data-paso="1" aria-label="Agregar uno">+</button></span></div></div>
  <div class="dish-opc opciones-tarjetas">${i.o ? `<fieldset class="opciones-tarjetas__grupo"><legend>${esc(i.o[0])}</legend><div class="opciones-tarjetas__opciones">${i.o[1].map((o, k) => `<label><input type="radio" name="opc" value="${esc(o)}"${k ? "" : " checked"}><span>${esc(o)}</span></label>`).join("")}</div></fieldset>` : ""}
  <label class="detalle-nota">Notas del pedido <small>(opcional)</small><input class="field__input" id="detNota" maxlength="120" placeholder="Ej. Sin cebolla, salsa aparte…"></label>
  <button type="button" class="add-btn dish-opc__add" id="detAgregar" data-f="${f}">Agregar · ${money(i.p)}</button></div>`;
  det.showModal(); det.scrollTop = 0;
}
const detQ = () => Math.min(99, Math.max(1, Math.trunc(+$("#detQ").value) || 1));
const detTotal = () => { const b = $("#detAgregar"); b.textContent = "Agregar · " + money(ITEMS[b.dataset.f].p * detQ()); };

/* Pedido */
function refrescar() {
  guardar();
  const n = cantidad(), t = money(total());
  $("#cartaCount").textContent = n; $("#cartaCount").hidden = !n; $("#importeTop").textContent = t;
  $("#dockPedido").dataset.cantidad = n || "";
  $("#cartBar").hidden = !n; $("#cartBarCount").textContent = n; $("#cartBarProductos").textContent = productos(n); $("#cartBarTotal").textContent = t;
}
function lineasHTML() {
  return `<div class="pedido-arriba"><button type="button" class="btn-link cart-vaciar" data-vaciar>Vaciar pedido</button><div class="pedido-cantidad">${ico("pedido")}${productos(cantidad())}</div></div>
  <div class="cart-group"><div class="cart-group__name">Fecturenza <span class="cart-group__directo">Le llega directo al restaurante</span></div>${cart.map((l, k) => `<div class="cart-line"><img class="sg-mini-pedido" alt="" src="img/${l.f}.webp"><div class="cart-line__info"><div class="cart-line__name">${esc(nombre(l))}</div><div class="cart-line__price">${money(ITEMS[l.f].p)} c/u</div>${l.nota ? `<div class="cart-line__price">Nota: ${esc(l.nota)}</div>` : ""}</div>
    <div class="cart-line__right"><button type="button" class="cart-line__quitar" data-quitar="${k}" aria-label="Quitar ${esc(ITEMS[l.f].n)}">×</button><div class="stepper"><button type="button" class="stepper__btn" data-mas="${k}" data-n="-1" aria-label="Quitar uno">−</button><span class="stepper__qty">${l.q}</span><button type="button" class="stepper__btn" data-mas="${k}" data-n="1" aria-label="Agregar uno">+</button></div><span class="cart-line__sub">${money(ITEMS[l.f].p * l.q)}</span></div></div>`).join("")}</div>`;
}
const recoger = () => $("#pedidoForm")?.elements.entrega.value === "recoger";
function totales() {
  const r = recoger();
  $("#resumenTotales").innerHTML = `<h3>Resumen del pedido</h3><div class="cart-total"><span>Productos</span><span>${money(total())}</span></div>` +
    (r ? `<div class="cart-total"><span>Para recoger</span><span>Sin domicilio</span></div>` : `<div class="cart-total cart-total--sub"><span>Domicilio</span><span>${money(DOMICILIO)}</span></div>`) +
    `<div class="cart-total cart-total--grande"><span>Total a pagar</span><span>${money(total() + (r ? 0 : DOMICILIO))}</span></div>`;
  $("#campoDir").hidden = r;
}
function pintarHoja() {
  $("#sheetTitle").textContent = "Tu pedido";
  if (!cart.length) { $("#sheetBody").innerHTML = `<div class="cart-empty"><p>Tu pedido está vacío.</p><button type="button" class="btn-primary-sm" data-ir="carta">Ver la carta</button></div>`; return; }
  $("#sheetBody").innerHTML = `<section id="lineas">${lineasHTML()}</section>
  <form class="form" id="pedidoForm" novalidate>
    <fieldset class="pedido-entrega"><legend class="sr-only">Forma de entrega</legend><div class="pay"><label class="pay__option"><input type="radio" name="entrega" value="domicilio" checked>${ico("envio")}Domicilio</label><label class="pay__option"><input type="radio" name="entrega" value="recoger">${ico("local")}Para recoger</label></div></fieldset>
    <h3 class="form__heading">Datos de entrega</h3>
    <div class="field" id="campoDir"><label class="field__label" for="fDir">Dirección o punto de referencia</label><input class="field__input" id="fDir" maxlength="160" placeholder="Calle, número y referencias" autocomplete="off"></div>
    <div class="pedido-comprador"><div class="field"><label class="field__label" for="fNom">Nombre</label><input class="field__input" id="fNom" maxlength="80" placeholder="Tu nombre" autocomplete="off"></div>
    <div class="field"><label class="field__label" for="fTel">WhatsApp</label><input class="field__input" id="fTel" type="tel" inputmode="numeric" maxlength="20" placeholder="300 123 4567" autocomplete="off"></div></div>
    <div class="field"><span class="field__label">Forma de pago</span><div class="pay"><label class="pay__option"><input type="radio" name="pago" value="Efectivo" checked> Efectivo</label><label class="pay__option"><input type="radio" name="pago" value="Transferencia"> Transferencia</label></div></div>
    <div id="resumenTotales"></div>
    <div class="pedido-enviar"><button type="submit" class="btn-whatsapp">Enviar pedido por WhatsApp</button><small class="sim-nota">Simulación: verás el mensaje, pero no se envía.</small></div>
  </form>`;
  totales();
}
function hoja(ver) {
  $("#sheet").hidden = !ver; document.body.classList.toggle("no-scroll", ver);
  ver ? $(".sheet__panel").append($(".sg-dock")) : $("#cartBar").before($(".sg-dock"));
  if (ver) { $("#toast").classList.remove("toast-app--ver"); pintarHoja(); $("#sheetBody").scrollTop = 0; }
  marcar();
}
function confirmar() {
  const f = $("#pedidoForm"), r = recoger(), L = "━━━━━━━━━━━━━━";
  const v = (id, ej) => $(id).value.trim() || ej;
  const msg = ["*FECTURENZA*", L, "Código: GH-DEMO", "", ...cart.flatMap(l => [`*${nombre(l).toUpperCase()}* ×${l.q}`, ...(l.nota ? [`_Nota: ${l.nota}_`] : [])]), L, "*RESUMEN DE PAGO:*",
    "Total productos: " + money(total()), ...(r ? [] : ["Domicilio: " + money(DOMICILIO)]), "TOTAL A PAGAR: " + money(total() + (r ? 0 : DOMICILIO)), "Método de pago: " + f.elements.pago.value, L,
    r ? "*Recoge en el local*" : "Dirección: " + v("#fDir", "(dirección del cliente)"), "Nombre: " + v("#fNom", "(nombre del cliente)"), "Teléfono: " + v("#fTel", "(WhatsApp del cliente)")].join("\n");
  const html = esc(msg).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/^_(.+)_$/gm, "<i>$1</i>");
  $("#sheetTitle").textContent = "Pedido de prueba";
  $("#sheetBody").innerHTML = `<div class="sim-fin"><h3>Así le llega a Fecturenza</h3><p>El pedido entra completo al WhatsApp del restaurante (320 998 9345), con los productos, el total y los datos del cliente.</p>
    <div class="sim-chat"><div class="sim-burbuja">${html}</div></div><p class="sim-nota">Es una simulación: no se envió ningún mensaje.</p>
    <button type="button" class="btn-primary-sm" data-nuevo>Volver a la carta</button></div>`;
  $("#sheetBody").scrollTop = 0;
}

/* Portada */
const CHIPS = [["todos", "Todos"], ["rapida", "Comida rápida"], ["parrilla", "Parrilla"], ["mexicana", "Mexicana"], ["helados", "Helados y postres"], ["cafe", "Café"]];
function pintarInicio() {
  $("#estadosLista").innerHTML = LOCALES.map(l => `<button type="button" data-local="${l.id}" aria-label="Ver carta de ${esc(l.n)}"><span class="estado-medio sg-local"><img src="${l.logo}" alt=""></span><strong>${esc(l.n)}</strong></button>`).join("");
  $("#chips").innerHTML = CHIPS.map(([k, n]) => `<button type="button" class="chip" data-chip="${k}" aria-pressed="${k === chip}">${n}</button>`).join("");
  $("#gridRestaurantes").innerHTML = LOCALES.filter(l => chip === "todos" || l.cats.includes(chip)).map(l => `<button type="button" class="card" data-local="${l.id}" aria-label="Ver la carta de ${esc(l.n)}"><div class="card__cover lg" style="background-color:${l.bg}"><img class="lg-img ${l.id === "fecturenza" ? "sim-logo" : "lg-img--exacta"}" src="${l.logo}" alt="" style="${l.est}"></div><div class="card__body"><div class="card__name">${esc(l.n)}</div><div class="card__info">${esc(l.info)}</div><div class="card__meta"><span class="state state--open"><span class="state__dot"></span>Abierto</span></div></div></button>`).join("");
}
function vista(v) {
  $("#vistaInicio").hidden = v === "carta"; $("#vistaCarta").hidden = v !== "carta";
  if (!$("#sheet").hidden) hoja(false);
  scrollTo(0, 0); marcar();
}
function marcar() {
  const a = !$("#sheet").hidden ? "pedido" : $("#vistaInicio").hidden ? "locales" : "inicio";
  document.querySelectorAll(".sg-dock [data-ir]").forEach(b => b.dataset.ir === a ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
}
function ruta() { vista(location.hash === "#inicio" ? "inicio" : "carta"); }
function navegar(v) { const h = v === "carta" ? "#carta" : "#inicio"; if (location.hash !== h) history.pushState(null, "", h); vista(v); }

document.addEventListener("click", e => {
  const t = e.target.closest("[data-ir],[data-abrir],[data-cat],[data-chip],[data-local],[data-limpiar],[data-det-cerrar],[data-paso],[data-vaciar],[data-quitar],[data-mas],[data-cerrar-hoja],[data-nuevo],#detAgregar,#fav");
  if (!t) { if (e.target === det) det.close(); return; }
  const d = t.dataset;
  if (d.ir) {
    e.preventDefault();
    if (d.ir === "pedido") hoja(true);
    else if (d.ir === "cuenta") toast("La cuenta no hace parte de esta simulación");
    else { navegar(d.ir === "carta" ? "carta" : "inicio"); const m = {locales: "#restaurantes", categorias: "#categoriasInicio"}[d.ir]; if (m) scrollTo(0, Math.max(0, $(m).getBoundingClientRect().top + scrollY - 90)); }
  }
  else if (d.abrir) abrir(d.abrir);
  else if (d.cat) { cat = d.cat; $("#buscaCarta").value = ""; filtrar(); t.scrollIntoView({block: "nearest", inline: "center"}); const y = $(".carta-secciones").getBoundingClientRect().top + scrollY - 140; if (scrollY > y) scrollTo(0, y); }
  else if (d.chip) { chip = d.chip; pintarInicio(); }
  else if (d.local) d.local === "fecturenza" ? navegar("carta") : toast("En esta simulación solo abre la carta de Fecturenza");
  else if ("limpiar" in d) { cat = "todas"; $("#buscaCarta").value = ""; filtrar(); }
  else if ("detCerrar" in d) det.close();
  else if (d.paso) { $("#detQ").value = Math.min(99, Math.max(1, detQ() + +d.paso)); detTotal(); }
  else if (t.id === "detAgregar") {
    const op = det.querySelector("[name=opc]:checked")?.value || "", nota = $("#detNota").value.trim(), q = detQ();
    const l = cart.find(x => x.f === d.f && x.op === op && x.nota === nota);
    l ? l.q = Math.min(99, l.q + q) : cart.push({f: d.f, op, nota, q});
    det.close(); refrescar(); toast(ITEMS[d.f].n + " agregado");
  }
  else if (t.id === "fav") { favorito = !favorito; t.setAttribute("aria-pressed", favorito); }
  else if ("cerrarHoja" in d) hoja(false);
  else if ("nuevo" in d) { cart = []; refrescar(); hoja(false); navegar("carta"); }
  else {
    if ("vaciar" in d) cart = [];
    else if (d.quitar) cart.splice(+d.quitar, 1);
    else { const l = cart[+d.mas]; l.q = Math.min(99, l.q + +d.n); if (l.q < 1) cart.splice(+d.mas, 1); }
    refrescar();
    if (cart.length) { $("#lineas").innerHTML = lineasHTML(); totales(); } else pintarHoja();
  }
});
document.addEventListener("input", e => { if (e.target.id === "buscaCarta") { cat = "todas"; filtrar(); } if (e.target.id === "detQ") detTotal(); });
document.addEventListener("change", e => { if (e.target.name === "entrega") totales(); });
document.addEventListener("submit", e => { e.preventDefault(); if (e.target.id === "pedidoForm") confirmar(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheet").hidden) hoja(false); });
addEventListener("popstate", ruta); addEventListener("hashchange", ruta);
const medir = () => document.documentElement.style.setProperty("--alto-header", $(".header").offsetHeight + "px");
new ResizeObserver(medir).observe($(".header"));

pintarCarta(); pintarInicio(); refrescar(); ruta();
}
