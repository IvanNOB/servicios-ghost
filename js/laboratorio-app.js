/* COPIA GENERADA DEL CHECKOUT PARA EL LABORATORIO (scripts/laboratorio.mjs). NO EDITAR. NO USAR EN INDEX.HTML. */
/* ARCHIVO GENERADO: no editar. Edita las partes de js/app/ y ejecuta node scripts/construir.mjs. */
/* =====================================================================
   Servicios Ghost — Lógica de la aplicación (vanilla JS)
   Depende de las constantes definidas en js/data.js:
     WHATSAPP, NOMBRE_NEGOCIO, RESTAURANTES

   Diseño robusto para móvil:
   - DELEGACIÓN DE EVENTOS: un único listener de clic en el documento
     interpreta los atributos data-* de lo que se tocó. Así los botones
     siguen funcionando aunque el HTML se repinte, y nunca quedan "muertos".
   ===================================================================== */
(function () {
  "use strict";
  if (!window.GhostLab || window.parent === window) return;

  /* ------------------------- Utilidades --------------------------- */

  // Compartidas con el panel: js/comun.js
  const { money, esc, iniciales, slug, hoyISO, promoVigente, limitarPorLocal } = window.GhostComun;

  // Precio para mostrar: si el restaurante aún no lo ha definido (0), no
  // decimos "$0" (parece gratis) sino que se confirma por WhatsApp.
  function precioTxt(n) {
    return n > 0 ? money(n) : "Precio a confirmar";
  }

  // Celular colombiano: 10 dígitos que empiezan por 3. Acepta +57/57 delante
  // y devuelve los 10 dígitos; "" si el número no es de Colombia.
  function telCol(v) {
    var d = String(v || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("57") === 0) d = d.slice(2);
    return /^3\d{9}$/.test(d) ? d : "";
  }

  // Fondo (degradado del color del negocio) para cuando no hay foto de perfil.
  // Las fotos se pintan con LogoGhost (js/logo.js).
  function coverStyle(r) {
    var c = esc(r.color || "#3b82f6");
    return "background-image:linear-gradient(135deg, " + c + ", " + c + "99)";
  }

  // Promoción propia del negocio (vigente hoy).

  // Busca un restaurante por id (incluye el que se está viendo en vista previa).
  function findRest(id) {
    for (var i = 0; i < DATA.length; i++) {
      if (DATA[i].id === id) return DATA[i];
    }
    if (PREVIA && PREVIA.id === id) return PREVIA;
    return null;
  }

  // Solo se muestran en la tienda los negocios publicados (visible !== false).
  // Los ocultos están organizando su carta: se pueden ver con su enlace de vista previa.
  var TODOS = [];
  var PREVIA = null;
  // Vista previa abierta desde el panel ("👁 Ver cómo se ve"): el negocio ve su
  // carta como la ve el cliente, pero "volver" lo lleva a SU panel, no a la tienda.
  var MODO_PANEL = /[#&]previa=1/.test(location.hash) || (function () {
    try { return window.GhostLab.sessionStorage.getItem("ghost_modo_panel") === "1"; } catch (e) { return false; }
  })();
  if (MODO_PANEL) {
    try { window.GhostLab.sessionStorage.setItem("ghost_modo_panel", "1"); } catch (e) { /* sin almacenamiento */ }
    document.documentElement.classList.add("modo-panel");
  }
  function volverAlPanel() {
    try { window.GhostLab.sessionStorage.removeItem("ghost_modo_panel"); } catch (e) { /* nada */ }
    // Si la vista previa se abrió en otra pestaña desde el panel, la cerramos.
    if (window.opener && !window.opener.closed) { try { window.close(); } catch (e) { /* nada */ } }
    window.GhostLab.volver();
  }
  // Modo vitrina (lanzamiento): por un tiempo la tienda muestra SOLO algunos
  // negocios. Se configura en el panel (Ajustes) y se apaga solo a la hora fijada.
  // No toca la carta ni la visibilidad de los demás: solo no se pintan.
  function vitrinaActiva() {
    var v = typeof AJUSTES !== "undefined" && AJUSTES ? AJUSTES.vitrina : null;
    if (MODO_PANEL || !v || !v.activo || !Array.isArray(v.ids) || !v.ids.length) return null;
    var ahora = Date.now();
    if (v.desde && ahora < Date.parse(v.desde)) return null;
    if ((!v.hasta && !v.gestionarCartas) || (v.hasta && !(ahora < Date.parse(v.hasta)))) return null;
    return v;
  }
  var _vitrinaClave = "";
  var _vitrinaOcultos = {};  // negocios que la vitrina esconde (su carrito no se borra)
  // Reglas de catálogo de cada negocio: js/negocios.js
  const { SABORES_DBARRIO, GOMITAS_DBARRIO, ENCUADRES, ESPECIALES_SEMANA } = window.GhostNegocios;

  function claveVitrina(v) {
    return JSON.stringify([v ? v.ids : null, !!v?.gestionarCartas, AJUSTES?.vitrina?.orden || []]);
  }

  var catalogoCompleto;
  var diaPromociones;
  // Copia liviana del logo (scripts/logos.mjs la crea al publicar). Si todavía
  // no existe, se usa el original.
  function logoLiviano(url) {
    var nombre = (/\/fotos\/(?:.*\/)?([\w-]+)\.(?:jpe?g|png|webp)$/i.exec(url || "") || [])[1];
    return nombre && (window.LOGOS_LIVIANOS || []).indexOf(nombre) !== -1 ? "assets/logos/" + nombre + ".webp" : url;
  }
  function cargarRestaurantes(lista) {
    catalogoCompleto = lista;
    diaPromociones = ahoraColombia().dia;
    TODOS = lista.map(function (r) { return window.GhostNegocios.prepararCatalogo(r, diaPromociones, precioTxt); });
    var v = vitrinaActiva();
    _vitrinaClave = claveVitrina(v);
    _vitrinaOcultos = {};
    DATA = TODOS.filter(function (r) {
      if (v && v.ids.indexOf(r.id) === -1) { _vitrinaOcultos[r.id] = true; return false; }
      return r.visible !== false || !!v?.gestionarCartas;
    }).map(function (r) {
      var mini = logoLiviano(r.logo);
      return r.visible === false || mini !== r.logo ? Object.assign({}, r, {visible:true, logo:mini}) : r;
    });
    var orden = AJUSTES?.vitrina?.orden;
    if (Array.isArray(orden) && orden.length) {
      var posiciones = new Map(orden.map(function (id, i) { return [id, i]; }));
      DATA.sort(function (a, b) { return (posiciones.get(a.id) ?? orden.length) - (posiciones.get(b.id) ?? orden.length); });
    }
    if (PREVIA) PREVIA = TODOS.filter(function (r) { return r.id === PREVIA.id; })[0] || null;
  }

  // Títulos grandes: la primera palabra normal y el resto en cursiva dorada ("Doble <i>Capricho</i>").
  function letraDoble(t) {
    var w = String(t || "").trim().split(/\s+/);
    return w.length < 2 ? esc(w[0] || "") : esc(w[0]) + " <i>" + esc(w.slice(1).join(" ")) + "</i>";
  }

  // Logo redondo pequeño junto al nombre de un local (promociones, tarjetas).
  function logoMini(r) {
    return r && r.logo ? '<img class="sg-logo-mini" src="' + esc(logoLiviano(r.logo)) + '" alt="" loading="lazy" decoding="async">' : "";
  }
  /* --------------------------- Horarios --------------------------- */
  // Siempre con la hora de Colombia (aunque el celular tenga otra zona).

  var CLAVES_DIA = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"]; // índice = getDay()
  var NOMBRE_DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  function dos(n) { return (n < 10 ? "0" : "") + n; }

  // { dia: 0-6 (0 = domingo), min: minutos desde medianoche, fecha: "YYYY-MM-DD" }
  function ahoraColombia() {
    try {
      var partes = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Bogota", weekday: "short", year: "numeric", month: "2-digit",
        day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      }).formatToParts(new Date());
      var v = {};
      partes.forEach(function (p) { v[p.type] = p.value; });
      var dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(v.weekday);
      var hora = Number(v.hour) % 24;
      if (dia >= 0) return { dia: dia, min: hora * 60 + Number(v.minute), fecha: v.year + "-" + v.month + "-" + v.day };
    } catch (e) { /* navegador viejo: usamos la hora local */ }
    var d = new Date();
    return { dia: d.getDay(), min: d.getHours() * 60 + d.getMinutes(),
      fecha: d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()) };
  }

  function aMin(hhmm) { var p = String(hhmm).split(":"); return Number(p[0]) * 60 + Number(p[1]); }
  function horaBonita(min) {
    min = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    return (h % 12 || 12) + (m ? ":" + dos(m) : "") + (h < 12 ? " am" : " pm");
  }
  function tieneHorario(r) {
    var h = r && r.horario;
    if (!h) return false;
    for (var i = 0; i < CLAVES_DIA.length; i++) if (h[CLAVES_DIA[i]]) return true;
    return false;
  }

  // Estado de apertura de un restaurante en este momento:
  // { abierto: bool, texto: "Abierto" | "Cerrado", detalle: "Cierra 10 pm" ... }
  // - "abierto: false" en el panel = cerrado sin importar el horario.
  // - Sin horario configurado = nunca decimos "Abierto": sale "Horario por
  //   confirmar" y solo recibe pedidos mientras Ghost hace domicilios.
  function estadoApertura(r) {
    if (!r) return { abierto: false, texto: "Cerrado", detalle: "" };
    if (!r.abierto) return { abierto: false, texto: "Cerrado", detalle: tieneHorario(r) ? "Temporalmente" : "" };
    if (!tieneHorario(r)) return estadoSinHorario();

    var h = r.horario, ahora = ahoraColombia(), t = ahora.min;
    var hoy = h[CLAVES_DIA[ahora.dia]];
    var ayer = h[CLAVES_DIA[(ahora.dia + 6) % 7]];

    // ¿Sigue abierto un horario de ayer que pasa la medianoche? (ej. 6 pm – 2 am)
    if (ayer && aMin(ayer.cierra) <= aMin(ayer.abre) && t < aMin(ayer.cierra)) {
      return abiertoHasta(aMin(ayer.cierra), t);
    }
    if (hoy) {
      var a = aMin(hoy.abre), c = aMin(hoy.cierra);
      if (c > a && t >= a && t < c) return abiertoHasta(c, t);
      if (c <= a && t >= a) return abiertoHasta(c + 1440, t);
      if (t < a) return { abierto: false, texto: "Cerrado", detalle: "Abre hoy " + horaBonita(a) };
    }
    for (var k = 1; k <= 7; k++) {
      var d = (ahora.dia + k) % 7, x = h[CLAVES_DIA[d]];
      if (x) {
        return { abierto: false, texto: "Cerrado",
          detalle: "Abre " + (k === 1 ? "mañana" : "el " + NOMBRE_DIA[d]) + " " + horaBonita(aMin(x.abre)) };
      }
    }
    return { abierto: false, texto: "Cerrado", detalle: "" };
  }
  // Las horas en que Ghost reparte salen de Ajustes → Domicilio por horario.
  // Si no hay ninguna configurada, no se restringe la hora.
  function estadoSinHorario() {
    var rangos = horariosDomicilio().map(function (h) { return minutosDeHora(h.desde); })
      .filter(function (m) { return m != null; }).sort(function (a, b) { return a - b; });
    if (rangos.length && tarifaHorario() == null) {
      var ahora = ahoraColombia().min;
      var proximo = rangos.find(function (m) { return m > ahora; }) ?? rangos[0];
      return { abierto: false, texto: "Cerrado", detalle: "Domicilios desde las " + horaBonita(proximo) };
    }
    return { abierto: true, texto: "Horario por confirmar", detalle: "", porConfirmar: true };
  }
  function abiertoHasta(cierre, t) {
    var faltan = cierre - t;
    return { abierto: true, texto: faltan <= 30 ? "Cierra pronto" : "Abierto",
      detalle: "Hasta las " + horaBonita(cierre), pronto: faltan <= 30 };
  }
  // ¿Puede recibir pedidos ahora?
  function abiertoAhora(r) { return estadoApertura(r).abierto; }
  // ¿Sabemos con certeza que está abierto? (tiene horario y está dentro de él)
  function abiertoSeguro(r) { var e = estadoApertura(r); return e.abierto && !e.porConfirmar; }

  // Menús del día: el desayuno y el almuerzo funcionan igual (se publican a
  // diario desde el panel → pestaña "Menú del día" y se ocultan solos al día siguiente).
  var MENUS = {
    desayuno: { campo: "desayuno", titulo: "Desayuno del día", nombre: "desayuno", plural: "Desayunos" },
    almuerzo: { campo: "almuerzo", titulo: "Almuerzo del día", nombre: "almuerzo", plural: "Almuerzos" },
  };
  var TIPOS_MENU = ["desayuno", "almuerzo"];

  // ¿El restaurante tiene ese menú publicado para HOY?
  // Si no tiene "fecha" (datos antiguos), se considera permanente.
  function menuVigente(r, tipo) {
    var a = r && r[MENUS[tipo].campo];
    if (!a || !a.activo) return false;
    if (a.fecha && a.fecha !== hoyISO()) return false;
    return true;
  }
  function almuerzoVigente(r) { return menuVigente(r, "almuerzo"); }

  // Registro de almuerzos armados por el cliente (items dinámicos que no
  // están en la carta fija). Clave = id del item de almuerzo.
  var almuerzosArmados = {};

  // Bandera: la hoja está mostrando la pantalla de "¡Pedido enviado!".
  var _mostrandoConfirmacion = false;

  // Busca un plato dentro de un restaurante (o un almuerzo armado).
  function findItem(restId, itemId) {
    // Primero en los almuerzos armados dinámicamente.
    if (almuerzosArmados[itemId] && almuerzosArmados[itemId].restId === restId) {
      var armado = almuerzosArmados[itemId].item;
      if (armado._base && armado._base !== itemId && !armado.foto) {
        var base = findRest(restId)?.carta.flatMap(function (sec) { return sec.items; }).find(function (it) { return it.id === armado._base; });
        if (base?.foto) return Object.assign({},armado,{foto:base.foto});
      }
      return armado;
    }
    var r = findRest(restId);
    if (!r) return null;
    for (var s = 0; s < r.carta.length; s++) {
      var items = r.carta[s].items;
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === itemId) return items[i];
      }
    }
    return null;
  }

  /* ---------------- Nombres claros y productos con licor ---------------- */
  // Sección de la carta donde está un plato (o el plato base si lleva opciones).
  function seccionDe(restId, it) {
    var ids = [it && it._base, it && it.id].filter(Boolean);
    var sec = findRest(restId)?.carta.find(function (s) {
      return s.items.some(function (x) { return ids.includes(x.id); });
    });
    return sec ? sec.sec : "";
  }
  function nombrePlato(restId, it) {
    return it._almuerzo ? it.n : window.GhostNegocios.nombreClaro(seccionDe(restId, it), it.n);
  }
  function cartaConLicor(r) {
    return r.carta.some(function (s) { return s.items.some(function (it) { return window.GhostNegocios.llevaLicor(s.sec, it); }); });
  }
  function pedidoConLicor() {
    return groupedCart().some(function (g) {
      return g.items.some(function (x) { return window.GhostNegocios.llevaLicor(seccionDe(g.rest.id, x.item), x.item); });
    });
  }
  var AVISO_LICOR = '<p class="aviso-licor">El exceso de alcohol es perjudicial para la salud. Prohíbese el expendio de bebidas embriagantes a menores de edad.</p>';

  /* ------------------------- Estado global ------------------------ */

  var LS_KEY = "ghost_cart_v1";
  // Notas del cliente para el restaurante, por producto del pedido ("sin cebolla").
  var LS_NOTAS = "ghost_notas_v1";
  var notasCart = (function () { try { return JSON.parse(window.GhostLab.localStorage.getItem(LS_NOTAS) || "{}") || {}; } catch (e) { return {}; } })();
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
    try { d = JSON.parse(window.GhostLab.localStorage.getItem(LS_TARJ) || "{}") || {}; } catch (e) { d = {}; }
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
    try { window.GhostLab.localStorage.setItem(LS_TARJ, JSON.stringify(tarjetasCart)); } catch (e) { /* sin almacenamiento */ }
  }
  function guardarNotas() {
    for (var k in notasCart) if (!cart[k] || !String(notasCart[k] || "").trim()) delete notasCart[k];
    try { window.GhostLab.localStorage.setItem(LS_NOTAS, JSON.stringify(notasCart)); } catch (e) { /* sin almacenamiento */ }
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
    try { var v = JSON.parse(window.GhostLab.localStorage.getItem(LS_VITRINA) || "null"); return v ? { vitrina: v } : {}; }
    catch (e) { return {}; }
  })();
  function recordarVitrina(v) {
    try {
      if (v && (Array.isArray(v.orden) || Array.isArray(v.opcionesEnTarjetas) || (v.activo && (v.gestionarCartas || Date.parse(v.hasta) > Date.now())))) window.GhostLab.localStorage.setItem(LS_VITRINA, JSON.stringify(v));
      else window.GhostLab.localStorage.removeItem(LS_VITRINA);
    } catch (e) { /* sin almacenamiento */ }
  }
  cargarRestaurantes(typeof RESTAURANTES !== "undefined" ? RESTAURANTES : []);

  function loadCart() {
    try {
      var raw = window.GhostLab.localStorage.getItem(LS_KEY);
      if (!raw) return {};
      var data = JSON.parse(raw);
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return {};
    }
  }

  function saveCart() {
    try {
      window.GhostLab.localStorage.setItem(LS_KEY, JSON.stringify(cart));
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
      window.GhostLab.localStorage.setItem(LS_ARMADOS, JSON.stringify(usados));
    } catch (e) { /* modo privado / cuota: no rompemos la app */ }
  }

  function loadArmados() {
    try {
      var data = JSON.parse(window.GhostLab.localStorage.getItem(LS_ARMADOS) || "{}");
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

  /* ---------------------- Categorías y búsqueda ---------------------- */
  // Las categorías que escribe cada negocio son muy variadas ("Comida rápida y
  // pescados", "Café y Repostería"...). Las agrupamos en pocas y claras.
  // cat = se busca en la categoría; sec = en los nombres de las secciones de la carta.
  var GRUPOS = [
    { k: "rapida", t: "Comida rápida", cat: /rapida|hamburgues|burger/, sec: /hamburgues|perro|salchipap|burger|alitas|paninis?|sandwich/ },
    { k: "pizza", t: "Pizza", cat: /pizza/, sec: /pizza/ },
    { k: "parrilla", t: "Parrilla", cat: /parrill|asad/, sec: /parrill|picada|al barril/ },
    { k: "mar", t: "Pescados y mar", cat: /pescad|marisc/, sec: /pescad|marisc|camaron|de mar/ },
    { k: "china", t: "China", cat: /china|chino/, sec: /arroz chino/ },
    { k: "mexicana", t: "Mexicana", cat: /mexican/, sec: /taco|birria|quesadill|enchilad|burrito/ },
    { k: "helados", t: "Helados y postres", cat: /helad|postre|reposter/, sec: /helad|oblea|copas?$/ },
    { k: "cafe", t: "Café", cat: /caf[e]|panader/, sec: /^cafes?$|capuchin|capuccin/ },
  ];
  var ESPECIALES = {
    todos: "Todos",
    abiertos: "Abiertos ahora",
    promos: "Promos",
    desayuno: "Desayunos",
    almuerzo: "Almuerzos",
  };

  function norm(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  // Grupos a los que pertenece un restaurante (se calcula una vez).
  function gruposDe(r) {
    if (r._grupos) return r._grupos;
    var cat = norm(r.cat), secs = (r.carta || []).map(function (s) { return norm(s.sec); });
    r._grupos = GRUPOS.filter(function (g) {
      return g.cat.test(cat) || secs.some(function (x) { return g.sec.test(x); });
    }).map(function (g) { return g.k; });
    return r._grupos;
  }

  function cumpleFiltro(r, f) {
    if (!f || f === "todos") return true;
    if (f === "abiertos") return abiertoSeguro(r);
    if (f === "promos") return promoVigente(r);
    if (f === "desayuno") return menuVigente(r, "desayuno");
    if (f === "almuerzo") return almuerzoVigente(r);
    return gruposDe(r).indexOf(f) !== -1;
  }

  function etiquetaFiltro(f) {
    if (ESPECIALES[f]) return ESPECIALES[f];
    var g = GRUPOS.filter(function (x) { return x.k === f; })[0];
    return g ? g.t : "Todos";
  }

  function categorias() {
    var cats = ["todos"];
    var abiertos = DATA.filter(abiertoSeguro).length;
    if (abiertos && abiertos < DATA.length) cats.push("abiertos");
    if (DATA.some(promoVigente)) cats.push("promos");
    if (DATA.some(function (r) { return menuVigente(r, "desayuno"); })) cats.push("desayuno");
    if (DATA.some(almuerzoVigente)) cats.push("almuerzo");
    GRUPOS.forEach(function (g) {
      if (DATA.some(function (r) { return gruposDe(r).indexOf(g.k) !== -1; })) cats.push(g.k);
    });
    return cats;
  }

  // Ícono y nombre corto de cada categoría para las pestañas de la vitrina.
  function iconoCategoria(k) {
    var t = norm(k === "todos" ? "todos" : etiquetaFiltro(k));
    var iconos = [["todos", "sg-categorias"], ["rapid", "sg-cat-rapida"], ["hambur", "sg-cat-rapida"], ["parrill", "sg-cat-parrilla"],
      ["asad", "sg-cat-parrilla"], ["mexic", "sg-cat-mexicana"], ["postre", "sg-cat-postres"], ["helad", "sg-cat-postres"],
      ["cafe", "sg-cat-cafe"], ["panader", "sg-cat-cafe"], ["pizza", "sg-cat-pizza"], ["pesc", "sg-cat-mar"], ["mar", "sg-cat-mar"],
      ["chin", "sg-cat-china"], ["granizad", "sg-cat-bebida"], ["bebid", "sg-cat-bebida"]];
    for (var i = 0; i < iconos.length; i++) if (t.indexOf(iconos[i][0]) !== -1) return iconos[i][1];
    return "sg-cat-plato";
  }
  function nombreCortoCategoria(t) {
    return String(t).replace(/^comida\s+/i, "").replace(/^helados y\s+/i, "").replace(/^pescados y\s+/i, "Pescados y ").replace(/^./, function (c) { return c.toUpperCase(); });
  }
  function renderChips() {
    var cats = categorias();
    if (cats.indexOf(filtroCategoria) === -1) filtroCategoria = "todos";
    elChips.innerHTML = cats.map(function (k) {
      var n = k === "todos" ? 0 : DATA.filter(function (r) { return cumpleFiltro(r, k); }).length;
      var nombre = etiquetaFiltro(k);
      return '<button type="button" class="chip" data-chip="' + esc(k) + '" aria-pressed="' + (k === filtroCategoria) + '" aria-label="' + esc(nombre) + '">' +
        '<svg class="sg-icon chip__ico" aria-hidden="true"><use href="#' + iconoCategoria(k) + '"/></svg>' +
        '<span class="chip__txt">' + esc(nombreCortoCategoria(nombre)) + "</span>" + (n ? ' <span class="chip__n">' + n + "</span>" : "") + "</button>";
    }).join("");
  }

  /* --------------------- Lista de restaurantes -------------------- */

  function matchBusqueda(r, q) {
    if (!q) return true;
    if (norm(r.nombre).indexOf(q) !== -1 || norm(r.cat).indexOf(q) !== -1) return true;
    for (var s = 0; s < r.carta.length; s++) {
      if (norm(r.carta[s].sec).indexOf(q) !== -1) return true;
      var items = r.carta[s].items;
      for (var i = 0; i < items.length; i++) {
        if (norm(items[i].n).indexOf(q) !== -1) return true;
      }
    }
    return false;
  }

  function restaurantesFiltrados() {
    var q = norm(termino.trim());
    return DATA.filter(function (r) { return cumpleFiltro(r, filtroCategoria) && matchBusqueda(r, q); });
  }

  // Platos de TODOS los restaurantes que coinciden con lo que se escribe.
  function platosQueCoinciden(q, max) {
    var out = [];
    DATA.forEach(function (r) {
      if (!cumpleFiltro(r, filtroCategoria)) return;
      (r.carta || []).forEach(function (s) {
        (s.items || []).forEach(function (it) {
          var n = norm(it.n), d = norm(it.d), sec = norm(s.sec);
          var peso = n.indexOf(q) === 0 ? 0 : n.indexOf(q) !== -1 ? 1 : sec.indexOf(q) !== -1 ? 2 : d.indexOf(q) !== -1 ? 3 : -1;
          if (peso < 0) return;
          // Llamarse "Hamburguesa…" o estar en la sección Hamburguesas vale igual para alternar locales.
          var fila = (peso < 3 ? 0 : 3) + (abiertoAhora(r) ? 0 : 10) + (it.agotado ? 20 : 0);
          out.push({ r: r, it: it, peso: peso, fila: fila, seccion: peso === 2 ? s.sec.replace(/\s*\(.*?\)/g, "") : "" });
        });
      });
    });
    out.sort(function (a, b) { return a.fila - b.fila || a.peso - b.peso || Number(!!b.it.foto) - Number(!!a.it.foto) || (a.it.p || 0) - (b.it.p || 0); });
    // Alterna los locales: que uno solo no llene toda la pantalla.
    var turnos = {};
    out.forEach(function (x) { var k = x.fila + "|" + x.r.id; x.turno = turnos[k] = (turnos[k] || 0) + 1; });
    out.sort(function (a, b) { return a.fila - b.fila || a.turno - b.turno; });
    return { lista: out.slice(0, max), total: out.length };
  }

  function resaltar(texto, q) {
    var t = String(texto || ""), i = norm(t).indexOf(q);
    if (!q || i < 0) return esc(t);
    return esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length));
  }

  function renderResultadosPlatos() {
    var sec = document.getElementById("resultados");
    var cont = document.getElementById("resultadosPlatos");
    if (!sec || !cont) return;
    var q = norm(termino.trim());
    if (q.length < 2) { sec.hidden = true; cont.innerHTML = ""; return; }
    var res = platosQueCoinciden(q, 24);
    sec.hidden = !res.total;
    document.getElementById("resultadosTitulo").textContent =
      res.total + (res.total === 1 ? " plato" : " platos") + " con “" + termino.trim() + "”";
    cont.innerHTML = res.lista.map(function (x) {
      var img = x.it.foto
        ? '<img class="res__img" src="' + esc(fotoMiniatura(x.it.foto)) + '" alt="" loading="lazy" decoding="async" />'
        : imagenProductoSinFoto(x.r, "res__img");
      var precio = x.it.p > 0 ? (tieneOpciones(x.it) ? "desde " : "") + money(x.it.p) : precioTxt(0);
      return '<button type="button" class="res' + (x.it.agotado || !abiertoAhora(x.r) ? " res--off" : "") + '" data-ir-rest="' + esc(x.r.id) + '" data-ir-item="' + esc(x.it.id) + '">' +
          img +
          '<span class="res__info"><span class="res__plato">' + resaltar(nombrePlato(x.r.id, x.it), q) + "</span>" +
            '<span class="res__rest">' + esc(x.r.nombre + (x.seccion ? " · " + x.seccion : "")) + (x.it.agotado ? " · Agotado" : !abiertoAhora(x.r) ? " · Cerrado" : "") + "</span></span>" +
          '<span class="res__precio">' + esc(precio) + "</span>" +
        "</button>";
    }).join("") +
      (res.total > res.lista.length ? '<p class="muted res__mas">Y ' + (res.total - res.lista.length) + " más. Escribe algo más específico para encontrarlo.</p>" : "");
  }

  // Sin resultados: se dice qué se buscó y se ofrecen categorías que sí tienen platos.
  function pintarSinResultados() {
    var q = termino.trim();
    $("#sinResultadosTexto").textContent = q ? "No encontramos “" + q + "” en los locales de hoy." : "No hay locales en esta categoría.";
    $("#sinResultadosIdeas").innerHTML = categorias().filter(function (k) { return k !== "todos" && k !== filtroCategoria; }).slice(0, 4)
      .map(function (k) { return '<button type="button" class="chip" data-idea="' + esc(k) + '">' + esc(etiquetaFiltro(k)) + "</button>"; }).join("");
  }

  // ¿El cliente está buscando o filtrando? Entonces mostramos solo resultados.
  function enModoFiltro() { return !!termino.trim() || filtroCategoria !== "todos"; }

  /* ---------------- Especiales de la semana (portada) ---------------- */
  // Qué locales salen y su texto: ESPECIALES_SEMANA en js/negocios.js.
  // Precio, foto y disponibilidad salen de la carta publicada.

  // Atemporal elige en su panel el producto, la foto y el mensaje.
  function especialAtemporal() {
    var r = DATA.find(function (local) { return local.id === "atemporal" && local.visible !== false; });
    var config = Object.assign({}, AJUSTES.vitrina?.especialAtemporal || {}, r?.promo?.especialAtemporal || {});
    if (!r || AJUSTES.vitrina?.especialAtemporal?.activo === false || config.activo === false) return null;
    var items = productosDisponibles(r).filter(function (it) { return Number(it.p) > 0; });
    if (!items.length) return null;
    var porId = function (id) { return items.find(function (it) { return it.id === id; }); };
    var elegidos = [];
    [/manzana.*ginger|ginger.*manzana/i, /fresa.*kiwi|kiwi.*fresa/i, /panini/i].forEach(function (patron) {
      var item = items.find(function (it) { return patron.test(it.n) && !elegidos.includes(it); });
      if (item) elegidos.push(item);
    });
    items.slice().sort(function (a,b) { return Number(!!b.foto)-Number(!!a.foto); }).forEach(function (it) {
      if (elegidos.length < 4 && !elegidos.includes(it)) elegidos.push(it);
    });
    if (Array.isArray(config.productos)) elegidos = config.productos.map(porId).filter(Boolean).slice(0, 3);
    var conFoto = function (it) { return it.foto; };
    var propia = /^https:\/\//i.test(config.fotoPersonalizada || "") ? config.fotoPersonalizada : "";
    var elegida = porId(config.portada);
    var portada = (elegida?.foto ? elegida : null) || elegidos.find(conFoto) || items.find(conFoto);
    return {
      r: r, config: config,
      item: elegida || elegidos[0],
      propia: propia, foto: propia || portada?.foto || "",
      ginger: items.some(function (it) { return /ginger/i.test(it.n); }),
    };
  }

  // Los especiales que se pueden mostrar ahora: primero los locales abiertos.
  function especialesVisibles(at) {
    return ESPECIALES_SEMANA.map(function (e) {
      if (e.rest === "atemporal") {
        if (!at || at.config.banner === false || !at.item) return null;
        // La foto debe ser del producto que se anuncia (o la que subió el negocio).
        return {r: at.r, it: at.item, foto: at.propia || at.item.foto || "", etiqueta: at.config.titulo, fondoClaro: e.fondoClaro, completa: e.completa,
          titulo: at.item.n.replace(/^Et\.\s*/, ""), texto: at.config.mensaje || (/ginger/i.test(at.item.n) ? e.texto : "")};
      }
      var r = DATA.find(function (local) { return local.id === e.rest && local.visible !== false; });
      var it = r && productosDisponibles(r).find(function (x) { return x.id === e.item && x.p > 0 && x.foto; });
      return it ? Object.assign({r: r, it: it, foto: it.foto}, e) : null;
    }).filter(Boolean).sort(function (a, b) {
      // Primero los que llenan el banner con su foto (vitrina), luego los abiertos.
      var fa = a.foto && !a.fondoClaro && !a.completa ? 1 : 0, fb = b.foto && !b.fondoClaro && !b.completa ? 1 : 0;
      return fb - fa || Number(abiertoAhora(b.r)) - Number(abiertoAhora(a.r));
    });
  }

  function especialHTML(e, i) {
    var portada = e.foto && !e.fondoClaro && !e.completa;
    return '<article class="especial' + (e.foto ? "" : " especial--sin-foto") + (portada ? " especial--portada" : "") + '">' +
      (e.foto ? '<span class="especial__panel"><img class="especial__foto' + (e.fondoClaro ? " especial__foto--clara" : "") + (e.completa ? " especial__foto--completa" : "") + '" src="' + esc(e.foto) + '"' + encuadreHTML(e.foto) +
        ' alt="" ' + (i ? 'loading="lazy" ' : "") + 'decoding="async"></span>' : "") +
      (portada ? "" : '<span class="especial__etiqueta">' + esc(e.etiqueta || "Especial de la semana") + "</span>") +
      '<span class="especial__local">' + (e.r.logo ? '<img src="' + esc(logoLiviano(e.r.logo)) + '" alt="" decoding="async">' : "") + esc(portada ? nombreCorto(e.r) : e.r.nombre) + "</span>" +
      '<h2 class="especial__titulo">' + esc(e.titulo) + "</h2>" +
      (e.texto ? '<p class="especial__texto">' + esc(e.texto) + "</p>" : "") +
      '<button type="button" class="especial__boton" data-ir-rest="' + esc(e.r.id) + '" data-ir-item="' + esc(e.it.id) + '" aria-label="' +
        esc((abiertoAhora(e.r) ? "Ver producto: " : "Consultar carta: ") + e.titulo + ", " + e.r.nombre) + '">' +
        // En la vitrina el botón muestra el precio, como en la imagen de Ivan.
        (portada ? (tieneOpciones(e.it) ? "Desde " : "") + esc(precioTxt(e.it.p)) : abiertoAhora(e.r) ? "Ver producto" : "Consultar carta") + "</button>" +
      '<b class="especial__precio">' + (tieneOpciones(e.it) ? "<small>desde</small> " : "") + esc(precioTxt(e.it.p)) + "</b></article>";
  }

  function renderEspeciales() {
    var zona = document.getElementById("especialAtemporal");
    if (!zona) return;
    if (enModoFiltro()) { zona.hidden = true; return; }
    var at = especialAtemporal();
    var lista = especialesVisibles(at);
    var html = lista.length ? '<div class="especiales__pista">' + lista.map(especialHTML).join("") + "</div>" : "";
    if (lista.length > 1) html += '<div class="especiales__puntos">' + lista.map(function (e, i) {
      return '<button type="button" data-especial="' + i + '" aria-label="Ver especial de ' + esc(e.r.nombre) + '"' + (i ? "" : ' aria-current="true"') + "></button>";
    }).join("") + "</div>";
    if (zona._html !== html) { zona.innerHTML = html; zona._html = html; }
    zona.hidden = !html;
    girarEspeciales(zona);
  }

  // Dentro de la carta de Atemporal, su especial va solo.
  function especialAtemporalCarta(r) {
    var at = r.id === "atemporal" && !enModoFiltro() ? especialAtemporal() : null;
    if (!at || at.config.banner === false) return "";
    return '<div class="at-hero">' +
      (at.foto ? '<img class="at-hero-photo" src="' + esc(at.foto) + '" alt="" loading="lazy" decoding="async">' : "") +
      '<span class="at-tag">' + esc(at.config.titulo || "Especial de la semana") + '</span><div class="at-brand">' +
      (r.logo ? '<img class="at-logo" src="' + esc(r.logo) + '" alt="" loading="lazy" decoding="async">' : "") +
      '<div><h2 class="at-name">' + esc(r.nombre) + '</h2><p class="at-sub">' + esc(r.cat || "Café y bebidas") + "</p></div></div>" +
      '<p class="at-slogan">' + esc(at.config.mensaje || (at.ginger ? "Refresca tu semana con nuestros Iced Ginger" : "Sabor que cambia tu rutina")) + "</p>" +
      '<div class="at-actions"><button type="button" class="at-cta" data-ir-rest="' + esc(r.id) + '"' + (at.item ? ' data-ir-item="' + esc(at.item.id) + '"' : "") + ">" +
        (abiertoAhora(r) ? "Pedir ahora" : "Consultar carta") + "</button></div></div>";
  }

  /* Rotación: cambia sola cada 6 segundos hasta que el cliente la toca. */
  var _especialTurno = null, _especialTocado = false;
  function especialActual(pista) {
    var paso = pista.children[1].offsetLeft - pista.children[0].offsetLeft;
    return paso ? Math.min(pista.children.length - 1, Math.round(pista.scrollLeft / paso)) : 0;
  }
  function irAEspecial(pista, i) {
    var destino = pista.children[i % pista.children.length];
    var quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    pista.scrollTo({left: destino.offsetLeft - pista.children[0].offsetLeft, behavior: quieto ? "auto" : "smooth"});
  }
  function girarEspeciales(zona) {
    var pista = zona.querySelector(".especiales__pista");
    if (!zona._eventos) {
      zona._eventos = true;
      ["pointerdown", "wheel", "focusin"].forEach(function (tipo) {
        zona.addEventListener(tipo, function () { _especialTocado = true; }, {passive: true});
      });
      zona.addEventListener("click", function (e) {
        var punto = e.target.closest("[data-especial]");
        if (punto) irAEspecial(zona.querySelector(".especiales__pista"), Number(punto.dataset.especial));
      });
      // "scroll" no burbujea: se escucha en captura.
      zona.addEventListener("scroll", function (e) {
        if (!e.target.matches?.(".especiales__pista") || e.target.children.length < 2) return;
        var actual = especialActual(e.target);
        zona.querySelectorAll("[data-especial]").forEach(function (b, i) {
          if (i === actual) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
        });
      }, {capture: true, passive: true});
    }
    if (_especialTurno || !pista || pista.children.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    _especialTurno = setInterval(function () {
      if (_especialTocado) { clearInterval(_especialTurno); return; }
      var p = zona.querySelector(".especiales__pista");
      if (document.hidden || zona.hidden || vistaActual || !p || p.children.length < 2 || p.matches(":hover")) return;
      var caja = p.getBoundingClientRect();
      if (!caja.height || caja.bottom < 0 || caja.top > innerHeight) return;
      // En computador caben dos: al llegar al final vuelve al primero.
      irAEspecial(p, p.scrollLeft + p.clientWidth >= p.scrollWidth - 4 ? 0 : especialActual(p) + 1);
    }, 6000);
  }

  function actualizarVista() {
    renderChips();
    var filtrando = enModoFiltro();
    elVistaInicio.classList.toggle("inicio--filtrado", filtrando);
    if (filtrando) document.querySelectorAll("[data-portada]").forEach(function (el) { el.hidden = true; });
    $("#almuerzos").hidden = filtrando;
    if (!filtrando) { renderPromos(); renderPopulares(); }
    renderEspeciales();
    renderResultadosPlatos();
    renderGrid();
    var n = restaurantesFiltrados().length;
    var coincidencias = $("#tituloCoincidencias");
    coincidencias.textContent = n + (n === 1 ? " local" : " locales");
    coincidencias.hidden = !filtrando;
    $("#filtrosResumen").hidden = filtroCategoria === "todos";
    $("#filtroActual").textContent = etiquetaFiltro(filtroCategoria);
    renderResumen();
  }

  function aplicarFiltro(k) {
    filtroCategoria = filtroCategoria === k && k !== "todos" ? "todos" : k;
    if (vistaActual) irAInicio();
    actualizarVista();
    if (filtroCategoria === "desayuno" || filtroCategoria === "almuerzo") irAResultados();
  }
  function limpiarFiltros() {
    filtroCategoria = "todos";
    termino = "";
    elBuscador.value = "";
    var l = document.getElementById("buscadorLimpiar");
    if (l) l.hidden = true;
    actualizarVista();
  }
  function irAResultados() {
    var platos = $("#resultados");
    var destino = !platos.hidden ? platos :
      $("#gridRestaurantes");
    if (destino) destino.scrollIntoView({block: "start", behavior: "smooth"});
  }

  function renderResumen() {
    var el = $("#resumenAbiertos");
    var abiertos = DATA.filter(abiertoAhora).length;
    el.hidden = enModoFiltro() || !DATA.length;
    el.textContent = abiertos === 1 ? "1 abierto ahora" : abiertos + " abiertos ahora";
    el.classList.toggle("locales__resumen--abiertos", abiertos > 0);
  }

  // Altura del encabezado (para que el buscador quede fijo justo debajo).
  function medirEncabezado() {
    var h = document.querySelector(".header");
    if (h && h.offsetHeight) document.documentElement.style.setProperty("--alto-header", h.offsetHeight + "px");
  }
  window.addEventListener("resize", medirEncabezado);
  // Al abrir, el encabezado todavía está oculto: se mide cuando aparece.
  if (window.ResizeObserver && document.querySelector(".header")) new ResizeObserver(medirEncabezado).observe(document.querySelector(".header"));
  medirEncabezado();

  // Etiqueta "Abierto · Hasta las 10 pm" / "Cerrado · Abre mañana 11 am".
  function estadoHTML(r, mostrarDetalle) {
    var e = estadoApertura(r);
    var clase = e.abierto ? (e.pronto || e.porConfirmar ? "state--soon" : "state--open") : "state--closed";
    return '<span class="state ' + clase + '"><span class="state__dot"></span>' + esc(e.texto) +
      (mostrarDetalle !== false && e.detalle ? '<span class="state__det"> · ' + esc(e.detalle) + "</span>" : "") + "</span>";
  }

  var LOCALES_EN_INICIO = 6;
  function renderGrid() {
    pintarDomicilioInicio();
    // Los abiertos primero (sin cambiar el orden entre ellos).
    var lista = restaurantesFiltrados();
    if (!AJUSTES.vitrina?.orden?.length) lista = lista
      .map(function (r, i) { return { r: r, i: i, a: abiertoAhora(r) ? 0 : 1 }; })
      .sort(function (x, y) { return x.a - y.a || x.i - y.i; })
      .map(function (x) { return x.r; });
    if (lista.length === 0) {
      elGrid.innerHTML = "";
      elSinResultados.hidden = false;
      pintarSinResultados();
      return;
    }
    elSinResultados.hidden = true;

    if (!enModoFiltro()) lista = lista.slice(0, LOCALES_EN_INICIO);
    var html = "";
    for (var i = 0; i < lista.length; i++) {
      var r = lista[i];
      // Destacados: la foto de un plato del local llena la tarjeta; sin fotos,
      // el logo como el negocio lo acomodó en el panel, o sus iniciales.
      var fotoLocal = fotoPortadaCarta(r);
      var cover = fotoLocal
        ? '<div class="card__cover card__cover--plato"><img class="card__foto" src="' + esc(fotoLocal) + '"' + encuadreHTML(fotoLocal) + ' alt="" ' + (i < 2 ? "" : 'loading="lazy" ') + 'decoding="async" /></div>'
        : r.logo && r.logoPos
        ? LogoGhost.recuadro(r, "card__cover", { mosaico: true, sinLazy: i < 2 })
        : '<div class="card__cover card__cover--fondo">' +
          (r.logo ? '<img class="card__foto" src="' + esc(r.logo) + '" alt="" ' + (i < 2 ? "" : 'loading="lazy" ') + 'decoding="async" />'
            : '<span class="card__initials">' + esc(iniciales(r.nombre)) + "</span>") + "</div>";

      var estado = estadoApertura(r);
      var menuHoy = almuerzoVigente(r) ? "Almuerzo de hoy" : menuVigente(r, "desayuno") ? "Desayuno de hoy" : "";
      html +=
        '<button type="button" class="card' + (estado.abierto ? "" : " card--cerrado") + (fotoLocal ? " card--foto" : "") + '" data-rest="' + esc(r.id) +
        '" title="' + esc(r.nombre + " · " + r.cat + " · " + r.tiempo) + '"' +
        ' aria-label="Ver la carta de ' + esc(r.nombre + ". " + estado.texto + (estado.detalle ? ". " + estado.detalle : "")) + '">' +
          cover + calificacionHTML(r, "card__calif") +
          '<div class="card__body">' +
            '<div class="card__name">' + esc(r.nombre) + "</div>" +
            '<div class="card__info">' + [r.tiempo && !/confirmar/i.test(r.tiempo) && '<span class="card__tiempo">' + iconoInicio("reloj") + esc(r.tiempo) + "</span>", r.cat && esc(r.cat)].filter(Boolean).join(" · ") + "</div>" +
            (promoVigente(r) ? '<div class="card__promo">' + esc(r.promo.texto) + "</div>" : "") +
            (menuHoy ? '<div class="card__horario">' + menuHoy + "</div>" : "") +
            '<div class="card__meta">' + estadoHTML(r, false) + '</div>' +
            (!estado.abierto && estado.detalle ? '<div class="card__horario">' + esc(estado.detalle) + "</div>" : "") +
          "</div>" +
        "</button>";
    }
    elGrid.innerHTML = html;
  }

  /* ----------------------- Carta del restaurante ------------------ */

  var barraLista;
  function abrirCarta(restId) {
    var r = findRest(restId);
    if (!r) return;
    if (vistaActual !== restId && !MODO_PANEL && !PREVIA && !/^#pedido=/.test(location.hash) && location.hash !== "#r=" + restId) {
      registrarRutaGhost("#r=" + encodeURIComponent(restId));
    }

    vistaActual = restId;
    marcarDestino("restaurantes");

    // Desayuno y almuerzo del día (si el restaurante los publicó hoy)
    var almuerzoBloque = menuHTML(r, "desayuno") + menuHTML(r, "almuerzo");

    var abiertos = _buscaCarta.rest === restId && !_buscaCarta.q && elVistaCarta.querySelector(".carta-grupo")
      ? Array.from(elVistaCarta.querySelectorAll(".carta-grupo[open]"), function (grupo) { return grupo.id; })
      : null;
    if (_buscaCarta.rest !== r.id) _buscaCarta = {rest:r.id, q:"", abiertos:null, categoria:"todas"};
    var categorias = [{id:"todas", nombre:"Todas"}].concat(r.carta.map(function (sec, i) {
      return {id:String(i), nombre:sec.sec};
    }));
    var filtrosCarta = r.id === "granizados-dbarrio" ? "" : '<nav class="carta-chips" aria-label="Categorías de la carta">' + categorias.map(function (cat) {
        return '<button type="button" class="chip" data-categoria-carta="' + cat.id + '" aria-pressed="' +
          (cat.id === _buscaCarta.categoria) + '">' + esc(cat.nombre) + '</button>';
      }).join("") + '</nav>';
    var secciones = "";
    for (var s = 0; s < r.carta.length; s++) {
      var sec = r.carta[s];
      var abierto = abiertos ? abiertos.includes("sec-" + s) : true;
      var platos = "";
      var itemsSeccion = ordenarConFotoPrimero(sec.items);
      for (var i = 0; i < itemsSeccion.length; i++) {
        platos += dishHTML(r, itemsSeccion[i], s === 0 && i < 2 ? "eager" : "lazy");
      }
      // Una categoría con un solo plato (y con foto) ocupa media fila, al lado de otra igual.
      var sola = sec.items.length === 1 && sec.items[0].foto && r.id !== "granizados-dbarrio";
      var nombreSec = '<span class="carta-grupo__nombre">' + esc(sec.sec) + '</span>';
      var atributos = ' id="sec-' + s + '" data-sec="' + s + '"';
      secciones += sola
        ? '<section class="section carta-grupo carta-grupo--media"' + atributos + '><h3 class="section__title carta-grupo__titulo">' +
            nombreSec + '</h3><div class="dishes">' + platos + '</div></section>'
        : '<details class="section carta-grupo"' + atributos + (abierto ? " open" : "") + '>' +
            '<summary class="section__title carta-grupo__titulo">' + nombreSec + '</summary><div class="dishes">' + platos + '</div></details>';
    }

    var buscaCartaHTML = r.id === "granizados-dbarrio" ? "" : '<div class="carta-nav" id="cartaNav"><div class="carta-nav__buscar">' +
      iconoInicio("buscar") + '<input type="search" id="buscaCarta" placeholder="Buscar en ' + esc(r.nombre) +
      '…" aria-label="Buscar en toda la carta" autocomplete="off" enterkeyhint="search" value="' + esc(_buscaCarta.q) + '"></div></div>';
    if (secciones) secciones =
      '<div class="carta-secciones">' + secciones + '</div>' +
      '<p class="empty" id="cartaVacia" role="status" hidden>No encontramos ese producto. <button type="button" class="btn-link" data-limpiar-carta>Ver toda la carta</button></p>';

    var portada = fotoPortadaCarta(r);
    elVistaCarta.innerHTML =
      (r.visible === false && !MODO_PANEL
        ? '<div class="previa-aviso"><strong>Vista previa.</strong> Este negocio aún no está publicado: los clientes no lo ven en la tienda. Se publica desde el panel.</div>'
        : "") +
      (MODO_PANEL
        ? '<div class="panel-aviso"><span><strong>Vista previa de tu negocio.</strong> ' +
            (r.visible === false ? "Aún no está publicado: tus clientes todavía no lo ven. Se publica desde tu panel." : "Así lo ven tus clientes.") + "</span>" +
            '<button type="button" class="btn-primary-sm" data-volver-panel>Volver a mi panel</button></div>'
        : "") +
      (secciones && !portada ? buscaCartaHTML : '') + '<div class="rest-head carta-rest-head' + (portada ? " carta-rest-head--portada" : "") + '">' +
        (portada ? '<img class="carta-portada__foto" src="' + esc(portada) + '"' + encuadreHTML(portada) + ' alt="" decoding="async" />' +
          (MODO_PANEL ? "" : '<button type="button" class="carta-foto-volver" data-back aria-label="Volver a restaurantes">' + iconoInicio("atras") + "</button>") : "") +
        (r.logo ? '<img class="carta-rest-logo" src="' + esc(r.logo) + '" alt="" width="128" height="96" decoding="async" />' : "") +
        "<div>" +
          '<h1 class="rest-head__name">' + esc(r.nombre) + "</h1>" + botonFavorito(r) +
          (r.cat || r.desc ? '<p class="rest-head__desc">' + esc(r.cat || r.desc) + "</p>" : "") +
          '<div class="rest-head__meta">' + calificacionHTML(r, "rest-head__calif") + (r.tiempo && !/confirmar/i.test(r.tiempo) ? '<span class="rest-head__tiempo">' + iconoInicio("reloj") + esc(r.tiempo) + "</span>" : "") +
            (domicilioVisible() ? '<span class="rest-head__domicilio">' + esc(domicilioVisible()) + "</span>" : "") +
            estadoHTML(r) +
            (r.visible === false ? "" : '<button type="button" class="btn-link" data-compartir="' + esc(r.id) + '">Compartir</button>') +
          "</div>" +
        "</div>" +
      "</div>" +
      (secciones && portada ? buscaCartaHTML : '') +
      (promoVigente(r) ? '<div class="promo-carta"><strong>' + esc(r.promo.texto) + "</strong>" + (r.promo.hasta ? ' <span class="muted">· hasta el ' + esc(r.promo.hasta.slice(8, 10) + "/" + r.promo.hasta.slice(5, 7)) + "</span>" : "") + "</div>" : "") +
      (window.GhostNegocios.NOTAS_CARTA[r.id] ? '<p class="nota-carta">' + esc(window.GhostNegocios.NOTAS_CARTA[r.id]) + "</p>" : "") +
      (r.id === "granizados-dbarrio" ? '<figure class="gd-anuncio"><button type="button" data-foto-ver="assets/granizados-dbarrio/afiche-960.webp" data-foto-titulo="Afiche de Granizados D’Barrio" aria-label="Ver el afiche completo de Granizados D’Barrio"><img src="assets/granizados-dbarrio/afiche-960.webp" srcset="assets/granizados-dbarrio/afiche-900.webp 900w, assets/granizados-dbarrio/afiche-960.webp 960w" sizes="(max-width: 1240px) 100vw, 960px" width="960" height="1051" alt="Granizados D’Barrio" loading="eager" decoding="async"></button></figure>' : "") +
      (r.id === "granizados-dbarrio" ? "" : especialAtemporalCarta(r)) +
      (r.id === "granizados-dbarrio" ? "" : almuerzoBloque) + (secciones ? filtrosCarta : "") +
      (cartaConLicor(r) ? AVISO_LICOR : "") + secciones;

    $("#estadoVideo")?.pause();
    elVistaInicio.hidden = true;
    elVistaCarta.hidden = false;
    window.scrollTo(0, 0);
    if (_buscaCarta.q || _buscaCarta.categoria !== "todas") filtrarCarta();
  }

  /* ---------------- Carta: buscador e índice de secciones ---------------- */
  var _buscaCarta = { rest: null, q: "", abiertos: null };

  // "granizado" también encuentra "granizada" y "granizados".
  function raices(t) {
    return t.split(/\s+/).filter(Boolean).map(function (w) {
      if (w.length < 5) return w;
      return w.replace(/(es|s)$/, "").replace(/[aeo]$/, "");
    });
  }
  function coincide(texto, rs) {
    for (var i = 0; i < rs.length; i++) if (texto.indexOf(rs[i]) === -1) return false;
    return true;
  }

  function filtrarCarta(q) {
    if (typeof q === "string") _buscaCarta.q = q;
    var t = norm(String(_buscaCarta.q || "").trim()), rs = raices(t), visibles = 0;
    var grupos = Array.from(elVistaCarta.querySelectorAll(".carta-grupo"));
    if (t && !_buscaCarta.abiertos) {
      _buscaCarta.abiertos = grupos.filter(function (grupo) { return grupo.open; })
        .map(function (grupo) { return grupo.id; });
    }
    grupos.forEach(function (grupo) {
      var n = 0;
      var todaSec = t && coincide(norm(grupo.querySelector(".carta-grupo__nombre").textContent), rs);
      grupo.querySelectorAll("[data-dish]").forEach(function (d) {
        var nom = d.querySelector(".dish__name"), des = d.querySelector(".dish__desc");
        var texto = (nom ? nom.textContent : "") + " " + (des ? des.textContent : "") + " " +
          (d.getAttribute("data-busqueda") || "");
        var ok = !t || todaSec || coincide(norm(texto), rs);
        d.hidden = !ok;
        if (ok) n++;
      });
      grupo.hidden = t ? n === 0 : _buscaCarta.categoria !== "todas" && grupo.dataset.sec !== _buscaCarta.categoria;
      if (t) grupo.open = n > 0;
      else if (_buscaCarta.abiertos) grupo.open = _buscaCarta.abiertos.includes(grupo.id);
      visibles += n;
    });
    if (!t) _buscaCarta.abiertos = null;
    var vacia = document.getElementById("cartaVacia");
    if (vacia) vacia.hidden = visibles > 0;
  }

  function opcionesEnTarjetas(restId) {
    var locales = AJUSTES.vitrina?.opcionesEnTarjetas;
    return Array.isArray(locales) && locales.includes(restId);
  }

  // Los platos con foto van primero dentro de cada sección, sin cambiar
  // el orden entre ellos ni el de la carta guardada.
  function ordenarConFotoPrimero(items) {
    return items.filter(function (it) { return it.foto; })
      .concat(items.filter(function (it) { return !it.foto; }));
  }

  function dishHTML(r, it, carga) {
    var imagenClase = it.foto ? " dish--foto" : " dish--sin-foto";
    var agotadoClase = it.agotado ? " dish--agotado" : "";
    var etiqueta = it.agotado ? ' <span class="agotado-tag">Agotado</span>' : "";
    var sePuedePedir = !it.agotado && abiertoAhora(r);
    // Interfaz nueva: con foto (menos Atemporal), nombre y precio van juntos encima de la foto.
    var sobre = it.foto && r.id !== "atemporal";
    return (
      '<div class="dish' + agotadoClase + imagenClase + '" data-dish data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '">' +
        fotoHTML(it, carga) + (sobre ? '<div class="dish__sobre">' : "") +
        '<div class="dish__info">' +
          msgHTML(it) +
          '<div class="dish__name">' + esc(it.n) + etiqueta + "</div>" +
          (it.d && norm(it.d).replace(/\.$/, "").trim() !== norm(it.n).trim() ? '<div class="dish__desc">' + esc(it.d) + "</div>" : "") +
        "</div>" +
        '<div class="dish__pie">' +
          '<div class="dish__price' + (it.p > 0 ? "" : " dish__price--confirmar") + '">' + esc((it.p > 0 && tieneOpciones(it) ? "desde " : "") + precioTxt(it.p)) + "</div>" +
          (sePuedePedir ? '<div class="dish__action"><button type="button" class="add-btn" data-producto-detalle data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '" aria-haspopup="dialog">Agregar</button></div>' : '<div class="dish__action"><span class="muted">' + (it.agotado ? "Agotado" : "Cerrado") + '</span></div>') +
        "</div>" + (sobre ? "</div>" : "") +
      "</div>"
    );
  }

  // Encuadre propio de una foto (js/negocios.js), para que el plato salga centrado.
  function encuadreHTML(url) {
    var marco = ENCUADRES[String(url).split("/").pop()];
    return marco ? ' style="object-view-box:inset(' + marco + ')"' : "";
  }

  // La misma tarjeta para cualquier plato fuera de su carta (portada): foto
  // cuadrada arriba y, debajo, nombre, negocio y precio. "p" puede traer un destino propio.
  function tarjetaPlato(r, p) {
    var estado = estadoApertura(r);
    var foto = p.foto
      ? '<img class="tarjeta-plato__foto" src="' + esc(fotoMiniatura(p.foto)) + '"' + encuadreHTML(p.foto) + ' alt="" loading="lazy" decoding="async" />'
      : p.menu ? "" : imagenProductoSinFoto(r, "tarjeta-plato__foto");
    var llena = !p.menu;
    return '<button type="button" class="tarjeta-plato' + (llena ? " tarjeta-plato--llena" : "") + '" data-rest-foto="' + esc(r.id) + '" ' +
        (p.destino || 'data-ir-rest="' + esc(r.id) + '" data-ir-item="' + esc(p.id) + '"') + ">" + foto +
      (llena ? '<span class="tarjeta-plato__sobre">' : "") + '<span class="tarjeta-plato__info"><strong>' + esc(p.menu ? p.n : nombrePlato(r.id, p)) + "</strong>" +
        '<span class="tarjeta-plato__local">' + esc(r.nombre) + "</span>" +
        (p.detalle ? '<span class="tarjeta-plato__detalle">' + esc(p.detalle) + "</span>" : "") + "</span>" +
      '<span class="tarjeta-plato__pie"><b>' + esc(p.precio || (p.p > 0 && tieneOpciones(p) ? "desde " : "") + precioTxt(p.p)) + "</b>" +
        (estado.abierto ? "" : '<span class="tarjeta-plato__local">' + esc(estado.detalle || estado.texto) + "</span>") +
      "</span>" + (llena ? "</span>" : "") + "</button>";
  }
  // De a dos por fila: si sobra una tarjeta, no se muestra para no dejar un hueco.
  function enPares(lista) {
    return lista.length > 1 && lista.length % 2 ? lista.slice(0, -1) : lista;
  }

  // Portada de la carta: la primera foto de plato del local, la misma que ya sale en su carta.
  // Atemporal y D'Barrio no la llevan: sus fotos van sobre blanco o tienen su afiche.
  function fotoPortadaCarta(r) {
    if (r.id === "atemporal" || r.id === "granizados-dbarrio") return "";
    var it = productosDisponibles(r).find(function (x) { return x.foto && !x.agotado; });
    return it ? it.foto : "";
  }

  // Mensaje del negocio en el producto (solo si decidió mostrarlo).
  function msgHTML(it) {
    var m = it && it.msg;
    if (!m || m.mostrar === false || !String(m.texto || "").trim()) return "";
    return '<span class="dish__msg">' + esc(String(m.texto).trim()) + "</span>";
  }

  // Sin foto del plato: el logo del restaurante o sus iniciales. Nunca un dibujo de relleno.
  function imagenProductoSinFoto(r, clase) {
    var logo = r.logo
      ? '<img class="producto-ilustrado__logo" src="' + esc(r.logo) +
        '" alt="" loading="lazy" decoding="async" onerror="this.hidden=true" />'
      : "";
    return '<span class="' + clase + ' producto-ilustrado" aria-hidden="true"><span>' +
      esc(iniciales(r.nombre)) + "</span>" + logo + "</span>";
  }

  var miniaturasObleas = new Set("bf-lim-cerezada bf-lim-hierbabuena bf-lim-maracuya bf-michelada bs-helado he-affogato he-crujiente he-ensalada he-fantasia he-festival he-fresas-crema he-frutal he-frutos-amarillos he-frutos-rojos he-malteada he-maracumango he-michelada-mango he-queso he-sunday mi-oceano mi-osito mi-payasito ob-nachos sa-deditos sa-panzerotti sa-sandwich-ranchero so-queso sp-especial wa-especial".split(" "));
  function fotoMiniatura(url) {
    var archivo = /^assets\/obleas-y-mas\/([\w-]+)\.webp$/.exec(url);
    return archivo && miniaturasObleas.has(archivo[1]) ? "assets/obleas-y-mas/mini/" + archivo[1] + ".webp" : url;
  }

  elVistaCarta.addEventListener("toggle", function (e) {
    var grupo = e.target;
    if (!grupo.open || !grupo.matches(".carta-grupo")) return;
    grupo.querySelectorAll("img[data-src]").forEach(function (img) {
      img.src = img.dataset.src;
      img.removeAttribute("data-src");
    });
  }, true);

  // Foto del plato (si la subieron en el panel). Carga diferida: no gasta datos
  // hasta que el cliente baja hasta ese plato. Sin foto, el plato va solo con texto.
  function fotoHTML(it, carga) {
    if (!it.foto) return "";
    var atributo = carga === "plegado" ? "data-src" : "src";
    return '<img class="dish__foto" ' + atributo + '="' + esc(fotoMiniatura(it.foto)) + '"' + encuadreHTML(it.foto) + ' alt="' + esc(it.n) +
      '" loading="' + (carga === "eager" ? "eager" : "lazy") + '" decoding="async" width="128" height="128" data-foto-ver="' + esc(it.foto) + '" title="Ver foto" />';

  }

  // ¿El plato ofrece opciones a elegir (grupos tipo salsa)?
  function tieneOpciones(it) {
    return Array.isArray(it.opciones) && it.opciones.length > 0;
  }

  // Adiciones de la sección donde está el plato (queso extra, tocineta…).
  function empaquesDe(r,it) {
    var c = r?.promo?.empaques;
    if (r.id === "atemporal" || !c?.activo || c.ids.includes(it.id)) return [];
    var propia = Object.prototype.hasOwnProperty.call(c.porProducto || {},it.id);
    if(!propia && Array.isArray(c.productos) && !c.productos.includes(it.id)) return [];
    var permitidos = propia ? c.porProducto[it.id] : c.ids;
    return (r.carta || []).flatMap(s=>s.items || []).filter(p=>c.ids.includes(p.id) && permitidos.includes(p.id) && !p.agotado && Number(p.p)>=0).map(p=>({n:"Empaque: "+p.n,precio:Number(p.p),foto:p.foto,id:p.id,d:p.d}));
  }
  function adicionesDe(r, it, conAgotadas) {
    var carta = (r && r.carta) || [];
    for (var s = 0; s < carta.length; s++) {
      var items = carta[s].items || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === it.id) {
          return (carta[s].adiciones || []).filter(function (a) { return a && a.n && (conAgotadas || !a.agotado); }).concat(empaquesDe(r,it));
        }
      }
    }
    return [];
  }
  // ¿Alguna opción de este grupo cambia el precio del plato?
  function grupoTienePrecios(g) {
    return (g.opciones || []).some(function (op) { return Number(op.precio) > 0; });
  }

  // Selector de opciones + botón "Agregar" para un plato (ej. salsa o tamaño).
  var detalleProducto = $("#productoDetalle");
  function abrirProducto(restId, itemId) {
    var r = findRest(restId), it = r && findItem(restId, itemId);
    if (!it || it.agotado || !abiertoAhora(r)) return;
    detalleProducto.innerHTML = '<div class="sg-dialog-head"><button type="button" class="sg-iconbtn" data-producto-cerrar aria-label="Volver">' +
      iconoInicio("atras") + '</button><img src="assets/inicio/ghost.webp" alt="" width="43" height="36"><span>Servicios <b>Ghost</b></span></div>' +
      (it.foto ? '<img class="detalle-foto" src="' + esc(it.foto) + '" alt="" decoding="async">' : '') +
      '<h2 id="productoDetalleTitulo">' + esc(it.n) + '</h2>' +
      (it.d ? '<p class="detalle-desc">' + esc(it.d) + '</p>' : '') +
      '<div class="detalle-precio"><strong>' + esc(precioTxt(it.p)) + '</strong><div class="detalle-cantidad"><span class="sr-only">Cantidad</span><span class="detalle-stepper"><button type="button" data-detalle-qty="-1" aria-label="Quitar uno">−</button><input data-producto-cantidad type="number" min="1" max="99" value="1" inputmode="numeric" aria-label="Cantidad"><button type="button" data-detalle-qty="1" aria-label="Agregar uno">+</button></span></div></div>' +
      opcionesPlatoHTML(r, it, true, true, true);
    detalleProducto.showModal();
    actualizarTotalPlato(detalleProducto.querySelector(".dish-opc"));
  }

  function opcionesPlatoHTML(r, it, selectorTarjetas, sePuedePedir, detalle) {
    var html = '<div class="dish-opc' + (selectorTarjetas ? " opciones-tarjetas" : "") + '" data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '">';
    var gruposOpc = it.opciones || [];
    var montoInicial = it.p + ((selectorTarjetas || r.id === "atemporal") ? gruposOpc.reduce(function (total, grupo) {
      var primera = (grupo.opciones || []).find(function (op) { return !op.agotado; });
      return total + (Number(primera?.precio) || 0);
    },0) : 0);
    var faltanOpciones = false;
    for (var gi = 0; gi < gruposOpc.length; gi++) {
      var g = gruposOpc[gi];
      var ops = Array.isArray(g.opciones) ? g.opciones : [];
      if (r.id === "atemporal" && /\bpaninis?\b/.test(norm(it.n)) && norm(g.nombre).trim() === "tamano" && ops.length >= 2) {
        var primerTamano = ops.findIndex(function(op){return !op.agotado;});
        faltanOpciones = faltanOpciones || primerTamano < 0;
        html += '<fieldset class="at-chantilly at-ginger at-panini"' + (sePuedePedir?"":" disabled") + '><legend>'+esc(g.nombre)+'</legend><div class="at-chantilly-grid">' +
          ops.map(function(op,oi){
            var extra=Number(op.precio)||0;
            return '<label><input type="radio" data-opc="'+gi+'" name="at-panini-'+esc(it.id)+'-'+gi+'" value="'+esc(op.n)+'"'+(oi===primerTamano?' checked':'')+(op.agotado?' disabled':'')+'><span><b>'+esc(op.n)+'</b><small>'+esc(op.agotado?"Agotado":precioTxt(it.p+extra))+'</small></span></label>';
          }).join("")+'</div></fieldset>';
        continue;
      }
      if (r.id === "atemporal" && ops.length === 2 && ops.some(function(op){return /^gingers?$/.test(norm(op.n).trim());}) && ops.some(function(op){return /^bretana$/.test(norm(op.n).trim());})) {
        var primeraBebida = ops.findIndex(function(op){return !op.agotado;});
        faltanOpciones = faltanOpciones || primeraBebida < 0;
        var precioBebida = grupoTienePrecios(g);
        html += '<fieldset class="at-chantilly at-ginger"' + (sePuedePedir?"":" disabled") + '><legend>¿Ginger o Bretaña?</legend><div class="at-chantilly-grid">' +
          ops.map(function(op,oi){
            var extra=Number(op.precio)||0;
            return '<label><input type="radio" data-opc="'+gi+'" name="at-ginger-'+esc(it.id)+'-'+gi+'" value="'+esc(op.n)+'"'+(oi===primeraBebida?' checked':'')+(op.agotado?' disabled':'')+'><span><b>'+esc(op.n)+'</b>'+(op.agotado?'<small>Agotado</small>':precioBebida?'<small>'+esc(money(it.p+extra))+'</small>':'')+'</span></label>';
          }).join("")+'</div></fieldset>';
        continue;
      }
      if (r.id === "atemporal" && norm(g.nombre) === "chantilly" && ops.length === 2 && ops.some(function(op){return /^sin\s+chantilly/i.test(op.n);}) && ops.some(function(op){return /^con\s+chantilly/i.test(op.n);})) {
        var primeraChantilly = ops.findIndex(function(op){return !op.agotado;});
        faltanOpciones = faltanOpciones || primeraChantilly < 0;
        html += '<fieldset class="at-chantilly"><legend>Chantilly <small>(opcional)</small></legend><div class="at-chantilly-grid">' +
          ops.map(function(op,oi){
            var sin = /^sin\s+chantilly/i.test(op.n), extra = Number(op.precio)||0;
            var icono = sin ? '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><path d="M7.5 24.5l17-17"/></svg>' : '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3c-1 4 7 6 5 10 5 1 5 6 2 8 6 2 6 8 0 8H9c-7 0-7-6-1-8-3-3-1-7 4-8-3-3 4-7 4-10Z" fill="#fff0d5" stroke="#d4ab65"/><path d="M12 13c3 2 6 2 9 0M8 21c5 2 10 2 15 0" stroke="#b9915b"/></svg>';
            return '<label><input type="radio" data-opc="'+gi+'" name="at-chantilly-'+esc(it.id)+'-'+gi+'" value="'+esc(op.n)+'"'+(oi===primeraChantilly?' checked':'')+(op.agotado?' disabled':'')+'>'+icono+'<span><b>'+esc(op.n)+'</b><small>'+esc(op.agotado?"Agotado":extra?money(it.p+extra):"Sin costo adicional")+'</small></span></label>';
          }).join("")+'</div></fieldset>';
        continue;
      }
      if (selectorTarjetas) {
        var esTamano = norm(g.nombre) === "tamano";
        var primeraDisponible = ops.findIndex(function (op) { return !op.agotado; });
        faltanOpciones = faltanOpciones || primeraDisponible < 0;
        html += '<fieldset class="opciones-tarjetas__grupo"' + (sePuedePedir ? "" : " disabled") + '><legend>' +
          esc(g.nombre || "Opción") + '</legend><div class="opciones-tarjetas__opciones">' +
          ops.map(function (op, oi) {
            var extra = Number(op.precio) || 0;
            var precio = esTamano ? '<strong data-precio-tamano>' + esc(precioTxt(montoInicial - (Number(ops[primeraDisponible]?.precio) || 0) + extra)) + '</strong>'
              : extra ? '<strong>' + esc((extra > 0 ? "+" : "") + money(extra)) + '</strong>' : '';
            return '<label><input type="radio" name="opciones-tarjetas-' + esc(it.id) + '-' + gi + '" data-opc="' + gi + '" value="' + esc(op.n) + '"' +
              (oi === primeraDisponible ? " checked" : "") + (op.agotado ? " disabled" : "") + '><span>' + esc(op.n) + precio +
              (op.agotado ? '<small>Agotado</small>' : '') + '</span></label>';
          }).join("") + '</div></fieldset>';
        continue;
      }
      // Si el grupo cambia el precio, mostramos el PRECIO TOTAL de cada opción
      // (base + extra); si no, solo el nombre (ej. salsa, proteína).
      var conPrecio = grupoTienePrecios(g);
      html += '<label class="dish-opc__label">' + esc(g.nombre || "Opción") + "</label>" +
              '<select class="dish-opc__select" data-opc="' + gi + '">';
      for (var oi = 0; oi < ops.length; oi++) {
        var op = ops[oi];
        if (op.agotado) continue;
        var etq = conPrecio ? " — " + money(it.p + (Number(op.precio) || 0)) : "";
        html += '<option value="' + esc(op.n) + '">' + esc(op.n) + etq + "</option>";
      }
      html += "</select>";
    }
    // Adiciones (opcionales, se pueden marcar varias): cada una suma su precio.
    var adic = selectorTarjetas && !sePuedePedir ? [] : adicionesDe(r, it);
    var empaques = empaquesDe(r,it);
    adic = adic.filter(function(a){return !empaques.some(function(p){return p.n===a.n;});});
    if (adic.length) {
      html += '<details class="dish-adic" data-adic-box>' +
        '<summary>Agregar adiciones <span class="dish-adic__n" data-adic-n></span></summary>' +
        '<div class="dish-adic__lista">' +
        adic.map(function (a) {
          return '<label class="dish-adic__op"><input type="checkbox" data-adic value="' + esc(a.n) + '" data-precio="' + (Number(a.precio) || 0) + '" />' +
            "<span>" + esc(a.n) + "</span>" +
            '<span class="dish-adic__precio">' + (a.precio > 0 ? "+ " + esc(money(a.precio)) : "Gratis") + "</span></label>";
        }).join("") +
        "</div></details>";
    }
    if (detalle) {
      var packs = r.id === "granizados-dbarrio" ? [] : empaquesCheckout(r, it);
      if (packs.length) html += '<fieldset class="detalle-empaque"><legend>Empaque</legend><div class="checkout-pack-options">' +
        [{id:"",n:"Sin empaque adicional",precio:0}].concat(packs).map(function (pack) {
          return '<label><input type="radio" name="detalle-empaque" value="' + esc(pack.id) + '"' + (pack.id ? "" : " checked") + '>' +
            (pack.foto ? '<img src="' + esc(fotoMiniatura(pack.foto)) + '" alt="" loading="lazy">' : iconoInicio("bolsa")) +
            '<span><b>' + esc(pack.n.replace(/^Empaque: /, "")) + '</b><small>' + esc(pack.precio ? "+ " + money(pack.precio) : "Sin costo") + '</small></span></label>';
        }).join("") + '</div></fieldset>';
      if (r.id !== "atemporal" || groupedCart().some(function (g) { return g.rest.id !== "atemporal"; })) html += '<label class="detalle-nota">Notas del pedido <small>(opcional)</small><input class="field__input" data-producto-nota maxlength="120" placeholder="Ej. Sin cebolla, salsa aparte…"></label>';
    }
    html += '<button type="button" class="add-btn dish-opc__add" data-opc-add ' +
      'data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '"' +
      ((selectorTarjetas || r.id === "atemporal") && (!sePuedePedir || faltanOpciones) ? ' disabled' : '') + '>' +
      ((selectorTarjetas || (r.id === "atemporal" && (empaques.length || /at-chantilly/.test(html)))) ? !sePuedePedir || faltanOpciones ? 'Producto no disponible' : 'Agregar · ' + esc(precioTxt(montoInicial)) : 'Agregar') + '</button>';
    return html + "</div>";
  }

  // Construye la línea "plato + opciones elegidas" con el precio ACTUAL.
  // elecciones = valor elegido por cada grupo (en orden). Devuelve null si
  // alguna opción ya no existe o está agotada (ej. al repetir un pedido viejo).
  function armarCombo(r, it, elecciones, adiciones, surtido) {
    var extra = 0, valores = [], grupos = it.opciones || [];
    for (var gi = 0; gi < grupos.length; gi++) {
      var g = grupos[gi] || {}, val = elecciones[gi];
      if (!val && r.id === "granizados-dbarrio" && g.nombre === "Sabor") continue;
      var op = (g.opciones || []).filter(function (o) { return o.n === val && !o.agotado; })[0];
      if (!op) return null;
      extra += Number(op.precio) || 0;
      valores.push(val);
    }
    // Adiciones elegidas (con el precio de HOY; si alguna ya no está, no se arma).
    var disponibles = adicionesDe(r, it), elegidas = [];
    var pedidas = Array.isArray(adiciones) ? adiciones : [];
    if (r.id === "atemporal") pedidas = pedidas.filter(n => !/^Empaque: /i.test(n));
    for (var ai = 0; ai < pedidas.length; ai++) {
      var ad = disponibles.filter(function (a) { return a.n === pedidas[ai]; })[0];
      if (!ad) return null;
      extra += Number(ad.precio) || 0;
      elegidas.push(ad.n);
    }
    var sufijo = valores.join(", ");
    var conAdic = elegidas.length ? " + " + elegidas.join(" + ") : "";
    var mezcla = r.id === "granizados-dbarrio" && Array.isArray(surtido)
      ? GOMITAS_DBARRIO.filter(function (g) { return surtido.includes(g); }) : [];
    if (mezcla.length) {
      var porcion = findItem(r.id, "gd-gomas");
      if (!porcion || porcion.agotado) return null;
      extra += porcion.p;
      conAdic += " + porción de gomitas (" + mezcla.join(", ") + ", según disponibilidad)";
    }
    // id único por combinación: así "4 alitas BBQ" y "4 alitas Maracuyá" no se mezclan.
    return {
      id: it.id + "--" + slug(sufijo + (elegidas.length ? " mas " + elegidas.join(" ") : "") + (mezcla.length ? " gomitas " + mezcla.join(" ") : "")),
      n: it.n + (sufijo ? " (" + sufijo + ")" : "") + conAdic,
      d: it.d || "",
      p: it.p + extra,
      _combo: true,
      foto: grupos[0]?.opciones?.find(o => o.n === valores[0])?.foto || it.foto || "",
      _base: it.id,
      _surtido: mezcla,
      _elec: valores,
      _adic: elegidas,
    };
  }

  elVistaCarta.addEventListener("change", function (e) {
    if (e.target.matches("[data-vaso-tamano], [data-vaso-gomas], [data-vaso-empaque]")) {
      actualizarVasoDbarrio(e.target.closest("[data-vaso-dbarrio]"));
    }
  });

  function vasoDbarrioHTML(r, productos) {
    var dia = ahoraColombia().dia;
    var finDeSemana = dia === 0 || dia === 6;
    var gomas = findItem(r.id, "gd-gomas");
    var habilitado = abiertoAhora(r) && !MODO_PANEL;
    var disponibles = productos.filter(function (it) { return !it.agotado; });
    var sabores = SABORES_DBARRIO;
    var inicial = disponibles.find(function (it) { return it.id === "gd-12"; }) || disponibles[0];
    var busqueda = productos.map(function (it) { return it.n; }).concat(
      sabores.map(function (sabor) { return sabor.n; })
    ).join(" ");
    return '<div class="vaso-dbarrio vaso-dbarrio--pedido" data-vaso-dbarrio data-montando data-vaso-vista="foto" data-dish data-busqueda="' + esc(busqueda) + '">' +
      '<div class="barra-espera" role="status"><img src="assets/granizados-dbarrio/barra/vacio.webp" alt="" width="409" height="415"><span>Preparando el vaso…</span></div>' +
      '<div class="vaso-dbarrio__presentacion">' +
        '<figure class="vaso-dbarrio__foto-referencia">' +
          '<div class="vaso-dbarrio__toma">' +
            '<img src="assets/granizados-dbarrio/barra/vacio.webp" alt="Vaso de Granizados D’Barrio sobre hielo" width="840" height="840" decoding="async">' +
            '<div class="vaso-dbarrio__llenado" aria-hidden="true">' +
              '<img src="assets/granizados-dbarrio/vaso-con-hielo.webp" alt="" width="840" height="840" decoding="async">' +
              '<span class="vaso-dbarrio__tinte"></span></div>' +
            '<div class="vaso-dbarrio__caida" aria-hidden="true">' +
              '<i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>' +
          '<figcaption><span data-vaso-vista-resumen></span><small>Vista ilustrativa</small></figcaption></figure>' +
        '<div class="vaso-dbarrio__vistas" role="group" aria-label="Vista del granizado">' +
          '<button type="button" data-vaso-ver="foto" aria-pressed="true">Vista interactiva</button>' +
          '<button type="button" data-vaso-ver="panorama" aria-pressed="false">Vista panorámica</button></div>' +
        '<div class="barra-panorama" role="group" aria-label="Desplazar la vista">' +
          '<button type="button" data-pan="-28" aria-label="Mover vista a la izquierda">‹</button>' +
          '<span>Arrastra para explorar</span>' +
          '<button type="button" data-pan="28" aria-label="Mover vista a la derecha">›</button></div>' +
        '<div class="vaso-dbarrio__ficha"><span data-vaso-ficha></span><strong data-vaso-nombre></strong></div>' +
      '</div>' +
      '<div class="vaso-dbarrio__controles">' +
        '<h4 class="dish__name">Arma tu <em>vaso</em></h4>' +
        '<fieldset class="vaso-dbarrio__grupo"><legend>Tamaño o presentación</legend>' +
          '<div class="vaso-dbarrio__medidas">' +
          disponibles.map(function (it) {
            var nombre = it.id === "gd-fruta" ? "Con fruta" : it.id.slice(3) + " oz";
            return '<label><input type="radio" name="tamano-dbarrio" data-vaso-tamano value="' + esc(it.id) + '"' +
              (it === inicial ? " checked" : "") + '><span><strong>' + esc(nombre) + '</strong><small>' +
              esc(money(it.p)) + '</small></span></label>';
          }).join("") + '</div></fieldset>' +
        '<fieldset class="vaso-dbarrio__grupo"><legend>Sabor</legend>' +
          (!finDeSemana ? '<p class="dish__desc">Elige tu sabor preferido. Entre semana el local confirma cuáles tres preparó hoy.</p>' : '') +
          '<div class="vaso-dbarrio__sabores" data-vaso-sabores>' +
          sabores.map(function (sabor) {
            return '<button type="button" aria-pressed="false" data-vaso-confirmar="' + (finDeSemana ? "no" : "si") + '" data-vaso-sabor="' + esc(sabor.n) +
              '" style="--sabor-a:' + esc(sabor.color) + ';--sabor-b:' + esc(sabor.color2 || sabor.color) +
              '"><span aria-hidden="true"></span><strong>' + esc(sabor.n) + '</strong></button>';
          }).join("") + '</div></fieldset>' +
        '<fieldset class="vaso-dbarrio__grupo"><legend>Extras</legend><div class="vaso-dbarrio__extras">' +
          (gomas && !gomas.agotado ? '<label class="vaso-dbarrio__extra"><input type="checkbox" data-vaso-gomas>' +
            '<span><strong>Gomitas</strong><small>Porción surtida</small></span><b>+' + esc(money(gomas.p)) + '</b></label>' : "") +
          (r.promo?.empaques?.activo === false ? '' : '<label class="vaso-dbarrio__extra"><input type="checkbox" data-vaso-empaque checked>' +
            '<span><strong>Para llevar</strong><small>Tapa y bolsa</small></span><b data-vaso-empaque-precio></b></label>') +
        '</div></fieldset>' +
        '<div class="vaso-dbarrio__compra"><div><span>Total del vaso</span><output data-vaso-total aria-live="polite"></output></div>' +
          '<button type="button" class="add-btn vaso-dbarrio__listo" data-vaso-listo' +
            (habilitado ? "" : ' data-vaso-cerrado') + ' disabled>' +
            (habilitado ? "Elige un sabor" : "Pedidos no disponibles") + '</button></div>' +
        '<p data-vaso-estado role="status"></p></div>' +
      '<div class="barra-agregado" data-vaso-agregado hidden>' +
        '<strong data-vaso-confirmacion tabindex="-1"></strong>' +
        '<p data-vaso-agregado-detalle></p>' +
        '<div class="barra-agregado__acciones">' +
          '<button type="button" data-vaso-otro>Armar otro granizado</button>' +
          '<button type="button" data-vaso-ver-pedido>Ver mi pedido</button>' +
          '<button type="button" data-vaso-igual>Agregar otro igual</button>' +
        '</div></div></div>';
  }

  function cambiarVistaVasoDbarrio(box, vista) {
    box.dataset.vasoVista = vista;
    box.querySelectorAll("[data-vaso-ver]").forEach(function (boton) {
      boton.setAttribute("aria-pressed", String(boton.dataset.vasoVer === vista));
    });
  }

  function actualizarVasoDbarrio(box) {
    var tamano = (box.querySelector("[data-vaso-tamano]:checked") || {}).value || "";
    var marcado = box.querySelector('[data-vaso-sabor][aria-pressed="true"]');
    var sabor = marcado && SABORES_DBARRIO.find(function (s) { return s.n === marcado.dataset.vasoSabor; });
    var gomas = box.querySelector("[data-vaso-gomas]:checked");
    var it = findItem("granizados-dbarrio", tamano);
    var porcion = gomas && findItem("granizados-dbarrio", "gd-gomas");
    var empaque = box.querySelector("[data-vaso-empaque]")?.checked;
    var boton = box.querySelector("[data-vaso-listo]");
    box.dataset.vasoMedida = tamano.slice(3);
    box.classList.toggle("vaso-dbarrio--lleno", !!(it && marcado));
    box.classList.toggle("vaso-dbarrio--gomas", !!(it && porcion));
    box.classList.remove("vaso-dbarrio--sellado");
    box.style.setProperty("--granizado-a", sabor ? sabor.color : "#78d5ee");
    box.style.setProperty("--granizado-b", sabor ? sabor.color2 || sabor.color : "#78d5ee");
    var elegido = marcado ? marcado.dataset.vasoSabor : "";
    var repetirLlenado = box.dataset.vasoFotoSabor && box.dataset.vasoFotoSabor !== elegido;
    box.dataset.vasoFotoSabor = elegido;
    box.dataset.vasoFotoColor = sabor && !sabor.color2 ? "tinte" : "original";
    box.querySelector("[data-vaso-vista-resumen]").textContent = elegido
      ? elegido + (porcion ? " + gomitas" : "") : "Vaso escarchado";
    var llenado = box.querySelector(".vaso-dbarrio__llenado");
    if (repetirLlenado && elegido && llenado.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      llenado.getAnimations().forEach(function (animacion) { animacion.cancel(); });
      llenado.animate([{ clipPath: "inset(46% 0 0)" }, { clipPath: "inset(0)" }],
        { duration: 800, easing: "cubic-bezier(.22,.72,.15,1)" });
    }
    var empaquePrecio = it ? Number(it.opciones.find(g => g.nombre === "Empaque")?.opciones[1]?.precio) || 0 : 0;
    var total = it ? it.p + (empaque ? empaquePrecio : 0) + (porcion ? porcion.p : 0) : 0;
    if (box.querySelector("[data-vaso-empaque-precio]")) box.querySelector("[data-vaso-empaque-precio]").textContent = empaquePrecio ? "+" + money(empaquePrecio) : "";
    box.querySelector("[data-vaso-total]").textContent = it ? money(total) : "—";
    box.querySelector("[data-vaso-ficha]").textContent = !it ? "" : tamano === "gd-fruta" ? "Con fruta" : tamano.slice(3) + " oz";
    box.querySelector("[data-vaso-nombre]").textContent = marcado ? marcado.dataset.vasoSabor : "Elige un sabor";
    if (boton.hasAttribute("data-vaso-cerrado")) return;
    boton.disabled = !it || !marcado;
    boton.textContent = !it ? "Elige un vaso" : !marcado ? "Elige un sabor" : "Agregar al pedido";
    box.querySelector("[data-vaso-estado]").textContent = "";
  }

  function terminarVasoDbarrio(box) {
    var r = findRest("granizados-dbarrio");
    var it = findItem(r.id, (box.querySelector("[data-vaso-tamano]:checked") || {}).value);
    var sabor = box.querySelector('[data-vaso-sabor][aria-pressed="true"]');
    var boton = box.querySelector("[data-vaso-listo]");
    if (!it || it.agotado || !sabor || boton.disabled || MODO_PANEL || !abiertoAhora(r)) return;
    var empaque = box.querySelector("[data-vaso-empaque]")?.checked;
    var porcion = box.querySelector("[data-vaso-gomas]:checked") && findItem(r.id, "gd-gomas");
    var elecciones = it.opciones.map(function (g) {
      return g.nombre === "Sabor" ? sabor.dataset.vasoSabor + (sabor.dataset.vasoConfirmar === "si" ? " (por confirmar)" : "") : g.opciones[empaque ? 1 : 0].n;
    });
    var mezcla = porcion && box.dataset.surtido ? box.dataset.surtido.split("|") : [];
    var combo = armarCombo(r, it, elecciones, [], mezcla);
    if (!combo || (porcion && porcion.agotado)) return;
    almuerzosArmados[combo.id] = { restId: r.id, item: combo };
    setQty(r.id, combo.id, getQty(r.id, combo.id) + 1);
    if (porcion && !mezcla.length) setQty(r.id, porcion.id, getQty(r.id, porcion.id) + 1);
    refreshCart();
    if (porcion) repintarPlato(r.id, porcion.id);

    var confirmacion = box.querySelector("[data-vaso-agregado]");
    var cantidad = getQty(r.id, combo.id);
    var mensaje = confirmacion.querySelector("[data-vaso-confirmacion]");
    mensaje.textContent = cantidad === 1 ? "Granizado agregado" : cantidad + " granizados iguales en tu pedido";
    confirmacion.querySelector("[data-vaso-agregado-detalle]").textContent = combo.n;
    box.classList.add("vaso-dbarrio--sellado");
    box.dispatchEvent(new Event("vaso-agregado"));
    confirmacion.hidden = false;
    box.querySelector(".vaso-dbarrio__controles").hidden = true;
    var pasos = box.querySelector(".barra-pasos");
    if (pasos) pasos.hidden = true;
    mensaje.focus({preventScroll:true});
    confirmacion.scrollIntoView({block:"nearest"});
  }

  function prepararOtroVaso(box) {
    var gomas = box.querySelector("[data-vaso-gomas]");
    if (gomas) gomas.checked = false;
    box.querySelectorAll("[data-vaso-sabor]").forEach(function (sabor) {
      sabor.setAttribute("aria-pressed", "false");
    });
    box.querySelector("[data-vaso-agregado]").hidden = true;
    box.querySelector(".vaso-dbarrio__controles").hidden = false;
    var pasos = box.querySelector(".barra-pasos");
    if (pasos) pasos.hidden = false;
    cambiarVistaVasoDbarrio(box, "foto");
    actualizarVasoDbarrio(box);
    box.dispatchEvent(new Event("vaso-reiniciar"));
    if (pasos) pasos.querySelector("button").focus();
  }

  // Lee las opciones elegidas de un plato y lo agrega al carrito como línea única.
  function agregarPlatoConOpciones(restId, itemId) {
    var r = findRest(restId);
    var it = r ? findItem(restId, itemId) : null;
    if (!r || !it || it.agotado || !abiertoAhora(r)) return;
    var cont = detalleProducto?.open ? detalleProducto.querySelector('.dish-opc') : elVistaCarta.querySelector('.dish-opc[data-item="' + cssId(itemId) + '"]');
    if (!cont) return;

    var elecciones = [];
    cont.querySelectorAll("select[data-opc], input[data-opc]:checked").forEach(function (sel) {
      elecciones[Number(sel.getAttribute("data-opc"))] = sel.value;
    });
    var adic = [].map.call(cont.querySelectorAll("[data-adic]:checked"), function (c) { return c.value; });
    var combo = tieneOpciones(it) || adic.length ? armarCombo(r, it, elecciones, adic) : it;
    if (!combo) return;
    var detalle = cont.closest("#productoDetalle");
    var cantidad = detalle ? Math.max(1, Math.min(99, Math.trunc(Number(detalle.querySelector("[data-producto-cantidad]").value) || 1))) : 1;
    var clave = cartKey(r.id, combo.id);
    var nota = cont.querySelector("[data-producto-nota]")?.value.trim();
    var empaque = cont.querySelector('[name="detalle-empaque"]:checked');
    if (cart[clave] && ((nota && nota !== notaDe(clave)) || (empaque && empaque.value !== (empaquesCart[clave] || "")))) {
      toast("Ya tienes este producto en el carrito. Edita su nota o empaque desde Tu pedido.");
      return;
    }
    if (combo !== it) almuerzosArmados[combo.id] = { restId: r.id, item: combo };
    if (empaque?.value) empaquesCart[clave] = empaque.value;
    if (nota) notasCart[clave] = nota;
    setQty(r.id, combo.id, getQty(r.id, combo.id) + cantidad);
    guardarNotas();
    if (detalle) { detalle.close(); toast(it.n + " agregado al pedido", 2800, "toast-app--producto"); }
    refreshCart();
    repintarPlato(r.id, it.id);
    // Listo para el siguiente: sin adiciones marcadas.
    cont.querySelectorAll("[data-adic]:checked").forEach(function (c) { c.checked = false; });
    var sinPack = cont.querySelector("[data-pack-none]"); if(sinPack) sinPack.checked = true;
    var caja = cont.querySelector("[data-adic-box]");
    if (caja) caja.open = false;
    actualizarTotalPlato(cont);

    // Feedback breve en el botón.
    var btn = cont.querySelector("[data-opc-add]");
    if (btn) {
      var antes = btn.textContent;
      btn.textContent = "Agregado";
      btn.classList.add("add-btn--ok");
      setTimeout(function () { btn.textContent = antes; btn.classList.remove("add-btn--ok"); }, 1200);
    }
  }

  // Muestra en el botón el total con las adiciones marcadas ("Agregar · $14.000").
  function actualizarTotalPlato(cont) {
    if (!cont) return;
    var r = findRest(cont.getAttribute("data-rest"));
    var it = r ? findItem(r.id, cont.getAttribute("data-item")) : null;
    var btn = cont.querySelector("[data-opc-add]");
    if (!it || !btn) return;
    var marcadas = cont.querySelectorAll("[data-adic]:checked");
    var n = cont.querySelector("[data-adic-n]");
    if (n) n.textContent = marcadas.length ? "(" + marcadas.length + ")" : "";
    var selectorTarjetas = cont.classList.contains("opciones-tarjetas");
    if (btn.disabled) return;
    if (!marcadas.length && !selectorTarjetas && !cont.querySelector("[data-pack-total], .at-chantilly")) { btn.textContent = "Agregar"; return; }
    var total = it.p;
    cont.querySelectorAll("select[data-opc], input[data-opc]:checked").forEach(function (sel) {
      var g = (it.opciones || [])[Number(sel.getAttribute("data-opc"))] || {};
      var op = (g.opciones || []).filter(function (o) { return o.n === sel.value; })[0];
      if (op?.foto && r.id === "doble-capricho" && detalleProducto.contains(cont)) {
        var imagen = detalleProducto.querySelector(".detalle-foto");
        if (imagen) {
          imagen.src = op.foto;
          imagen.alt = it.n + " · " + op.n;
        }
      }
      total += op ? Number(op.precio) || 0 : 0;
    });
    if (selectorTarjetas && cont.querySelector("[data-precio-tamano]")) {
      var indice = it.opciones.findIndex(function (g) { return norm(g.nombre) === "tamano"; });
      var tamanos = it.opciones[indice].opciones;
      var control = cont.querySelector('[data-opc="' + indice + '"]:checked');
      var elegido = tamanos.find(function (op) { return op.n === control?.value; });
      var sinTamano = total - (Number(elegido?.precio) || 0);
      cont.querySelectorAll("[data-precio-tamano]").forEach(function (precio, i) {
        precio.textContent = precioTxt(sinTamano + (Number(tamanos[i].precio) || 0));
      });
    }
    marcadas.forEach(function (c) { total += Number(c.getAttribute("data-precio")) || 0; });
    var packTotal = cont.querySelector("[data-pack-total]"); if(packTotal) packTotal.textContent = "Total del pedido: "+money(total);
    if (cont.closest("#productoDetalle")) {
      var cantidad = Math.max(1, Math.min(99, Math.trunc(Number($("#productoDetalle [data-producto-cantidad]").value) || 1)));
      var empaque = cont.querySelector('[name="detalle-empaque"]:checked');
      if (empaque?.value) total += empaquesCheckout(r, it).find(function (p) { return p.id === empaque.value; })?.precio || 0;
      detalleProducto.querySelector(".detalle-precio strong").textContent = precioTxt(total);
      btn.textContent = "Agregar al pedido · " + precioTxt(total * cantidad);
    } else btn.textContent = "Agregar · " + (selectorTarjetas ? precioTxt(total) : money(total));
  }
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.matches("[data-adic],[data-opc],[data-pack-none],[name=detalle-empaque]")) actualizarTotalPlato(t.closest(".dish-opc"));
  });

  detalleProducto.addEventListener("input", function (e) {
    if (e.target.matches("[data-producto-cantidad]")) actualizarTotalPlato(detalleProducto.querySelector(".dish-opc"));
  });

  // slug sencillo para construir ids de combinación.
  // Los botones llevan data-* con el restaurante y el plato, para que la
  // delegación de eventos sepa a qué actuar sin necesidad de re-enganchar.
  function controlHTML(r, it, qty) {
    if (!abiertoAhora(r)) {
      return '<button type="button" class="add-btn" disabled>Agregar</button>';
    }
    if (it.agotado) {
      return '<button type="button" class="add-btn" disabled>Agotado</button>';
    }
    if (qty <= 0) {
      return '<button type="button" class="add-btn" data-add data-rest="' + esc(r.id) +
             '" data-item="' + esc(it.id) + '" aria-label="Agregar ' + esc(it.n) + '">+</button>';
    }
    return stepperHTML(r.id, it, qty);
  }

  function stepperHTML(restId, it, qty) {
    return (
      '<div class="stepper">' +
        '<button type="button" class="stepper__btn" data-dec data-rest="' + esc(restId) +
          '" data-item="' + esc(it.id) + '" aria-label="Quitar uno de ' + esc(it.n) + '">−</button>' +
        '<span class="stepper__qty">' + qty + "</span>" +
        '<button type="button" class="stepper__btn" data-inc data-rest="' + esc(restId) +
          '" data-item="' + esc(it.id) + '" aria-label="Agregar uno de ' + esc(it.n) + '">+</button>' +
      "</div>"
    );
  }

  /* ------------------ Menú del día (desayuno / almuerzo) ------------------ */
  // El mismo armador sirve en la carta del restaurante y en la ventana que se
  // abre desde "Menú del día" del inicio. Todo se lee desde la caja
  // [data-menu-box] (restaurante + tipo), así pueden convivir varias.

  var _cajaN = 0;

  function menuHTML(r, tipo, enVentana) {
    if (!menuVigente(r, tipo)) return "";
    var M = MENUS[tipo], a = r[M.campo];
    var caja = "m" + (++_cajaN);
    // Puede no tener grupos: un menú fijo ("lo que hay hoy") con su precio.
    var grupos = Array.isArray(a.grupos) ? a.grupos : [];

    var gruposHTML = "";
    for (var gi = 0; gi < grupos.length; gi++) {
      var g = grupos[gi];
      var ops = Array.isArray(g.opciones) ? g.opciones : [];
      var multiple = g.tipo === "multiple";
      var obligatorio = grupoMenuObligatorio(g);
      var opsHTML = "";
      for (var oi = 0; oi < ops.length; oi++) {
        var op = ops[oi];
        if (op.agotado) continue; // lo que hoy no hay, no se muestra
        var etqPrecio = (typeof op.precio === "number" && op.precio > 0)
          ? ' <span class="alm-op__precio">' + esc(money(op.precio)) + "</span>" : "";
        opsHTML +=
          '<label class="alm-op">' +
            '<input type="' + (multiple ? "checkbox" : "radio") + '" name="' + caja + "-g" + gi + '" ' +
              'value="' + esc(op.n) + '" />' +
            "<span>" + esc(op.n) + etqPrecio + "</span>" +
          "</label>";
      }
      // Visibilidad condicional: el grupo puede depender de otra elección.
      var condAttr = "", ocultoInicial = "";
      if (g.mostrarSi && g.mostrarSi.grupo && g.mostrarSi.valor) {
        condAttr = ' data-mostrar-si-grupo="' + esc(g.mostrarSi.grupo) + '"' +
          ' data-mostrar-si-valor="' + esc(g.mostrarSi.valor) + '"';
        ocultoInicial = " hidden";
      }
      gruposHTML +=
        '<div class="alm-grupo" data-alm-grupo="' + gi + '" data-tipo="' + (multiple ? "multiple" : "unico") + '"' +
          condAttr + ocultoInicial + ">" +
          '<div class="alm-grupo__nombre">' + esc(g.nombre) +
            (obligatorio ? ' <span class="muted">(elige 1)</span>'
              : ' <span class="muted">(' + (multiple ? "los que quieras" : "elige 1") + " o ninguno)</span>") +
          "</div>" +
          '<div class="alm-ops">' + (opsHTML || '<span class="muted">Hoy no hay</span>') + "</div>" +
        "</div>";
    }

    var abierto = abiertoAhora(r);
    return (
      '<div class="almuerzo' + (enVentana ? " almuerzo--ventana" : "") + '" data-menu-box data-rest="' + esc(r.id) + '" data-tipo="' + tipo + '">' +
        (a.foto ? '<img class="almuerzo__foto" src="' + esc(a.foto) + '" alt="' + esc(a.titulo || M.titulo) + '" loading="lazy" decoding="async" data-foto-ver data-foto-titulo="' + esc(a.titulo || M.titulo) + '" />' : "") +
        '<div class="almuerzo__head">' +
          '<h3 class="section__title">' + esc(a.titulo || M.titulo) + "</h3>" +
          (a.precio ? '<span class="almuerzo__precio">' + esc(money(a.precio)) + "</span>" : "") +
        "</div>" +
        (enVentana ? '<p class="muted almuerzo__rest">' + esc(r.nombre) + " · " + estadoHTML(r) + "</p>" : "") +
        (a.desc ? '<p class="almuerzo__desc">' + esc(a.desc) + "</p>" : "") +
        (grupos.some(function (g) { return !grupoMenuObligatorio(g); })
          ? '<p class="almuerzo__nota">¿No quieres algo? Déjalo sin marcar y no te lo llevamos.</p>' : "") +
        gruposHTML +
        '<div class="sg-menu-total"><span>Total <strong data-menu-total>' + esc(precioTxt(a.precio)) + '</strong></span>' +
        '<button type="button" class="add-btn almuerzo__btn" data-menu-add' + (abierto ? "" : " disabled") + ">" +
          (abierto ? "Agregar al pedido" : "Cerrado") +
        "</button></div>" +
        '<p class="almuerzo__error" data-menu-msg role="alert"></p>' +
      "</div>"
    );
  }

  // ¿Hay que escoger sí o sí en este grupo? Solo si define el precio, o si el
  // restaurante lo marcó como obligatorio. Lo demás el cliente lo puede dejar.
  function grupoMenuObligatorio(g) {
    if (!g) return false;
    if (g.obligatorio) return true;
    return (g.opciones || []).some(function (o) { return typeof o.precio === "number" && o.precio > 0; });
  }

  // Tocar otra vez lo marcado lo quita: un círculo de "elige 1 o ninguno" no se puede soltar solo.
  var menuMarcado = null;
  document.addEventListener("pointerdown", function (e) {
    var campo = e.target.closest?.("[data-menu-box] .alm-op")?.querySelector('input[type="radio"]');
    menuMarcado = campo?.checked ? campo : null;
  });
  document.addEventListener("click", function (e) {
    if (e.target !== menuMarcado) return;
    var caja = menuMarcado.closest("[data-menu-box]"), menu = findRest(caja.dataset.rest)?.[MENUS[caja.dataset.tipo].campo];
    if (!grupoMenuObligatorio(menu?.grupos[Number(menuMarcado.closest("[data-alm-grupo]").dataset.almGrupo)])) {
      menuMarcado.checked = false;
      actualizarVisibilidadMenu(caja);
    }
    menuMarcado = null;
  });

  // Muestra/oculta los grupos condicionales según lo elegido.
  // Ej: el grupo "Sopa" solo se ve si en "Opción" se eligió "Completo (con sopa)".
  function actualizarVisibilidadMenu(box) {
    if (!box) return;
    var r = findRest(box.getAttribute("data-rest"));
    var a = r && r[MENUS[box.getAttribute("data-tipo")].campo];
    var grupos = a && a.grupos ? a.grupos : [];
    var valoresPorGrupo = {};
    box.querySelectorAll("[data-alm-grupo]").forEach(function (gEl) {
      var def = grupos[Number(gEl.getAttribute("data-alm-grupo"))] || {};
      var marcado = gEl.querySelector("input:checked");
      if (marcado) valoresPorGrupo[def.nombre] = marcado.value;
    });
    box.querySelectorAll("[data-mostrar-si-grupo]").forEach(function (gEl) {
      var cumple = valoresPorGrupo[gEl.getAttribute("data-mostrar-si-grupo")] === gEl.getAttribute("data-mostrar-si-valor");
      gEl.hidden = !cumple;
      // Si se oculta, desmarcamos sus opciones para no arrastrar elecciones viejas.
      if (!cumple) gEl.querySelectorAll("input:checked").forEach(function (c) { c.checked = false; });
    });
    if (a) box.querySelector("[data-menu-total]").textContent = precioTxt(precioDelMenu(box, a));
  }

  // La opción con precio sustituye el precio base tanto en pantalla como en la bolsa.
  function precioDelMenu(box, menu) {
    var precio = menu.precio || 0;
    box.querySelectorAll("[data-alm-grupo]:not([hidden]) input:checked").forEach(function (campo) {
      var grupo = menu.grupos[Number(campo.closest("[data-alm-grupo]").dataset.almGrupo)];
      var opcion = grupo?.opciones?.find(function (o) { return o.n === campo.value; });
      if (typeof opcion?.precio === "number" && opcion.precio > 0) precio = opcion.precio;
    });
    return precio;
  }

  // Lee lo escogido y agrega el desayuno/almuerzo armado al carrito.
  function agregarMenu(box) {
    if (!box) return false;
    var tipo = box.getAttribute("data-tipo"), M = MENUS[tipo];
    var r = findRest(box.getAttribute("data-rest"));
    if (!r || !menuVigente(r, tipo) || !abiertoAhora(r)) return false;
    var a = r[M.campo];
    var err = box.querySelector("[data-menu-msg]");
    var grupos = a.grupos || [];
    var elecciones = [], faltan = [];


    var gruposEl = box.querySelectorAll("[data-alm-grupo]");
    for (var i = 0; i < gruposEl.length; i++) {
      var gEl = gruposEl[i];
      if (gEl.hidden) continue; // grupo condicional que no aplica
      var def = grupos[Number(gEl.getAttribute("data-alm-grupo"))] || {};

      var marcados = gEl.querySelectorAll("input:checked");
      if (!marcados.length) {
        // Lo que el cliente deja sin marcar NO se le lleva ("Sin principio").
        // Solo es obligatorio lo que define el precio (ej. Menú o Especial).
        if (grupoMenuObligatorio(def)) faltan.push(def.nombre || "una opción");
        else elecciones.push({ indice: Number(gEl.getAttribute("data-alm-grupo")), grupo: def.nombre, valores: [], sin: true });
        continue;
      }
      var vals = [];
      for (var m = 0; m < marcados.length; m++) {
        var val = marcados[m].value;
        vals.push(val);
      }
      elecciones.push({ indice: Number(gEl.getAttribute("data-alm-grupo")), grupo: def.nombre, valores: vals });
    }

    if (faltan.length) {
      if (err) { err.classList.remove("almuerzo__error--ok"); err.textContent = "Falta escoger: " + faltan.join(", ") + "."; }
      return false;
    }
    if (err) err.textContent = "";

    var resumen = elecciones.map(function (e) {
      return e.sin ? "Sin " + String(e.grupo || "").toLowerCase() : e.valores.join(", ");
    }).join(" · ");
    var item = {
      id: tipo + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      n: (a.titulo || M.titulo) + (resumen ? " (" + resumen + ")" : ""),
      d: "",
      p: precioDelMenu(box, a),
      foto: a.foto || "",
      _almuerzo: true,   // "menú del día": vence al terminar el día
      _menu: tipo,
      _seleccionesMenu: elecciones,
    };
    almuerzosArmados[item.id] = { restId: r.id, item: item };
    setQty(r.id, item.id, 1);
    refreshCart();

    if (err) { err.textContent = M.nombre.charAt(0).toUpperCase() + M.nombre.slice(1) + " agregado"; err.classList.add("almuerzo__error--ok"); }
    box.querySelectorAll("input:checked").forEach(function (c) { c.checked = false; });
    actualizarVisibilidadMenu(box);
    return true;
  }

  /* ---------- Ventana para armar el menú desde el inicio ---------- */
  var elMenuSheet = document.getElementById("menuSheet");
  var elMenuBody = document.getElementById("menuBody");

  function abrirMenuVentana(restId, tipo) {
    var r = findRest(restId);
    if (!r || !elMenuSheet || !menuVigente(r, tipo)) { if (r) abrirCarta(restId); return; }
    document.getElementById("menuTitle").textContent = tipo === "almuerzo" ? "Arma tu corrientazo" : "Arma tu desayuno";
    elMenuBody.innerHTML = menuHTML(r, tipo, true) +
      '<button type="button" class="btn-link menu-ver-carta" data-menu-carta="' + esc(r.id) + '">Ver la carta completa de ' + esc(r.nombre) + "</button>";
    elMenuSheet.hidden = false;
    document.body.classList.add("no-scroll");
    elMenuBody.scrollTop = 0;
    elMenuSheet.querySelector("[data-menu-close].icon-btn").focus({preventScroll:true});
  }
  function cerrarMenuVentana() {
    if (!elMenuSheet || elMenuSheet.hidden) return;
    elMenuSheet.hidden = true;
    elMenuBody.innerHTML = "";
    if (elSheet.hidden && (!elTrack || elTrack.hidden)) document.body.classList.remove("no-scroll");
  }

  function irAInicio(conservarRuta) {
    vistaActual = null;
    marcarDestino("inicio");
    PREVIA = null;
    if (!conservarRuta && /^#r=/.test(location.hash)) reemplazarRutaGhost("");
    elVistaCarta.hidden = true;
    elVistaCarta.innerHTML = "";
    elVistaInicio.hidden = false;
    window.scrollTo(0, 0);
  }

  /* --------------------------- Barra carrito ---------------------- */

  function refreshCart(sinRepintar) {
    if(enviandoPedido)return;
    var n = totalProductos();
    var insignia = $("#cartaCount");
    if (insignia) { insignia.textContent = n; insignia.hidden = n === 0; }
    var cantidad = n === 1 ? "1 producto" : n + " productos";
    var importe = n > 0 ? money(totalPesos()) : "";
    $("#pedidoInicioTotal").textContent = importe || money(0);
    var dockPedido = document.querySelector('.sg-dock [data-destino="pedido"]');
    dockPedido.dataset.cantidad = n ? String(n) : "";
    dockPedido.setAttribute("aria-label", "Mi pedido, " + cantidad);
    $("#cartBtnTop").setAttribute("aria-label", n > 0 ? "Ver mi pedido, " + cantidad + ", " + importe : "Ver mi pedido");
    if (n <= 0) {
      elCartBar.hidden = true;
    } else {
      elCartBar.hidden = false;
      elCartBarCount.textContent = String(n);
      elCartBarProductos.textContent = cantidad;
      elCartBarTotal.textContent = importe;
    }
    actualizarFab();
    // No repintar si la hoja está mostrando la confirmación de envío.
    if (!sinRepintar && !elSheet.hidden && !_mostrandoConfirmacion) renderSheet();
  }

  // Tras cambiar una cantidad, repinta SOLO el control del plato afectado,
  // tanto en la carta como en la lista del carrito. Como usamos delegación,
  // no hay que re-enganchar eventos: basta con cambiar el HTML.
  function repintarPlato(restId, itemId) {
    var r = findRest(restId);
    var it = findItem(restId, itemId);
    if (!r || !it) return;
    var qty = getQty(restId, itemId);

    // En la carta
    var nodo = elVistaCarta.querySelector('[data-dish][data-item="' + cssId(itemId) + '"]');
    if (nodo) {
      var slot = nodo.querySelector(".dish__action");
      if (slot && !slot.querySelector("[data-producto-detalle]")) slot.innerHTML = controlHTML(r, it, qty);
      // Platos con opciones no tienen stepper propio; su selector no se toca.
    }
  }

  // Escapa un id para usarlo dentro de un selector CSS (sin depender de CSS.escape).
  function cssId(id) {
    return String(id).replace(/["\\]/g, "\\$&");
  }

  /* ----------------------- Hoja inferior (sheet) ------------------ */

  var navegacion = $(".sg-dock");
  function openSheet() {
    pasoPedido = 1;
    $("#sheet .sheet__panel").append(navegacion);
    try { renderSheet(); } catch (e) {
      elSheetBody.innerHTML =
        '<p class="cart-empty">Hubo un problema al mostrar el pedido. Toca la X para cerrar.</p>';
    }
    elSheet.hidden = false;
    marcarDestino("pedido");
    document.body.classList.add("no-scroll");
  }

  function closeSheet() {
    if(enviandoPedido)return;
    $("#explorador").before(navegacion);
    elSheet.hidden = true;
    marcarDestino(vistaActual ? "restaurantes" : "inicio");
    document.body.classList.remove("no-scroll");
    _mostrandoConfirmacion = false;
  }

  /* ---------------------- Datos guardados del cliente ------------------- */
  var LS_CLIENTE = "ghost_cliente_v1";     // nombre, teléfono, dirección, barrio
  var LS_ULTIMO = "ghost_ultimo_v1";       // último pedido (para "repetir")
  var LS_MIS_PEDIDOS = "ghost_mis_pedidos_v1"; // códigos recientes (seguimiento)

  function leerLS(clave, defecto) {
    try { var v = JSON.parse(window.GhostLab.localStorage.getItem(clave)); return v == null ? defecto : v; }
    catch (e) { return defecto; }
  }
  function escribirLS(clave, valor) {
    try { window.GhostLab.localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin espacio */ }
  }

  /* ------------------------ Domicilio por barrio ------------------------ */
  // Lista configurada en el panel (Ajustes → Domicilios). Vacía = el
  // domicilio se confirma por WhatsApp, como siempre.
  function barriosDomicilio() {
    var d = AJUSTES.domicilios;
    return d && Array.isArray(d.barrios) ? d.barrios.filter(function (b) { return b && b.n; }) : [];
  }
  // Rangos de hora con tarifa propia: [{ desde:"18:00", hasta:"23:30", p:5000 }].
  function horariosDomicilio() {
    var d = AJUSTES.domicilios;
    return d && Array.isArray(d.horarios)
      ? d.horarios.filter(function (h) { return h && h.desde && h.hasta; })
      : [];
  }
  function minutosDeHora(txt) {
    var m = String(txt || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    var h = Number(m[1]), mi = Number(m[2]);
    return h > 23 || mi > 59 ? null : h * 60 + mi;
  }
  function minutosAhoraColombia() {
    try {
      var s = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Bogota", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
      return minutosDeHora(s);
    } catch (e) {
      var d = new Date(Date.now() - 5 * 3600000);
      return d.getUTCHours() * 60 + d.getUTCMinutes();
    }
  }
  // Tarifa del horario que aplica ahora (o null si ninguno).
  function tarifaHorario() {
    var ahora = minutosAhoraColombia(), lista = horariosDomicilio();
    if (ahora == null || !lista.length) return null;
    for (var i = 0; i < lista.length; i++) {
      var d = minutosDeHora(lista[i].desde), h = minutosDeHora(lista[i].hasta);
      if (d == null || h == null) continue;
      // Los rangos pueden cruzar la medianoche (ej. 18:00 → 02:00).
      var dentro = h >= d ? (ahora >= d && ahora <= h) : (ahora >= d || ahora <= h);
      if (dentro) return Number(lista[i].p) || 0;
    }
    return null;
  }
  var BARRIO_OTRO = "__otro__";
  function tarifaBarrio(nombre) {
    var lista = barriosDomicilio();
    for (var i = 0; i < lista.length; i++) if (lista[i].n === nombre) return Number(lista[i].p) || 0;
    return null; // no está en la lista: se confirma
  }
  // Lo que se cobra de domicilio: manda el horario; si no, el barrio.
  function tarifaDomicilio(nombre) {
    var horario = tarifaHorario();
    if (horario != null) return horario;
    return nombre ? tarifaBarrio(nombre) : null;
  }

  // Lo que el cliente ve antes de dar su dirección: "Domicilio $ 3.000".
  function domicilioVisible() {
    var ahora = tarifaHorario();
    if (ahora != null) return "Domicilio " + (ahora > 0 ? money(ahora) : "gratis");
    var precios = barriosDomicilio().map(function (b) { return Number(b.p) || 0; });
    return precios.length ? "Domicilio desde " + money(Math.min.apply(null, precios)) : "";
  }

  // En el inicio, antes de escoger: cuánto cuesta el domicilio.
  function pintarDomicilioInicio() {
    var el = $("#domicilioInicio"), texto = domicilioVisible();
    if (!texto) {
      var precios = horariosDomicilio().map(function (h) { return Number(h.p) || 0; });
      if (precios.length) texto = "Domicilio desde " + money(Math.min.apply(null, precios));
    }
    el.hidden = !texto || enModoFiltro();
    el.innerHTML = texto ? iconoInicio("envio") + "<span>" + esc(texto) + "</span>" : "";
  }

  // Código del pedido que se está armando (el mismo para copiar y enviar).
  var codigoActual = null, enviandoPedido = false;
  ["click","change","submit","keydown"].forEach(t=>document.addEventListener(t,function(e){if(enviandoPedido){e.preventDefault();e.stopImmediatePropagation();}},true));
  function codigoPedido() {
    if (!codigoActual) {
      codigoActual = window.Store && window.Store.nuevoCodigo
        ? window.Store.nuevoCodigo()
        : "GH-" + Date.now().toString(36).toUpperCase().slice(-6);
    }
    return codigoActual;
  }
  function urlSeguimiento(codigo) {
    return location.origin + location.pathname + "#pedido=" + encodeURIComponent(codigo);
  }

  // Finalización independiente de los repintados. Solo después de un registro confirmado.
  function completarEnvioRegistrado(destinos, acciones) {
  function seguro(fn) { try { fn(); return true; } catch (err) { return false; } }
  seguro(acciones.recordar);
  if (!seguro(acciones.confirmar)) seguro(acciones.recuperar);
  const limpio = seguro(acciones.limpiar);
  if (limpio) seguro(acciones.liberarIntento);
  seguro(acciones.desbloquear);
  if (destinos.length === 1) {
    // UI failures must never prevent a confirmed order from opening its chat.
    if (!seguro(function () { acciones.navegar(destinos[0].url); })) seguro(acciones.recuperar);
  }
  seguro(acciones.repintar);
}

  function recuperarConfirmacionWhatsApp(destinos,codigo) {
    _mostrandoConfirmacion = true;
    elSheet.removeAttribute("data-atemporal");
    $("#sheetTitle").textContent = "Pedido registrado";
    elSheetBody.innerHTML = '<div class="confirm"><h3>Pedido registrado</h3><p>Código: ' + esc(codigo) +
      '</p><p>Si no se abrió WhatsApp, usa el enlace correspondiente. No crees otro pedido.</p>' +
      destinos.map(function(d){return '<p><a class="btn-whatsapp" href="' + esc(d.url) + '">' +
        'Abrir WhatsApp de ' + esc(d.nombre) + '</a></p>';}).join("") +
      '<button type="button" class="btn confirm-inicio" data-confirm-inicio>Volver al inicio</button></div>';
    elSheetBody.scrollTop = 0;
  }

  // Si el negocio no contesta, el cliente nunca queda solo: responde Ghost.
  var MINUTOS_SIN_RESPUESTA = 10;
  function ayudaSinRespuestaHTML(codigo) {
    var texto = "Hola, hice el pedido " + codigo + " y todavía no me responden. ¿Me ayudan?";
    return '<p class="sin-respuesta">¿No te responden en ' + MINUTOS_SIN_RESPUESTA + ' minutos? <a class="btn-link" href="https://wa.me/' +
      WHATSAPP + "?text=" + encodeURIComponent(texto) + '" target="_blank" rel="noopener">Escríbele a Servicios Ghost</a> y lo resolvemos.</p>';
  }

  // Pantalla de confirmación tras enviar el pedido (dentro de la hoja).
  function mostrarConfirmacion(destinos, codigo, datos) {
    _mostrandoConfirmacion = true;
    var atemporal = elSheet.hasAttribute("data-atemporal");
    elSheet.removeAttribute("data-atemporal");
    $("#sheetTitle").textContent = "Confirmación";
    if (typeof destinos === "string") destinos = [{ url: destinos, nombre: NOMBRE_NEGOCIO, esGhost: true }];
    var varios = destinos.length > 1;
    var nombreUno = destinos[0].esGhost ? "nosotros" : destinos[0].nombre;
    var botones = destinos.map(function (d, i) {
      return '<a class="btn-whatsapp' + "" + '" href="' + esc(d.url) + '" target="_blank" rel="noopener" data-wa-destino>' +
        (varios ? (i + 1) + ". " : "") + "Enviar a " + esc(d.esGhost ? NOMBRE_NEGOCIO : d.nombre) +
        '<span class="btn-whatsapp__ok" aria-hidden="true">' + "" + "</span></a>";
    }).join("") + ayudaSinRespuestaHTML(codigo);
    if (!varios) {
      // No hay un segundo paso obligatorio. Solo recuperación si la app no abrió.
      botones = ayudaSinRespuestaHTML(codigo) + '<details class="confirm__recuperacion"><summary>¿No se abrió WhatsApp?</summary>' +
        '<a class="btn-link" href="' + esc(destinos[0].url) + '">Abrir el mismo pedido en WhatsApp</a>' +
        '<p>Utiliza este enlace solo si aún no enviaste el mensaje.</p></details>';
    }
    botones = ""; // Laboratorio: ningún enlace de envío real.
    var grupos = groupedCart();
    var compras = grupos.flatMap(function (grupo) {
      return grupo.items.map(function (x) {
        var foto = x.item.foto ? '<img alt="" src="' + esc(fotoMiniatura(x.item.foto)) + '">' : '';
        var importe = x.item.p > 0 ? money((x.item.p + (x.empaque?.precio || 0)) * x.qty) : "Por confirmar";
        return '<li>' + foto + '<span>' + esc(x.item.n) + '<br><small>' + esc(grupo.rest.nombre) + '</small></span><span>×' + x.qty +
          '</span><strong>' + esc(importe) + '</strong></li>';
      });
    }).join("");
    var local = grupos.length === 1 ? grupos[0].rest : null;
    var fotoLocal = local && grupos[0].items.find(function (x) { return x.item.foto; })?.item.foto;
    var logoLocal = local?.logo ? '<img class="confirm-local__logo" src="' + esc(local.logo) + '" alt="">' : '';
    var nombreLocal = local ? '<span><strong>' + esc(local.nombre) + '</strong><small>' + esc(local.cat || "") + '</small></span>' : '';
    var portadaLocal = local ? '<div class="confirm-local' + (atemporal ? ' confirm-local--atemporal' : '') + '">' +
      (atemporal ? '<div class="confirm-local__identidad">' + logoLocal + nombreLocal + '</div>' : logoLocal + nombreLocal) +
      (fotoLocal ? '<img class="confirm-local__foto" src="' + esc(fotoMiniatura(fotoLocal)) + '" alt="">' : '') + '</div>' : '';
    var ubicacionEntrega = datos.recoger ? "Para recoger" : datos.modo === "regalo"
      ? datos.destinatario.referencia || "Por coordinar con quien recibe" : [datos.direccion, datos.barrio].filter(Boolean).join(" · ") || "Ubicación compartida";
    elSheetBody.innerHTML =
      '<div class="confirm">' +
        '<div class="confirm__hero"><img class="sg-mascota" src="assets/inicio/confirmacion-ghost.webp" width="273" height="270" alt=""><div>' +
        '<h3 class="confirm__title">¡Pedido <strong>registrado!</strong></h3>' +
        '<p class="confirm__text">Pedido de prueba. No se ha enviado a WhatsApp, al local ni a repartidores.</p>' +
        '<div class="confirm__codigo"><span>Código de pedido</span> <strong>' + esc(codigo) + '</strong>' +
          '<button type="button" class="btn-link" data-copiar-codigo="' + esc(codigo) + '">Copiar</button></div></div></div>' +
        portadaLocal + '<section class="confirm-seguimiento"><h3>Seguimiento de tu pedido</h3><div id="confirmPasos"></div></section>' +
        '<section class="confirm-resumen"><h3>Resumen de compra</h3><ul>' + compras + '</ul><div id="resumenTotales">' + resumenTotalesHTML(datos, atemporal) + '</div></section>' +
        '<div class="confirm-datos"><div>' + iconoInicio("envio") + '<b>Entrega</b>' + esc(ubicacionEntrega) +
        '</div><div><b>Método de pago</b>' + esc(datos.pago) + '</div></div>' +
        (botones ? '<div class="confirm__wa">' + botones + '</div>' : '') +
        '<div class="confirm-acciones"><button type="button" class="btn-copy" data-compartir-pedido="' + esc(codigo) + '">Compartir pedido</button>' +
        '<button type="button" class="btn-copy" data-track-open="' + esc(codigo) + '">Seguir mi pedido</button></div>' +
        '<button type="button" class="btn confirm-inicio" data-confirm-inicio>Volver al inicio</button>' +
      '</div>';
    elSheetBody.scrollTop = 0;
    var pasos = $("#confirmPasos");
    pintarPasosConfirmacion(pasos, "recibido");
    window.Store?.estadoPedido(codigo).then(function (pedido) {
      if (pasos.isConnected && pedido && pedido.estado !== "cancelado") pintarPasosConfirmacion(pasos, pedido.estado);
    }).catch(function () { /* el botón de seguimiento permite volver a consultar */ });
  }
  function pintarPasosConfirmacion(destino, estado) {
    if (!destino) return;
    destino.innerHTML = '<div class="track-card"><ol class="tpasos">' + pasosPedidoHTML(estado) + '</ol></div>';
  }

  function avisosCerrados(groups) {
    var cerrados = groups.filter(function (g) { return !abiertoAhora(g.rest); });
    var dudosos = groups.filter(function (g) { return estadoApertura(g.rest).porConfirmar; });
    var duda = dudosos.length ? '<p class="cart-note">' + esc(dudosos.map(function (g) { return g.rest.nombre; }).join(", ")) +
      ": horario por confirmar. Te responden por WhatsApp si están atendiendo. No transfieras antes de esa respuesta.</p>" : "";
    if (!cerrados.length) return duda;
    return '<p class="cart-warn">' + esc(cerrados.map(function (g) { return g.rest.nombre; }).join(", ")) +
      (cerrados.length === 1 ? " está cerrado" : " están cerrados") +
      " en este momento. Guardamos tu pedido aquí para que lo envíes cuando abra.</p>" + duda;
  }

  function campoBarrioHTML(guardado, sinPrecios) {
    var lista = barriosDomicilio();
    if (!lista.length) {
      return '<div class="field">' +
          '<label class="field__label" for="fBarrio">Barrio o zona</label>' +
          '<input class="field__input" id="fBarrio" name="barrio" type="text" placeholder="Ej: Centro, El Progreso…" value="' + esc(guardado || "") + '" />' +
        "</div>";
    }
    var opciones = '<option value="">Elige tu barrio…</option>';
    var encontrado = false;
    lista.forEach(function (b) {
      var sel = b.n === guardado; if (sel) encontrado = true;
      opciones += '<option value="' + esc(b.n) + '"' + (sel ? " selected" : "") + ">" + esc(b.n) +
        (sinPrecios ? "" : " — " + esc(Number(b.p) > 0 ? money(Number(b.p)) : "gratis")) + "</option>";
    });
    var otro = guardado && !encontrado;
    opciones += '<option value="' + BARRIO_OTRO + '"' + (otro ? " selected" : "") + ">Otro barrio / vereda (se confirma)</option>";
    return '<div class="field">' +
        '<label class="field__label" for="fBarrio">Barrio</label>' +
        '<select class="field__input field__select" id="fBarrio" name="barrio">' + opciones + "</select>" +
        '<input class="field__input" id="fBarrioOtro" name="barrio_otro" type="text" placeholder="Escribe tu barrio o vereda"' +
          (otro ? ' value="' + esc(guardado) + '"' : " hidden") + " />" +
      "</div>";
  }

  // "personal" (el cliente recibe) o "regalo" (lo recibe otra persona).
  var modoEntrega = "personal";

  /* ---------------- Ubicación del cliente (opcional) ---------------- */
  // El cliente puede mandar su ubicación GPS con el pedido. Solo se guarda en
  // memoria mientras arma este pedido (no en el celular) y vence a los 30 min.
  // Límites de referencia del mapa de Ghost, en [longitud, latitud]. El cálculo
  // se hace aquí, sin enviar coordenadas a servicios de geocodificación.
  // Los importes siempre vienen de Ajustes, igual que en la validación del pedido.
  var SECTORES_GPS = [
    { nombre: "Centro", puntos: [[-74.843388,1.336029],[-74.842526,1.336543],[-74.842016,1.33757],[-74.840772,1.336478],[-74.839815,1.334969],[-74.839273,1.334648],[-74.83889,1.333717],[-74.839879,1.333043],[-74.841538,1.332305],[-74.842622,1.332979],[-74.843483,1.333749],[-74.843866,1.334745]] },
    { nombre: "Camilo Torres", puntos: [[-74.848428,1.337409],[-74.847662,1.337827],[-74.846609,1.337409],[-74.845525,1.33773],[-74.844185,1.337281],[-74.843037,1.337698],[-74.842016,1.33757],[-74.842526,1.336543],[-74.843388,1.336029],[-74.843866,1.334745],[-74.845046,1.334424],[-74.846992,1.334905],[-74.848364,1.334456],[-74.848842,1.335804]] },
    { nombre: "Comuneros", puntos: [[-74.847407,1.341069],[-74.845844,1.340973],[-74.844121,1.340267],[-74.843196,1.339239],[-74.842016,1.33757],[-74.843037,1.337698],[-74.844185,1.337281],[-74.845525,1.33773],[-74.846609,1.337409],[-74.847662,1.337827],[-74.847056,1.339143],[-74.847535,1.339946]] },
    { nombre: "15 de Junio", puntos: [[-74.851554,1.339143],[-74.85082,1.340235],[-74.850182,1.341326],[-74.849161,1.341069],[-74.84846,1.341487],[-74.847407,1.341069],[-74.847535,1.339946],[-74.847056,1.339143],[-74.847662,1.337827],[-74.848428,1.337409],[-74.849512,1.337795],[-74.849863,1.338308],[-74.850852,1.338019]] },
    { nombre: "Bellavista", puntos: [[-74.848364,1.334456],[-74.846992,1.334905],[-74.845046,1.334424],[-74.843866,1.334745],[-74.843483,1.333749],[-74.843834,1.332915],[-74.843324,1.331759],[-74.844536,1.330764],[-74.845334,1.329255],[-74.846833,1.329833],[-74.847439,1.330571],[-74.848236,1.330892],[-74.848491,1.332112],[-74.849321,1.332947]] },
    { nombre: "Primavera", puntos: [[-74.843483,1.333749],[-74.842622,1.332979],[-74.841538,1.332305],[-74.839879,1.333043],[-74.83889,1.333717],[-74.83838,1.332979],[-74.83838,1.331695],[-74.839528,1.330154],[-74.840389,1.329255],[-74.841984,1.329383],[-74.843133,1.328709],[-74.845334,1.329255],[-74.844536,1.330764],[-74.843324,1.331759],[-74.843834,1.332915]] }
  ];
  function sectorDeUbicacion(u) {
    if (!Number.isFinite(u.acc) || u.acc <= 0 || u.acc > 100) return { aviso: "precision" };
    var sector = "";
    for (var zona of SECTORES_GPS) {
      var dentro = false, puntos = zona.puntos;
      for (var i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
        var a = puntos[j], b = puntos[i];
        // Proyección local en metros alrededor de Cartagena del Chairá.
        var x = (a[0] - u.lng) * 111290, y = (a[1] - u.lat) * 110575;
        var dx = (b[0] - a[0]) * 111290, dy = (b[1] - a[1]) * 110575;
        var t = Math.max(0, Math.min(1, -(x*dx + y*dy) / (dx*dx + dy*dy || 1)));
        // El círculo de precisión alcanza un límite. No inventar un barrio.
        if (Math.hypot(x + t*dx, y + t*dy) <= u.acc) return { aviso: "limite" };
        if ((a[1] > u.lat) !== (b[1] > u.lat) && x - y*dx/dy > 0) dentro = !dentro;
      }
      if (dentro) {
        if (sector) return { aviso: "limite" };
        sector = zona.nombre;
      }
    }
    return sector ? { sector: sector } : { aviso: "fuera" };
  }
  var ubicacion = null, solicitudGPS = 0, venceGPS;
  function borrarUbicacion() {
    solicitudGPS++;
    clearTimeout(venceGPS);
    ubicacion = null;
    _ubiEstado = "";
  }
  var _ubiEstado = "";           // "", "buscando", "error:<texto>"
  var UBI_VENCE_MS = 30 * 60 * 1000;
  function ubicacionVigente() {
    return ubicacion && Date.now() - ubicacion.t < UBI_VENCE_MS ? ubicacion : null;
  }
  function enlaceMapa(u) { return "https://maps.google.com/?q=" + u.lat + "," + u.lng; }
  function ubicacionHTML() {
    var u = ubicacionVigente(), cuerpo;
    if (_ubiEstado === "buscando") {
      cuerpo = '<button type="button" class="ubi__btn" disabled><span class="spinner"></span> Calculando tu domicilio…</button>';
    } else if (u) {
      cuerpo = '<div class="ubi__precio" role="status" aria-live="polite"></div>' +
        '<div class="ubi__acciones"><a class="btn-link" href="' + esc(enlaceMapa(u)) + '" target="_blank" rel="noopener noreferrer">Ver ubicación</a>' +
        '<button type="button" class="btn-link" data-ubi-pedir>Actualizar</button>' +
        '<button type="button" class="btn-link" data-ubi-quitar>Quitar</button></div>';
    } else {
      cuerpo = '<button type="button" class="ubi__btn" data-ubi-pedir>' + iconoInicio("envio") + 'Calcular domicilio con mi ubicación</button>' +
        '<small class="muted ubi__ayuda">Úsala si estás en el lugar de entrega. La ubicación se incluirá en tu pedido.</small>';
    }
    if (_ubiEstado.indexOf("error:") === 0) cuerpo += '<p role="alert" class="ubi__aviso">' + esc(_ubiEstado.slice(6)) + '</p>';
    return '<div class="ubi" id="ubiBox">' + cuerpo + '</div>';
  }
  function pintarPrecioGPS(form, datos) {
    var el = form.querySelector(".ubi__precio"), u = datos.ubicacion;
    if (!el || !u) return;
    var zona = u.zona;
    var avisos = {
      precision: "El GPS tiene poca precisión. Actualiza tu ubicación o escribe la dirección.",
      limite: "Estás cerca de un límite. Confirma el barrio con el restaurante.",
      fuera: "Punto fuera del mapa de sectores. Confirma la cobertura y el precio antes de pagar."
    };
    var detalle = zona.sector ? "Sector estimado · " + zona.sector : avisos[zona.aviso];
    var valor = datos.domicilio == null ? "Por confirmar" : datos.domicilio > 0 ? money(datos.domicilio) : "Gratis";
    var titulo = datos.domicilio == null ? "Domicilio" : datos.estimadoGPS ? "Domicilio estimado" : "Tu domicilio";
    var texto = '<div><span>' + titulo + '</span><strong>' + esc(valor) + '</strong></div>' +
      '<small>' + esc(detalle) + '</small>' +
      (datos.domicilio == null ? '<small>Sin tarifa disponible. Confirma el valor con el restaurante.</small>' : '') +
      '<small class="muted">Ubicación agregada · Precisión ±' + u.acc + ' m</small>';
    if (el._precioGPS !== texto) { el.innerHTML = texto; el._precioGPS = texto; }
  }
  function pintarUbicacion() {
    var box = document.getElementById("ubiBox");
    if (!box) return;
    var form = box.closest("form");
    box.outerHTML = ubicacionHTML();
    if (form) form.dispatchEvent(new Event("actualizar-tarifa"));
  }
  function pedirUbicacion() {
    if (enviandoPedido || _ubiEstado === "buscando") return;
    if (!("geolocation" in navigator) || window.isSecureContext === false) {
      _ubiEstado = "error:Este navegador no permite compartir la ubicación. Escribe tu dirección y referencias.";
      pintarUbicacion();
      return;
    }
    borrarUbicacion();
    var solicitud = solicitudGPS;
    _ubiEstado = "buscando";
    pintarUbicacion();
    function fallo(err) {
      if (solicitud !== solicitudGPS) return;
      var msg = err && err.code === 1
        ? "No diste permiso. Puedes escribir tu dirección o permitir la ubicación en el navegador."
        : err && err.code === 3
          ? "La búsqueda tardó demasiado. Vuelve a intentarlo cerca de una ventana o escribe tu dirección."
          : "No pudimos obtener tu ubicación. Comprueba el GPS o escribe tu dirección.";
      _ubiEstado = "error:" + msg;
      pintarUbicacion();
    }
    function recibir(pos) {
      if (solicitud !== solicitudGPS) return;
      var c = pos && pos.coords;
      if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude) ||
          Math.abs(c.latitude) > 90 || Math.abs(c.longitude) > 180 || !Number.isFinite(c.accuracy) || c.accuracy < 0) return fallo();
      ubicacion = {
        lat: Math.round(c.latitude * 1e6) / 1e6, lng: Math.round(c.longitude * 1e6) / 1e6,
        acc: Math.max(1, Math.ceil(c.accuracy)), t: Date.now()
      };
      ubicacion.zona = sectorDeUbicacion(ubicacion);
      _ubiEstado = "";
      venceGPS = setTimeout(caducarUbicacion, UBI_VENCE_MS);
      pintarUbicacion();
    }
    try {
      window.GhostLab.geolocation.getCurrentPosition(recibir, fallo, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    } catch (err) { fallo(err); }
  }
  function caducarUbicacion() {
    if (!ubicacion || ubicacionVigente()) return;
    borrarUbicacion();
    _ubiEstado = "error:La ubicación venció. Actualízala o escribe la dirección de entrega.";
    pintarUbicacion();
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest || enviandoPedido) return;
    if (t.closest("[data-ubi-pedir]")) { e.preventDefault(); pedirUbicacion(); return; }
    if (t.closest("[data-ubi-quitar]")) { e.preventDefault(); borrarUbicacion(); pintarUbicacion(); }
  });

  // Qué datos imprescindibles faltan para poder enviar (se avisa antes de WhatsApp).
  function faltantesEntrega(datos) {
    var f = [];
    if (!datos.nombre) f.push("tu nombre");
    if (!datos.telefono) f.push("tu WhatsApp");
    else if (!telCol(datos.telefono)) f.push("un WhatsApp válido (10 dígitos y empieza por 3)");
    if (datos.modo === "regalo") {
      var d = datos.destinatario || {};
      if (!d.nombre) f.push("el nombre de quien recibe");
      if (!d.telefono) f.push("el teléfono de quien recibe");
      else if (!telCol(d.telefono)) f.push("un celular colombiano válido de quien recibe (10 dígitos y empieza por 3)");
    } else if (!datos.recoger && !datos.barrio && !datos.direccion && !datos.ubicacion) {
      f.push("tu barrio o la dirección de entrega");
    }
    if (pedidoConLicor() && !datos.mayor) f.push("confirmar que eres mayor de 18 años");
    return f;
  }

  // Lee el formulario en un objeto (lo usan el envío, el copiado y la nube).
  function leerFormulario(form) {
    var data = new FormData(form);
    function v(k) { return (data.get(k) || "").toString().trim(); }
    var barrio = v("barrio");
    if (barrio === BARRIO_OTRO) barrio = v("barrio_otro");
    var regalo = v("modo") === "regalo";
    var recoger = v("entrega") === "recoger";
    if (regalo || recoger) barrio = "";  // a quien recibe no se le pide barrio: el domicilio se confirma
    var u = regalo || recoger ? null : ubicacionVigente();
    // Respetar el barrio escrito y calcular con el sector solo si hace falta.
    // No guardar la inferencia GPS en los datos recordados del comprador.
    var barrioEntrega = barrio || u?.zona.sector || "";
    var tarifa = tarifaDomicilio(barrioEntrega);
    var mensaje = textoAtemporal(v("r_mensaje"));
    return {
      modo: regalo ? "regalo" : "personal",
      nombre: v("nombre"), telefono: telCol(v("telefono")) || v("telefono"),
      mayor: v("mayor") === "si",
      recoger: recoger, direccion: regalo || recoger ? "" : v("direccion"), barrio: barrio,
      pago: v("pago") || "Efectivo", notas: v("notas"),
      domicilio: recoger ? 0 : tarifa, // número, o null si se confirma por WhatsApp
      ubicacion: u, barrioEntrega: barrioEntrega,
      estimadoGPS: !!u && (!u.zona.sector || groupedCart().length > 1),
      destinatario: regalo ? {
        nombre: v("r_nombre"), telefono: telCol(v("r_telefono")) || v("r_telefono"),
        referencia: recoger ? "" : v("r_referencia"),
        mensaje: mensaje || undefined,
      } : null,
    };
  }

  // Datos para transferir de los negocios del pedido (Nequi, banco, cuenta…).
  function datosTransferencia(grupos) {
    var vistos = {}, out = [];
    (grupos || groupedCart()).forEach(function (g) {
      var r = g.rest || {};
      var t = String(r.transferencia || "").trim();
      if (!t || vistos[r.id]) return;
      vistos[r.id] = true;
      out.push({ nombre: r.nombre, texto: t });
    });
    return out;
  }

  // Muestra los datos de transferencia cuando el cliente elige esa forma de pago.
  function pintarTransferencia() {
    var el = document.getElementById("datosTransferencia");
    if (!el) return;
    var sel = el.closest("form")?.querySelector('input[name="pago"]:checked');
    if (!sel || sel.value !== "Transferencia") { el.hidden = true; el.textContent = ""; return; }
    var entrega = leerFormulario(el.closest("form"));
    if (entrega.ubicacion && (entrega.estimadoGPS || entrega.domicilio == null)) {
      el.textContent = "Confirma la cobertura y el valor del domicilio antes de transferir.";
      return;
    }
    var lista = datosTransferencia();
    el.hidden = false;
    if(hayPorConfirmar()){el.textContent="Hay productos con precio por confirmar. No transfieras hasta que el restaurante confirme el valor completo.";return;}
    el.innerHTML = lista.length
      ? "<strong>Transfiere a:</strong><br>" + lista.map(function (x) {
          var tel = telCol(x.texto);
          var nequi = tel ? '<br><a href="https://pay.nequi.com/co/pagar/' + tel + '" class="btn-nequi" target="_blank" rel="noopener">Pagar en Nequi</a>' : "";
          return "• " + esc(x.nombre) + ": " + esc(x.texto).replace(/\n/g, "<br>") + nequi;
        }).join("<br>")
      : "El negocio te confirma por WhatsApp los datos para transferir.";
  }

  function resumenTotalesHTML(datos, atemporal) {
    var productos = totalPesos(), empaques=totalEmpaques();
    var html = '<h3>Resumen del pedido</h3>' + (hayPorConfirmar()?'<p class="cart-note">Algunos precios están pendientes de confirmar. El total mostrado es parcial.</p>':"") + '<div class="cart-total"><span>Productos</span><span>' + esc(money(productos-empaques)) + "</span></div>" + (empaques?'<div class="cart-total cart-total--sub"><span>Empaques</span><span>'+esc(money(empaques))+"</span></div>":"");
    if (datos?.recoger) return html + '<div class="cart-total"><span>Para recoger</span><span>Sin domicilio</span></div><div class="cart-total cart-total--grande"><span>Total a pagar</span><span>' + esc(money(productos)) + '</span></div>';
    if (atemporal && datos?.domicilio == null) {
      return html + '<div class="cart-total"><span>Domicilio</span><span>Por confirmar</span></div>' +
        '<div class="cart-total cart-total--grande"><span>Subtotal sin domicilio</span><span>' +
        esc(money(productos)) + '</span></div><p class="cart-note">El costo de entrega se confirma por WhatsApp.</p>';
    }
    if (!barriosDomicilio().length && !horariosDomicilio().length) {
      return html + (empaques?'<div class="cart-total cart-total--grande"><span>Subtotal sin domicilio</span><span>'+esc(money(productos))+"</span></div>":"") + '<p class="cart-note">Domicilio: se confirma por WhatsApp.</p>';
    }
    if (datos && datos.domicilio != null) {
      var etiqueta = datos.ubicacion
        ? (datos.estimadoGPS ? "Domicilio estimado" : "Domicilio · " + esc(datos.ubicacion.zona.sector))
        : datos.barrio && (!atemporal || tarifaHorario() == null)
          ? "Domicilio (" + esc(datos.barrio) + ")" : "Domicilio (horario actual)";
      html += '<div class="cart-total cart-total--sub"><span>' + etiqueta + "</span><span>" +
        esc(datos.domicilio > 0 ? money(datos.domicilio) : "Gratis") + "</span></div>" +
        '<div class="cart-total cart-total--grande"><span>' + (datos.estimadoGPS ? "Total estimado" : "Total a pagar") + '</span><span>' +
        esc(money(productos + datos.domicilio) + (hayPorConfirmar() ? " + por confirmar" : "")) + "</span></div>";
      if (groupedCart().length > 1) html += '<p class="cart-note">Pides de varios restaurantes: el domicilio puede variar, te confirmamos por WhatsApp.</p>';
    } else {
      if(empaques)html+='<div class="cart-total cart-total--grande"><span>Subtotal sin domicilio</span><span>'+esc(money(productos))+"</span></div>";
      html += '<p class="cart-note">' + (datos && datos.barrio
        ? "Domicilio a " + esc(datos.barrio) + ": se confirma por WhatsApp."
        : "Domicilio: se confirma por WhatsApp.") + "</p>";
    }
    return html;
  }

  // Casillas de "Mensaje en vaso o tarjeta": una por unidad, con el máximo de
  // letras que puso el negocio para ese producto. "Para" y "De" solo se piden
  // cuando el pedido es un regalo; en consumo personal queda solo la nota.
  function tarjetasHTML(key, qty, max, lista, regalo) {
    var html = '<div class="cart-tarj"' + (lista ? "" : " hidden") + ">" +
      '<span class="cart-tarj__tit">Mensaje en vaso o tarjeta <button type="button" class="btn-link cart-tarj__quitar" data-tarj-quitar="' + esc(key) + '">Quitar</button></span>' +
      (qty > 1 ? '<small class="muted">Puedes poner un mensaje distinto en cada uno. Deja vacío el que no lleve.</small>' : "");
    for (var i = 0; i < qty; i++) {
      var t = (lista && lista[i]) || {}, msg = String(t.msg || "").slice(0, max);
      var attrs = ' data-tarj="' + esc(key) + '" data-tarj-i="' + i + '"';
      html += '<div class="cart-tarj__u">' +
        (qty > 1 ? '<span class="cart-tarj__num">#' + (i + 1) + " de " + qty + "</span>" : "") +
        '<div class="cart-tarj__fila" data-solo-regalo' + (regalo ? "" : " hidden") + ">" +
          '<input class="field__input"' + attrs + ' data-campo-t="para" maxlength="40" value="' + esc(t.para || "") + '" placeholder="Para (ej. Mamá)" />' +
          '<input class="field__input"' + attrs + ' data-campo-t="de" maxlength="40" value="' + esc(t.de || "") + '" placeholder="De (ej. Juan)" />' +
        "</div>" +
        '<textarea class="field__textarea"' + attrs + ' data-campo-t="msg" maxlength="' + max + '" rows="' + (max > 80 ? 3 : 2) + '" placeholder="Escribe el mensaje (máx. ' + max + ' letras)">' + esc(msg) + "</textarea>" +
        '<small class="muted cart-tarj__n" data-max="' + max + '">' + msg.length + "/" + max + "</small>" +
      "</div>";
    }
    return html + "</div>";
  }

  // Antes de enviar: quién contesta, a quién se le paga y a quién se le reclama.
  function quienRespondeHTML(groups) {
    var directos = groups.filter(function (g) { return window.Store?.normalizarWhatsapp?.(g.rest.whatsapp); })
      .map(function (g) { return g.rest.nombre; });
    var ghost = directos.length < groups.length;
    var responde = directos.concat(ghost ? [NOMBRE_NEGOCIO] : []).join(" y ");
    return '<details class="quien-responde"><summary>¿Quién me responde y cómo pago?</summary><ul>' +
      "<li><b>Te responde:</b> " + esc(responde) + ", por WhatsApp.</li>" +
      "<li><b>Pago:</b> confirma primero el total y a quién le pagas. No transfieras antes de que te respondan.</li>" +
      "<li><b>Reclamos:</b> escríbele a " + esc(NOMBRE_NEGOCIO) + " con el código de tu pedido.</li></ul></details>";
  }

  // Lo que el cliente ya escribió (aunque no haya enviado) para no borrarlo
  // cuando el carrito se repinta al cambiar cantidades o de tipo de pedido.
  function leerDestinatario(form) {
    function q(n) {
      var el = form && form.querySelector('[name="' + n + '"]');
      return el ? String(el.value || "").trim() : "";
    }
    return { nombre: q("r_nombre"), telefono: q("r_telefono"), referencia: q("r_referencia") };
  }

  // Se conserva al cambiar de tipo de pedido o mientras el carrito pasa por un estado mixto.
  var mensajeAtemporal = null;

  function mensajeAtemporalHTML(grupo) {
    // Recupera un mensaje antiguo solo si hay un texto inequívoco para el regalo.
    var anteriores = new Set(grupo.items.flatMap(function (x) {
      return tarjetasDe(cartKey(grupo.rest.id, x.item.id)).map(function (t) { return textoAtemporal(t.msg); });
    }));
    var msg = mensajeAtemporal ?? (anteriores.size === 1 ? anteriores.values().next().value : "");
    return '<div class="field">' +
      '<label class="field__label" for="fMensajeAtemporal">Mensaje en vaso o tarjeta (máx. ' + ATEMPORAL_TEXTO_MAX + ' caracteres)</label>' +
      '<textarea class="field__textarea" id="fMensajeAtemporal" name="r_mensaje" maxlength="' + ATEMPORAL_TEXTO_MAX +
      '" aria-describedby="fMensajeAtemporalContador" rows="2" placeholder="Ej: ¡Que tengas un gran día! ♡">' + esc(msg) + '</textarea>' +
      '<small id="fMensajeAtemporalContador" class="atemporal-contador" data-contador-atemporal>' + msg.length + '/' + ATEMPORAL_TEXTO_MAX + '</small></div>';
  }

  function resumenPersonalizacion(key, atemporal) {
    if (atemporal) return notaDe(key, true);
    var nota = notaDe(key);
    var mensajes = (tarjetasCart[key] || []).filter(tieneTexto);
    return [nota && "Nota: " + nota, mensajes.length && ("Mensaje: " + (mensajes[0].msg || "Tarjeta personalizada") + (mensajes.length > 1 ? " (+" + (mensajes.length - 1) + ")" : ""))].filter(Boolean).join(" · ");
  }

  // En un regalo, el mensaje del vaso o tarjeta se escribe junto a los datos de quien recibe.
  function ubicarMensajesRegalo() {
    var bolsa = elSheetBody.querySelector("[data-bolsa]"), form = elSheetBody.querySelector("#pedidoForm");
    if (!bolsa || !form) return;
    var atemporal = form.hasAttribute("data-atemporal");
    bolsa.querySelectorAll("[data-editor-origen]").forEach(function (origen) {
      var editor = origen._editor || (origen._editor = origen.querySelector("details"));
      if (!editor) return;
      var destino = !atemporal && modoEntrega === "regalo" && editor.querySelector(".cart-tarj")
        ? form.querySelector("[data-editor-regalo]") : origen;
      if (editor.parentNode !== destino) { editor.open = false; destino.appendChild(editor); }
      editor.querySelector("[data-editor-producto]").hidden = destino === origen;
    });
  }

  function empaquesCheckoutHTML(groups) {
    var html="";
    groups.forEach(function(g){
      var filas="";
      g.items.forEach(function(x){
        var ops=empaquesCheckout(g.rest,x.item);if(!ops.length)return;
        var key=cartKey(g.rest.id,x.item.id), pack=x.empaque;
        filas+='<details class="checkout-pack-line"><summary><span><b>'+esc(x.item.n)+'</b><small>'+x.qty+' '+(x.qty===1?"unidad":"unidades")+' · <span data-checkout-pack-resumen="'+esc(key)+'">'+esc(pack?pack.n.replace(/^Empaque: /,"")+" · "+money(pack.precio*x.qty):"Sin empaque adicional")+'</span></small></span><span class="checkout-pack-chevron">⌄</span></summary><div class="checkout-pack-options"><label><input type="radio" name="checkout-pack-'+esc(key)+'" data-checkout-pack="'+esc(key)+'" value=""'+(!pack?" checked":"")+'><span class="checkout-pack-icon">⊘</span><span><b>Sin empaque adicional</b><small>Sin costo</small></span></label>'+
          ops.map(function(p){return '<label><input type="radio" name="checkout-pack-'+esc(key)+'" data-checkout-pack="'+esc(key)+'" value="'+esc(p.id)+'"'+(pack&&pack.id===p.id?" checked":"")+'>'+(p.foto?'<img src="'+esc(p.foto)+'" alt="" loading="lazy">':'<span class="checkout-pack-icon">▣</span>')+'<span><b>'+esc(p.n.replace(/^Empaque: /,""))+'</b><small>'+esc(p.precio?"+ "+money(p.precio)+" c/u":"Sin costo")+'</small></span></label>';}).join("")+'</div></details>';
      });
      if(filas)html+='<div class="checkout-pack-group"><h4>'+esc(g.rest.nombre)+'</h4>'+filas+'<p>'+esc(g.rest.promo?.empaques?.mensaje||"El empaque se cobra por separado según la presentación seleccionada.")+'</p></div>';
    });
    return html?'<section class="checkout-packs"><h3>▣ Elige tus empaques</h3><p>Opcional. Selecciona la presentación de cada producto. La opción elegida se aplica a todas las unidades de esa línea.</p>'+html+'</section>':"";
  }
  document.addEventListener("change",function(e){
    var t=e.target;if(!t.matches?.("[data-checkout-pack]"))return;
    var key=t.dataset.checkoutPack, p=parseKey(key),r=findRest(p.restId),it=findItem(p.restId,p.itemId);
    if(!cart[key]||!r||!it)return;
    var pack=empaquesCheckout(r,it).find(function(x){return x.id===t.value;});
    if(pack)empaquesCart[key]=pack.id;else delete empaquesCart[key];
    saveCart();
    var resumen=t.closest(".checkout-pack-line").querySelector("[data-checkout-pack-resumen]");
    if(resumen)resumen.textContent=pack?pack.n.replace(/^Empaque: /,"")+" · "+money(pack.precio*cart[key]):"Sin empaque adicional";
    document.getElementById("pedidoForm")?.dispatchEvent(new Event("actualizar-tarifa"));
    document.querySelectorAll("[data-pack-line-total]").forEach(function(el){if(el.dataset.packLineTotal===key)el.textContent=it.p>0?money((it.p+(pack?.precio||0))*cart[key]):"—";});
    refreshCart(true);
  });
  function renderSheet(perfil) {
    if(enviandoPedido)return;
    var groups = groupedCart();
    var atemporal = esPedidoAtemporal(groups);
    var eraAtemporal = elSheet.hasAttribute("data-atemporal");
    elSheet.toggleAttribute("data-atemporal", atemporal);

    if (groups.length === 0) {
      $("#sheetTitle").textContent = "Tu pedido";
      elSheetBody.innerHTML = '<div class="cart-empty"><p>Tu pedido está vacío.</p><button type="button" class="btn-primary-sm" data-destino="restaurantes">Ver locales</button></div>' + repetirHTML();
      return;
    }

    var gruposHTML = "";
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      var lineas = "";
      for (var i = 0; i < g.items.length; i++) {
        var item = g.items[i].item;
        var qty = g.items[i].qty;
        var kNota = cartKey(g.rest.id, item.id), nota = notaDe(kNota, atemporal);
        var maxDed = atemporal ? 0 : dedMax(g.rest.id, item);
        var resumen = resumenPersonalizacion(kNota, atemporal);
        var editorAnterior = atemporal && elSheetBody.querySelector('[data-editor-key="' + cssId(kNota) + '"]');
        var abierto = atemporal && (editorAnterior ? editorAnterior.open : g.items.length === 1);
        var tarj = maxDed && Array.isArray(tarjetasCart[kNota]) && tarjetasCart[kNota].some(tieneTexto) ? tarjetasCart[kNota] : null;
        lineas +=
          '<div class="cart-line">' +
            (item.foto ? '<img class="sg-mini-pedido" alt="" src="' + esc(fotoMiniatura(item.foto)) + '">' : '') +
              '<div class="cart-line__info"><div class="cart-line__name">' + esc(nombrePlato(g.rest.id, item)) + "</div>" +
              '<div class="cart-line__price">'  + esc(item.p > 0 ? money(item.p) + " c/u" : precioTxt(0)) + "</div>" +
            "</div>" +
            '<div class="cart-line__right"><button type="button" class="cart-line__quitar" data-quitar-linea="' + esc(kNota) + '" aria-label="Quitar ' + esc(item.n) + '">×</button>' +
              stepperHTML(g.rest.id, item, qty) +
              '<span class="cart-line__sub" data-pack-line-total="'+esc(kNota)+'">' + esc(item.p > 0 ? money((item.p+(g.items[i].empaque?.precio||0)) * qty) : "—") + "</span>" +
            "</div>" +
            '<div data-editor-origen class="cart-nota"><details class="personalizar cart-nota" data-editor-key="' + esc(kNota) + '"' + (abierto ? ' open' : '') + '>' +
              '<summary><strong data-editor-producto hidden>' + esc(item.n) + ' · </strong><span data-editor-resumen>' + esc(resumen) + '</span> <b data-editor-accion>' + (atemporal ? "Personalizar" : resumen ? "Editar" : maxDed ? "Agregar nota o mensaje" : "Agregar nota") + '</b></summary>' +
              (atemporal
                ? '<label class="cart-nota__campo"><span>Indicación para tu pedido (opcional)</span><input class="field__input" data-nota="' +
                  esc(kNota) + '" maxlength="' + ATEMPORAL_TEXTO_MAX + '" value="' + esc(nota) + '" placeholder="Ej: Sin cebolla, extra queso, etc."></label>' +
                  '<small class="atemporal-contador" data-contador-atemporal>' + nota.length + '/' + ATEMPORAL_TEXTO_MAX + '</small>'
                : '<label class="cart-nota__campo"><span>Nota para el restaurante</span><input class="field__input" data-nota="' + esc(kNota) + '" maxlength="120" value="' + esc(nota) + '" placeholder="Escribe una indicación opcional"></label>') +
              (maxDed ? tarjetasHTML(kNota, qty, maxDed, tarj || [], modoEntrega === "regalo") : "") +
              '<button type="button" class="btn-link" data-editor-guardar>Guardar</button></details></div>' +
          "</div>";
      }
      var directo = window.Store && Store.normalizarWhatsapp && Store.normalizarWhatsapp(g.rest.whatsapp);
      gruposHTML +=
        '<div class="cart-group"><div class="cart-group__name">' +
        esc(g.rest.nombre) + (directo ? ' <span class="cart-group__directo">Le llega directo al restaurante</span>' : "") +
        "</div>" + lineas + "</div>";
    }

    var c = leerLS(LS_CLIENTE, {});
    // Si la hoja ya estaba abierta, conservamos lo escrito antes de repintar.
    var formPrevio = document.getElementById("pedidoForm");
    var previo = null;
    try { if (formPrevio) previo = leerFormulario(formPrevio); } catch (e) { previo = null; }
    if (previo && (atemporal || eraAtemporal)) {
      // El formulario de envío omite campos ocultos por el modo. El borrador los conserva.
      var valores = new FormData(formPrevio);
      previo.direccion = valores.get("direccion") || "";
      previo.barrio = valores.get("barrio") === BARRIO_OTRO ? valores.get("barrio_otro") : valores.get("barrio");
    }
    if (previo && perfil) Object.assign(previo, perfil);
    var destPrevio = formPrevio ? leerDestinatario(formPrevio) : null;
    if (previo) modoEntrega = previo.modo;
    var vNombre = previo ? previo.nombre : (c.nombre || "");
    var vTel = previo ? previo.telefono : (c.telefono || "");
    var vDir = previo && (atemporal || previo.direccion) ? previo.direccion : (c.direccion || "");
    var vBarrio = previo && (atemporal || previo.barrio) ? previo.barrio : (c.barrio || "");
    var vNotas = previo ? previo.notas : "";
    var vPago = previo ? previo.pago : (c.pago || "Efectivo");
    var datosPrevios = previo || { barrio: vBarrio, domicilio: tarifaDomicilio(vBarrio) };
    var vRecoger = !!previo?.recoger;
    var opcionesEntrega = '<fieldset class="pedido-entrega"><legend class="sr-only">Forma de entrega</legend><div class="pay">' +
      '<label class="pay__option"><input type="radio" name="entrega" value="domicilio"' + (vRecoger ? '' : ' checked') + '>' + iconoInicio("envio") + 'Domicilio</label>' +
      '<label class="pay__option"><input type="radio" name="entrega" value="recoger"' + (vRecoger ? ' checked' : '') + '>' + iconoInicio("local") + 'Para recoger</label>' +
      '</div></fieldset>';
    var ubicacionAbierta = atemporal && formPrevio?.querySelector(".atemporal-ubicacion")?.open;

    $("#sheetTitle").textContent = "Tu pedido";
    // Tres pasos, como la vitrina: 1 Carrito, 2 Entrega, 3 Resumen y enviar.
    // Todo vive en la misma hoja; solo se muestra el paso actual (pedidoPasos).
    elSheetBody.dataset.paso = pasoPedido;
    elSheetBody.innerHTML = pestanasPedidoHTML() +
      '<section data-bolsa data-paso-de="1"><div class="pedido-arriba"><button type="button" class="btn-link cart-vaciar" data-vaciar-pedido>Vaciar pedido</button>' +
      '<div class="pedido-cantidad">' + iconoInicio("pedido") + totalProductos() + (totalProductos() === 1 ? " producto" : " productos") + '</div></div>' + gruposHTML +
      avisosCerrados(groups) + empaquesCheckoutHTML(groups) +
      (hayPorConfirmar()
        ? '<p class="cart-note">Algunos productos tienen precio a confirmar: te lo decimos por WhatsApp.</p>' : "") +
      '<div class="pedido-paso-total"><span>Productos</span><b>' + esc(money(totalPesos())) + '</b></div>' +
      '<button type="button" class="pedido-seguir" data-paso-ir="2">Continuar</button>' +
      '<button type="button" class="pedido-otros" data-destino="restaurantes">Ver otros locales</button>' +
      '</section>' +
      '<form class="form" id="pedidoForm" novalidate' + (atemporal ? ' data-atemporal' : '') + '>' +
        '<div class="pedido-paso" data-paso-de="2">' +
        opcionesEntrega +
        '<h3 class="form__heading" data-modo-titulo>' + (modoEntrega === "regalo" ? "Tus datos (quien compra)" : "Datos de entrega") + "</h3>" +
        // Consumo personal: entrega al mismo cliente
        '<div class="modo-sec" data-modo-sec="personal"' + (modoEntrega === "regalo" ? " hidden" : "") + ">" +
          (atemporal ? '' : campoBarrioHTML(vBarrio)) +
          '<div class="field">' +
            '<label class="field__label" for="fDireccion">' + (atemporal ? 'Dirección o punto de referencia' : 'Dirección o punto de referencia') + '</label>' +
            '<input class="field__input" id="fDireccion" name="direccion" type="text" placeholder="' +
              (atemporal ? 'Ej: Hospital, entrada principal, Yamaha…' : 'Calle, número y referencias') + '" autocomplete="street-address" maxlength="160" value="' + esc(vDir) + '" />' +
            (atemporal ? '' : ubicacionHTML()) +
          "</div>" +
          (atemporal ? '<details class="atemporal-ubicacion"' + (ubicacionAbierta ? ' open' : '') + '><summary>Barrio o ubicación</summary>' +
            campoBarrioHTML(vBarrio, true) + ubicacionHTML() + '</details>' : '') +
        "</div>" +
        '<div class="pedido-comprador">' +
        '<div class="field">' +
          '<label class="field__label" for="fNombre" data-modo-lbl-nombre>' + (modoEntrega === "regalo" ? "Tu nombre *" : "Nombre *") + "</label>" +
          '<input class="field__input" id="fNombre" name="nombre" type="text" placeholder="Tu nombre" autocomplete="name" maxlength="80" required value="' + esc(vNombre) + '" />' +
        "</div>" +
        '<div class="field">' +
          '<label class="field__label" for="fTelefono" data-modo-lbl-tel>' + (modoEntrega === "regalo" ? "Tu WhatsApp *" : "WhatsApp *") + "</label>" +
          '<input class="field__input" id="fTelefono" name="telefono" type="tel" inputmode="numeric" placeholder="300 123 4567" autocomplete="tel" maxlength="20" required value="' + esc(vTel) + '" />' +
          '<small class="muted" data-tel-hint="telefono" hidden></small>' +
        "</div>" +
        '</div>' +
        '<input type="hidden" name="modo" value="' + modoEntrega + '">' +
        '<label class="pedido-regalo"><input type="checkbox" data-es-regalo' + (modoEntrega === "regalo" ? " checked" : "") + '> Es un regalo para otra persona</label>' +
        // Regalo: datos de quien recibe
        '<div class="modo-sec regalo-box" data-modo-sec="regalo"' + (modoEntrega === "regalo" ? "" : " hidden") + ">" +
          '<h3 class="form__heading">' + (atemporal ? iconoInicio("promos") + '¿Quién recibe el regalo?' : '¿Quién recibe el regalo?') + '</h3>' +
          '<div class="field">' +
            '<label class="field__label" for="fRNombre">Nombre de quien recibe *</label>' +
            '<input class="field__input" id="fRNombre" name="r_nombre" type="text" maxlength="80" placeholder="Ej: María Gómez" autocomplete="off" value="' + esc(destPrevio ? destPrevio.nombre : "") + '" />' +
          "</div>" +
          '<div class="field">' +
            '<label class="field__label" for="fRTelefono">Teléfono de quien recibe *</label>' +
            '<input class="field__input" id="fRTelefono" name="r_telefono" type="tel" inputmode="numeric" maxlength="20" placeholder="Ej: 310 987 6543" autocomplete="off" value="' + esc(destPrevio ? destPrevio.telefono : "") + '" />' +
            '<small class="muted" data-tel-hint="r_telefono" hidden></small>' +
          "</div>" +
          '<div class="field" data-referencia-regalo>' +
            '<label class="field__label" for="fRReferencia">Dirección o referencia' + (atemporal ? '' : ' del lugar de entrega') +
              ' <span class="muted">(opcional)</span></label>' +
            '<input class="field__input" id="fRReferencia" name="r_referencia" type="text" maxlength="160" placeholder="Ej: Hospital, entrada principal · Yamaha · Supergiros de la calle principal" autocomplete="off" value="' + esc(destPrevio ? destPrevio.referencia : "") + '" />' +
            (atemporal ? '' : '<small class="muted">Lo mínimo para que el domiciliario encuentre el lugar. Si no la sabes, escribe un punto de referencia.</small>') +
          "</div>" +
          (atemporal ? mensajeAtemporalHTML(groups[0]) :
            '<div data-editor-regalo></div>' +
            '<p class="form__hint">Le escribiremos por WhatsApp a quien recibe para confirmar. El pago y las dudas del pedido se hablan contigo.</p>') +
        "</div>" +
        '<div class="field">' +
          '<span class="field__label">Forma de pago</span>' +
          '<div class="pay">' +
            '<label class="pay__option"><input type="radio" name="pago" value="Efectivo"' + (vPago !== "Transferencia" ? " checked" : "") + ' /> Efectivo</label>' +
            '<label class="pay__option"><input type="radio" name="pago" value="Transferencia"' + (vPago === "Transferencia" ? " checked" : "") + ' /> Transferencia</label>' +
          "</div>" +
          (atemporal ? '' : '<div class="cart-note cart-note--transferencia" id="datosTransferencia" hidden></div>') +
        "</div>" +
        (atemporal ? '' : '<div class="field" data-nota-entrega>' +
          '<label class="field__label" for="fNotas">Indicaciones para la entrega (opcional)</label>' +
          '<input class="field__input" id="fNotas" form="pedidoForm" name="notas" type="text" maxlength="200" placeholder="Ej: casa azul, llamar al llegar" value="' + esc(vNotas) + '" />' +
        "</div>") +
        (groups.length === 1 && groups[0].rest.tiempo && !/confirmar/i.test(groups[0].rest.tiempo) ? '<p class="pedido-tiempo">' + iconoInicio("reloj") + '<span>Tiempo estimado <b>' + esc(groups[0].rest.tiempo) + '</b></span></p>' : '') +
        (atemporal ? '<div class="cart-note cart-note--transferencia" id="datosTransferencia" hidden></div>' : '') +
        '<button type="button" class="pedido-seguir" data-paso-ir="3">Continuar</button>' +
        '</div><div class="pedido-paso" data-paso-de="3">' +
        '<div id="resumenTotales">' + resumenTotalesHTML(datosPrevios, atemporal) + "</div>" +
        (pedidoConLicor() ? '<div class="pedido-licor">' + AVISO_LICOR + '<label class="pedido-regalo"><input type="checkbox" name="mayor" value="si"' + (previo?.mayor ? " checked" : "") + '> Confirmo que soy mayor de 18 años</label></div>' : "") +
        quienRespondeHTML(groups) +
        '<p class="pedido-datos">Usamos tus datos para preparar y llevar este pedido. Los ven Servicios Ghost y el negocio al que le pides.</p>' +
        '<div class="pedido-enviar"><p class="pedido-enviar__total" data-total-enviar></p>' +
          '<p class="copy-msg copy-msg--falta" id="faltaInfo" role="status" aria-live="polite" hidden></p>' +
          '<button type="submit" class="btn-whatsapp" id="btnWhatsapp" disabled>Enviar pedido por WhatsApp</button></div>' +
        // Salida de emergencia: solo aparece si el pedido no se pudo enviar.
        '<div class="actions" data-copia-pedido hidden>' +
          '<button type="button" class="btn-copy" data-copy>Copiar el pedido</button>' +
          '<p class="copy-msg" id="copyMsg" role="status" aria-live="polite"></p>' +
        "</div>" +
      "</div></form>";

    enlazarFormulario();
  }

  /* ------------------------ Pasos de "Tu pedido" ------------------------ */
  // La hoja del pedido va en tres pasos: Carrito, Entrega y Resumen. Los tres
  // están siempre en la misma hoja y el formulario es uno solo, así que lo que
  // el cliente escribe no se pierde al moverse entre pasos.
  var pasoPedido = 1;
  var NOMBRES_PASOS = ["Carrito", "Entrega", "Resumen"];
  function pestanasPedidoHTML() {
    return '<nav class="pedido-pasos" aria-label="Pasos del pedido">' + NOMBRES_PASOS.map(function (n, i) {
      return '<button type="button" data-paso-ir="' + (i + 1) + '"' + (pasoPedido === i + 1 ? ' aria-current="step"' : "") + "><b>" + (i + 1) + "</b> " + n + "</button>";
    }).join("") + "</nav>";
  }
  function irAPasoPedido(n) {
    pasoPedido = Math.min(3, Math.max(1, Number(n) || 1));
    elSheetBody.dataset.paso = pasoPedido;
    elSheetBody.querySelectorAll(".pedido-pasos [data-paso-ir]").forEach(function (b) {
      if (Number(b.dataset.pasoIr) === pasoPedido) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    var panel = elSheet.querySelector(".sheet__panel") || elSheetBody;
    panel.scrollTop = 0;
    elSheetBody.scrollTop = 0;
    var primero = elSheetBody.querySelector('[data-paso-de="' + pasoPedido + '"] input:not([type=hidden]), [data-paso-de="' + pasoPedido + '"] button');
    if (primero && pasoPedido > 1) primero.focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#sheetBody [data-paso-ir]");
    if (b) { e.preventDefault(); irAPasoPedido(b.dataset.pasoIr); }
  });
  // El formulario necesita listeners propios (input/submit); se vuelven a
  // crear limpiamente en cada render de la hoja.
  function enlazarFormulario() {
    var form = $("#pedidoForm");
    var btnWa = $("#btnWhatsapp");
    var fNombre = $("#fNombre");
    var fTelefono = $("#fTelefono");
    var fBarrio = $("#fBarrio");
    var fOtro = $("#fBarrioOtro");
    if (!form || !btnWa || !fNombre || !fTelefono) return;
    var atemporal = form.hasAttribute("data-atemporal");

    function validar(mostrar) {
      var datos = leerFormulario(form);
      var faltan = faltantesEntrega(datos);
      // El botón nunca queda apagado por datos que faltan: si falta algo, dice
      // "Completar mis datos" y lleva al primer campo vacío (ver guiarAFaltante).
      btnWa.disabled = enviandoPedido || _ubiEstado === "buscando";
      btnWa.toggleAttribute("data-falta", faltan.length > 0);
      if (!enviandoPedido) btnWa.textContent = faltan.length ? "Completar mis datos" : "Enviar pedido por WhatsApp";
      marcarFaltantes(datos);
      // Pista junto a cada teléfono (solo celulares colombianos).
      form.querySelectorAll("[data-tel-hint]").forEach(function (h) {
        var campo = form.querySelector('[name="' + h.getAttribute("data-tel-hint") + '"]');
        var valor = campo ? String(campo.value || "").replace(/\D/g, "") : "";
        if (!valor) { h.hidden = true; h.textContent = ""; return; }
        var ok = !!telCol(valor);
        h.hidden = false;
        h.style.color = ok ? "" : "#f87171";
        h.textContent = ok ? "Celular colombiano" : "Escribe un celular colombiano de 10 dígitos que empiece por 3.";
      });
      var av = $("#faltaInfo");
      if (av) {
        // Siempre dice qué falta: un botón apagado sin explicación hace que la gente se vaya.
        av.hidden = !faltan.length;
        av.textContent = faltan.length ? "Para enviar falta " + listaFaltantes(faltan) + "." : "";
        av.classList.toggle("copy-msg--falta", !!mostrar);
      }
    }
    // Campos vacíos en el orden en que se ven en la pantalla.
    function camposFaltantes(datos) {
      var c = [];
      function si(cond, sel) { var el = cond && form.querySelector(sel); if (el && c.indexOf(el) < 0) c.push(el); }
      var sinLugar = datos.modo !== "regalo" && !datos.recoger && !datos.barrio && !datos.direccion && !datos.ubicacion;
      si(sinLugar && !atemporal, "#fBarrio");
      si(sinLugar && (atemporal || !form.querySelector("#fBarrio")), "#fDireccion");
      si(!datos.nombre, "#fNombre");
      si(!telCol(datos.telefono), "#fTelefono");
      if (datos.modo === "regalo") {
        var d = datos.destinatario || {};
        si(!d.nombre, "#fRNombre");
        si(!telCol(d.telefono), "#fRTelefono");
      }
      si(pedidoConLicor() && !datos.mayor, 'input[name="mayor"]');
      return c;
    }
    // Resalta lo que falta, pero solo después de que la persona tocó el botón.
    function marcarFaltantes(datos) {
      form.querySelectorAll(".field--falta").forEach(function (el) { el.classList.remove("field--falta"); });
      if (!form._guiado) return;
      camposFaltantes(datos).forEach(function (el) {
        (el.closest(".field, .pedido-regalo") || el).classList.add("field--falta");
      });
    }
    // Lleva a la persona al primer dato que falta y deja el teclado listo.
    function guiarAFaltante() {
      form._guiado = true;
      validar(true);
      var primero = camposFaltantes(leerFormulario(form))[0];
      if (!primero) return;
      var paso = primero.closest("[data-paso-de]");
      if (paso && typeof irAPasoPedido === "function") irAPasoPedido(paso.dataset.pasoDe);
      var plegado = primero.closest("details");
      if (plegado) plegado.open = true;
      primero.scrollIntoView({ block: "center", behavior: "smooth" });
      try { primero.focus({ preventScroll: true }); } catch (e) { primero.focus(); }
    }
    // "tu nombre, tu WhatsApp y tu barrio": más fácil de leer que solo comas.
    function listaFaltantes(f) {
      return f.length < 2 ? f.join("") : f.slice(0, -1).join(", ") + " y " + f[f.length - 1];
    }
    // Lo escrito se guarda en el celular: si la persona sale y vuelve, sigue ahí.
    function guardarBorrador() {
      var d = leerFormulario(form), previo = leerLS(LS_CLIENTE, {});
      var otro = d.recoger || d.modo === "regalo";
      escribirLS(LS_CLIENTE, Object.assign({}, previo, {
        nombre: d.nombre, telefono: d.telefono, pago: d.pago,
        direccion: otro ? previo.direccion || "" : d.direccion,
        barrio: otro ? previo.barrio || "" : d.barrio,
      }));
    }
    function aplicarModo() {
      modoEntrega = form.elements.modo.value === "regalo" ? "regalo" : "personal";
      var regalo = modoEntrega === "regalo";
      var recoger = form.elements.entrega.value === "recoger";
      if ((regalo || recoger) && (ubicacion || _ubiEstado)) {
        borrarUbicacion();
        var box = form.querySelector("#ubiBox");
        if (box) box.outerHTML = ubicacionHTML();
      }
      form.querySelectorAll("[data-modo-sec]").forEach(function (el) {
        el.hidden = el.getAttribute("data-modo-sec") !== modoEntrega || (recoger && !regalo);
      });
      form.querySelector("[data-referencia-regalo]").hidden = recoger;
      var t = form.querySelector("[data-modo-titulo]");
      if (t) t.textContent = regalo ? "Tus datos (quien compra)" : recoger ? "¿Quién lo recoge?" : "¿Dónde te lo llevamos?";
      var ln = form.querySelector("[data-modo-lbl-nombre]");
      if (ln) ln.textContent = regalo ? "Tu nombre *" : "Nombre *";
      var lt = form.querySelector("[data-modo-lbl-tel]");
      if (lt) lt.textContent = regalo ? "Tu WhatsApp *" : "WhatsApp *";
      ubicarMensajesRegalo();
      // "Para" y "De" del mensaje en vaso/tarjeta: solo cuando es regalo.
      document.querySelectorAll("[data-solo-regalo]").forEach(function (el) {
        el.hidden = !regalo;
      });
    }
    function ofrecerCopia() { form.querySelector("[data-copia-pedido]").hidden = false; }
    function actualizarTotales() {
      if (fOtro && fBarrio) {
        var esOtro = fBarrio.value === BARRIO_OTRO;
        fOtro.hidden = !esOtro;
        if (esOtro && document.activeElement === fBarrio) fOtro.focus();
      }
      var datos = leerFormulario(form);
      form._tarifaMostrada = datos.domicilio;
      pintarPrecioGPS(form, datos);
      var cont = $("#resumenTotales");
      if (cont) cont.innerHTML = resumenTotalesHTML(datos, atemporal);
      // El total va una sola vez, junto al botón de enviar. Arriba queda el detalle.
      var filas = Array.from(cont?.querySelectorAll(".cart-total") || []), total = filas.pop();
      form.querySelector("[data-total-enviar]").innerHTML = total ? total.innerHTML : "";
      if (total) total.hidden = true;
      var titulo = cont?.querySelector("h3");
      if (titulo) titulo.hidden = !filas.length;
    }
    form.addEventListener("input", function (e) {
      var t = e.target;
      // Los teléfonos solo aceptan dígitos (máx. 12 para permitir el 57).
      if (t && (t.name === "telefono" || t.name === "r_telefono")) {
        var limpio = String(t.value || "").replace(/\D/g, "").slice(0, 12);
        if (limpio !== t.value) t.value = limpio;
      }
      if (t.name === "r_mensaje") {
        mensajeAtemporal = textoAtemporal(t.value);
        t.value = mensajeAtemporal;
        t.nextElementSibling.textContent = mensajeAtemporal.length + "/" + ATEMPORAL_TEXTO_MAX;
      }
      validar(true);
      actualizarTotales();
      guardarBorrador();
    });
    form.addEventListener("actualizar-tarifa", function () {
      actualizarTotales();
      pintarTransferencia();
      validar(false);
    });
    form.addEventListener("change", function (e) {
      if (e.target && e.target.matches("[data-es-regalo]")) form.elements.modo.value = e.target.checked ? "regalo" : "personal";
      if (e.target && (e.target.name === "entrega" || e.target.matches("[data-es-regalo]"))) {
        aplicarModo();
        validar(true);
        if (e.target.name !== "entrega" && modoEntrega === "regalo") { var rn = $("#fRNombre"); if (rn && !rn.value) rn.focus(); }
      }
      if (e.target && (["pago","entrega","barrio"].includes(e.target.name) || e.target.matches("[data-es-regalo]"))) pintarTransferencia();
      actualizarTotales();
      validar(true);
      guardarBorrador();
    });
    aplicarModo();
    actualizarTotales();
    validar();
    pintarTransferencia();

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (btnWa.disabled || enviandoPedido) return;
      if (faltantesEntrega(leerFormulario(form)).length) { guiarAFaltante(); return; }
      if (!window.GhostMaintenance?.canOrder()) { ofrecerCopia(); toast("Tienda no disponible para pedidos reales."); return; }
      var datos=leerFormulario(form), grupos=groupedCart();
      if (datos.ubicacion && form._tarifaMostrada !== datos.domicilio) {
        actualizarTotales();
        pintarTransferencia();
        toast("Cambió la tarifa de domicilio. Revisa el total antes de enviar.");
        return;
      }
      if(faltantesEntrega(datos).length){guiarAFaltante();return;}
      if(!grupos.length||grupos.some(g=>!abiertoAhora(g.rest)||g.items.some(x=>x.item.agotado))){toast("Revisa la disponibilidad de los productos.");return;}
      var etiqueta=btnWa.textContent, codigo, destinos, payload, intento;
      enviandoPedido=true;btnWa.disabled=true;btnWa.textContent="Guardando pedido…";form.setAttribute("aria-busy","true");
      // Los pedidos con un único destinatario navegan directamente después de guardar.
      try{
        payload=datosPedidoEnNube(datos, atemporal);
        // Identidad de la simulación: sin dependencia de WebCrypto en iframe aislado.
        var huella=JSON.stringify(payload);
        intento=leerLS("ghost_intento_pedido_v1",null);
        if(intento&&intento.huella!==huella)throw Error("Existe un envío pendiente de verificar ("+intento.codigo+"). Restablece sus datos o consulta con Servicios Ghost antes de crear otro.");
        codigo=intento?.codigo||codigoPedido();
        escribirLS("ghost_intento_pedido_v1",{huella:huella,codigo:codigo});
        destinos=destinosDelPedido(datos,codigo);
        if(!destinos.length)throw Error("No hay destinatarios para este pedido.");
        await guardarPedidoEnNube(payload,codigo,huella,!!intento);
      }catch(err){
        if(err?.rechazado===true&&!intento){escribirLS("ghost_intento_pedido_v1",null);codigoActual=null;}
        enviandoPedido=false;form.removeAttribute("aria-busy");btnWa.textContent=etiqueta;validar();
        var mensaje = err?.rechazado === true ? (err.message || "Revisa los datos del pedido.") :
          "No pudimos confirmar el registro. Tu carrito sigue guardado. Pulsa Enviar otra vez sin cambiar los datos; se usará el mismo código.";
        ofrecerCopia();
        toast(mensaje + (codigo ? " Código: " + codigo + "." : ""), 9000);
        return;
      }
      try{recordarPedido(datos,codigo,atemporal);mostrarConfirmacion(destinos,codigo,datos);vaciarCarrito(atemporal);codigoActual=null;escribirLS("ghost_intento_pedido_v1",null);}
      finally{enviandoPedido=false;}
      window.GhostLab.simular(destinos,codigo);
      refreshCart();renderRepetir();
      return;

    });
  }

  // Líneas del carrito listas para guardar (precio del momento, congelado).
  function lineasDelCarrito(atemporal) {
    var items = [];
    groupedCart().forEach(function (g) {
      g.items.forEach(function (x) {
        items.push({
          restaurante_id: g.rest.id,
          restaurante: g.rest.nombre,
          plato_id: x.item.id,
          menu_selecciones: x.item._almuerzo ? x.item._seleccionesMenu : undefined,
          plato: x.item.n+(x.empaque?" + "+x.empaque.n:""),
          precio_unit: x.item.p+(x.empaque?.precio||0),
          precio_por_confirmar: !(x.item.p>0),
          empaque: x.empaque?{id:x.empaque.id,nombre:x.empaque.n.replace(/^Empaque: /,""),precio_unit:x.empaque.precio,cantidad:x.qty}:undefined,
          cantidad: x.qty,
          subtotal: (x.item.p+(x.empaque?.precio||0)) * x.qty,
          nota: notaDe(cartKey(g.rest.id, x.item.id), atemporal) || undefined,
          tarjeta: atemporal ? undefined : (function (l) { return l.length ? l : undefined; })(tarjetasDe(cartKey(g.rest.id, x.item.id))),
        });
      });
    });
    return items;
  }

  // Guarda en el teléfono: datos del cliente, último pedido y su código.
  function recordarPedido(datos, codigo, atemporal) {
    var previo = leerLS(LS_CLIENTE, {});
    escribirLS(LS_CLIENTE, { nombre: datos.nombre, telefono: datos.telefono,
      direccion: datos.recoger || datos.modo === "regalo" ? previo.direccion || "" : datos.direccion,
      barrio: datos.recoger || datos.modo === "regalo" ? previo.barrio || "" : datos.barrio, pago: datos.pago });
    var lineas = [];
    for (var key in cart) {
      var p = parseKey(key);
      if (atemporal && p.restId !== "atemporal") continue;
      var arm = almuerzosArmados[p.itemId];
      if (arm && arm.item && arm.item._almuerzo) continue; // el almuerzo cambia cada día
      lineas.push({ restId: p.restId, itemId: p.itemId, qty: cart[key], armado: arm ? arm.item : null, empaque: p.restId === "atemporal" ? null : empaquesCart[key] || null });
    }
    if (lineas.length) escribirLS(LS_ULTIMO, { fecha: new Date().toISOString(), lineas: lineas });
    var mis = leerLS(LS_MIS_PEDIDOS, []).filter(function (x) { return x.codigo !== codigo; });
    mis.unshift({ codigo: codigo, fecha: new Date().toISOString(), total: totalPesos() });
    escribirLS(LS_MIS_PEDIDOS, mis.slice(0, 5));
  }

  function datosPedidoEnNube(datos, atemporal) {
    return {
      cliente: {
        nombre: datos.nombre, telefono: datos.telefono, direccion: datos.direccion,
        barrio: datos.barrioEntrega, pago: datos.pago, notas: datos.recoger ? ["Para recoger en el establecimiento", datos.notas].filter(Boolean).join(" · ") : datos.notas,
        entrega: datos.recoger ? "recoger" : undefined,
        domicilio: datos.domicilio, // null = se confirma por WhatsApp
        ubicacion: datos.ubicacion ? { lat: datos.ubicacion.lat, lng: datos.ubicacion.lng, precision: datos.ubicacion.acc } : undefined,
        modo: datos.modo,
        destinatario: datos.destinatario || undefined,
      },
      items: lineasDelCarrito(atemporal),
      total: totalPesos(),
    };
  }
  async function guardarPedidoEnNube(payload,codigo,huella,reintento){
    if(!window.Store?.supabaseDisponible?.())throw Object.assign(Error("No hay conexión con la tienda."),{rechazado:true});
    var timer;
    try{return await Promise.race([
      window.Store.crearPedido(Object.assign({},payload,{codigo:codigo,huella:huella,reintento:reintento})),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("La conexión tardó demasiado. Reintenta con los mismos datos; no se ha descartado el pedido anterior.")),25000);})
    ]);}finally{clearTimeout(timer);}
  }

  // ¿Algún producto de estos grupos lleva mensaje en vaso o tarjeta?
  function hayTarjetas(groups) {
    return (groups || []).some(function (g) {
      return g.items.some(function (x) { return tarjetasDe(cartKey(g.rest.id, x.item.id)).length > 0; });
    });
  }

  // Emoji del negocio para el encabezado del mensaje.
  function emojiComercio(txt) {
    var t = String(txt || "").toLowerCase();
    if (/caf|coffee|bebida|frapp|smoothie|jugo|granizado/.test(t)) return "☕";
    if (/chino|arroz|wok/.test(t)) return "🥡";
    if (/wings|alitas|chicken|pollo/.test(t)) return "🍗";
    if (/hamburg|burger|pizza|panini|comida|restaurante|asadero/.test(t)) return "🍔";
    if (/postre|torta|helado|reposter|dulce/.test(t)) return "🍰";
    return "👻";
  }

  // Mensaje para WhatsApp con el formato acordado:
  // entrega, tipo, productos, resumen de pago y ubicación.
  function construirMensaje(datos, codigo, soloGrupos) {
    var todos = groupedCart();
    var groups = soloGrupos || todos;
    var atemporal = esPedidoAtemporal(groups);
    var parcial = soloGrupos && soloGrupos.length < todos.length;
    var regalo = datos.modo === "regalo" && datos.destinatario ? true : false;
    var d = regalo ? datos.destinatario : null;
    var porConfirmar = groups.some(function (g) {
      return g.items.some(function (x) { return !(x.item.p > 0); });
    });
    var productos = parcial ? groups.reduce(function (n, g) { return n + g.subtotal; }, 0) : totalPesos();
    var nombres = [];
    groups.forEach(function (g) { if (nombres.indexOf(g.rest.nombre) === -1) nombres.push(g.rest.nombre); });
    var linea = "━━━━━━━━━━━━━━━━━━━";
    var nombre = regalo ? d.nombre : datos.nombre;
    var telefono = regalo ? d.telefono : datos.telefono;
    // En un regalo, el local también debe saber quién lo encarga (y a quién cobrar).
    var quienPide = regalo ? [datos.nombre, datos.telefono].filter(Boolean).join(" · ") : "";
    var lugar = regalo
      ? (d.referencia || "")
      : [datos.direccion, datos.barrio].filter(Boolean).join(" · ");
    if (!atemporal && !lugar && !regalo && datos.ubicacion) lugar = enlaceMapa(datos.ubicacion);

    var lines = [];
    if (atemporal) {
      lines.push("☕ *" + nombres[0] + "*", "Código: " + codigo,
        "Tipo: " + (regalo ? "Regalo" : "Consumo personal"), "", "*Productos*");
    } else {
      lines.push(emojiComercio(nombres.join(" ")) + " *" + nombres.join(" · ").toUpperCase() + "*");
      lines.push(linea);
      lines.push("Código: "+codigo);
      lines.push("");
    }

    groups.forEach(function (g) {
      if (groups.length > 1) lines.push("*" + g.rest.nombre.toUpperCase() + "*");
      g.items.forEach(function (x) {
        var item = x.item, qty = x.qty;
        lines.push(atemporal ? "• " + qty + " × " + item.n : "*" + String(nombrePlato(g.rest.id, item) || "").toUpperCase() + "* ×" + qty);
        if(x.empaque)lines.push("Empaque: "+x.empaque.n.replace(/^Empaque: /,"")+" ×"+qty+" · "+money(x.empaque.precio*qty));
        var key = cartKey(g.rest.id, item.id);
        var notaLinea = notaDe(key, atemporal);
        if (notaLinea) lines.push((atemporal ? "_Indicación: " : "_Nota: ") + notaLinea + "_");
        (atemporal ? [] : tarjetasDe(key)).forEach(function (t) {
          if (regalo) {
            var quien = [];
            if (t.para) quien.push("Para: " + t.para);
            if (t.de) quien.push("De: " + t.de);
            if (quien.length) lines.push("_" + quien.join(" · ") + "_");
          }
          if (t.msg) lines.push("“" + t.msg + "”");
        });
      });
      if (groups.length > 1) lines.push("*Subtotal " + g.rest.nombre + ": " + money(g.subtotal) + "*");
    });

    if (atemporal) {
      if (regalo && d?.mensaje) lines.push("", "💌 *Mensaje en vaso o tarjeta*", "“" + d.mensaje + "”");
      lines.push("", datos.recoger ? "*Recogida en el local*" : regalo ? "*Entrega del regalo*" : "*Entrega*");
      lines.push((regalo ? "Quien recibe: " : "Nombre: ") + (nombre || "—"));
      lines.push("Teléfono: " + (telefono || ""));
      if (regalo && quienPide) lines.push("Quien pide: " + quienPide);
      if (!datos.recoger && (lugar || !datos.ubicacion)) lines.push("Dirección o referencia: " + (lugar || (regalo ? "Por confirmar con quien recibe" : "Por confirmar")));
      if (!datos.recoger && datos.ubicacion) lines.push("Mapa: " + enlaceMapa(datos.ubicacion));
      lines.push("", "*Pago*");
    }
    else lines.push(linea, "💰 *RESUMEN DE PAGO:*");
    var dom = parcial && !datos.recoger ? null : datos.domicilio;
    var totalPendiente = atemporal && (porConfirmar || (!datos.recoger && dom == null));
    var importeEmpaques=groups.reduce(function(total,g){return total+g.items.reduce(function(n,x){return n+(x.empaque?.precio||0)*x.qty;},0);},0);
    if (atemporal || dom != null || importeEmpaques) {
      lines.push((atemporal ? "Productos: " : "Total Productos: ") + money(productos-importeEmpaques) +
        (porConfirmar ? " (+ precios por confirmar)" : ""));
      if(importeEmpaques)lines.push("Empaques: "+money(importeEmpaques));
      if (!datos.recoger && (atemporal || dom != null)) {
        lines.push((datos.estimadoGPS && dom != null ? "Domicilio estimado: " : "Domicilio: ") + (dom == null ? "Por confirmar" : dom > 0 ? money(dom) : "Gratis"));
      }
    }
    var totalPagar = productos + (dom != null ? dom : 0);
    if (atemporal) {
      lines.push((totalPendiente ? "*Subtotal conocido:* " : datos.estimadoGPS ? "*Total estimado:* " : "*Total a pagar:* ") + money(totalPagar));
    } else {
      lines.push((porConfirmar?"SUBTOTAL CONOCIDO (faltan precios por confirmar): ":datos.estimadoGPS?"TOTAL ESTIMADO: ":"TOTAL A PAGAR: ") + money(totalPagar) +
        (datos.recoger ? "" : parcial ? " (domicilio por coordinar)" : dom == null ? " (más domicilio)" : ""));
    }
    if (datos.estimadoGPS || (datos.ubicacion && dom == null)) lines.push("Confirmar cobertura y domicilio antes de pagar.");
    lines.push((atemporal ? "Método de pago: " : "Método de Pago: ") + (datos.pago || "Efectivo"));
    if (datos.pago === "Transferencia" && totalPendiente) lines.push("Confirma el valor final con el local antes de transferir.");
    else if (datos.pago === "Transferencia" && porConfirmar) lines.push("No transferir hasta confirmar todos los precios.");
    if (datos.pago === "Transferencia" && !porConfirmar && !totalPendiente && !datos.estimadoGPS && !(datos.ubicacion && dom == null)) {
      var transf = datosTransferencia(groups);
      if (transf.length) {
        lines.push("🏦 *DATOS PARA TRANSFERENCIA:*");
        transf.forEach(function (t) {
          var tel = telCol(t.texto);
          var nequi = tel ? "\n*Pagar con Nequi:* https://pay.nequi.com/co/pagar/" + tel : "";
          lines.push(t.nombre + ": " + t.texto + nequi);
        });
      }
    }
    if (atemporal) return lines.join("\n");
    lines.push("");
    lines.push((regalo ? "🎁 " : "🙋 ") + "*TIPO DE PEDIDO:* " + (regalo ? "REGALO" : "CONSUMO PERSONAL"));
    lines.push(datos.recoger ? "📍 *PARA RECOGER EN EL ESTABLECIMIENTO*" : "📍 *ENTREGAR A:*");
    lines.push("Nombre: " + (nombre || "—"), "Teléfono: " + (telefono || ""));
    if (regalo && quienPide) lines.push("🙋 *QUIEN PIDE:* " + quienPide);
    if (!datos.recoger) lines.push("📌 *UBICACIÓN:* " + (lugar || (regalo ? "Por confirmar con quien recibe" : "Por confirmar")));
    if (datos.notas) lines.push("📝 *OBSERVACIONES:* " + datos.notas);
    return lines.join("\n");
  }

  // ¿A qué WhatsApp va cada parte del pedido? Al del restaurante si lo puso;
  // si no, al de Servicios Ghost (todo lo que no tenga número, en un solo mensaje).
  function destinosDelPedido(datos, codigo) {
    var porNumero = {}, orden = [];
    groupedCart().forEach(function (g) {
      // Atemporal nunca debe heredar un número de otro comercio ni el de Ghost.
      var num = g.rest.id === "atemporal" ? "573232277727" :
        ((window.Store && Store.normalizarWhatsapp ? Store.normalizarWhatsapp(g.rest.whatsapp) : "") || WHATSAPP);
      if (!porNumero[num]) { porNumero[num] = { numero: num, grupos: [], esGhost: num === WHATSAPP }; orden.push(num); }
      porNumero[num].grupos.push(g);
    });
    // Si hay varios comercios, cada uno conserva su propio mensaje y Atemporal va primero.
    if (orden.includes("573232277727")) {
      orden = ["573232277727"].concat(orden.filter(function (num) { return num !== "573232277727"; }));
    }
    return orden.map(function (num) {
      var d = porNumero[num];
      d.nombre = d.esGhost ? NOMBRE_NEGOCIO : d.grupos.map(function (g) { return g.rest.nombre; }).join(", ");
      d.url = "https://wa.me/" + num + "?text=" + encodeURIComponent(construirMensaje(datos, codigo, d.grupos));
      return d;
    });
  }

  async function copiarPedido() {
    var form = $("#pedidoForm");
    var copyMsg = $("#copyMsg");
    if (!form) return;
    var datos = leerFormulario(form);
    var texto = construirMensaje(datos, codigoPedido());
    var faltan = faltantesEntrega(datos);
    try {
      await navigator.clipboard.writeText(texto);
      if (copyMsg) {
        copyMsg.textContent = faltan.length
          ? "Copiado. Ojo: todavía falta " + faltan.join(", ") + "."
          : "Pedido copiado";
        copyMsg.classList.toggle("copy-msg--error", faltan.length > 0);
      }
    } catch (err) {
      if (copyMsg) {
        copyMsg.textContent = "No se pudo copiar. Selecciona el texto y cópialo manualmente.";
        copyMsg.classList.add("copy-msg--error");
      }
    }
  }

  /* ==================================================================
     DELEGACIÓN DE EVENTOS
     Un único manejador de clic en todo el documento. Mira qué se tocó
     (vía closest + data-*) y actúa. Esto es lo que hace la página
     robusta en móvil: los botones nunca quedan "muertos" tras repintar.
     ================================================================== */

  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;

    if (accionInicio(t)) { e.preventDefault(); return; }

    // --- Cerrar la hoja (X o fondo oscuro) ---
    // --- Seguimiento de pedido ---
    var copiarCodigo = t.closest("[data-copiar-codigo]");
    if (copiarCodigo && navigator.clipboard) { navigator.clipboard.writeText(copiarCodigo.dataset.copiarCodigo).then(function () { toast("Código copiado"); }).catch(function () { toast("Selecciona el código para copiarlo."); }); return; }
    var compartirPedido = t.closest("[data-compartir-pedido]");
    if (compartirPedido) {
      var url = urlSeguimiento(compartirPedido.dataset.compartirPedido);
      if (navigator.share) navigator.share({title:"Seguimiento de mi pedido",url:url}).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast("Enlace copiado"); }).catch(function () { prompt("Enlace del pedido",url); });
      else prompt("Enlace del pedido",url);
      return;
    }

    if (t.closest("[data-confirm-inicio]")) { closeSheet(); irAInicio(); return; }
    var trOpen = t.closest("[data-track-open]");
    if (trOpen) { e.preventDefault(); if (!elSheet.hidden) closeSheet(); abrirSeguimiento(trOpen.getAttribute("data-track-open") || ""); return; }
    if (t.closest("[data-track-close]")) { e.preventDefault(); cerrarSeguimiento(); return; }
    var trCod = t.closest("[data-track-codigo]");
    if (trCod) { consultarSeguimiento(trCod.getAttribute("data-track-codigo")); return; }

    // --- Repetir último pedido ---
    if (t.closest("[data-repetir]")) { repetirPedido(); return; }

    // --- Instalar la app ---
    if (t.closest("#btnInstalar")) { instalarApp(); return; }

    // --- Lo más pedido / promoción: abre la carta (y resalta el plato) ---
    var pop = t.closest("[data-ir-rest]");
    if (pop) { irAPlato(pop.getAttribute("data-ir-rest"), pop.getAttribute("data-ir-item")); return; }

    if (t.closest("[data-sheet-close]")) {
      e.preventDefault();
      retrocederPedidoGhost();
      return;
    }
    if (t.hasAttribute && t.hasAttribute("data-sheet-backdrop")) { e.preventDefault(); closeSheet(); return; }

    // --- Abrir la hoja ---
    if (t.closest("#cartBar")) { openSheet(); return; }
    if (t.closest("#cartBtnTop")) { openSheet(); return; }

    // --- Logo: volver al inicio ---
    if (t.closest("[data-volver-panel]") || (MODO_PANEL && t.closest("#logoHome"))) { e.preventDefault(); volverAlPanel(); return; }
    if (t.closest("#logoHome")) { e.preventDefault(); if (!elSheet.hidden) closeSheet(); irADestino("inicio"); return; }

    // --- Chips de categoría ---
    if (t.closest("[data-quitar-categoria]")) {
      aplicarFiltro("todos");
      elChips.querySelector("[aria-pressed=\"true\"]")?.focus({preventScroll:true});
      return;
    }
    if (t.closest("[data-limpiar-filtros]")) { limpiarFiltros(); elBuscador.focus(); return; }
    var idea = t.closest("[data-idea]");
    if (idea) { limpiarFiltros(); aplicarFiltro(idea.dataset.idea); return; }
    var chip = t.closest("[data-chip]");
    if (chip) {
      aplicarFiltro(chip.getAttribute("data-chip"));
      elChips.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }

    // --- Volver desde la carta ---
    if (t.closest("[data-back]")) { if (MODO_PANEL) volverAlPanel(); else irAInicio(); return; }
    var comp = t.closest("[data-compartir]");
    if (comp) { compartirNegocio(comp.getAttribute("data-compartir")); return; }

    // --- Copiar pedido ---
    if (t.closest("[data-copy]")) { copiarPedido(); return; }
    if (t.closest("[data-vaciar-pedido]")) {
      if (!confirm("¿Quitar todos los productos de tu pedido?")) return;
      vaciarCarrito(elSheet.hasAttribute("data-atemporal"));
      refreshCart();
      renderSheet();
      if (vistaActual) { var yV = window.scrollY; abrirCarta(vistaActual); window.scrollTo(0, yV); }
      return;
    }

    // --- Agregar / sumar / restar ---
    var quitarLinea = t.closest("[data-quitar-linea]");
    if (quitarLinea) {
      var linea = parseKey(quitarLinea.dataset.quitarLinea);
      setQty(linea.restId, linea.itemId, 0);
      refreshCart();
      return;
    }
    var btn = t.closest("[data-add],[data-inc],[data-dec]");
    if (btn) {
      var restId = btn.getAttribute("data-rest");
      var itemId = btn.getAttribute("data-item");
      if (!restId || !itemId) return;
      var actual = getQty(restId, itemId);
      if (btn.hasAttribute("data-add")) setQty(restId, itemId, 1);
      else if (btn.hasAttribute("data-inc")) setQty(restId, itemId, actual + 1);
      else if (btn.hasAttribute("data-dec")) setQty(restId, itemId, actual - 1);
      repintarPlato(restId, itemId);
      refreshCart();
      return;
    }

    // --- Agregar plato con opciones (ej. alitas + salsa) ---
    var vistaVaso = t.closest("[data-vaso-ver]");
    if (vistaVaso) {
      cambiarVistaVasoDbarrio(vistaVaso.closest("[data-vaso-dbarrio]"), vistaVaso.dataset.vasoVer);
      return;
    }
    var saborVaso = t.closest("[data-vaso-sabor]");
    if (saborVaso) {
      var cajaVaso = saborVaso.closest("[data-vaso-dbarrio]");
      var volverALlenar = cajaVaso.classList.contains("vaso-dbarrio--lleno") &&
        saborVaso.getAttribute("aria-pressed") !== "true";
      cajaVaso.querySelectorAll("[data-vaso-sabor]").forEach(function (boton) {
        boton.setAttribute("aria-pressed", String(boton === saborVaso));
      });
      actualizarVasoDbarrio(cajaVaso);
      var liquido = cajaVaso.querySelector(".vaso-dbarrio__liquido");
      if (volverALlenar && liquido.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        liquido.getAnimations().forEach(function (animacion) { animacion.cancel(); });
        liquido.animate([{ transform: "translateY(106%)" }, { transform: "none" }],
          { duration: 660, easing: "cubic-bezier(.22,.72,.15,1)" });
      }
      return;
    }
    var accionVaso = t.closest("[data-vaso-otro],[data-vaso-ver-pedido],[data-vaso-igual]");
    if (accionVaso) {
      var cajaVaso = accionVaso.closest("[data-vaso-dbarrio]");
      if (accionVaso.hasAttribute("data-vaso-otro")) prepararOtroVaso(cajaVaso);
      else if (accionVaso.hasAttribute("data-vaso-igual")) terminarVasoDbarrio(cajaVaso);
      else openSheet();
      return;
    }
    var listoVaso = t.closest("[data-vaso-listo]");
    if (listoVaso) {
      terminarVasoDbarrio(listoVaso.closest("[data-vaso-dbarrio]"));
      return;
    }
    var producto = t.closest("[data-producto-detalle]");
    if (producto) { abrirProducto(producto.dataset.rest, producto.dataset.item); return; }
    var cantidadDetalle = t.closest("[data-detalle-qty]");
    if (cantidadDetalle) {
      var cantidad = detalleProducto.querySelector("[data-producto-cantidad]");
      cantidad.value = Math.max(1, Math.min(99, (Number(cantidad.value) || 1) + Number(cantidadDetalle.dataset.detalleQty)));
      actualizarTotalPlato(detalleProducto.querySelector(".dish-opc"));
      return;
    }
    if (t.closest("[data-producto-cerrar]") || t === detalleProducto) { detalleProducto.close(); return; }
    var categoriaCarta = t.closest("[data-categoria-carta]");
    if (categoriaCarta) {
      if (_buscaCarta.q) { $("#buscaCarta").value = ""; filtrarCarta(""); }
      _buscaCarta.categoria = categoriaCarta.dataset.categoriaCarta;
      var todas = _buscaCarta.categoria === "todas";
      elVistaCarta.querySelectorAll("[data-categoria-carta]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === categoriaCarta)); });
      elVistaCarta.querySelectorAll(".carta-grupo").forEach(function (g) { g.hidden = !todas && g.dataset.sec !== _buscaCarta.categoria; g.open = !g.hidden; });
      // Las categorías quedan fijas arriba: al cambiar, se vuelve al comienzo de la lista.
      var lista = elVistaCarta.querySelector(".carta-secciones");
      if (lista && lista.getBoundingClientRect().top < 0) lista.scrollIntoView({block:"start"});
      return;
    }
    var opcAdd = t.closest("[data-opc-add]");
    if (opcAdd) {
      agregarPlatoConOpciones(opcAdd.getAttribute("data-rest"), opcAdd.getAttribute("data-item"));
      return;
    }

    // --- Agregar desayuno / almuerzo armado ---
    var menuAdd = t.closest("[data-menu-add]");
    if (menuAdd) {
      var caja = menuAdd.closest("[data-menu-box]");
      var ok = agregarMenu(caja);
      // Desde la ventana del inicio: cerramos y avisamos.
      if (ok && caja.closest("#menuSheet")) {
        cerrarMenuVentana();
        toast("Agregado a tu pedido");
      }
      return;
    }

    // --- Menú del día del inicio: pestañas y "Armar" ---
    var menuIr = t.closest("[data-menu-ir]");
    if (menuIr) { e.preventDefault(); explorar({vista:"lista", categoria:menuIr.dataset.menuIr}); return; }
    var menuAbrir = t.closest("[data-menu-abrir]");
    if (menuAbrir) { abrirMenuVentana(menuAbrir.getAttribute("data-menu-abrir"), menuAbrir.getAttribute("data-tipo")); return; }
    if (t.closest("[data-menu-close]")) { cerrarMenuVentana(); return; }
    var menuCarta = t.closest("[data-menu-carta]");
    if (menuCarta) {
      cerrarMenuVentana();
      var idMc = menuCarta.getAttribute("data-menu-carta");
      abrirCarta(idMc);
      return;
    }

    // --- Carta: índice de secciones y buscador ---
    if (t.closest("[data-limpiar-carta]")) {
      var bc = document.getElementById("buscaCarta");
      if (bc) { bc.value = ""; bc.focus(); }
      filtrarCarta("");
      return;
    }

    // --- Fotos ampliadas ---
    var fotoVer = t.closest("[data-foto-ver]");
    if (fotoVer) { verFoto(fotoVer.getAttribute("data-foto-ver") || fotoVer.getAttribute("src"), fotoVer.getAttribute("data-foto-titulo") || fotoVer.getAttribute("alt") || ""); return; }
    if (t.closest("[data-visor-close]")) { cerrarFoto(); return; }


    // --- Abrir carta tocando una tarjeta ---
    var card = t.closest("[data-rest]");
    if (card && card.classList.contains("card")) {
      var idCard = card.getAttribute("data-rest");
      abrirCarta(idCard);
      return;
    }
  }

  // Un solo listener para toda la app (incluye lo que se repinta).
  document.addEventListener("click", onClick);

  // Marca como enviado el WhatsApp que el cliente ya abrió.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-wa-destino]");
    if (!a) return;
    a.classList.add("btn-whatsapp--enviado");
    var ok = a.querySelector(".btn-whatsapp__ok");
    if (ok) ok.textContent = " · enviado";
  });

  document.addEventListener("click", function (e) {
    var quitar = e.target.closest("[data-tarj-quitar]");
    if (quitar) {
      var tarjeta = quitar.closest(".cart-tarj");
      delete tarjetasCart[quitar.dataset.tarjQuitar];
      guardarTarjetas();
      tarjeta.querySelectorAll("input,textarea").forEach(function (campo) { campo.value = ""; });
      tarjeta.querySelectorAll("[data-max]").forEach(function (n) { n.textContent = "0/" + n.dataset.max; });
      actualizarResumenEditor(tarjeta);
    }
    var guardar = e.target.closest("[data-editor-guardar]");
    if (guardar) {
      var editor = guardar.closest("details");
      editor.open = false;
      editor.querySelector("summary").focus();
    }
  });

  function actualizarResumenEditor(campo) {
    var editor = campo.closest("[data-editor-key]");
    if (!editor) return;
    var atemporal = elSheet.hasAttribute("data-atemporal");
    var resumen = resumenPersonalizacion(editor.dataset.editorKey, atemporal);
    editor.querySelector("[data-editor-resumen]").textContent = resumen;
    editor.querySelector("[data-editor-accion]").textContent = !atemporal && resumen ? "Editar" : "Personalizar";
    if (atemporal) editor.querySelector("[data-contador-atemporal]").textContent = campo.value.length + "/" + ATEMPORAL_TEXTO_MAX;
  }

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute("data-tarj")) return;
    var k = t.getAttribute("data-tarj");
    var i = Number(t.getAttribute("data-tarj-i")) || 0;
    var lista = Array.isArray(tarjetasCart[k]) ? tarjetasCart[k] : (tarjetasCart[k] = []);
    var o = lista[i] || (lista[i] = {});
    o[t.getAttribute("data-campo-t")] = t.value;
    if (t.getAttribute("data-campo-t") === "msg") {
      var n = t.parentNode.querySelector(".cart-tarj__n");
      if (n) n.textContent = t.value.length + "/" + n.getAttribute("data-max");
    }
    guardarTarjetas();
    actualizarResumenEditor(t);
  });

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute("data-nota")) return;
    if (elSheet.hasAttribute("data-atemporal")) t.value = textoAtemporal(t.value);
    notasCart[t.getAttribute("data-nota")] = t.value.slice(0, t.maxLength);
    guardarNotas();
    actualizarResumenEditor(t);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target && e.target.hasAttribute && e.target.hasAttribute("data-nota")) { e.preventDefault(); e.target.blur(); }
  });

  // Cuando cambia una opción del almuerzo, actualizamos los grupos condicionales
  // (ej: mostrar/ocultar "Sopa" según se elija "Completo" o "Sin sopa").
  document.addEventListener("change", function (e) {
    var caja = e.target && e.target.closest && e.target.closest("[data-menu-box]");
    if (caja) actualizarVisibilidadMenu(caja);
  });

  // En los grupos de "elige 1", tocar otra vez la opción marcada la quita
  // (un botón de radio normal no se puede desmarcar).
  var _radioYaMarcado = null;
  function radioDeMenu(t) {
    var op = t && t.closest && t.closest("[data-menu-box] .alm-op");
    var i = op && op.querySelector('input[type="radio"]');
    return i && !i.disabled ? i : null;
  }
  // Antes del clic: ¿la opción ya estaba marcada?
  ["pointerdown", "keydown"].forEach(function (tipo) {
    document.addEventListener(tipo, function (e) {
      if (tipo === "keydown" && e.key !== " " && e.key !== "Enter") return;
      var i = radioDeMenu(e.target);
      _radioYaMarcado = i && i.checked ? i : null;
    }, true);
  });
  document.addEventListener("click", function (e) {
    var i = e.target;
    if (!i || i.type !== "radio" || !i.closest || !i.closest("[data-menu-box]")) return;
    if (_radioYaMarcado === i) {
      i.checked = false;
      i.dispatchEvent(new Event("change", { bubbles: true }));
    }
    _radioYaMarcado = null;
  });

  // Buscador dentro de la carta de un restaurante
  var _cartaTimer = null;
  document.addEventListener("input", function (e) {
    if (!e.target || e.target.id !== "buscaCarta") return;
    var v = e.target.value;
    clearTimeout(_cartaTimer);
    _cartaTimer = setTimeout(function () {
      filtrarCarta(v);
      var nav = document.getElementById("cartaNav");
      // Que los resultados queden justo debajo del buscador.
      if (v && nav && nav.getBoundingClientRect().top > (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--alto-header"), 10) || 64) + 2) {
        window.scrollTo({ top: nav.getBoundingClientRect().top + window.scrollY - ((parseInt(getComputedStyle(document.documentElement).getPropertyValue("--alto-header"), 10) || 64)), behavior: "smooth" });
      }
    }, 100);
  });

  // Buscador
  var _busqTimer = null;
  elBuscador.addEventListener("input", function (e) {
    termino = e.target.value;
    var limpiar = document.getElementById("buscadorLimpiar");
    if (limpiar) limpiar.hidden = !termino;
    if (vistaActual) irAInicio();
    clearTimeout(_busqTimer);
    _busqTimer = setTimeout(actualizarVista, 120);
  });
  elBuscador.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); elBuscador.blur(); irAResultados(); }
  });
  var _limpiarBtn = document.getElementById("buscadorLimpiar");
  if (_limpiarBtn) _limpiarBtn.addEventListener("click", function () {
    elBuscador.value = ""; termino = ""; _limpiarBtn.hidden = true; actualizarVista(); elBuscador.focus();
  });

  // Cerrar con Escape (teclado)
  document.addEventListener("keydown", function (e) {
    var visor = document.getElementById("fotoVisor");
    if (e.key === "Escape" && visor && !visor.hidden) { cerrarFoto(); return; }
    if (e.key === "Escape" && elMenuSheet && !elMenuSheet.hidden) { cerrarMenuVentana(); return; }
    if (e.key === "Escape" && elTrack && !elTrack.hidden) { cerrarSeguimiento(); return; }
    if (e.key === "Escape" && !elSheet.hidden) closeSheet();
  });

  /* ------------------------- Menú del día (inicio) ------------------------- */
  function menusDeHoy(tipo) { return DATA.filter(function (r) { return menuVigente(r, tipo); }); }

  // La franja sugerida sigue la hora local. Una elección del visitante tiene prioridad.
  var franjaElegida = null;
  var franjas = {
    desayuno: {titulo:"Desayunos de hoy"},
    almuerzo: {titulo:"Corrientazos de hoy"},
    rapida: {titulo:"Comidas rápidas"}
  };
  var categoriasDia = {
    desayuno: ["Desayunos", "6 a. m. – 10 a. m.", "desayuno"],
    almuerzo: ["Corrientazos del día", "10 a. m. – 3 p. m.", "corrientazo"],
    especial: ["Almuerzos especiales", "Especiales del día", "especial"],
    carta: ["Platos a la carta", "Explorar restaurantes", "carta"]
  };
  var dialogoExplorar = $("#explorador");
  var recorrido = [];
  var favoritosLocales = leerLS("ghost_favoritos_v1", []);
  if (!Array.isArray(favoritosLocales)) favoritosLocales = [];

  function iconoInicio(id) {
    return '<svg class="sg-icon" aria-hidden="true"><use href="#sg-' + id + '"/></svg>';
  }
  function franjaActual() {
    var min = ahoraColombia().min;
    return franjaElegida || (min >= 360 && min < 600 ? "desayuno" : min >= 600 && min < 900 ? "almuerzo" : "rapida");
  }
  function imagenInicio(url) {
    return url ? '<img src="' + esc(url) + '" alt="" decoding="async" loading="lazy">' : '';
  }
  function visualLocal(r, url) {
    return imagenInicio(url || r.logo) || '<span class="sg-iniciales">' + esc(iniciales(r.nombre)) + '</span>';
  }
  function nombreCorto(r) {
    return r.nombre.replace(/^(?:restaurante\s+(?:chino\s+)?|piqueteadero\s+)/i, "") || r.nombre;
  }
  function marcarDestino(id) {
    document.querySelectorAll(".sg-tabs [data-destino], .sg-dock [data-destino]").forEach(function (b) {
      if (b.dataset.destino === id) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
  }
  function botonFavorito(r) {
    var activo = favoritosLocales.includes(r.id);
    return '<button type="button" class="sg-favorito" data-favorito="' + esc(r.id) + '" aria-pressed="' + activo +
      '" aria-label="' + (activo ? 'Quitar de favoritos' : 'Guardar en favoritos') + '">' + iconoInicio("favoritos") + '</button>';
  }
  function alternarFavorito(id) {
    if (!findRest(id)) return;
    favoritosLocales = favoritosLocales.includes(id) ? favoritosLocales.filter(function (x) { return x !== id; }) : favoritosLocales.concat(id);
    escribirLS("ghost_favoritos_v1", favoritosLocales);
    var activo = favoritosLocales.includes(id);
    document.querySelectorAll("[data-favorito]").forEach(function (b) {
      if (b.dataset.favorito !== id) return;
      b.setAttribute("aria-pressed", String(activo));
      b.setAttribute("aria-label", activo ? "Quitar de favoritos" : "Guardar en favoritos");
    });
  }

  function restaurantesDia(categoria) {
    if (categoria === "carta") return DATA.filter(function (r) { return productosDisponibles(r).length; });
    if (categoria === "rapida") return DATA.filter(function (r) { return cumpleFiltro(r, "rapida"); });
    if (categoria === "especial") return menusDeHoy("almuerzo").filter(function (r) {
      var a = r.almuerzo;
      return norm(a.titulo).includes("especial") || (a.grupos || []).some(function (g) {
        return (g.opciones || []).some(function (o) { return !o.agotado && norm(o.n).includes("especial"); });
      });
    });
    return menusDeHoy(categoria);
  }
  function platoDestacado(r, tipo) {
    if (tipo !== "rapida") return r[tipo];
    var grupos = r.carta.filter(function (s) { return GRUPOS[0].sec.test(norm(s.sec)); });
    var items = grupos.flatMap(function (s) { return s.items.filter(function (it) { return !it.agotado; }); });
    if (!items.length) items = productosDisponibles(r);
    return items.find(function (it) { return it.foto; }) || items[0];
  }
  function fotoDeHoy(r, tipo) {
    var plato = platoDestacado(r, tipo);
    return plato ? plato.foto : "";
  }
  function tarjetaDeHoy(r, tipo) {
    var plato = platoDestacado(r, tipo);
    if (!plato) return "";
    if (tipo === "rapida") return tarjetaPlato(r, plato);
    return tarjetaPlato(r, {
      n: plato.titulo || MENUS[tipo]?.titulo || r.nombre, foto: plato.foto, menu: true,
      detalle: resumenDelMenu(plato), precio: precioDesde(plato),
      destino: 'data-menu-detalle="' + esc(r.id) + '" data-tipo="' + tipo + '"'
    });
  }
  // Lo que hay hoy, en una frase: es lo que la gente mira para decidir su almuerzo.
  function resumenDelMenu(menu) {
    var partes = (menu.grupos || []).filter(function (g) {
      return !(g.opciones || []).some(function (o) { return o.precio > 0; });
    }).map(function (g) {
      return (g.opciones || []).filter(function (o) { return !o.agotado; }).map(function (o) { return o.n; }).join(", ");
    }).filter(Boolean);
    return partes.join(" · ") || menu.desc || "";
  }
  function precioDesde(menu) {
    var precios = (menu.grupos || []).flatMap(function (g) { return g.opciones || []; })
      .filter(function (o) { return !o.agotado && o.precio > 0; }).map(function (o) { return o.precio; });
    if (!precios.length) return precioTxt(menu.precio);
    var menor = Math.min.apply(null, precios.concat(menu.precio || []));
    return (precios.some(function (p) { return p !== menor; }) || (menu.precio || menor) !== menor ? "desde " : "") + precioTxt(menor);
  }
  // Los negocios que salen en el menú de la franja actual: 2 de comida rápida, hasta 4 corrientazos o desayunos.
  function localesDelMenu(tipo) {
    return rotarPorDia(restaurantesDia(tipo)).filter(function (r) { return platoDestacado(r, tipo); })
      .sort(function (a,b) {
        // Primero los abiertos; entre ellos, los que tienen foto real del plato.
        return Number(abiertoAhora(b)) - Number(abiertoAhora(a)) ||
          Number(!!fotoDeHoy(b, tipo)) - Number(!!fotoDeHoy(a, tipo));
      }).slice(0, tipo === "rapida" ? 2 : 4);
  }
  function renderMenuDia() {
    var tipo = franjaActual();
    var meta = franjas[tipo];
    $("#tituloDia").textContent = meta.titulo;
    document.querySelectorAll("[data-franja]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.franja === tipo)); });
    var html = localesDelMenu(tipo).map(function (r) { return tarjetaDeHoy(r, tipo); }).join("");
    if (!html) {
      html = '<div class="sg-sin-menu"><span>' + (tipo === "rapida" ? "Por ahora no hay cartas de comidas rápidas en la vitrina." :
        "Los locales aún no han publicado " + (tipo === "almuerzo" ? "el corrientazo" : "el desayuno") + " de hoy.") +
        '</span><button class="sg-enlace" type="button" data-destino="restaurantes">Explorar restaurantes</button></div>';
    }
    $("#almuerzos").classList.toggle("bloque--menu", tipo !== "rapida");
    var grid = $("#gridAlmuerzos");
    if (grid.dataset.contenido !== html) { grid.innerHTML = html; grid.dataset.contenido = html; }
  }
  function filaLocal(r, tipo) {
    var menu = tipo && r[tipo];
    var accion = menu ? 'data-menu-detalle="' + esc(r.id) + '" data-tipo="' + tipo + '"' : 'data-explorar-carta="' + esc(r.id) + '"';
    return '<button type="button" class="sg-fila" ' + accion + '><span class="sg-fila__foto">' + visualLocal(r, menu?.foto) +
      '</span><span><strong>' + esc(r.nombre) + '</strong><small>' + esc(menu?.titulo || r.cat || "") + '</small>' +
      estadoHTML(r, false) + '</span><span class="sg-chevron" aria-hidden="true">›</span></button>';
  }
  /* ----------------------------- Ghost Chat ------------------------------ */
  // Botón "Chat" de la barra de abajo: bandeja como la vitrina de Ivan (buscador,
  // "Todos" / "Sin leer", último mensaje, hora y contador). Solo lee: los mensajes se
  // escriben en ghost-chat.html, que se abre encima de la carta (js/ghost-chat-integracion.js).
  // La sesión de invitado la crea ese chat; si el celular no tiene una, la bandeja
  // muestra los locales con "Iniciar conversación" y no crea cuentas.
  var chatDisponible = {};
  var chatResumen = {};          // id del local -> { texto, lado, en, sinLeer }
  var chatFiltro = "todos", chatBusqueda = "";
  var chatCliente = null, chatLeyendo = null;
  var CHAT_LLAVE = "ghost-chat-invitado-auth-v1";

  function clienteChat() {
    if (chatCliente) return chatCliente;
    if (!window.supabase || typeof SUPABASE_URL === "undefined") return null;
    try { if (!window.GhostLab.localStorage.getItem(CHAT_LLAVE)) return null; } catch (e) { return null; }
    // Misma llave que el chat: comparten la sesión y el candado del navegador al renovarla.
    chatCliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { storageKey: CHAT_LLAVE, detectSessionInUrl: false, persistSession: true, autoRefreshToken: false }
    });
    return chatCliente;
  }
  function localesConChat() {
    return DATA.filter(function (r) { return chatDisponible[r.id] === true; });
  }
  function totalSinLeer() {
    return localesConChat().reduce(function (s, r) { return s + ((chatResumen[r.id] || {}).sinLeer || 0); }, 0);
  }
  function horaChat(fecha) {
    var d = new Date(fecha), zona = { timeZone: "America/Bogota" };
    if (isNaN(d)) return "";
    if (d.toLocaleDateString("es-CO", zona) !== new Date().toLocaleDateString("es-CO", zona))
      return d.toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short" }).replace(".", "");
    return d.toLocaleTimeString("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s+/g, " ");
  }
  function filaChat(r) {
    var c = chatResumen[r.id], n = c ? c.sinLeer : 0;
    var linea = c ? (c.lado === "cliente" ? "Tú · " : "") + (c.texto || "Fotografía") : "Iniciar conversación";
    return '<button type="button" class="sg-conversa' + (n ? " sg-conversa--nueva" : "") + '" data-abrir-chat="' + esc(r.id) +
      '" aria-label="Hablar con ' + esc(r.nombre) + (n ? ", " + n + " sin leer" : "") + '"><span class="sg-conversa__logo">' + visualLocal(r) + "</span>" +
      '<span class="sg-conversa__texto"><span><strong>' + esc(nombreCorto(r)) + "</strong>" + (c && c.en ? "<time>" + esc(horaChat(c.en)) + "</time>" : "") + "</span>" +
      "<span><small>" + esc(linea) + "</small>" + (n ? "<b>" + n + "</b>" : "") + "</span></span></button>";
  }
  function listaChatsHTML() {
    var q = norm(chatBusqueda.trim());
    var lista = localesConChat().filter(function (r) {
      return (chatFiltro !== "sinleer" || (chatResumen[r.id] || {}).sinLeer) &&
        q.split(/\s+/).every(function (w) { return norm(r.nombre + " " + (r.cat || "")).includes(w); });
    }).sort(function (a, b) {
      return String((chatResumen[b.id] || {}).en || "").localeCompare(String((chatResumen[a.id] || {}).en || ""));
    });
    if (lista.length) return lista.map(filaChat).join("");
    if (DATA.some(function (r) { return chatDisponible[r.id] === undefined; })) return '<p class="sg-vacio" role="status">Buscando locales con chat…</p>';
    return '<div class="sg-vacio sg-vacio--chat"><strong>' + (q ? "Sin coincidencias" : chatFiltro === "sinleer" ? "Estás al día" : "Aún no hay locales con chat") + "</strong>" +
      (q || chatFiltro === "sinleer" ? '<button type="button" class="sg-secundario" data-chat-filtro="todos">Ver todos los locales</button>' : "") + "</div>";
  }
  function chatsHTML() {
    var n = totalSinLeer();
    return '<label class="sg-chat-buscar"><svg class="sg-icon" aria-hidden="true"><use href="#sg-buscar"/></svg>' +
      '<input type="search" id="chatBuscar" placeholder="Buscar un local" aria-label="Buscar conversación" value="' + esc(chatBusqueda) + '"></label>' +
      '<div class="sg-chat-filtros" role="group" aria-label="Conversaciones">' +
      '<button type="button" data-chat-filtro="todos" aria-pressed="' + (chatFiltro === "todos") + '">Todos</button>' +
      '<button type="button" data-chat-filtro="sinleer" aria-pressed="' + (chatFiltro === "sinleer") + '">Sin leer' + (n ? " · " + n : "") + "</button></div>" +
      '<div id="chatLista">' + listaChatsHTML() + "</div>" +
      '<a class="sg-conversa sg-conversa--wa" href="https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent("Hola Servicios Ghost, quiero hacer un pedido.") +
      '" target="_blank" rel="noopener"><span class="sg-conversa__logo"><img src="assets/inicio/ghost.webp" alt="" decoding="async"></span>' +
      '<span class="sg-conversa__texto"><span><strong>Servicios Ghost</strong></span><span><small>WhatsApp para cualquier local</small></span></span></a>';
  }
  function revisarChats() {
    var faltan = DATA.filter(function (r) { return chatDisponible[r.id] === undefined; });
    if (!faltan.length || typeof SUPABASE_URL === "undefined") {
      faltan.forEach(function (r) { chatDisponible[r.id] = false; });
      return Promise.resolve();
    }
    return Promise.all(faltan.map(function (r) {
      return fetch(SUPABASE_URL + "/rest/v1/rpc/ghost_chat_disponible", {
        method: "POST", headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_restaurante: r.id }), cache: "no-store"
      }).then(function (res) { return res.ok ? res.json() : false; })
        .then(function (ok) { chatDisponible[r.id] = ok === true; })
        .catch(function () { chatDisponible[r.id] = false; });
    }));
  }
  // Último mensaje y no leídos de cada local, con la sesión de invitado del celular.
  function leerBandejas() {
    var sb = clienteChat();
    if (!sb) return Promise.resolve();
    return sb.auth.getSession().then(function (r) {
      if (!r.data || !r.data.session) return;
      return Promise.all(localesConChat().map(function (local) {
        return sb.rpc("ghost_chat_bandeja", { p_restaurante: local.id }).then(function (res) {
          var fila = !res.error && Array.isArray(res.data) ? res.data[0] : null;
          if (!fila || !fila.ultimo_en) { delete chatResumen[local.id]; return; }
          chatResumen[local.id] = { texto: fila.ultimo || "", lado: fila.ultimo_lado, en: fila.ultimo_en, sinLeer: Number(fila.sin_leer) || 0 };
        }, function () {});
      }));
    }).catch(function () {});
  }
  function pintarAvisoChat() {
    var n = totalSinLeer();
    document.querySelectorAll('.sg-dock [data-destino="chats"]').forEach(function (b) {
      b.dataset.cantidad = n ? String(n) : "";
      b.setAttribute("aria-label", n ? "Chat, " + n + " sin leer" : "Chat");
    });
  }
  function enChats() {
    var u = recorrido[recorrido.length - 1];
    return dialogoExplorar.open && u && u.vista === "chats";
  }
  function actualizarChats() {
    if (MODO_PANEL || document.hidden) return Promise.resolve();
    if (chatLeyendo) return chatLeyendo;
    chatLeyendo = revisarChats().then(leerBandejas).then(function () {
      chatLeyendo = null;
      pintarAvisoChat();
      if (enChats() && document.activeElement?.id !== "chatBuscar") pintarExplorador();
    });
    return chatLeyendo;
  }
  // En "Pedidos": un botón por cada local del pedido que atiende por Ghost Chat.
  function chatPedidoHTML(p) {
    var nombres = (Array.isArray(p.items) ? p.items : []).map(function (x) { return x.restaurante; });
    return localesConChat().filter(function (r) { return nombres.includes(r.nombre); }).map(function (r) {
      var n = (chatResumen[r.id] || {}).sinLeer;
      return '<button type="button" class="sg-conversa sg-conversa--pedido" data-abrir-chat="' + esc(r.id) + '"><span class="sg-conversa__logo">' + visualLocal(r) + "</span>" +
        '<span class="sg-conversa__texto"><span><strong>Hablar con ' + esc(nombreCorto(r)) + "</strong>" + (n ? "<b>" + n + "</b>" : "") + "</span>" +
        "<span><small>Pregunta por tu pedido en Ghost Chat</small></span></span></button>";
    }).join("");
  }
  function abrirChatDe(id) {
    if (dialogoExplorar.open) dialogoExplorar.close();
    if (elTrack && !elTrack.hidden) cerrarSeguimiento(true);
    if (chatResumen[id]) chatResumen[id].sinLeer = 0;   // el chat los marca leídos al abrirse
    pintarAvisoChat();
    location.hash = "r=" + id;
    var intentos = 0;
    (function esperar() {
      var b = document.querySelector("#vistaCarta .gc-carta-launch");
      if (b) { b.click(); return; }
      if (++intentos < 40) setTimeout(esperar, 100);
    })();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-abrir-chat],[data-chat-filtro]");
    if (!b) return;
    e.preventDefault();
    if (b.dataset.abrirChat) { abrirChatDe(b.dataset.abrirChat); return; }
    chatFiltro = b.dataset.chatFiltro;
    if (chatFiltro === "todos") chatBusqueda = "";
    pintarExplorador();
  });
  document.addEventListener("input", function (e) {
    if (e.target.id !== "chatBuscar") return;
    chatBusqueda = e.target.value;
    var l = document.getElementById("chatLista");
    $("#explorarContenido").dataset.marca = "";   // lo escrito ya no es lo pintado: la próxima pintada va completa
    if (l) l.innerHTML = listaChatsHTML();
  });
  // Al cerrar una conversación, la bandeja y el contador de la barra se ponen al día.
  document.addEventListener("close", function (e) {
    if (e.target.classList && e.target.classList.contains("gc-launch-dialog")) actualizarChats();
  }, true);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) actualizarChats(); });
  setInterval(actualizarChats, 60000);
  setTimeout(actualizarChats, 1500);
  function pintarExplorador() {
    var paso = recorrido[recorrido.length - 1];
    if (!paso) return;
    var titulo, html;
    switch (paso.vista) {
      case "menus":
        titulo = "Desayunos y almuerzos";
        html = '<div class="sg-categorias">' + Object.entries(categoriasDia).map(function (entry) {
          var k = entry[0], cat = entry[1];
          return '<button type="button" data-categoria-dia="' + k + '">' + imagenInicio('assets/inicio/' + cat[2] + '.webp') +
            '<strong>' + cat[0] + '</strong><small>' + cat[1] + '</small></button>';
        }).join("") + '</div>';
        break;
      case "chats":
        titulo = "Ghost Chat";
        html = chatsHTML();
        if (!paso.leido) { paso.leido = true; actualizarChats(); }   // una lectura al abrir; luego cada minuto
        break;
      case "locales":
        titulo = "Establecimientos";
        html = localesHTML();
        break;
      case "lista":
        var k = paso.categoria;
        titulo = categoriasDia[k]?.[0] || franjas[k].titulo;
        var locales = restaurantesDia(k);
        var filtro = paso.filtro || "todos";
        var lista = locales.filter(function (r) { return filtro === "todos" || abiertoAhora(r) === (filtro === "abiertos"); });
        var tipo = k === "especial" ? "almuerzo" : MENUS[k] ? k : null;
        html = '<div class="sg-filtros" role="group" aria-label="Disponibilidad">' +
          [['todos','Todos'],['abiertos','Abiertos'],['cerrados','Cerrados']].map(function (f) {
            return '<button type="button" data-lista-filtro="' + f[0] + '" aria-pressed="' + (f[0] === filtro) + '">' + f[1] + '</button>';
          }).join("") + '</div>' + (lista.map(function (r) { return filaLocal(r,tipo); }).join("") ||
          '<p class="sg-vacio">Por ahora no hay ' + (tipo ? 'menús publicados' : 'locales') + ' para esta selección.</p>');
        break;
      case "favoritos":
        titulo = "Mis favoritos";
        html = DATA.filter(function (r) { return favoritosLocales.includes(r.id); }).map(function (r) { return filaLocal(r); }).join("") ||
          '<p class="sg-vacio">Toca el corazón en la carta de un local para guardarlo aquí.</p>';
        break;
      case "promos":
        titulo = "Promociones";
        var anuncios = listaPromos().filter(function (p) { return !p.rest || DATA.some(function (r) { return r.id === p.rest; }); });
        // Pestañas por local, como la vitrina: Todas y cada local con promoción.
        var localesPromo = DATA.filter(function (r) { return anuncios.some(function (p) { return p.rest === r.id; }); });
        var filtroPromo = paso.filtro || "todas";
        var vistos = anuncios.filter(function (p) { return filtroPromo === "todas" || p.rest === filtroPromo; });
        html = (localesPromo.length > 1 ? '<div class="sg-pestanas" role="group" aria-label="Filtrar por local">' +
          [["todas", "Todas"]].concat(localesPromo.map(function (r) { return [r.id, nombreCorto(r)]; })).map(function (f) {
            return '<button type="button" data-promo-filtro="' + esc(f[0]) + '" aria-pressed="' + (f[0] === filtroPromo) + '">' + esc(f[1]) + "</button>";
          }).join("") + "</div>" : "") +
          (vistos.map(function (p) {
            var local = findRest(p.rest), foto = local && fotoPortadaCarta(local);
            return '<article class="sg-anuncio">' +
              (foto ? '<div class="sg-anuncio__foto"><img src="' + esc(foto) + '"' + encuadreHTML(foto) + ' alt="" loading="lazy" decoding="async">' +
                '<span class="sg-anuncio__local">' + logoMini(local) + esc(local.nombre) + "</span></div>" : "") +
              "<strong>" + esc(p.titulo || "Promoción") + "</strong><p>" + esc(p.texto || "") + "</p>" +
              (local ? '<button class="sg-primario sg-anuncio__ir" data-explorar-carta="' + esc(local.id) + '">Ver en ' + esc(nombreCorto(local)) + "</button>" : "") + "</article>";
          }).join("") || '<p class="sg-vacio">Por ahora no hay promociones publicadas.</p>');
        break;
      case "ofertas":
        titulo = "Ofertas de los locales";
        html = DATA.filter(promoVigente).map(function (r) {
          return '<article class="sg-anuncio"><strong>' + esc(r.promo.texto) + '</strong>' + filaLocal(r) + '</article>';
        }).join("") || '<p class="sg-vacio">Los locales aún no han publicado ofertas vigentes.</p>';
        break;
      case "cuenta":
        var cliente = leerLS(LS_CLIENTE, {});
        titulo = "Mi cuenta";
        html = '<p class="sg-vacio">Datos de entrega guardados en este dispositivo.</p><form id="sgPerfil">' +
          [['nombre','Nombre','name'],['telefono','WhatsApp','tel'],['barrio','Barrio','address-level3'],['direccion','Dirección','street-address']].map(function (f) {
            return '<label>' + f[1] + '<input class="field__input" name="' + f[0] + '" autocomplete="' + f[2] + '" maxlength="160" ' +
              (f[0] === "telefono" ? 'type="tel" ' : '') + 'value="' + esc(cliente[f[0]] || "") + '"></label>';
          }).join("") + '<button type="submit" class="sg-primario">Guardar datos</button></form><div class="sg-acciones"><button type="button" class="sg-secundario" data-abrir-seguimiento>Mis pedidos y seguimiento</button>' +
          '<button type="button" class="sg-secundario" data-destino="favoritos">Mis favoritos</button>' +
          '<button type="button" class="sg-secundario" data-destino="menus">Desayunos y almuerzos</button>' +
          '<button type="button" class="sg-secundario" data-destino="ofertas">Ofertas de los locales</button>' +
          '<a class="sg-secundario" href="https://wa.me/' + WHATSAPP + '" target="_blank" rel="noopener">Escribir por WhatsApp</a>' +
          '<button type="button" class="sg-secundario" data-mas-acciones>Más acciones</button></div>' +
          '<div class="sg-anuncio sg-negocio"><strong>¿Tienes un negocio?</strong><p>Atiende tus pedidos y cambia tu carta, precios y horario.</p>' +
          '<a class="sg-secundario" href="admin.html">Entrar a mi negocio</a><a class="sg-enlace" href="negocios/">Quiero aparecer</a></div>';
        break;
      case "mas":
        titulo = "Servicios Ghost";
        html = '<div class="sg-mas">' + [['buscar','Buscar un plato'],['restaurantes','Restaurantes'],['favoritos','Mis favoritos'],['cuenta','Mi cuenta']].map(function (f) {
          return '<button data-destino="' + f[0] + '">' + iconoInicio(f[0]) + f[1] + '</button>';
        }).join("") + '<button data-abrir-seguimiento>' + iconoInicio('pedido') + 'Seguir mi pedido</button>' +
          '<button data-mas-acciones>' + iconoInicio('mas') + 'Más acciones</button></div>';
        break;
    }
    $("#explorarTitulo").textContent = titulo;
    var cargando = document.documentElement.classList.contains("esperando-nube");
    var contenido = $("#explorarContenido");
    var siguiente = cargando && ["lista","ofertas","promos","favoritos"].includes(paso.vista)
      ? '<p class="sg-vacio" role="status">Cargando locales…</p>' : html;
    if (paso.vista === "cuenta" || contenido.dataset.marca !== siguiente) {
      contenido.innerHTML = siguiente;
      contenido.dataset.marca = siguiente;
    }
    dialogoExplorar.querySelector("[data-explorar-volver]").hidden = recorrido.length < 2;
  }
  function explorar(paso) {
    if (!dialogoExplorar.open) recorrido = [];
    recorrido.push(paso);
    marcarDestino(paso.vista === "lista" ? "menus" : paso.vista);
    pintarExplorador();
    if (!dialogoExplorar.open) dialogoExplorar.showModal();
    dialogoExplorar.scrollTop = 0;
    $("#explorarTitulo").focus({preventScroll:true});
  }
  function irADestino(destino) {
    if (!elSheet.hidden) {
      if (enviandoPedido || destino === "pedido") return;
      closeSheet();
    }
    if (dialogoExplorar.open) dialogoExplorar.close();
    if (destino === "pedido") { openSheet(); return; }
    if (destino === "seguimiento") { marcarDestino("seguimiento"); abrirSeguimiento(""); return; }
    if (destino === "todosDia") { explorar({vista:"lista", categoria:franjaActual()}); return; }
    if (["inicio","restaurantes","buscar","categorias"].includes(destino)) {
      irAInicio();
      limpiarFiltros();
      marcarDestino(destino);
      if (destino === "restaurantes") explorar({vista:"locales"});
      if (destino === "buscar") elBuscador.focus();
      if (destino === "categorias") irASeccionInicio("categoriasInicio");
    } else explorar({vista:destino});
  }
  dialogoExplorar.addEventListener("close", function () {
    if (!dialogoExplorar.open && elSheet.hidden) marcarDestino(vistaActual ? "restaurantes" : "inicio");
  });
  dialogoExplorar.addEventListener("click", function (e) {
    if (e.target === dialogoExplorar && !e.target.closest("#explorarContenido")) {
      var rect = dialogoExplorar.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialogoExplorar.close();
    }
  });
  dialogoExplorar.addEventListener("submit", function (e) {
    if (e.target.id !== "sgPerfil") return;
    e.preventDefault();
    var form = e.target, datos = Object.fromEntries(new FormData(form));
    if (datos.telefono && !telCol(datos.telefono)) { toast("Revisa el número de WhatsApp."); form.telefono.focus(); return; }
    escribirLS(LS_CLIENTE, Object.assign({}, leerLS(LS_CLIENTE, {}), datos));
    if ($("#pedidoForm")) renderSheet(datos);
    dialogoExplorar.close(); toast("Datos de entrega guardados.");
  });
  function accionInicio(t) {
    var b = t.closest("[data-destino],[data-franja],[data-categoria-dia],[data-lista-filtro],[data-promo-filtro],[data-menu-detalle],[data-explorar-carta],[data-favorito],[data-explorar-cerrar],[data-explorar-volver],[data-abrir-seguimiento],[data-mas-acciones],[data-novedades]");
    if (!b) return false;
    var d = b.dataset;
    if (d.destino) irADestino(d.destino);
    else if (d.franja) { franjaElegida = d.franja; renderMenuDia(); }
    else if (d.categoriaDia) explorar({vista:"lista", categoria:d.categoriaDia});
    else if (d.listaFiltro) {
      recorrido[recorrido.length-1].filtro = d.listaFiltro;
      pintarExplorador();
      dialogoExplorar.querySelector('[data-lista-filtro="' + d.listaFiltro + '"]').focus();
    }
    else if (d.promoFiltro) {
      recorrido[recorrido.length-1].filtro = d.promoFiltro;
      pintarExplorador();
      dialogoExplorar.querySelector('[data-promo-filtro="' + d.promoFiltro + '"]').focus();
    }
    else if (d.menuDetalle) {
      if (dialogoExplorar.open) dialogoExplorar.close();
      abrirMenuVentana(d.menuDetalle, d.tipo);
    }
    else if (d.explorarCarta) {
      if (dialogoExplorar.open) dialogoExplorar.close();
      abrirCarta(d.explorarCarta);
      if (b.hasAttribute("data-solo-platos")) $("#cartaNav")?.scrollIntoView({block:"start"});
    }
    else if (d.favorito) alternarFavorito(d.favorito);
    else if (b.hasAttribute("data-explorar-volver")) { recorrido.pop(); pintarExplorador(); $("#explorarTitulo").focus(); }
    else if (b.hasAttribute("data-abrir-seguimiento")) { dialogoExplorar.close(); abrirSeguimiento(""); }
    else if (b.hasAttribute("data-mas-acciones")) { dialogoExplorar.close(); abrirFab(); }
    else if (b.hasAttribute("data-novedades")) mostrarEstado(0);
    else dialogoExplorar.close();
    return true;
  }

  /* --------------------- Locales (botón de la barra) --------------------- */
  // Como la vitrina de Ivan: buscador de locales y platos, pestañas Todos /
  // Más rápidos / Favoritos y una fila por local con logo redondo, tiempo,
  // estado y corazón. Tocar la fila abre la carta.
  var localesFiltro = "todos", localesBusqueda = "";
  function minutosLocal(r) { return parseInt(r.tiempo, 10) || 999; }
  function filaDirectorio(r) {
    return '<div class="sg-local"><button type="button" class="sg-local__ir" data-explorar-carta="' + esc(r.id) + '" aria-label="Ver la carta de ' + esc(r.nombre) + '">' +
      '<span class="sg-conversa__logo">' + visualLocal(r) + '</span><span class="sg-conversa__texto"><strong>' + esc(r.nombre) + "</strong>" +
      (r.cat ? "<small>" + esc(r.cat) + "</small>" : "") + '<span class="sg-local__meta">' +
      (r.tiempo ? '<span><svg class="sg-icon" aria-hidden="true"><use href="#sg-reloj"/></svg>' + esc(r.tiempo) + "</span>" : "") +
      estadoHTML(r, false) + "</span></span></button>" + botonFavorito(r) + "</div>";
  }
  function listaLocalesHTML() {
    var palabras = norm(localesBusqueda.trim()).split(/\s+/).filter(Boolean);
    var lista = DATA.filter(function (r) {
      if (localesFiltro === "favoritos" && !favoritosLocales.includes(r.id)) return false;
      if (!palabras.length) return true;
      var texto = norm([r.nombre, r.cat || ""].concat(productosDisponibles(r).map(function (it) { return it.n; })).join(" "));
      return palabras.every(function (w) { return texto.includes(w); });
    });
    if (localesFiltro === "rapidos") lista = lista.slice().sort(function (a, b) { return minutosLocal(a) - minutosLocal(b); });
    if (lista.length) return lista.map(filaDirectorio).join("");
    return '<div class="sg-vacio sg-vacio--chat"><strong>' + (localesFiltro === "favoritos" && !palabras.length ? "Aún no tienes favoritos" : "Sin coincidencias") + "</strong>" +
      (localesFiltro === "favoritos" && !palabras.length ? "<p>Toca el corazón de un local para guardarlo aquí.</p>" : "") +
      '<button type="button" class="sg-secundario" data-locales-filtro="todos">Ver todos los locales</button></div>';
  }
  function localesHTML() {
    return '<label class="sg-chat-buscar"><svg class="sg-icon" aria-hidden="true"><use href="#sg-buscar"/></svg>' +
      '<input type="search" id="localesBuscar" placeholder="Busca un local o un plato" aria-label="Buscar locales" value="' + esc(localesBusqueda) + '"></label>' +
      '<div class="sg-chat-filtros" role="group" aria-label="Ordenar locales">' +
      [["todos", "Todos"], ["rapidos", "Más rápidos"], ["favoritos", "Favoritos"]].map(function (f) {
        return '<button type="button" data-locales-filtro="' + f[0] + '" aria-pressed="' + (f[0] === localesFiltro) + '">' + f[1] + "</button>";
      }).join("") + '</div><div id="localesLista">' + listaLocalesHTML() + "</div>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-locales-filtro]");
    if (!b) return;
    e.preventDefault();
    localesFiltro = b.dataset.localesFiltro;
    if (localesFiltro === "todos") localesBusqueda = "";
    pintarExplorador();
  });
  document.addEventListener("input", function (e) {
    if (e.target.id !== "localesBuscar") return;
    localesBusqueda = e.target.value;
    var l = document.getElementById("localesLista");
    $("#explorarContenido").dataset.marca = "";   // lo escrito ya no es lo pintado: la próxima pintada va completa
    if (l) l.innerHTML = listaLocalesHTML();
  });
  /* --------------------- Ver una foto en grande --------------------- */
  function verFoto(src, titulo) {
    if (!src) return;
    var v = document.getElementById("fotoVisor");
    if (!v) {
      v = document.createElement("div");
      v.id = "fotoVisor";
      v.className = "visor";
      v.setAttribute("role", "dialog");
      v.setAttribute("aria-modal", "true");
      document.body.appendChild(v);
    }
    v.innerHTML = '<div class="visor__fondo" data-visor-close></div>' +
      '<figure class="visor__fig"><img src="' + esc(src) + '" alt="' + esc(titulo) + '" />' +
      (titulo ? "<figcaption>" + esc(titulo) + "</figcaption>" : "") + "</figure>" +
      '<button type="button" class="visor__x icon-btn" data-visor-close aria-label="Cerrar foto">✕</button>';
    v.hidden = false;
  }
  function cerrarFoto() {
    var v = document.getElementById("fotoVisor");
    if (v) { v.hidden = true; v.innerHTML = ""; }
  }

  /* -------------------------- Promociones ------------------------- */
  // Las del panel (Ajustes → Promociones) mandan; si no hay, las de data.js.
  function listaPromos() {
    if (Array.isArray(AJUSTES.promos)) return AJUSTES.promos.filter(function (p) { return p && p.activo !== false && (p.titulo || p.texto); });
    return (typeof PROMOCIONES !== "undefined" && Array.isArray(PROMOCIONES)) ? PROMOCIONES : [];
  }
  function renderPromos() {
    var cont = document.getElementById("promos");
    if (!cont) return;
    var sec = document.getElementById("promosInicio") || cont;
    // La campana solo aparece si hay algo que contar.
    document.querySelectorAll(".sg-alertas").forEach(function (b) { b.hidden = !listaPromos().length; });
    var lista = enModoFiltro() ? [] : listaPromos();
    var html = "";
    for (var i = 0; i < lista.length; i++) {
      var p = lista[i];
      var destino = p.rest && findRest(p.rest);
      if (p.rest && !destino && _vitrinaOcultos[p.rest]) continue;  // promo de un negocio escondido por la vitrina
      // Tarjeta como la vitrina: local arriba, título grande, texto y la foto del local a la derecha.
      var foto = destino && fotoPortadaCarta(destino);
      var interior =
        (foto ? '<img class="promo__foto" src="' + esc(foto) + '"' + encuadreHTML(foto) + ' alt="" loading="lazy" decoding="async" />' : "") +
        '<div class="promo__text">' +
          (destino ? '<span class="promo__local">' + logoMini(destino) + esc(destino.nombre) + "</span>" : "") +
          '<div class="promo__title">' + esc(p.titulo || "") + "</div>" +
          '<div class="promo__sub">' + esc(p.texto || "") + "</div>" +
          (destino ? '<div class="promo__cta">Ver en ' + esc(nombreCorto(destino)) + "</div>" : "") +
        "</div>";
      html += destino
        ? '<button type="button" class="promo promo--link' + (foto ? " promo--foto" : "") + '" data-ir-rest="' + esc(destino.id) + '">' + interior + "</button>"
        : '<div class="promo">' + interior + "</div>";
    }
    cont.innerHTML = html;
    cont.hidden = sec.hidden = !html;
  }

  /* ------------------------- Lo más pedido ------------------------ */
  // El panel calcula los platos más vendidos y los publica en Ajustes.
  var MAX_POPULARES_POR_LOCAL = 2; // ningún negocio ocupa toda la sección
  function renderPopulares() {
    var sec = document.getElementById("populares");
    var cont = document.getElementById("gridPopulares");
    if (!sec || !cont) return;
    if (enModoFiltro()) { sec.hidden = true; return; }
    var lista = (Array.isArray(AJUSTES.populares) ? AJUSTES.populares : [])
      .map(function (p) {
        var r = findRest(p.rest);
        var it = r ? findItem(r.id, p.item) : null;
        return r && it && !it.agotado ? { rest: r, item: it, veces: p.veces } : null;
      })
      .filter(Boolean);
    // Es una vitrina de comida: si alcanzan los que tienen foto, solo salen esos.
    var conFoto = lista.filter(function (x) { return x.item.foto; });
    if (conFoto.length >= 2) lista = conFoto;
    lista = enPares(limitarPorLocal(lista, MAX_POPULARES_POR_LOCAL, function (x) { return x.rest.id; }).slice(0, 4));
    sec.hidden = lista.length < 2;
    cont.innerHTML = sec.hidden ? "" : lista.map(function (x) { return tarjetaPlato(x.rest, x.item); }).join("");
  }

  /* ------------- Transición con el fantasma al entrar/salir de una carta -------------
     Rápida (~0,4 s): aparece el logo, se cambia la vista por detrás y se va. */
  // Abre la carta de un restaurante y, si se indica, resalta un plato.
  function irAPlato(restId, itemId) {
    if (!findRest(restId)) return;
    abrirCarta(restId);
    resaltarPlato(itemId);
  }
  function resaltarPlato(itemId) {
    if (!itemId) return;
    var nodo = elVistaCarta.querySelector('[data-dish][data-item="' + cssId(itemId) + '"]');
    if (!nodo) return;
    var grupo = nodo.closest(".carta-grupo");
    if (grupo) {
      if (grupo.hidden) {
        elVistaCarta.querySelector('[data-categoria-carta="todas"]')?.click();
        filtrarCarta("");
      }
      grupo.open = true;
    }
    setTimeout(function () {
      if (nodo.scrollIntoView) nodo.scrollIntoView({ behavior: "smooth", block: "center" });
      nodo.classList.add("dish--destacado");
      setTimeout(function () { nodo.classList.remove("dish--destacado"); }, 2200);
    }, 340);
  }

  /* ----------------------- Repetir último pedido ------------------ */
  function ultimoPedido() {
    var u = leerLS(LS_ULTIMO, null);
    return u && Array.isArray(u.lineas) && u.lineas.length ? u : null;
  }
  function fechaRelativa(iso) {
    var d = new Date(iso), dias = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (dias <= 0) return "hoy";
    if (dias === 1) return "ayer";
    if (dias < 7) return "hace " + dias + " días";
    try { return "el " + d.toLocaleDateString("es-CO", { day: "numeric", month: "short" }); } catch (e) { return ""; }
  }
  function repetirHTML() {
    var u = ultimoPedido();
    if (!u) return "";
    var n = u.lineas.reduce(function (s, l) { return s + (l.qty || 0); }, 0);
    return '<div class="repetir">' +
        '<div class="repetir__txt"><strong>¿Lo mismo de la última vez?</strong>' +
          "<span>" + n + (n === 1 ? " producto" : " productos") + " · " + esc(fechaRelativa(u.fecha)) + "</span></div>" +
        '<button type="button" class="btn-copy" data-repetir>Repetir pedido</button>' +
      "</div>";
  }
  // El aviso "¿Lo mismo de la última vez?" ya no sale en el inicio (se veía de más).
  // Sigue disponible dentro de "Tu pedido" cuando el carrito está vacío.
  function renderRepetir() {
    var box = document.getElementById("repetirBox");
    if (!box) return;
    box.innerHTML = "";
    box.hidden = true;
  }

  // Vuelve a poner en el carrito lo del último pedido, con los precios DE HOY.
  function repetirPedido() {
    var u = ultimoPedido();
    if (!u) return;
    var agregados = 0, faltan = 0, cerrados = {}, empaquesOmitidos=0;
    function recuperarEmpaque(r,it,l){if(r.id === "atemporal" || !l.empaque)return;var key=cartKey(r.id,it.id);if(getQty(r.id,it.id)>0&&empaquesCart[key]!==l.empaque){empaquesOmitidos++;return;}if(empaquesCheckout(r,it).some(p=>p.id===l.empaque))empaquesCart[key]=l.empaque;else empaquesOmitidos++;}
    u.lineas.forEach(function (l) {
      var r = findRest(l.restId);
      if (!r) { faltan++; return; }
      if (!abiertoAhora(r)) { cerrados[r.nombre] = true; return; }
      if (l.armado) {
        var base = l.armado._base ? findItem(r.id, l.armado._base) : null;
        var combo = base && !base.agotado ? armarCombo(r, base, l.armado._elec || [], l.armado._adic || [], l.armado._surtido) : null;
        if (!combo) { faltan++; return; }
        almuerzosArmados[combo.id] = { restId: r.id, item: combo };
        recuperarEmpaque(r,combo,l);
        setQty(r.id, combo.id, getQty(r.id, combo.id) + l.qty);
        agregados += l.qty;
        return;
      }
      var it = findItem(r.id, l.itemId);
      if (!it || it.agotado || tieneOpciones(it)) { faltan++; return; }
      recuperarEmpaque(r,it,l);
      setQty(r.id, it.id, getQty(r.id, it.id) + l.qty);
      agregados += l.qty;
    });
    refreshCart();
    if (vistaActual) { var y = window.scrollY; abrirCarta(vistaActual); window.scrollTo(0, y); }
    var nombresCerrados = Object.keys(cerrados);
    var txtCerrados = nombresCerrados.length ? nombresCerrados.join(", ") + (nombresCerrados.length === 1 ? " está cerrado" : " están cerrados") + " ahora" : "";
    if (!agregados) { toast(txtCerrados ? txtCerrados + ". Intenta más tarde" : "Esos productos ya no están disponibles", 4500); return; }
    toast("Agregamos " + agregados + (agregados === 1 ? " producto" : " productos") +
      (faltan ? " (" + faltan + " ya no está disponible)" : "") + (empaquesOmitidos?" · Revisa empaques":"") + " ✓" + (txtCerrados ? " · " + txtCerrados : ""), txtCerrados ? 4500 : 2800);
    openSheet();
  }

  /* ---------------------- Calificaciones de los locales ------------------- */
  // Reales: el cliente califica su pedido entregado desde el seguimiento
  // (supabase/migraciones/020_calificaciones.sql). La tienda muestra el promedio
  // de un local solo cuando ya tiene 5 calificaciones o más. Se guarda en el
  // celular para pintarlo al abrir, y se actualiza por detrás.
  var LS_CALIF = "ghost_calificaciones_v1", LS_CALIFICADOS = "ghost_calificados_v1";
  var CALIFICACIONES = leerLS(LS_CALIF, {}) || {};

  function promedioTexto(c) { return c.promedio.toFixed(1).replace(".", ","); }
  function calificacionHTML(r, clase) {
    var c = CALIFICACIONES[r.id];
    if (!c || !(c.total >= 5) || !isFinite(c.promedio)) return "";
    return '<span class="sg-calif ' + (clase || "") + '" role="img" aria-label="' + esc("Calificación " + promedioTexto(c) + " de 5, de " + c.total + " clientes") + '">' +
      iconoInicio("estrella") + esc(promedioTexto(c)) + "</span>";
  }
  function cargarCalificaciones() {
    if (!window.Store || typeof window.Store.promediosCalificaciones !== "function") return;
    window.Store.promediosCalificaciones().then(function (m) {
      if (!m || JSON.stringify(m) === JSON.stringify(CALIFICACIONES)) return;
      CALIFICACIONES = m;
      escribirLS(LS_CALIF, m);
      if (!elVistaInicio.hidden) renderGrid();
      else if (vistaActual && findRest(vistaActual)) { var y = window.scrollY; abrirCarta(vistaActual); window.scrollTo(0, y); }
    }).catch(function () {});
  }

  // En el seguimiento de un pedido entregado: 5 estrellas que guardan la calificación.
  function yaCalificado(codigo) { return (leerLS(LS_CALIFICADOS, []) || []).includes(codigo); }
  function calificarHTML(codigo) {
    if (yaCalificado(codigo)) return '<p class="sg-calificado">Gracias por calificar tu pedido.</p>';
    if (!/^GH-[A-Z0-9]{10}$/.test(codigo)) {
      return '<p>¿Cómo estuvo el servicio?</p><div class="sg-estrellas">' + [1, 2, 3, 4, 5].map(function (n) {
        var msg = "Mi calificación para el pedido " + codigo + " es " + n + " de 5 estrellas.";
        return '<a href="https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener" aria-label="Calificar con ' + n + ' de 5 por WhatsApp">' + iconoInicio("estrella") + "</a>";
      }).join("") + "</div><small>Envía tu calificación por WhatsApp.</small>";
    }
    return '<p>¿Cómo estuvo tu pedido?</p><div class="sg-estrellas" role="group" aria-label="Calificar el pedido">' + [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" data-calificar="' + n + '" aria-label="Calificar con ' + n + ' de 5">' + iconoInicio("estrella") + "</button>";
    }).join("") + "</div><small>Tu calificación se suma al promedio del local.</small>";
  }
  function marcarCalificado(codigo) {
    var lista = (leerLS(LS_CALIFICADOS, []) || []).filter(function (c) { return c !== codigo; });
    escribirLS(LS_CALIFICADOS, [codigo].concat(lista).slice(0, 30));
  }
  async function enviarCalificacion(boton) {
    var caja = boton.closest(".sg-calificar");
    var codigo = caja && caja.dataset.codigo;
    if (!codigo) return;
    var n = Number(boton.dataset.calificar);
    caja.querySelectorAll("[data-calificar]").forEach(function (b, i) { b.disabled = true; b.classList.toggle("sg-estrella--on", i < n); });
    try {
      await window.Store.calificarPedido(codigo, n);
      marcarCalificado(codigo);
      caja.innerHTML = '<p class="sg-calificado">Gracias. Tu calificación ayuda a otros clientes a elegir.</p>';
    } catch (e) {
      if (/ya fue calificado/i.test(e.message)) { marcarCalificado(codigo); caja.innerHTML = '<p class="sg-calificado">Este pedido ya fue calificado. Gracias.</p>'; return; }
      caja.querySelectorAll("[data-calificar]").forEach(function (b) { b.disabled = false; b.classList.remove("sg-estrella--on"); });
      toast(e.message || "No se pudo guardar la calificación. Intenta de nuevo.");
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-calificar]");
    if (b && !b.disabled) enviarCalificacion(b);
  });
  /* ---------------------- Seguimiento del pedido ------------------- */
  var elTrack = document.getElementById("trackSheet");
  var elTrackBody = document.getElementById("trackBody");
  var _trackTimer = null, _trackCodigo = "";
  var PASOS = [
    { e: "recibido", t: "Recibido", d: "Tenemos tu pedido." },
    { e: "preparando", t: "Preparando", d: "El restaurante lo está preparando." },
    { e: "listo", t: "Listo", d: "Listo para salir." },
    { e: "en-camino", t: "En camino", d: "El domiciliario va hacia ti." },
    { e: "entregado", t: "Entregado", d: "¡Buen provecho!" },
  ];

  function abrirSeguimiento(codigo) {
    if (!elTrack) return;
    elTrack.hidden = false;
    document.body.classList.add("no-scroll");
    var mis = leerLS(LS_MIS_PEDIDOS, []);
    if (!codigo && mis.length) codigo = mis[0].codigo;
    pintarFormSeguimiento(codigo);
    if (codigo) consultarSeguimiento(codigo);
  }
  function cerrarSeguimiento(conservarRuta) {
    if (!elTrack) return;
    elTrack.hidden = true;
    document.body.classList.remove("no-scroll");
    marcarDestino(vistaActual ? "restaurantes" : "inicio");
    if (_trackTimer) { clearInterval(_trackTimer); _trackTimer = null; }
    if (!conservarRuta && /^#pedido=/.test(location.hash)) reemplazarRutaGhost("");
  }
  function pintarFormSeguimiento(codigo) {
    var mis = leerLS(LS_MIS_PEDIDOS, []);
    elTrackBody.innerHTML =
      '<form class="track-form" id="trackForm">' +
        '<label class="field__label" for="trackCodigo">Código de tu pedido</label>' +
        '<div class="track-form__row">' +
          '<input class="field__input" id="trackCodigo" placeholder="GH-XXXXXX" autocomplete="off" autocapitalize="characters" value="' + esc(codigo || "") + '" />' +
          '<button type="submit" class="btn-primary-sm">Buscar</button>' +
        "</div>" +
        (mis.length ? '<div class="track-mis"><span class="muted">Tus pedidos recientes:</span>' +
          mis.map(function (m) {
            return '<button type="button" class="chip chip--sm" data-track-codigo="' + esc(m.codigo) + '" aria-label="Pedido ' + esc(m.codigo) + '">' +
              esc([horaCorta(m.fecha), m.total > 0 ? money(m.total) : ""].filter(Boolean).join(" · ") || m.codigo) + "</button>";
          }).join("") + "</div>" : '<p class="muted">Los pedidos que hagas desde este celular aparecerán aquí, sin escribir el código.</p>') +
      "</form>" +
      '<div id="trackResultado" aria-live="polite"></div>';
    var f = document.getElementById("trackForm");
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      consultarSeguimiento(document.getElementById("trackCodigo").value);
    });
  }

  async function consultarSeguimiento(codigo) {
    codigo = String(codigo || "").trim().toUpperCase();
    var out = document.getElementById("trackResultado");
    var inp = document.getElementById("trackCodigo");
    if (inp) inp.value = codigo;
    if (!out) return;
    if (!/^GH-[A-Z0-9]{5,}$/.test(codigo)) {
      out.innerHTML = '<p class="track-msg">Escribe el código tal como te llegó, por ejemplo <strong>GH-7K3QPA</strong>.</p>';
      return;
    }
    _trackCodigo = codigo;
    if (!out.innerHTML) out.innerHTML = '<p class="track-msg muted">Buscando tu pedido…</p>';
    var waAyuda = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Hola, ¿cómo va mi pedido " + codigo + "?");
    try {
      var p = await window.Store.estadoPedido(codigo);
      if (codigo !== _trackCodigo) return; // llegó la respuesta de una búsqueda anterior
      if (!p) {
        out.innerHTML = '<p class="track-msg">No encontramos el pedido <strong>' + esc(codigo) + "</strong>. " +
          "Si lo acabas de enviar, espera unos segundos e intenta de nuevo.</p>" +
          '<a class="btn-whatsapp" href="' + esc(waAyuda) + '" target="_blank" rel="noopener">Preguntar por WhatsApp</a>';
        return;
      }
      out.innerHTML = lineaDeTiempo(p) + (p.estado === "recibido" && !sinNovedades(p) ? ayudaSinRespuestaHTML(codigo) : "") + chatPedidoHTML(p) +
        '<a class="btn-copy track-wa" href="' + esc(waAyuda) + '" target="_blank" rel="noopener">Escribirnos por este pedido</a>';
      // Actualiza solo mientras el pedido sigue en curso.
      if (_trackTimer) clearInterval(_trackTimer);
      if (p.estado !== "entregado" && p.estado !== "cancelado") {
        _trackTimer = setInterval(function () {
          if (elTrack.hidden) { clearInterval(_trackTimer); _trackTimer = null; return; }
          consultarSeguimiento(_trackCodigo);
        }, 30000);
      }
    } catch (e) {
      out.innerHTML = '<p class="track-msg">' + (e && e.code === "SIN_SQL"
        ? "El seguimiento en línea se está activando. Mientras tanto, pregúntanos por WhatsApp."
        : "No pudimos consultar ahora mismo. Revisa tu conexión e intenta de nuevo.") + "</p>" +
        '<a class="btn-whatsapp" href="' + esc(waAyuda) + '" target="_blank" rel="noopener">Preguntar por WhatsApp</a>';
    }
  }

  function horaCorta(iso) {
    try { return new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit", day: "numeric", month: "short" }); }
    catch (e) { return ""; }
  }

  function pasosPedidoHTML(estado) {
    var idx = PASOS.findIndex(function (paso) { return paso.e === estado; });
    var iconos = ["bolsa", "menus", "local", "envio", "inicio"];
    return PASOS.map(function (paso, i) {
      var clase = i < idx ? "tpaso--hecho" : i === idx ? "tpaso--actual" : "tpaso--off";
      return '<li class="tpaso ' + clase + '"><span class="tpaso__punto" aria-hidden="true">' + iconoInicio(iconos[i]) +
        '</span><div><strong>' + esc(paso.t) + '</strong></div></li>';
    }).join("");
  }

  // Si nadie movió el pedido en 3 horas, la página no sabe en qué va: se dice así, sin inventar un paso.
  var HORAS_SIN_NOVEDAD = 3;
  function sinNovedades(p) {
    return !["entregado", "cancelado"].includes(p.estado) &&
      Date.now() - Date.parse(p.actualizado || p.creado_en) > HORAS_SIN_NOVEDAD * 3600000;
  }

  function lineaDeTiempo(p) {
    var viejo = sinNovedades(p);
    var cancelado = p.estado === "cancelado";
    var idx = PASOS.findIndex(function (paso) { return paso.e === p.estado; });
    var items = Array.isArray(p.items) ? p.items : [];
    var pasos = pasosPedidoHTML(p.estado);
    var entregado = p.estado === "entregado";
    var calificar = entregado ? '<div class="sg-entregado"><img class="sg-mascota" src="assets/inicio/entregado.webp" alt="">' +
      '<h3>¡Pedido entregado!</h3><div class="sg-calificar" data-codigo="' + esc(p.codigo) + '">' + calificarHTML(p.codigo) + "</div></div>" : "";
    return '<div class="track-card">' + calificar +
        '<div class="track-card__head"><span class="track-card__codigo">' + esc(p.codigo) + "</span>" +
          '<span class="estado-pill estado-pill--' + esc(p.estado) + '">' +
            esc(viejo ? "Sin novedades" : cancelado ? "Cancelado" : (PASOS[idx] || { t: p.estado }).t) + "</span></div>" +
        '<p class="muted track-card__fecha">Pedido ' + esc(horaCorta(p.creado_en)) +
          (p.actualizado && p.actualizado !== p.creado_en ? " · actualizado " + esc(horaCorta(p.actualizado)) : "") + "</p>" +
        (cancelado
          ? '<p class="track-cancel">Este pedido fue cancelado' + (p.incidencia ? ": " + esc(p.incidencia) : ".") + "</p>"
          : viejo ? '<p class="track-msg">El negocio no ha actualizado este pedido en la página. Si todavía no te llega, escríbenos y lo resolvemos.</p>'
          : '<ol class="tpasos">' + pasos + "</ol>") +
        (items.length ? '<details class="track-items"><summary>Ver productos (' + items.length + ")</summary><ul>" +
          items.map(function (x) {
            return "<li>" + esc(x.cantidad) + " × " + esc(x.plato) + ' <span class="muted">· ' + esc(x.restaurante) + "</span>" +
              (x.nota ? '<br><span class="muted">Nota: ' + esc(x.nota) + "</span>" : "") +
              (Array.isArray(x.tarjeta) ? x.tarjeta : x.tarjeta ? [x.tarjeta] : []).map(function (t) {
                return t && t.msg ? '<br><span class="muted">Mensaje' + (t.u ? " #" + esc(t.u) : "") + (t.para ? " para " + esc(t.para) : "") + ": “" + esc(t.msg) + "”</span>" : "";
              }).join("") + "</li>";
          }).join("") + "</ul>" +
          (p.total ? '<p class="track-total">Productos: <strong>' + esc(money(p.total)) + "</strong></p>" : "") +
          "</details>" : "") +
      "</div>";
  }

  // Enlace directo: .../servicios-ghost/#pedido=GH-XXXXXX
  function revisarHash() {
    // "#pedido=" vacío (atajo de la app instalada) abre con el último pedido.
    var m = location.hash.match(/^#pedido=([A-Za-z0-9-]*)/);
    if (m) { abrirSeguimiento(decodeURIComponent(m[1])); return; }
    // Enlace propio de cada negocio: .../#r=atemporal
    var mr = location.hash.match(/^#r=([a-z0-9-]+)(&previa=1)?/i);
    if (mr) {
      var id = mr[1].toLowerCase();
      var oculto = TODOS.filter(function (r) { return r.id === id && r.visible === false; })[0];
      PREVIA = oculto && mr[2] ? oculto : null;
      if (findRest(id)) { if (vistaActual !== id) abrirCarta(id); }
    }
  }
  // Los robots de redes sociales no leen el fragmento #r. Estas páginas
  // tienen una portada Open Graph individual y abren la carta original.
  var CARTAS_COMPARTIBLES = new Set(["antojo-house","atemporal","barril-de-migue","cakes-and-coffee","chino-doradito-la-pista","chino-el-fenix","cr7-club","croasan-bloom","delicias-de-wily","doble-capricho","donatello","dulcessa","establo","fruti-delicias-chaira","granizados-dbarrio","kaitse-coffee","la-arepazo","lucarnes","obleas-y-mas","que-chingon","que-fresas","ricuras-de-nana","tricarne","zz-chicken-wings"]);
  function enlaceNegocio(id) {
    if (CARTAS_COMPARTIBLES.has(id)) {
      return new URL("cartas/" + encodeURIComponent(id) + ".html", location.href).href;
    }
    return location.origin + location.pathname + "#r=" + encodeURIComponent(id);
  }
  async function compartirNegocio(id) {
    var r = findRest(id);
    if (!r) return;
    var url = enlaceNegocio(id);
    var datos = { title: r.nombre + " · Servicios Ghost", text: "Mira la carta de " + r.nombre + " y pide a domicilio 🛵", url: url };
    try {
      if (navigator.share) { await navigator.share(datos); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(url); toast("Enlace copiado ✓ Pégalo en WhatsApp"); }
    catch (e) { prompt("Copia este enlace:", url); }
  }
  // Historial de la tienda: las cartas son rutas reales y las ventanas
  // tienen una entrada propia. Atrás en Inicio conserva la salida normal del navegador.
  var ghostUltimaURL = location.href;
  var ghostRetirandoVentana = false;
  var ghostSyncPendiente = false;
  function estadoHistorialGhost(ventana) {
    var estado = Object.assign({}, history.state || {});
    delete estado.sgVentana;
    estado.sgRuta = true;
    if (ventana) estado.sgVentana = true;
    return estado;
  }
  function registrarRutaGhost(hash) {
    return; // Laboratorio: sin historial.
    var url = location.pathname + location.search + hash;
    if (history.state?.sgVentana) history.replaceState(estadoHistorialGhost(false), "", url);
    else history.pushState(estadoHistorialGhost(false), "", url);
    ghostUltimaURL = location.href;
  }
  function reemplazarRutaGhost(hash) {
    return; // Laboratorio: sin historial.
    history.replaceState(estadoHistorialGhost(false), "", location.pathname + location.search + hash);
    ghostUltimaURL = location.href;
  }
  function prepararHistorialGhost() {
    return; // Laboratorio: sin historial.
    if (MODO_PANEL) return;
    // Si se llegó por un enlace compartido, agrega Inicio debajo de la carta.
    // Algunos navegadores pueden omitir entradas creadas antes del primer toque.
    var hash = location.hash;
    if (!history.state?.sgRuta && /^#(?:r|pedido)=/i.test(hash)) {
      reemplazarRutaGhost("");
      registrarRutaGhost(hash);
    } else if (history.state?.sgVentana || !history.state?.sgRuta) {
      history.replaceState(estadoHistorialGhost(false), "", location.href);
    }
    ghostUltimaURL = location.href;
  }
  function retrocederPedidoGhost() {
    if (enviandoPedido) return;
    closeSheet();
  }
  function ventanaGhost() {
    if (!$("#fotoVisor")?.hidden && $("#fotoVisor")) return "foto";
    if (detalleProducto?.open) return "producto";
    if (visorEstado && !visorEstado.hidden) return "estado";
    if (elFabMenu && !elFabMenu.hidden) return "fab";
    if (dialogoExplorar?.open) return "explorador";
    if (elMenuSheet && !elMenuSheet.hidden) return "menu";
    if (elTrack && !elTrack.hidden && !/^#pedido=/i.test(location.hash)) return "seguimiento";
    if (elSheet && !elSheet.hidden) return "pedido";
    return "";
  }
  function retrocederVentanaGhost() {
    switch (ventanaGhost()) {
      case "foto": cerrarFoto(); break;
      case "producto": detalleProducto.close(); break;
      case "estado": cerrarEstado(); break;
      case "fab": cerrarFab(true); break;
      case "explorador":
        if (recorrido.length > 1) { recorrido.pop(); pintarExplorador(); $("#explorarTitulo").focus(); }
        else dialogoExplorar.close();
        break;
      case "menu": cerrarMenuVentana(); break;
      case "seguimiento": cerrarSeguimiento(true); break;
      case "pedido": retrocederPedidoGhost(); break;
    }
  }
  function sincronizarVentanaGhost() {
    return; // Laboratorio: sin historial.
    if (MODO_PANEL || ghostRetirandoVentana) return;
    var abierta = !!ventanaGhost(), registrada = !!history.state?.sgVentana;
    if (abierta && !registrada) {
      history.pushState(estadoHistorialGhost(true), "", location.href);
    } else if (!abierta && registrada) {
      // El cierre explícito usa la entrada anterior, sin dejar páginas duplicadas.
      ghostRetirandoVentana = true;
      history.back();
    }
  }
  function programarVentanaGhost() {
    return; // Laboratorio: sin historial.
    if (MODO_PANEL || ghostSyncPendiente) return;
    ghostSyncPendiente = true;
    queueMicrotask(function () { ghostSyncPendiente = false; sincronizarVentanaGhost(); });
  }
  function aplicarRutaHistorialGhost() {
    // Cierra ventanas de la ruta anterior sin modificar la URL recién restaurada.
    cerrarFoto();
    if (detalleProducto?.open) detalleProducto.close();
    if (visorEstado && !visorEstado.hidden) cerrarEstado();
    if (elFabMenu && !elFabMenu.hidden) cerrarFab(false);
    if (dialogoExplorar?.open) dialogoExplorar.close();
    if (elMenuSheet && !elMenuSheet.hidden) cerrarMenuVentana();
    if (elTrack && !elTrack.hidden) cerrarSeguimiento(true);
    if (elSheet && !elSheet.hidden) closeSheet();
    if (!/^#r=/i.test(location.hash) && vistaActual) irAInicio(true);
    revisarHash();
  }
  window.addEventListener("popstate", function () {
    if (MODO_PANEL) return;
    var cambioRuta = location.href !== ghostUltimaURL;
    ghostUltimaURL = location.href;
    if (ghostRetirandoVentana) {
      ghostRetirandoVentana = false;
      if (cambioRuta) aplicarRutaHistorialGhost();
    } else if (cambioRuta) aplicarRutaHistorialGhost();
    else if (!history.state?.sgVentana && ventanaGhost()) retrocederVentanaGhost();
    // Al retroceder un paso de compra/exploración, conserva la ventana abierta.
    programarVentanaGhost();
  });
  window.addEventListener("hashchange", function () {
    if (MODO_PANEL) { revisarHash(); return; }
    if (location.href === ghostUltimaURL) return;
    ghostUltimaURL = location.href;
    aplicarRutaHistorialGhost();
    programarVentanaGhost();
  });

  // Repinta la hoja del pedido sin perder lo que el cliente ya escribió.
  function repintarHojaConservando() {
    var form = $("#pedidoForm");
    var valores = {};
    if (form) {
      [].forEach.call(form.elements, function (el) {
        if (!el.name) return;
        if (el.type === "radio") { if (el.checked) valores[el.name] = el.value; }
        else valores[el.name] = el.value;
      });
    }
    renderSheet();
    form = $("#pedidoForm");
    if (!form || form.hasAttribute("data-atemporal")) return;
    [].forEach.call(form.elements, function (el) {
      if (!el.name || !(el.name in valores)) return;
      if (el.type === "radio") el.checked = el.value === valores[el.name];
      else if (el.tagName === "SELECT") {
        // El barrio escrito a mano pasa a la lista si ahora existe ahí.
        var opt = [].filter.call(el.options, function (o) { return o.value === valores[el.name]; })[0];
        if (opt) el.value = valores[el.name];
      } else el.value = valores[el.name];
    });
    if (!$("#fBarrio") || $("#fBarrio").tagName !== "SELECT" || !valores.barrio) {
      // nada más que hacer
    } else if ($("#fBarrio").value !== valores.barrio && valores.barrio) {
      $("#fBarrio").value = BARRIO_OTRO;
      var otro = $("#fBarrioOtro"); if (otro) { otro.hidden = false; otro.value = valores.barrio; }
    }
    form.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /* --------------------------- Avisos (toast) --------------------- */
  function toast(msg, ms, clase) {
    var t = document.createElement("div");
    t.className = clase ? "toast-app " + clase : "toast-app";
    t.setAttribute("role", "status");
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("toast-app--ver"); });
    setTimeout(function () {
      t.classList.remove("toast-app--ver");
      setTimeout(function () { t.remove(); }, 300);
    }, ms || 2800);
  }

  /* --------------------------- Instalar app ----------------------- */
  var _promptInstalar = null;
  var elInstalar = document.getElementById("btnInstalar");
  var esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  // Dentro de WhatsApp, Instagram o Facebook el navegador se comporta como
  // una app y antes hacíamos creer que ya estaba instalada: por eso el botón
  // no salía en algunos celulares. Ahora esos casos cuentan como "no instalada".
  var yaInstalada = !enNavegadorInterno() &&
    ((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true);
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    _promptInstalar = e;
    if (elInstalar) elInstalar.hidden = false;
  });
  window.addEventListener("appinstalled", function () {
    yaInstalada = true;
    if (elInstalar) elInstalar.textContent = "App instalada";
    toast("¡Listo! Servicios Ghost quedó instalada");
  });
  // El botón se muestra siempre que la app no esté ya instalada. Muchas veces
  // Chrome no ofrece el aviso automático (app ya instalada, navegador interno de
  // WhatsApp/Instagram, o el usuario lo cerró antes), así que damos los pasos.
  // El botón queda siempre a la vista: si el navegador no ofrece el aviso,
  // al tocarlo explicamos los pasos del teléfono o del computador.
  if (elInstalar) {
    elInstalar.hidden = false;
    if (yaInstalada) elInstalar.textContent = "App instalada";
  }
  function enNavegadorInterno() {
    return /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Twitter|Snapchat|; wv\)/i.test(navigator.userAgent || "");
  }
  function pasosInstalar() {
    if (enNavegadorInterno()) {
      return [
        "Estás dentro de WhatsApp, Instagram o Facebook, y esos navegadores no dejan instalar apps.",
        "Toca el menú ⋯ (arriba a la derecha) y elige “Abrir en el navegador” o “Abrir en Chrome”.",
        "Ya en Chrome o Safari, toca otra vez “Instalar la app” y sigue los pasos.",
      ];
    }
    if (esIOS) {
      return [
        "Abre esta página en Safari.",
        "Toca el botón Compartir (el cuadro con la flecha hacia arriba).",
        "Elige “Agregar a pantalla de inicio” y luego “Agregar”.",
      ];
    }
    if (/android/i.test(navigator.userAgent || "")) {
      return [
        "Abre esta página en Chrome.",
        "Toca el menú ⋮ de Chrome (arriba a la derecha).",
        "Elige “Instalar aplicación” o “Agregar a pantalla principal” y confirma.",
      ];
    }
    return [
      "En Chrome o Edge: toca el ícono de instalar de la barra de direcciones (una pantalla con una flecha).",
      "Si no aparece, abre el menú ⋮ y elige “Instalar Servicios Ghost” (o “Aplicaciones → Instalar este sitio”).",
      "En Safari de Mac: menú Archivo → “Añadir al Dock”.",
    ];
  }
  function mostrarInstalar() {
    if (document.getElementById("instalarSheet")) { document.getElementById("instalarSheet").hidden = false; document.body.classList.add("no-scroll"); return; }
    var d = document.createElement("div");
    d.className = "sheet";
    d.id = "instalarSheet";
    d.innerHTML = '<div class="sheet__backdrop" data-inst-close></div>' +
      '<div class="sheet__panel" role="dialog" aria-modal="true" aria-labelledby="instalarTitle">' +
        '<div class="sheet__head">' +
          '<h2 class="sheet__title" id="instalarTitle">Instalar la app</h2>' +
          '<button type="button" class="icon-btn" data-inst-close aria-label="Cerrar">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
          "</button>" +
        "</div>" +
        '<div class="sheet__body" style="padding:16px">' +
          '<p style="margin-top:0">' + (yaInstalada
            ? "Ya estás usando la app instalada. Si quieres instalarla en otro teléfono, sigue estos pasos."
            : "Así la app queda en tu pantalla de inicio y pides más rápido.") + "</p>" +
          '<ol class="instalar__pasos">' + pasosInstalar().map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" +
          '<p class="muted" style="font-size:.85rem">Si ya la tenías instalada, búscala en tu pantalla de inicio con el nombre <strong>Ghost</strong>.</p>' +
          '<button type="button" class="btn btn--dark" data-inst-close style="width:100%">Entendido</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(d);
    document.body.classList.add("no-scroll");
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest("[data-inst-close]");
    if (!c) return;
    var m = document.getElementById("instalarSheet");
    if (m) { m.hidden = true; document.body.classList.remove("no-scroll"); }
  });
  function instalarApp() {
    if (_promptInstalar) {
      _promptInstalar.prompt();
      _promptInstalar.userChoice.finally(function () { _promptInstalar = null; });
      return;
    }
    mostrarInstalar();
  }
  /* ---------- Fantasma flotante: menú con todo lo que se puede hacer ---------- */
  var elFab = document.getElementById("fab");
  var elFabBtn = document.getElementById("fabBtn");
  var elFabMenu = document.getElementById("fabMenu");
  var LS_FAB_VISTO = "ghost_fab_visto_v1";

  function fabOpcion(ico, titulo, sub, attrs, clase) {
    return '<button type="button" role="menuitem" class="fab__op' + (clase ? " " + clase : "") + '" ' + attrs + ">" +
      '<span class="fab__ico" aria-hidden="true">' + iconoInicio(ico) + "</span>" +
      '<span class="fab__txt"><strong>' + titulo + "</strong>" + (sub ? "<small>" + sub + "</small>" : "") + "</span></button>";
  }

  function fabOpcionesHTML() {
    var html = "", n = totalProductos();
    var r = vistaActual ? findRest(vistaActual) : null;
    var cuenta = function (f) { return DATA.filter(function (x) { return cumpleFiltro(x, f); }).length; };

    // Lo más importante primero: su pedido.
    if (n > 0) html += fabOpcion("bolsa", "Ver mi pedido", (n === 1 ? "1 producto" : n + " productos") + " · " + money(totalPesos()), 'data-fab="pedido"', "fab__op--dorado");
    else if (ultimoPedido()) html += fabOpcion("repetir", "Repetir mi último pedido", "Lo mismo de la vez pasada", "data-repetir");

    if (r) html += fabOpcion("restaurantes", "Ver todos los restaurantes", "Salir de " + esc(r.nombre), 'data-fab="restaurantes"');
    html += fabOpcion("buscar", "Buscar un plato", "En todos los restaurantes", 'data-fab="buscar"');

    var abiertos = cuenta("abiertos");
    if (abiertos && abiertos < DATA.length) html += fabOpcion("reloj", "Abiertos ahora", abiertos + " de " + DATA.length + " restaurantes", 'data-fab="filtro" data-f="abiertos"');
    else if (!r) html += fabOpcion("restaurantes", "Ver los restaurantes", abiertos ? "Todos abiertos ahora" : "Ahora están cerrados", 'data-fab="restaurantes"');
    var alm = cuenta("almuerzo"), des = cuenta("desayuno");
    if (alm) html += fabOpcion("menus", "Almuerzos de hoy", alm + (alm === 1 ? " restaurante" : " restaurantes"), 'data-fab="filtro" data-f="almuerzo"');
    if (des) html += fabOpcion("desayuno", "Desayunos de hoy", des + (des === 1 ? " restaurante" : " restaurantes"), 'data-fab="filtro" data-f="desayuno"');
    var pro = cuenta("promos");
    if (pro) html += fabOpcion("promos", "Promociones", pro + (pro === 1 ? " restaurante" : " restaurantes"), 'data-fab="filtro" data-f="promos"');

    html += fabOpcion("envio", "Seguir mi pedido", "¿Cómo va lo que pedí?", 'data-track-open=""');
    html += '<a role="menuitem" class="fab__op" data-fab="wa" target="_blank" rel="noopener" href="https://wa.me/' + WHATSAPP + "?text=" +
      encodeURIComponent("Hola " + NOMBRE_NEGOCIO + (r ? ", tengo una pregunta sobre " + r.nombre + "." : ", quiero hacer un pedido.")) + '">' +
      '<span class="fab__ico" aria-hidden="true">' + iconoInicio("chat") + '</span><span class="fab__txt"><strong>Escribirnos por WhatsApp</strong><small>Te ayudamos con tu pedido</small></span></a>';
    if (r && r.visible !== false) html += fabOpcion("compartir", "Compartir este restaurante", "Envíale la carta a alguien", 'data-compartir="' + esc(r.id) + '"');
    html += fabOpcion("instalar", "Instalar la app",
      yaInstalada ? "Ya la tienes en tu pantalla" : "Pide más rápido desde tu pantalla",
      'data-fab="instalar"');
    if (!r) html += fabOpcion("ayuda", "¿Cómo funciona?", "Pedir en 3 pasos", 'data-fab="como"');
    if (window.scrollY > 600) html += fabOpcion("subir", "Volver arriba", "", 'data-fab="arriba"');
    return '<div class="fab__cab">¿Qué quieres hacer?</div>' + html;
  }

  function abrirFab() {
    if (!elFab) return;
    elFabMenu.innerHTML = fabOpcionesHTML();
    elFabMenu.hidden = false;
    elFab.querySelector(".fab__fondo").hidden = false;
    elFab.classList.add("fab--abierto");
    elFabBtn.setAttribute("aria-expanded", "true");
    ocultarPistaFab();
    var primero = elFabMenu.querySelector(".fab__op");
    if (primero && primero.focus) primero.focus({ preventScroll: true });
  }
  function cerrarFab(devolverFoco) {
    if (!elFab || elFabMenu.hidden) return;
    elFabMenu.hidden = true;
    elFab.querySelector(".fab__fondo").hidden = true;
    elFab.classList.remove("fab--abierto");
    elFabBtn.setAttribute("aria-expanded", "false");
    if (devolverFoco) elFabBtn.focus({ preventScroll: true });
  }
  function irASeccionInicio(id) {
    if (vistaActual) irAInicio();
    var el = document.getElementById(id);
    var alto = (document.querySelector(".header") || {}).offsetHeight || 0;
    if (el) setTimeout(function () { window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - alto - 8, behavior: "smooth" }); }, 30);
  }
  function accionFab(op) {
    var a = op.getAttribute("data-fab");
    if (a === "pedido") openSheet();
    else if (a === "restaurantes") {
      var ir = function () { irAInicio(); limpiarFiltros(); irASeccionInicio("restaurantes"); };
      ir();
    }
    else if (a === "buscar") {
      if (vistaActual) irAInicio();
      window.scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(function () { elBuscador.focus(); }, 250);
    } else if (a === "filtro") {
      var f = op.getAttribute("data-f");
      if (filtroCategoria !== f) aplicarFiltro(f);
      else { if (vistaActual) irAInicio(); irAResultados(); }
    } else if (a === "instalar") instalarApp();
    else if (a === "como") irASeccionInicio("como-funciona");
    else if (a === "arriba") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function mostrarPistaFab() {
    var p = document.getElementById("fabPista");
    try { if (!p || window.GhostLab.localStorage.getItem(LS_FAB_VISTO)) return; } catch (e) { return; }
    p.hidden = false;
    setTimeout(ocultarPistaFab, 7000);
  }
  function ocultarPistaFab() {
    var p = document.getElementById("fabPista");
    if (p && !p.hidden) { p.hidden = true; try { window.GhostLab.localStorage.setItem(LS_FAB_VISTO, "1"); } catch (e) { /* sin almacenamiento */ } }
  }

  // Número de productos del pedido sobre el fantasma.
  function actualizarFab() {
    var b = document.getElementById("fabBadge");
    if (!b) return;
    var n = totalProductos();
    b.hidden = n <= 0;
    b.textContent = n > 99 ? "99+" : String(n);
  }

  if (elFab) {
    elFabBtn.addEventListener("click", function () { if (elFabMenu.hidden) abrirFab(); else cerrarFab(); });
    elFab.addEventListener("click", function (e) {
      if (e.target.closest("[data-fab-cerrar]")) { cerrarFab(); return; }
      var op = e.target.closest(".fab__op");
      if (!op) return;
      // Las opciones con data-repetir, data-track-open o data-compartir las
      // atiende el manejador general; aquí solo cerramos el menú.
      if (op.hasAttribute("data-fab") && op.getAttribute("data-fab") !== "wa") accionFab(op);
      cerrarFab();
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrarFab(true); });

    // Se esconde al bajar (para no tapar la carta) y vuelve al subir.
    var _yFab = window.scrollY;
    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      if (Math.abs(y - _yFab) < 12) return;
      if (elFabMenu.hidden) elFab.classList.toggle("fab--escondido", y > _yFab && y > 240);
      _yFab = y;
    }, { passive: true });

    actualizarFab();
    setTimeout(mostrarPistaFab, 2500);
  }

  if (false && "serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () { /* sin app offline */ });
    });
  }

  // Enlaces de WhatsApp del hero y del encabezado (si existen).
  function conectarEnlacesWa() {
    var url = "https://wa.me/" + WHATSAPP + "?text=" +
      encodeURIComponent("Hola " + NOMBRE_NEGOCIO + ", quiero hacer un pedido.");
    ["heroWa", "headerWa"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.setAttribute("href", url);
    });
  }

  /* --------------------------- Arranque --------------------------- */

  // Seguridad: aseguramos que la hoja empiece SIEMPRE cerrada al cargar.
  closeSheet();

  // Si la vitrina empezó o terminó, se recalcula qué negocios se ven y se repinta.
  function aplicarVitrina() {
    var v = vitrinaActiva();
    var clave = claveVitrina(v);
    if (clave !== _vitrinaClave) {
      cargarRestaurantes(catalogoCompleto);
      if (vistaActual && !findRest(vistaActual)) irAInicio();
      pintarTodo();
    } else renderVitrina();
  }
  // Aviso en el inicio mientras la vitrina está activa.
  function renderVitrina() {
    var v = vitrinaActiva();
    if (v?.gestionarCartas && !String(v.mensaje || "").trim()) v = null;
    var el = document.getElementById("vitrinaAviso");
    if (!v) { if (el) el.remove(); document.documentElement.classList.remove("modo-vitrina"); return; }
    document.documentElement.classList.add("modo-vitrina");
    if (!el) {
      var ancla = document.querySelector("#vistaInicio .inicio");
      if (!ancla) return;
      el = document.createElement("div");
      el.id = "vitrinaAviso";
      el.className = "vitrina-aviso";
      el.setAttribute("role", "status");
      ancla.appendChild(el);
    }
    var txt = String(v.mensaje || "").trim() || "Muy pronto más negocios en Servicios Ghost";
    el.innerHTML = '<span class="vitrina-aviso__txt">' + esc(txt) + "</span>";
  }

  function productosDisponibles(r) {
    return r.carta.reduce(function (lista, seccion) {
      return lista.concat(seccion.items.filter(function (it) { return it.n && !it.agotado; }));
    }, []);
  }

  // Cada día empieza un negocio distinto: todos pasan por el primer lugar.
  function rotarPorDia(lista) {
    if (lista.length < 2) return lista;
    var dia = Math.floor(Date.parse(hoyISO() + "T00:00:00Z") / 86400000) % lista.length;
    return lista.slice(dia).concat(lista.slice(0, dia));
  }

  var estadosVisibles = [];
  var estadoSeleccionado = 0, ghStoryTimer = null, ghStoryFocus = null, ghStoryPaused = false, ghStoryRemaining = 0, ghStoryStarted = 0;
  var visorEstado = $("#estadoVisor");
  var coloresEstado = {"granizados-dbarrio":"#28dfff","chino-el-fenix":"#ff594a",atemporal:"#d89bff","obleas-y-mas":"#ff719a","croasan-bloom":"#8eafff"};
  function colorEstado(local) {
    return coloresEstado[local.id] || (/^#[0-9a-f]{6}$/i.test(local.color) ? local.color : "#d4af37");
  }
  function ghSeen(item,mark){
    var key=item.local.id+":"+item.estado.id, seen=leerLS("ghost_story_seen_v1",{})||{};
    if(mark){seen[key]=Date.now();Object.keys(seen).forEach(k=>{if(Date.now()-seen[k]>7*86400000)delete seen[k];});escribirLS("ghost_story_seen_v1",seen);}
    return !!seen[key];
  }
  function ghReaction(item,value){
    var key=item.local.id+":"+item.estado.id, all=leerLS("ghost_story_reactions_v1",{})||{};
    if(value!==undefined){if(all[key]===value)delete all[key];else all[key]=value;var keys=Object.keys(all);if(keys.length>300)keys.slice(0,keys.length-300).forEach(k=>delete all[k]);escribirLS("ghost_story_reactions_v1",all);
      if(window.GhostMaintenance?.canOrder()&&window.Store?.registrarReaccion){var dispositivo=leerLS("ghost_story_device_v1",null);if(!dispositivo){dispositivo=crypto.randomUUID();escribirLS("ghost_story_device_v1",dispositivo);}window.Store.registrarReaccion(item.local.id,item.estado.id,dispositivo,all[key]||null).catch(()=>{});}
    }
    return all[key]||"";
  }
  function ghStoryClock(ms){
    clearTimeout(ghStoryTimer);ghStoryRemaining=ms;ghStoryStarted=Date.now();ghStoryPaused=false;
    var bar=$("#estadoProgreso").querySelector(".gh-current");if(bar){bar.style.animationDuration=ms+"ms";bar.style.animationPlayState="running";}
    ghStoryTimer=setTimeout(function(){if(!visorEstado.hidden){if(estadoSeleccionado+1<estadosVisibles.length)mostrarEstado(estadoSeleccionado+1);else cerrarEstado();}},ms);
  }
  function ghPauseStory(pause){
    var bar=$("#estadoProgreso").querySelector(".gh-current");
    if(pause&&!ghStoryPaused){clearTimeout(ghStoryTimer);ghStoryRemaining=Math.max(50,ghStoryRemaining-(Date.now()-ghStoryStarted));ghStoryPaused=true;if(bar)bar.style.animationPlayState="paused";}
    else if(!pause&&ghStoryPaused){ghStoryPaused=false;ghStoryStarted=Date.now();if(bar)bar.style.animationPlayState="running";ghStoryTimer=setTimeout(function(){if(estadoSeleccionado+1<estadosVisibles.length)mostrarEstado(estadoSeleccionado+1);else cerrarEstado();},ghStoryRemaining);}
  }
  function renderEstados() {
    var grupos = DATA.map(function (local) {
      var estados = window.Store?.estadosActivos(local.promo) || [];
      return {local:local, estados:estados};
    }).filter(function (grupo) { return grupo.estados.length; });
    var lista = grupos.flatMap(function (grupo) {
      return grupo.estados.map(function (estado) { return {local:grupo.local, estado:estado}; });
    });
    var zona = $("#estadosLocales");
    zona.hidden = !DATA.length;
    var contenedor = $("#estadosLista");
    var html = grupos.map(function (grupo) {
      var local = grupo.local;
      var estado = grupo.estados[grupo.estados.length - 1];
      var video = esVideoEstado(estado.foto);
      var medio = local.logo ? '<img src="'+esc(local.logo)+'" alt="" loading="lazy" decoding="async">' : (video?'<video src="'+esc(estado.foto)+'" preload="metadata" muted playsinline></video>':'<img src="'+esc(estado.foto)+'" alt="" loading="lazy">');
      var visto=grupo.estados.every(e=>ghSeen({local:local,estado:e},false));
      return '<button type="button" aria-label="Estados de ' + esc(local.nombre) + '" data-estado-local="' + esc(local.id) + '" class="'+(visto?'gh-seen':'gh-unseen')+'" style="--estado-color:' + colorEstado(local) + '">' +
        '<span class="estado-medio">' + medio + '</span>' + (grupo.estados.length > 1 ? '<span class="estado-cantidad">' + grupo.estados.length + '</span>' : '') + '<strong>' + esc(nombreCorto(local)) + '</strong></button>';
    }).join("");
    var conEstado = new Set(grupos.map(function (g) { return g.local.id; }));
    var otros = DATA.filter(function (r) { return !conEstado.has(r.id); }).slice(0, Math.max(0, 6 - grupos.length));
    var novedades = lista.length ? '<button type="button" data-novedades><span class="estado-medio sg-novedades">' +
      imagenInicio("assets/inicio/ghost.webp") + '</span><strong>Novedades</strong></button>' : '';
    html = novedades + html + otros.map(function (r) {
      return '<button type="button" data-explorar-carta="' + esc(r.id) + '" aria-label="Ver carta de ' + esc(r.nombre) + '"><span class="estado-medio sg-local">' +
        visualLocal(r) + '</span><strong>' + esc(nombreCorto(r)) + '</strong></button>';
    }).join("") + '<button type="button" data-destino="restaurantes"><span class="estado-medio sg-todos">' +
      iconoInicio("mas") + '</span><strong>Ver todos</strong></button>';
    if (contenedor.dataset.contenido !== html) {
      contenedor.innerHTML = html;
      contenedor.dataset.contenido = html;
    }
    var destacado=lista.filter(x=>x.estado.portada!==false).sort((a,b)=>Date.parse(b.estado.creado||b.estado.hasta)-Date.parse(a.estado.creado||a.estado.hasta))[0];
    var feature=$("#ghStoryFeatured"); if(feature){feature.hidden=!destacado;var fhtml=destacado?'<div class="gh-feature-brand">'+(destacado.local.logo?'<img src="'+esc(destacado.local.logo)+'" alt="">':"")+'<span><b>'+esc(destacado.local.nombre)+'</b><small>Historia destacada</small></span></div><button class="gh-feature-media" data-gh-open="'+esc(destacado.estado.id)+'" data-gh-local="'+esc(destacado.local.id)+'" aria-label="Ver historia">'+(esVideoEstado(destacado.estado.foto)?'<video preload="metadata" muted playsinline src="'+esc(destacado.estado.foto)+'"></video><i>▶</i>':'<img src="'+esc(destacado.estado.foto)+'" loading="lazy" alt="">')+'</button><p>'+esc(destacado.estado.texto)+'</p><div class="gh-feature-actions"><button data-gh-menu-local="'+esc(destacado.local.id)+'">Ver carta</button><button data-gh-menu-local="'+esc(destacado.local.id)+'">Pedir ahora</button></div>':"";if(feature.dataset.render!==fhtml){feature.innerHTML=fhtml;feature.dataset.render=fhtml;}}
    var actual = estadosVisibles[estadoSeleccionado];
    estadosVisibles = lista;
    var indice = lista.findIndex(function (item) { return item.local.id === actual?.local.id && item.estado.id === actual?.estado.id; });
    if (!lista.length) cerrarEstado();
    else if (!visorEstado.hidden) {if(indice<0)cerrarEstado();else mostrarEstado(indice);}
  }
  function esVideoEstado(url) {
    return /\.(mp4|webm)(?:[?#]|$)/i.test(url);
  }
  function cerrarEstado() {
    visorEstado.hidden = true;
    clearTimeout(ghStoryTimer);ghStoryPaused=false;document.documentElement.classList.remove("gh-story-open");
    $("#estadoVideo").pause();
    if(ghStoryFocus&&ghStoryFocus.isConnected)ghStoryFocus.focus();ghStoryFocus=null;
    $("#estadosLista").querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
  }
  function mostrarEstado(indice) {
    var item = estadosVisibles[indice];
    if (!item) return;
    if(visorEstado.hidden)ghStoryFocus=document.activeElement;
    var local = item.local;
    var estado = item.estado;
    var cambiarMedio = visorEstado.hidden || estadoSeleccionado !== indice || visorEstado.dataset.foto !== estado.foto;
    estadoSeleccionado = indice;
    $("#estadoLocal").textContent = local.nombre;
    $("#ghStoryTime").textContent=estado.creado?fechaRelativa(estado.creado):"Historia del establecimiento";
    var logo=$("#ghStoryLogo");logo.hidden=!local.logo;if(local.logo)logo.src=local.logo;
    ghSeen(item,true);
    $("#estadosLista").querySelectorAll("[data-estado-local]").forEach(b=>{var seen=estadosVisibles.filter(x=>x.local.id===b.dataset.estadoLocal).every(x=>ghSeen(x));b.classList.toggle("gh-seen",seen);b.classList.toggle("gh-unseen",!seen);});
    visorEstado.querySelectorAll("[data-gh-reaction]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ghReaction===ghReaction(item))));
    var imagen = $("#estadoImagen");
    var video = $("#estadoVideo");
    var esVideo = esVideoEstado(estado.foto);
    imagen.hidden = esVideo;
    video.hidden = !esVideo;
    if (esVideo && video.getAttribute("src") !== estado.foto) video.src = estado.foto;
    if (!esVideo) {
      video.pause();
      if (imagen.getAttribute("src") !== estado.foto) imagen.src = estado.foto;
    }
    imagen.alt = estado.texto ? "" : "Foto publicada por " + local.nombre;
    $("#estadoDescripcion").textContent = estado.texto;
    $("#estadoPosicion").textContent = (indice+1) + " de " + estadosVisibles.length;
    visorEstado.style.setProperty("--estado-color",colorEstado(local));
    visorEstado.querySelector('[data-estado-paso="-1"]').disabled = indice === 0;
    visorEstado.querySelector('[data-estado-paso="1"]').disabled = indice === estadosVisibles.length-1;
    $("#estadosLista").querySelectorAll("[data-estado-local]").forEach(function (boton) {
      boton.setAttribute("aria-pressed", String(boton.dataset.estadoLocal === local.id));
    });
    visorEstado.hidden = false;document.documentElement.classList.add("gh-story-open");
    if (cambiarMedio) {
      visorEstado.dataset.foto = estado.foto;
      $("#estadoProgreso").innerHTML = estadosVisibles.map(function (entry, i) {
        if(entry.local.id!==local.id)return "";
        return i<indice ? "<span class=estado-paso-activo></span>" : i===indice?"<span><i class=gh-current></i></span>":"<span></span>";
      }).join("");
      clearTimeout(ghStoryTimer);
      if(esVideo){try{video.currentTime=0;}catch(e){}video.play().catch(()=>{});ghStoryPaused=false;}
      else ghStoryClock((estado.duracion||5)*1000);
      visorEstado.querySelector("[data-estado-cerrar]").focus({preventScroll:true});
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        (esVideo ? video : imagen).animate([{opacity:.65,transform:"scale(.985)"},{opacity:1,transform:"scale(1)"}], {duration:200});
      }
    }
  }
  $("#estadosLista").addEventListener("click",function (e) {
    var boton = e.target.closest("[data-estado-local]");
    if (!boton) return;
    var first=estadosVisibles.findIndex(item=>item.local.id===boton.dataset.estadoLocal&&!ghSeen(item));
    mostrarEstado(first>=0?first:estadosVisibles.findIndex(function (item) { return item.local.id === boton.dataset.estadoLocal; }));
  });
  $("#ghStoryFeatured").addEventListener("click",function(e){var b=e.target.closest("[data-gh-open],[data-gh-menu-local]");if(!b)return;if(b.dataset.ghMenuLocal){irAPlato(b.dataset.ghMenuLocal);return;}mostrarEstado(estadosVisibles.findIndex(x=>x.estado.id===b.dataset.ghOpen&&x.local.id===b.dataset.ghLocal));});
  $("#estadoVideo").addEventListener("ended",()=>{if(visorEstado.hidden)return;if(estadoSeleccionado+1<estadosVisibles.length)mostrarEstado(estadoSeleccionado+1);else cerrarEstado();});
  $("#estadoVideo").addEventListener("timeupdate",()=>{var video=$("#estadoVideo"),bar=$("#estadoProgreso").querySelector(".gh-current");if(!visorEstado.hidden&&bar&&video.duration){bar.style.animation="none";bar.style.width=(video.currentTime/video.duration*100)+"%";}});
  document.addEventListener("keydown",function(e){if(visorEstado.hidden)return;if(e.key==="Tab"){var focus=Array.from(visorEstado.querySelectorAll("button:not([disabled]),video:not([hidden])")).filter(x=>!x.hidden);var first=focus[0],last=focus[focus.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;}if(e.key==="Escape"){e.preventDefault();cerrarEstado();}else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();mostrarEstado(estadoSeleccionado+(e.key==="ArrowRight"?1:-1));}});
  document.addEventListener("visibilitychange",function(){if(visorEstado.hidden)return;var item=estadosVisibles[estadoSeleccionado];if(esVideoEstado(item?.estado.foto||"")){if(document.hidden)$("#estadoVideo").pause();}else ghPauseStory(document.hidden);});
  var inicioGestoEstado = null;
  var medioEstado = visorEstado.querySelector(".estado-visor__medio");
  medioEstado.addEventListener("pointerdown", function (e) {
    if (e.target.matches("video")||e.target.closest("button")) return;
    ghPauseStory(true);
    inicioGestoEstado = {x:e.clientX, y:e.clientY};
  });
  medioEstado.addEventListener("pointercancel", function () { inicioGestoEstado = null;ghPauseStory(false); });
  medioEstado.addEventListener("pointerup", function (e) {
    if (!inicioGestoEstado) return;
    var dx = e.clientX - inicioGestoEstado.x;
    var dy = e.clientY - inicioGestoEstado.y;
    inicioGestoEstado = null;
    ghPauseStory(false);
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {var dir=dx<0?1:-1,cur=estadosVisibles[estadoSeleccionado]?.local.id,i=estadoSeleccionado+dir;while(estadosVisibles[i]?.local.id===cur)i+=dir;if(dir<0&&estadosVisibles[i]){var prev=estadosVisibles[i].local.id;while(estadosVisibles[i-1]?.local.id===prev)i--;}mostrarEstado(i);}
    else if(Math.abs(dx)<12&&Math.abs(dy)<12){var bounds=medioEstado.getBoundingClientRect();mostrarEstado(estadoSeleccionado+(e.clientX<bounds.left+bounds.width/2?-1:1));}
  });
  visorEstado.addEventListener("click",function (e) {
    var reaction=e.target.closest("[data-gh-reaction]");if(reaction){var item=estadosVisibles[estadoSeleccionado];if(item){var value=ghReaction(item,reaction.dataset.ghReaction);visorEstado.querySelectorAll("[data-gh-reaction]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ghReaction===value)));}return;}
    var paso = e.target.closest("[data-estado-paso]");
    if (paso) mostrarEstado(estadoSeleccionado + Number(paso.dataset.estadoPaso));
    if (e.target.closest("[data-estado-cerrar]")) cerrarEstado();
    if (e.target.closest("[data-estado-carta]")) {
      var local = estadosVisibles[estadoSeleccionado]?.local;
      cerrarEstado();
      if (local) irAPlato(local.id);
    }
  });

  function pintarTodo() {
    renderVitrina();
    renderEstados();
    // actualizarVista pinta promos, populares, chips y restaurantes
    // (o solo los resultados si el cliente está buscando o filtrando).
    renderMenuDia();
    actualizarVista();
    renderRepetir();
    if (dialogoExplorar.open && recorrido.at(-1)?.vista !== "cuenta") pintarExplorador();
    refreshCart();
  }

  // Mientras llega la nube (restaurantes + ajustes), el inicio no muestra la
  // copia de data.js: podía enseñar negocios ocultos o que la vitrina esconde.
  // Si la nube tarda más de 4 s o falla, se muestra la copia igual.
  var _nubeOk = { rest: false, aj: false };
  var esperaNube = !!(window.Store && window.Store.supabaseDisponible && window.Store.supabaseDisponible());
  // Quien ya entró antes no espera: ve la última carta que bajó y los cambios llegan solos.
  var copiaLocales = esperaNube && !MODO_PANEL && !PREVIA && window.GhostComun.leerCopia("locales", 7);
  var copiaAjustes = copiaLocales && window.GhostComun.leerCopia("ajustes", 7);
  var textoCopia = copiaAjustes ? JSON.stringify(copiaLocales) : "";
  if (copiaLocales && copiaLocales.length && copiaAjustes) {
    AJUSTES = copiaAjustes;
    cargarRestaurantes(copiaLocales);
    esperaNube = false;
  }
  if (esperaNube) document.documentElement.classList.add("esperando-nube");
  var rutaResuelta = false;
  function mostrarRutaInicial() {
    if (rutaResuelta) return;
    rutaResuelta = true;
    revisarHash();
    document.documentElement.removeAttribute("data-arranque");
  }
  function nubeLista(parte) {
    if (parte === "rest" || !parte) mostrarRutaInicial();
    if (parte) _nubeOk[parte] = true;
    if (parte && !(_nubeOk.rest && _nubeOk.aj)) return;
    if (!document.documentElement.classList.contains("esperando-nube")) return;
    document.documentElement.classList.remove("esperando-nube");
    pintarTodo();
  }
  if (esperaNube) setTimeout(function () { nubeLista(null); }, 4000);

  // Primer pintado con lo que haya (data.js); queda oculto si estamos esperando la nube.
  prepararHistorialGhost();
  conectarEnlacesWa();
  pintarTodo();
  if (!esperaNube || document.documentElement.dataset.arranque !== "carta") mostrarRutaInicial();

  // Cambia cuando el local abre o cierra, o cuando cambia la tarifa.
  function firmaCarta() {
    var r = vistaActual && findRest(vistaActual);
    if (!r) return "";
    var e = estadoApertura(r);
    return [e.abierto, e.texto, e.detalle, domicilioVisible()].join("|");
  }
  var _firmaCarta = "";

  cargarCalificaciones();
  // Luego traemos los datos de la nube (restaurantes + ajustes) y repintamos.
  if (window.Store && typeof window.Store.listar === "function") {
    window.Store.listar({ completarCartaPublica: true })
      .then(function (lista) {
        if (Array.isArray(lista) && lista.length) {
          // Si la nube trae lo mismo que ya está en pantalla, no se repinta nada.
          var igual = textoCopia && JSON.stringify(lista) === textoCopia;
          if (window.Store.llegoDeLaNube()) window.GhostComun.guardarCopia("locales", lista);
          if (igual) { limpiarHuerfanos(); nubeLista("rest"); return; }
          cargarRestaurantes(lista);
          // Si ya había una carta abierta (enlace directo o vista previa), se
          // vuelve a pintar con los datos reales: foto de portada, precios, etc.
          if (vistaActual && findRest(vistaActual)) {
            var yCarta = window.scrollY;
            abrirCarta(vistaActual);
            window.scrollTo(0, yCarta);
          } else if (/^#r=/.test(location.hash)) revisarHash();
          // Con la lista definitiva ya cargada, quitamos del carrito lo que no existe.
          limpiarHuerfanos();
          pintarTodo();
        }
        nubeLista("rest");
      })
      .catch(function () { nubeLista("rest"); /* se muestra el respaldo */ });
  }
  if (window.Store && typeof window.Store.leerAjustes === "function") {
    window.Store.leerAjustes()
      .then(function (a) {
        if (!a) { nubeLista("aj"); return; }
        window.GhostComun.guardarCopia("ajustes", a);
        if (copiaAjustes && JSON.stringify(a) === JSON.stringify(copiaAjustes)) { nubeLista("aj"); return; }
        var cartaAbierta = vistaActual;
        var estiloPrevio = cartaAbierta && opcionesEnTarjetas(cartaAbierta) + firmaCarta();
        AJUSTES = a;
        recordarVitrina(a.vitrina);
        aplicarVitrina();
        if (cartaAbierta && vistaActual === cartaAbierta && estiloPrevio !== opcionesEnTarjetas(cartaAbierta) + firmaCarta()) {
          var posicionCarta = window.scrollY;
          abrirCarta(cartaAbierta);
          window.scrollTo(0,posicionCarta);
        }
        if (!vistaActual && /^#r=/.test(location.hash)) revisarHash();
        renderPromos();
        pintarDomicilioInicio();
        renderPopulares();
        renderEspeciales();
        if (!elSheet.hidden && !_mostrandoConfirmacion) repintarHojaConservando();
        nubeLista("aj");
      })
      .catch(function () { nubeLista("aj"); /* sin ajustes: valores por defecto */ });
  }

  // Detecta aperturas y cierres, incluso el cierre nativo de un diálogo en Android.
  if (!MODO_PANEL) {
    var observadorHistorialGhost = new MutationObserver(function (cambios) {
      if (cambios.some(function (m) {
        return m.type === "childList" || ["fotoVisor","productoDetalle","estadoVisor","fabMenu","explorador","menuSheet","trackSheet","sheet"].includes(m.target.id);
      })) programarVentanaGhost();
    });
    observadorHistorialGhost.observe(document.body, {subtree:true,attributes:true,attributeFilter:["hidden","open"],childList:true});
    programarVentanaGhost();
  }

  // Los horarios cambian con la hora: repintamos cada minuto (y al volver a la pestaña).
  function refrescarHorarios() {
    if (ahoraColombia().dia !== diaPromociones) {
      cargarRestaurantes(catalogoCompleto);
      limpiarHuerfanos();
      if (vistaActual === "tricarne") abrirCarta(vistaActual);
      pintarTodo();
    }
    aplicarVitrina();  // la vitrina empieza o termina sola a la hora fijada
    renderEstados();
    caducarUbicacion();
    if (!enviandoPedido && !elSheet.hidden) $("#pedidoForm")?.dispatchEvent(new Event("actualizar-tarifa"));
    var firma = firmaCarta();
    // No se repinta mientras el cliente escribe o elige opciones en la carta.
    if (_firmaCarta && firma && firma !== _firmaCarta && !elVistaCarta.contains(document.activeElement)) {
      var y = window.scrollY;
      abrirCarta(vistaActual);
      window.scrollTo(0, y);
    }
    _firmaCarta = firma;
    if (!elVistaInicio.hidden) { renderMenuDia(); actualizarVista(); }
    if (dialogoExplorar.open && ["lista","detalle","ofertas"].includes(recorrido.at(-1)?.vista)) pintarExplorador();
  }
  setInterval(refrescarHorarios, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refrescarHorarios(); });
})();
