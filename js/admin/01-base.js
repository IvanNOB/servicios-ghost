/* =====================================================================
   Servicios Ghost — Panel de administración
   Requiere: supabase-js (CDN), supabase-config.js, store.js
   ===================================================================== */
(function () {
  "use strict";

  function $(s) { return document.querySelector(s); }
  // Compartidas con la tienda: js/comun.js
  const { money, esc, iniciales, fechaColombia, hoyISO, promoVigente, limitarPorLocal } = window.GhostComun;
  function slug(txt) { return window.GhostComun.slug(txt, "r-" + Date.now()); }

  var elAvisoConfig = $("#avisoConfig");
  var elVistaLogin = $("#vistaLogin");
  var elVistaPanel = $("#vistaPanel");
  var elHeaderRight = $("#headerRight");
  var elAdminUser = $("#adminUser");
  var elListaRest = $("#listaRest");
  var elEditorSheet = $("#editorSheet");
  var elEditorBody = $("#editorBody");
  var elEditorTitle = $("#editorTitle");

  // Perfil del usuario con sesión: { rol: "admin" } o { rol: "aliado", restaurante_id }.
  var perfil = null;
  function esAliado() { return perfil && perfil.rol === "aliado"; }
  function almuerzoHoy(r) {
    var a = r && r.almuerzo;
    return !!(a && a.activo && (!a.fecha || a.fecha === hoyISO()));
  }

  var restaurantes = [];   // copia en memoria
  var editando = null;     // restaurante en edición
  var pedidos = [];        // pedidos en memoria

  // Estados posibles de un pedido y su flujo.
  var ESTADOS = ["recibido", "preparando", "listo", "en-camino", "entregado"];
  var ESTADO_LABEL = {
    "recibido": "Recibido",
    "preparando": "Preparando",
    "listo": "Listo",
    "en-camino": "En camino",
    "entregado": "Entregado",
    "cancelado": "Cancelado",
  };

  /* ----------------------------- Toast ---------------------------- */
  function toast(msg, esError, duracion) {
    if(esError)console.warn("[Ghost Admin] Operación no completada",new Date().toISOString());
    var t = document.createElement("div");
    t.className = "toast" + (esError ? " toast--error" : "");
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, duracion || 2600);
    return t;
  }

  /* --------------------------- Vistas ----------------------------- */
  function mostrar(cualVista) {
    elAvisoConfig.hidden = cualVista !== "config";
    elVistaLogin.hidden = cualVista !== "login";
    elVistaPanel.hidden = cualVista !== "panel";
    document.body.classList.toggle("panel-activo", cualVista === "panel");
    elHeaderRight.hidden = cualVista !== "panel";
  }

  // Supabase responde en inglés: lo traducimos a algo que el negocio entienda.
  function errorEntrada(ex) {
    var m = String((ex && ex.message) || "");
    if (/invalid login credentials/i.test(m)) return "Correo o contraseña incorrectos. Revisa que estén bien escritos (sin espacios al final). Si no la recuerdas, pídele a Servicios Ghost una nueva.";
    if (/email not confirmed/i.test(m)) return "Tu cuenta aún no está activada. Pídele a Servicios Ghost que la confirme.";
    if (/rate limit|too many/i.test(m)) return "Muchos intentos seguidos. Espera unos minutos y vuelve a intentar.";
    if (/timeout|timed out/i.test(m)) return "El servidor tardó demasiado en responder. Revisa tu internet y vuelve a intentar.";
    if (/failed to fetch|network|load failed/i.test(m)) return "No hay conexión con el servidor. Revisa tu internet y, si usas bloqueador de anuncios o antivirus, permite esta página y supabase.co, y vuelve a intentar.";
    return "No se pudo entrar: " + (m || "revisa el correo y la contraseña.");
  }

  // Espera máxima para que Supabase responda: evita que el botón quede
  // girando para siempre si la red se queda colgada.
  function conTiempo(promesa, ms) {
    return Promise.race([
      promesa,
      new Promise(function (_, rechazar) {
        setTimeout(function () { rechazar(new Error("network timeout")); }, ms);
      }),
    ]);
  }

