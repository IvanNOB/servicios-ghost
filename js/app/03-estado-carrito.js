  /* ------------------------- Estado global ------------------------ */

  var LS_KEY = "ghost_cart_v1";
  // Notas del cliente para el restaurante, por producto del pedido ("sin cebolla").
  var LS_NOTAS = "ghost_notas_v1";
  var notasCart = (function () { try { return JSON.parse(localStorage.getItem(LS_NOTAS) || "{}") || {}; } catch (e) { return {}; } })();
  var ATEMPORAL_TEXTO_MAX = 60;

  function textoAtemporal(valor) {
    return String(valor || "").slice(0, ATEMPORAL_TEXTO_MAX).replace(/[\uD800-\uDBFF]$/, "");
  }
  function notaDe(key, atemporal) {
    var nota = String(notasCart[key] || "");
    return (atemporal ? textoAtemporal(nota) : nota).trim();
  }
  // Mensaje en vaso o tarjeta: uno por cada unidad del producto
  // (2 jugos = 2 mensajes distintos). tarjetasCart[key] = [{ para, de, msg }, …].
  var LS_TARJ = "ghost_tarjetas_v1";
  var tarjetasCart = (function () {
    var d;
    try { d = JSON.parse(localStorage.getItem(LS_TARJ) || "{}") || {}; } catch (e) { d = {}; }
    for (var k in d) if (d[k] && !Array.isArray(d[k])) d[k] = [d[k]];  // formato viejo: un solo mensaje
    return d;
  })();
  function tieneTexto(t) { return !!(t && (String(t.msg || "").trim() || String(t.para || "").trim() || String(t.de || "").trim())); }
  // Letras máximas del mensaje para ese producto (0 = el negocio no lo ofrece).
  function dedMax(restId, item) {
    var base = item && item._base ? findItem(restId, item._base) : item;
    return base && base.ded && Number(base.ded.max) > 0 ? Number(base.ded.max) : 0;
  }
  // Mensajes listos para enviar: solo los que tienen texto, con su número de unidad.
  function tarjetasDe(key) {
    var p = parseKey(key), item = findItem(p.restId, p.itemId), max = dedMax(p.restId, item);
    var lista = tarjetasCart[key], qty = Number(cart[key]) || 0;
    if (!max || !Array.isArray(lista)) return [];
    var out = [];
    for (var i = 0; i < Math.min(lista.length, qty); i++) {
      var t = lista[i], msg = t ? String(t.msg || "").trim().slice(0, max) : "";
      if (!msg) continue;
      var x = { para: String(t.para || "").trim().slice(0, 40), de: String(t.de || "").trim().slice(0, 40), msg: msg };
      if (qty > 1) x.u = i + 1;
      out.push(x);
    }
    return out;
  }
  function guardarTarjetas() {
    for (var k in tarjetasCart) if (!cart[k] || !Array.isArray(tarjetasCart[k]) || !tarjetasCart[k].some(tieneTexto)) delete tarjetasCart[k];
    try { localStorage.setItem(LS_TARJ, JSON.stringify(tarjetasCart)); } catch (e) { /* sin almacenamiento */ }
  }
  function guardarNotas() {
    for (var k in notasCart) if (!cart[k] || !String(notasCart[k] || "").trim()) delete notasCart[k];
    try { localStorage.setItem(LS_NOTAS, JSON.stringify(notasCart)); } catch (e) { /* sin almacenamiento */ }
    guardarTarjetas();
  }
  var LS_ARMADOS = "ghost_armados_v1";
  var empaquesCart = leerLS("ghost_empaques_checkout_v1", {}) || {};
  var cart = loadCart();          // { "restId::itemId": qty }
  almuerzosArmados = loadArmados();
  var filtroCategoria = "todos";
  var termino = "";
  var vistaActual = null;         // null = inicio, o id de restaurante

  // Lista de restaurantes en memoria. Se llena desde el Store al arrancar
  // (Supabase si está configurado, o data.js como respaldo).
  var DATA = [];

  // Ajustes del negocio (domicilios, promociones, lo más pedido). Se llenan desde la nube.
  // La vitrina se recuerda en el celular: así, al recargar, NO se ven por un
  // momento los demás negocios mientras llega la respuesta de la nube.
  var LS_VITRINA = "ghost_vitrina_v1";
  var AJUSTES = (function () {
    try { var v = JSON.parse(localStorage.getItem(LS_VITRINA) || "null"); return v ? { vitrina: v } : {}; }
    catch (e) { return {}; }
  })();
  function recordarVitrina(v) {
    try {
      if (v && (Array.isArray(v.orden) || Array.isArray(v.opcionesEnTarjetas) || (v.activo && (v.gestionarCartas || Date.parse(v.hasta) > Date.now())))) localStorage.setItem(LS_VITRINA, JSON.stringify(v));
      else localStorage.removeItem(LS_VITRINA);
    } catch (e) { /* sin almacenamiento */ }
  }
  cargarRestaurantes(typeof RESTAURANTES !== "undefined" ? RESTAURANTES : []);

  function loadCart() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return {};
      var data = JSON.parse(raw);
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return {};
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(cart));
      guardarNotas();
      Object.keys(empaquesCart).forEach(function(k){if(!cart[k] || parseKey(k).restId === "atemporal") delete empaquesCart[k];});
      escribirLS("ghost_empaques_checkout_v1",empaquesCart);
      if (!Object.keys(cart).some(function (key) { return parseKey(key).restId === "atemporal"; })) mensajeAtemporal = null;
      // Las combinaciones (salsa, tamaño, almuerzo armado) se guardan aparte:
      // sin ellas, al recargar la página el carrito no sabría qué eran.
      var usados = {};
      for (var k in cart) {
        var id = parseKey(k).itemId;
        if (almuerzosArmados[id]) usados[id] = almuerzosArmados[id];
      }
      localStorage.setItem(LS_ARMADOS, JSON.stringify(usados));
    } catch (e) { /* modo privado / cuota: no rompemos la app */ }
  }

  function loadArmados() {
    try {
      var data = JSON.parse(localStorage.getItem(LS_ARMADOS) || "{}");
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return {};
    }
  }

  // Quita del carrito lo que ya no existe (plato borrado de la carta, etc.)
  // para que el contador y el total nunca muestren productos "fantasma".
  function limpiarHuerfanos() {
    if(enviandoPedido)return;
    var cambio = false;
    for (var k in cart) {
      var p = parseKey(k);
      var r = findRest(p.restId);
      var arm = almuerzosArmados[p.itemId] && almuerzosArmados[p.itemId].item;
      var vencido = !!(arm && arm._almuerzo && !menuVigente(r, arm._menu || "almuerzo"));  // menú de otro día
      if (r && arm && arm._base) {
        // Combo (salsa, tamaño…): se rehace con los precios y agotados de HOY.
        var base = findItem(r.id, arm._base);
        var nuevo = base && !base.agotado ? armarCombo(r, base, arm._elec || [], arm._adic || [], arm._surtido) : null;
        if (!nuevo) vencido = true;
        else if (nuevo.p !== arm.p || nuevo.n !== arm.n) { almuerzosArmados[p.itemId].item = Object.assign(nuevo, {id:p.itemId}); cambio = true; }
      }
      if (!r && _vitrinaOcultos[p.restId]) continue;  // solo está escondido por la vitrina: se conserva
      var plano = !arm && r ? findItem(r.id, p.itemId) : null;
      if (plano && plano.agotado) vencido = true;
      if (!r || !findItem(p.restId, p.itemId) || vencido) {
        delete cart[k];
        delete almuerzosArmados[p.itemId];
        cambio = true;
      }
    }
    if (cambio) saveCart();
  }

  function cartKey(restId, itemId) { return restId + "::" + itemId; }
  function parseKey(key) {
    var i = key.indexOf("::");
    return { restId: key.slice(0, i), itemId: key.slice(i + 2) };
  }
  function getQty(restId, itemId) { return cart[cartKey(restId, itemId)] || 0; }
  function setQty(restId, itemId, qty) {
    if(enviandoPedido)return;
    qty = Math.min(99, Math.max(0, Math.trunc(Number(qty) || 0)));
    var key = cartKey(restId, itemId);
    if (qty <= 0) {
      delete cart[key];
      delete tarjetasCart[key];   // al quitar el producto se va su dedicatoria
      delete notasCart[key];
    } else {
      cart[key] = qty;
      // Si bajan las unidades, no dejamos mensajes de unidades que ya no existen.
      if (Array.isArray(tarjetasCart[key]) && tarjetasCart[key].length > qty) tarjetasCart[key].length = qty;
    }
    saveCart();
    guardarNotas();
  }

  function vaciarCarrito(atemporal) {
    borrarUbicacion(); modoEntrega = "personal";
    mensajeAtemporal = null;
    if (atemporal) {
      // La vitrina puede ocultar otros locales. Sus productos no forman parte de este pedido.
      for (var key in cart) {
        var p = parseKey(key);
        if (p.restId !== "atemporal") continue;
        delete cart[key];
        delete almuerzosArmados[p.itemId];
      }
    } else {
      cart = {};
      notasCart = {};
      tarjetasCart = {};
      empaquesCart = {};
      almuerzosArmados = {};
    }
    saveCart();
  }

  // Solo cuenta lo que existe y se ve en "Tu pedido" (si no, la barra decía
  // "1 producto" con un pedido vacío y no había forma de quitarlo).
  function totalProductos() {
    var t = 0;
    for (var k in cart) {
      var p = parseKey(k);
      if (findRest(p.restId) && findItem(p.restId, p.itemId)) t += Number(cart[k]) || 0;
    }
    return t;
  }

  function empaquesCheckout(r,it) {
    if (!r || !it || r.id === "granizados-dbarrio" || (it._adic||[]).some(function(n){return /^Empaque: /.test(n);})) return [];
    var base=it._base?findItem(r.id,it._base):it;
    return base?empaquesDe(r,base):[];
  }
  function empaqueElegido(r,it) {
    var key=cartKey(r.id,it.id), id=empaquesCart[key];
    return empaquesCheckout(r,it).find(function(p){return p.id===id;})||null;
  }
  function totalEmpaques(){
    var total=0;Object.keys(cart).forEach(function(key){var p=parseKey(key),r=findRest(p.restId),it=findItem(p.restId,p.itemId),pack=empaqueElegidoSeguro(r,it);if(pack)total+=pack.precio*cart[key];});return total;
  }
  function empaqueElegidoSeguro(r,it){return r&&it?empaqueElegido(r,it):null;}
  function totalPesos() {
    var total = 0;
    for (var key in cart) {
      var p = parseKey(key);
      var it = findItem(p.restId, p.itemId);
      if (it && findRest(p.restId)) total += (it.p + (empaqueElegidoSeguro(findRest(p.restId),it)?.precio||0)) * cart[key];
    }
    return total;
  }

  // ¿Hay en el carrito algún producto sin precio definido?
  function hayPorConfirmar() {
    for (var key in cart) {
      var p = parseKey(key);
      var it = findItem(p.restId, p.itemId);
      if (it && !(it.p > 0)) return true;
    }
    return false;
  }

  // Agrupa el carrito por restaurante (ignorando entradas huérfanas).
  function groupedCart() {
    var groups = [];
    for (var key in cart) {
      var p = parseKey(key);
      var r = findRest(p.restId);
      var it = findItem(p.restId, p.itemId);
      if (!r || !it) continue;
      var g = null;
      for (var i = 0; i < groups.length; i++) {
        if (groups[i].rest.id === p.restId) { g = groups[i]; break; }
      }
      if (!g) { g = { rest: r, items: [], subtotal: 0 }; groups.push(g); }
      var qty = cart[key];
      var pack=empaqueElegido(r,it);
      g.items.push({ item: it, qty: qty, empaque:pack });
      g.subtotal += (it.p+(pack?.precio||0)) * qty;
    }
    return groups;
  }

  function esPedidoAtemporal(grupos) {
    return grupos.length === 1 && grupos[0].rest.id === "atemporal";
  }

  /* --------------------------- Referencias ------------------------ */

  function $(sel) { return document.querySelector(sel); }

  var elChips = $("#chips");
  var elGrid = $("#gridRestaurantes");
  var elSinResultados = $("#sinResultados");
  var elBuscador = $("#buscador");
  var elVistaInicio = $("#vistaInicio");
  var elVistaCarta = $("#vistaCarta");

  var elCartBar = $("#cartBar");
  var elCartBarCount = $("#cartBarCount");
  var elCartBarProductos = $("#cartBarProductos");
  var elCartBarTotal = $("#cartBarTotal");

  var elSheet = $("#sheet");
  var elSheetBody = $("#sheetBody");

