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
    try { return sessionStorage.getItem("ghost_modo_panel") === "1"; } catch (e) { return false; }
  })();
  if (MODO_PANEL) {
    try { sessionStorage.setItem("ghost_modo_panel", "1"); } catch (e) { /* sin almacenamiento */ }
    document.documentElement.classList.add("modo-panel");
  }
  function volverAlPanel() {
    try { sessionStorage.removeItem("ghost_modo_panel"); } catch (e) { /* nada */ }
    // Si la vista previa se abrió en otra pestaña desde el panel, la cerramos.
    if (window.opener && !window.opener.closed) { try { window.close(); } catch (e) { /* nada */ } }
    location.href = location.pathname.replace(/[^/]*$/, "") + "admin.html";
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
