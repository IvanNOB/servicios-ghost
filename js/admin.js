/* ARCHIVO GENERADO: no editar. Edita las partes de js/admin/ y ejecuta node scripts/construir.mjs. */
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

  /* ----------------------------- Login ---------------------------- */
  function enlazarLogin() {
    var form = $("#loginForm");
    var err = $("#loginError");
    var btn = $("#btnEntrar");
    if (!form || !btn) return;
    var procesando = false;

    function aviso(msg) {
      if (err) err.textContent = msg;
    }

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (procesando) return;   // evita envíos duplicados

      var email = String(($("#loginEmail") || {}).value || "").trim();
      var pass = String(($("#loginPass") || {}).value || "");

      // Validación propia y visible (el formulario tiene novalidate):
      // así el navegador nunca bloquea el envío en silencio.
      if (!email || !pass) {
        aviso("Escribe tu correo y tu contraseña para entrar.");
        var foco = !email ? $("#loginEmail") : $("#loginPass");
        if (foco) foco.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        aviso("Ese correo no parece válido. Revísalo, por ejemplo: nombre@correo.com");
        var campo = $("#loginEmail");
        if (campo) campo.focus();
        return;
      }
      if (!window.Store || typeof window.Store.entrar !== "function") {
        aviso("No pudimos cargar la conexión con el servidor. Recarga la página e intenta de nuevo.");
        return;
      }

      procesando = true;
      aviso("");
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span>Entrando…';
      try {
        await conTiempo(window.Store.entrar(email, pass), 25000);
        await conTiempo(iniciarPanel(), 25000);
      } catch (ex) {
        aviso(errorEntrada(ex));
      } finally {
        procesando = false;
        btn.disabled = false;
        btn.textContent = "Entrar";
      }
    });
  }

  $("#btnSalir").addEventListener("click", async function () {
    await window.Store.salir();
    location.reload();
  });

  /* ------------------------- Panel / lista ------------------------ */
  async function iniciarPanel() {
    var sesion = await window.Store.sesionActual();
    if (!sesion) { mostrar("login"); return; }
    try {
      perfil = await window.Store.miPerfil();
    } catch (ex) {
      // No sabemos qué permisos tiene: mejor no mostrar nada que mostrar de más.
      mostrar("login");
      $("#loginError").textContent = "No pudimos verificar tu cuenta (" + (ex && ex.message ? ex.message : "sin conexión") +
        "). Revisa tu internet y recarga la página.";
      return;
    }
    if (!perfil) {
      mostrar("login");
      $("#loginError").textContent = "Tu cuenta no tiene permisos todavía. Pídele al administrador de Servicios Ghost que te asigne tu restaurante.";
      await window.Store.salir();
      return;
    }
    elAdminUser.textContent = (sesion.user && sesion.user.email ? sesion.user.email : "Admin") +
      (esAliado() ? " · aliado" : "");
    aplicarRol();
    cambiarTab(inicioPanel());
    mostrar("panel");
    if(location.hash==="#mapa" && perfil.rol==="admin") abrirMapaGhost();
    await recargarLista();
    if (!esAliado()) { cargarVitrinaPrincipal(); revisarSql(); if(tabActual()==="resumen") cargarOperacion("resumen",$("#tabResumen")); }
    else if (perfil.restaurante_id === "atemporal") cambiarTab("restaurantes");
    iniciarAvisos();
  }

  // Un aliado solo ve su restaurante y su almuerzo del día.
  function aplicarRol() {
    var aliado = esAliado();
    var at = aliado && perfil.restaurante_id === "atemporal";
    document.body.classList.toggle("at-panel", !!at);
    document.body.classList.toggle("ghost-admin-general", perfil?.rol === "admin");
    var marca = document.querySelector("#logoPanel img"); if (marca) marca.src = "assets/inicio/ghost.webp";
    document.querySelectorAll(".at-nav-extra,.at-brand-header,.at-sidebar-footer,.at-header-title").forEach(function(el){el.hidden = !at;});
    var packTab = document.querySelector("[data-tab=empaques]"); if(packTab) packTab.hidden = !!at; // Atemporal trabaja sin empaques
    var especialTab = document.querySelector("[data-tab=especial]"); if (especialTab) especialTab.hidden = !aliado || perfil.restaurante_id !== "atemporal";
    document.body.classList.toggle("modo-aliado", aliado);
    document.querySelectorAll("[data-solo-admin]").forEach(function (el) { el.hidden = aliado && el.getAttribute("data-tab") !== "pedidos"; });
    var tag = document.querySelector(".admin-header .logo__tag"); if (tag) tag.textContent = aliado ? "Mi negocio" : "Admin";
    var tabP0 = document.querySelector("[data-tab=pedidos]"); if (tabP0) tabP0.hidden = false;
    var tabR = document.querySelector("[data-tab=restaurantes]"); if (tabR) tabR.querySelector("span").textContent = aliado ? "Mi negocio" : "Establecimientos";
    ["#btnNuevo", "#btnNuevoLugarAlm"].forEach(function (s) { var el = $(s); if (el) el.hidden = aliado; });
    var labTab = document.querySelector("[data-tab=laboratorio]"); if (labTab) labTab.hidden = perfil?.rol !== "admin" || !!perfil?.legado;
    if (perfil?.rol === "admin") configurarAdminGeneral();
    else ponerIconosMenu();
  }
  // Íconos del menú del aliado (el del administrador los pone configurarAdminGeneral).
  function ponerIconosMenu() {
    var iconos = { empaques: "box", especial: "star", pedidos: "cart", restaurantes: "store", almuerzos: "cloche" };
    document.querySelectorAll(".panel-nav .tab").forEach(function (b) {
      var i = b.querySelector("i"), nombre = iconos[b.dataset.tab] ||
        (b.dataset.aliDisp ? "book" : b.dataset.aliEstado ? "play" : b.dataset.aliPromo ? "megaphone" : b.dataset.aliVentas ? "chart" : "");
      if (i && nombre) i.innerHTML = gaIcon(nombre);
    });
    document.querySelector('.panel-nav [data-tab="pedidos"] span').textContent = "Pedidos";
    document.querySelector('.panel-nav [data-tab="almuerzos"] span').textContent = "Menú del día";
  }

  async function recargarLista() {
    var anterior = restaurantes.map(function (r) { return [r.id, r.nombre, r.visible]; });
    restaurantes = await window.Store.listar();
    if (esAliado()) {
      restaurantes = restaurantes.filter(function (r) { return r.id === perfil.restaurante_id; });
    }
    pintarLista();
    pintarAlmuerzos();
    if (esAliado() && perfil.restaurante_id === "atemporal") {
      var local = restPorId("atemporal");
      var logo = document.querySelector("#logoPanel img");
      if (logo && local?.logo) logo.src = local.logo;
      var foto = (local?.carta || []).flatMap(function(sec){return sec.items || [];}).find(function(it){return it.foto && /ginger|latte|frapp/i.test(it.n);});
      var sidebar = $("#atSidebarFoto"); if(sidebar){sidebar.hidden = !foto; if(foto) sidebar.src = foto.foto;}
      if (tabActual() === "especial" && !$("#ajEspecialAtemporal")) pintarEspecialAliado();
    }
    if (!esAliado() && $("#ajVitrina") && JSON.stringify(anterior) !== JSON.stringify(restaurantes.map(function (r) { return [r.id, r.nombre, r.visible]; }))) cargarVitrinaPrincipal();
  }

  // Avisa si falta ejecutar el SQL de mejoras (y qué se activa al hacerlo).
  async function revisarSql() {
    var el = $("#avisoSql");
    if (!el) return;
    await window.Store.leerAjustes(true);
    var faltan = [];
    if (perfil && perfil.legado) faltan.push("cuentas para aliados");
    if (window.Store.ajustesDisponibles() === false) faltan.push("domicilio por barrio, promociones y lo más pedido");
    var colsFalt = window.Store.columnasFaltantes();
    if (colsFalt.indexOf("horario") !== -1) faltan.push("horarios automáticos");
    if (colsFalt.indexOf("desayuno") !== -1 && !(perfil && perfil.legado) && faltan.length === 0) {
      el.hidden = false;
      el.innerHTML = "<strong>Un paso para activar los desayunos:</strong> en Supabase → <em>SQL Editor</em>, ejecuta esta línea y recarga:<br>" +
        "<code class=\"sql-linea\">alter table public.restaurantes add column if not exists desayuno jsonb default null;</code>";
      return;
    }
    if (colsFalt.indexOf("desayuno") !== -1) faltan.push("desayunos del día");
    if (colsFalt.indexOf("visible") !== -1 || colsFalt.indexOf("logo_ajuste") !== -1) faltan.push("ocultar negocios mientras organizan su carta y mostrar logos completos");
    if (colsFalt.indexOf("whatsapp") !== -1) faltan.push("que cada negocio reciba sus pedidos en su propio WhatsApp");
    if (colsFalt.indexOf("transferencia") !== -1) faltan.push("los datos de transferencia de cada negocio");
    if (perfil && perfil.legado) faltan.push("seguimiento del pedido para clientes");
    if (!faltan.length) { el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = "<strong>Falta un paso para activar:</strong> " + esc(faltan.join(", ")) + ". " +
      "Abre Supabase → <em>SQL Editor</em>, pega el archivo <code>supabase/migraciones/003_mejoras.sql</code> del repositorio y pulsa <em>Run</em>. " +
      "Luego recarga esta página.";
  }

  function textoBusquedaAdmin(texto) {
    return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }
  var directorio = crearDirectorioAdmin({
    esc, iniciales, contarPlatos, contarSinPrecio, contarConFoto, cartaNueva, menuHoy, urlVistaPrevia, money,
    lista: function () { return restaurantes; },
    vitrina: function () { return vitrinaBorrador; },
    ordenar: ordenVitrina,
    marcar: marcarEnVitrina,
    mover: moverEnVitrina,
    permitido: function () { return perfil?.rol === "admin"; },
    abrir: function (accion,id) {
      cambiarTab("restaurantes");
      ({disp:abrirDisponibilidad, estado:abrirEstado, promo:abrirPromo})[accion](id);
    },
    ventas: async function () {
      var datos = await Store.listarPedidos("todos", desdeRango("7"), "estado,creado_en,items,total");
      return calcularVentas(datos).porRest;
    }
  });
  function pintarLista() {
    if (esAliado()) {
      var r = restaurantes[0];
      elListaRest.innerHTML = r ? (r.id === "atemporal" ? tableroAtemporalHTML(r) : tableroAliadoHTML(r)) : '<p class="muted">Aún no tienes un establecimiento asignado.</p>';
    } else if (perfil) directorio.pintar();
  }

  // Lista de pasos para el negocio aliado cuando entra al panel.
  function bienvenidaAliadoHTML(r) {
    var id = 'data-editar="' + esc(r.id) + '"', sinPrecio = contarSinPrecio(r);
    var pasos = [
      [!!r.logo, "Sube tu logo o la foto del local", id],
      [contarPlatos(r) > 0 && !sinPrecio, "Revisa tus precios" + (sinPrecio ? " (" + sinPrecio + " sin precio)" : ""), 'data-ali-disp="' + esc(r.id) + '"'],
      [contarConFoto(r) > 0, "Sube fotos de tus productos", 'data-ali-fotos="' + esc(r.id) + '"'],
      [tieneHorario(r), "Pon tu horario de atención", 'data-ali-horario="' + esc(r.id) + '"'],
      [r.visible !== false, "Publica tu negocio en la tienda", id],
    ];
    var hechos = pasos.filter(function (p) { return p[0]; }).length;
    if (hechos === pasos.length) return "";
    return '<details class="bienvenida" open>' +
        '<summary class="bienvenida__head">' +
          "<strong>Primeros pasos</strong>" +
          '<span class="muted">' + hechos + " de " + pasos.length + " listos</span>" +
          '<div class="progreso" aria-label="Avance"><span style="width:' + Math.round(hechos / pasos.length * 100) + '%"></span></div>' +
        "</summary>" +
        '<ol class="bienvenida__pasos">' + pasos.map(function (p) {
          return p[0] ? '<li class="hecho"><span>' + esc(p[1]) + "</span><small>Listo</small></li>"
            : "<li><span>" + esc(p[1]) + '</span><button type="button" class="btn-copy btn-sm" ' + p[2] + ">Hacer</button></li>";
        }).join("") + "</ol>" +
        '<details class="bienvenida__ayuda"><summary>¿Productos con tamaños o con/sin chantilly?</summary>' +
          "<ol>" +
            "<li>Deja <strong>un solo producto</strong> (ej. “Frappé de caramelo”) con el precio <strong>más bajo</strong>.</li>" +
            "<li>Debajo del producto toca <strong>¿El cliente elige algo?</strong> y luego <strong>Tamaños</strong> o <strong>Con / sin chantilly</strong>.</li>" +
            "<li>Escribe el nombre de cada opción y, en <strong>+ $</strong>, cuánto <strong>más</strong> cuesta (ej. Grande + $3.000). Si cuesta lo mismo, déjalo vacío.</li>" +
            "<li>Debajo verás <strong>El cliente ve</strong> con el precio final de cada opción. Puedes agregar tamaños y chantilly en el mismo producto.</li>" +
          "</ol>" +
        "</details>" +
      "</details>";
  }

  function contarPlatos(r) {
    var n = 0;
    (r.carta || []).forEach(function (s) { n += (s.items || []).length; });
    return n;
  }

  /* --------------------------- Editor ----------------------------- */
  function nuevoRestaurante() {
    return {
      id: "", nombre: "", cat: "", tiempo: "20-30 min", abierto: true,
      color: "#3b82f6", desc: "", logo: "", logoAjuste: "foto", visible: true, carta: [], orden: restaurantes.length,
      _esNuevo: true,
    };
  }

  function abrirEditor(rest) {
    editando = JSON.parse(JSON.stringify(rest));
    if (!editando.carta) editando.carta = [];
    catActiva = -1;
    elEditorTitle.textContent = rest._esNuevo ? "Nuevo restaurante" : "Editar: " + rest.nombre;
    pintarEditor();
    elEditorSheet.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function cerrarEditor() {
    elEditorSheet.hidden = true;
    document.body.classList.remove("no-scroll");
    editando = null;
  }

  // Fondo cuando no hay foto de perfil. Las fotos se pintan con LogoGhost (js/logo.js).
  function estiloPortada(r) { return 'style="background:' + esc(r.color || "#3b82f6") + '"'; }
  /* ------------- Editor de la foto de perfil: cada negocio la acomoda -------------
     Dos marcos (la carta y la lista), cada uno con su propio ajuste. En cada
     uno se puede agrandar la foto (para recortar) o achicarla (para que se vea
     completa); lo que sobra toma el color de fondo, que por defecto es el
     color del borde de la foto, para que no se note. */
  var _marcoLogo = "carta"; // marco que se está acomodando: "carta" | "lista"

  function posLogo(r) { return r.logoPos || { z: 1, x: 50, y: 50 }; }
  function marcoActual(r) {
    var p = posLogo(r);
    if (_marcoLogo === "lista") return p.l || { z: p.z, x: p.x, y: p.y };
    return { z: p.z, x: p.x, y: p.y };
  }

  function logoEditorHTML(r) {
    var p = posLogo(r);
    return (
      '<div class="logo-ed" id="logoEd">' +
        '<div class="logo-ed__vistas">' +
          '<button type="button" class="logo-ed__fig logo-ed__fig--banner" data-logo-marco="carta">' +
            '<span class="logo-ed__banner" id="logoEdBanner"></span>' +
            '<span class="logo-ed__cap">En tu carta</span>' +
          "</button>" +
          '<button type="button" class="logo-ed__fig logo-ed__fig--cuadro" data-logo-marco="lista">' +
            '<span class="logo-ed__cuadro" id="logoEdCuadro"></span>' +
            '<span class="logo-ed__cap">En la lista</span>' +
          "</button>" +
        "</div>" +
        '<p class="logo-ed__ayuda" id="logoEdAyuda"></p>' +

        '<div class="logo-ed__rapidos">' +
          '<button type="button" class="logo-ed__rapido" data-logo-ajustar="completa">Que se vea completa</button>' +
          '<button type="button" class="logo-ed__rapido" data-logo-ajustar="llenar">Llenar el marco</button>' +
        "</div>" +

        '<div class="logo-ed__fila">' +
          '<span class="logo-ed__lbl">Tamaño</span>' +
          '<button type="button" class="logo-ed__btn" data-logo-zoom="-5" aria-label="Más pequeña">−</button>' +
          '<input type="range" id="logoZoom" min="' + Math.round(LogoGhost.ZMIN * 100) + '" max="' + Math.round(LogoGhost.ZMAX * 100) + '" step="1" aria-label="Tamaño de la foto en el marco" />' +
          '<button type="button" class="logo-ed__btn" data-logo-zoom="5" aria-label="Más grande">+</button>' +
          '<span class="logo-ed__val" id="logoZoomTxt"></span>' +
        "</div>" +

        '<div class="logo-ed__fila" id="logoFondoFila">' +
          '<span class="logo-ed__lbl">Fondo</span>' +
          '<label class="logo-ed__color"><input type="color" id="logoFondo" value="' + esc(p.b || "#111111") + '" /> <span>Elegir color</span></label>' +
          '<button type="button" class="btn-link" data-logo-fondo-auto>Color de la foto</button>' +
        "</div>" +

        '<div class="logo-ed__pie">' +
          '<span class="muted">Así lo verán tus clientes. Se guarda al tocar <strong>Guardar cambios</strong>.</span>' +
          '<button type="button" class="btn-link" data-logo-reset>↺ Empezar de nuevo</button>' +
        "</div>" +
      "</div>"
    );
  }

  // Repinta las dos vistas previas (rápido, sin redibujar el editor).
  function pintarLogoVistas() {
    var r = editando;
    if (!r || !r.logo) return;
    [["logoEdBanner", false], ["logoEdCuadro", true]].forEach(function (v) {
      var el = document.getElementById(v[0]);
      if (!el) return;
      var c = LogoGhost.portada(r, { sinLazy: true, mosaico: v[1] });
      var img = el.querySelector("img");
      if (img && img.getAttribute("src") === r.logo) {
        var tmp = document.createElement("div"); tmp.innerHTML = c.html;
        img.setAttribute("style", tmp.firstChild.getAttribute("style"));
        img.className = tmp.firstChild.className;
      } else {
        el.innerHTML = c.html;
        var nueva = el.querySelector("img");
        if (nueva && v[0] === "logoEdBanner") nueva.addEventListener("load", function () { guardarForma(nueva); fondoAutomatico(false); });
      }
      el.classList.add("lg");
      el.setAttribute("style", c.estilo);
    });
    document.querySelectorAll("#logoEd [data-logo-marco]").forEach(function (b) {
      b.classList.toggle("logo-ed__fig--on", b.getAttribute("data-logo-marco") === _marcoLogo);
    });
    var m = marcoActual(r);
    var ay = document.getElementById("logoEdAyuda");
    if (ay) ay.innerHTML = "Estás acomodando el marco <strong>" + (_marcoLogo === "carta" ? "de tu carta" : "de la lista") +
      "</strong> (toca el otro para cambiar). <strong>Arrastra</strong> la foto para moverla; para agrandarla o achicarla usa " +
      "<strong>dos dedos</strong>, la <strong>rueda del mouse</strong> o la barra.";
    var zt = document.getElementById("logoZoomTxt"); if (zt) zt.textContent = Math.round(m.z * 100) + "%";
    var z = document.getElementById("logoZoom"); if (z) z.value = Math.round(m.z * 100);
    var col = document.getElementById("logoFondo"); if (col && posLogo(r).b) col.value = posLogo(r).b;
  }

  function cambiarLogo(cambios) {
    if (!editando) return;
    var p = Object.assign({}, posLogo(editando));
    var m = Object.assign(marcoActual(editando), cambios);
    m.z = Math.min(LogoGhost.ZMAX, Math.max(LogoGhost.ZMIN, m.z));
    m.x = Math.min(100, Math.max(0, m.x));
    m.y = Math.min(100, Math.max(0, m.y));
    if (_marcoLogo === "lista") p.l = m;
    else {
      // El de la lista queda "pegado" al de la carta hasta que lo ajusten aparte.
      if (!p.l) p.l = { z: p.z, x: p.x, y: p.y };
      p.z = m.z; p.x = m.x; p.y = m.y;
    }
    editando.logoPos = p;
    editando.logoAjuste = "foto";
    pintarLogoVistas();
  }

  // Guarda la forma de la foto (ancho / alto): con eso la tienda la coloca
  // con medidas exactas, sea más grande o más pequeña que el marco.
  function guardarForma(img) {
    if (!editando || !img || !img.naturalWidth || img.getAttribute("src") !== editando.logo) return;
    var a = img.naturalWidth / img.naturalHeight;
    var p = Object.assign({}, posLogo(editando));
    if (p.a && Math.abs(p.a - a) < 0.001) return;
    p.a = a;
    editando.logoPos = p;
    pintarLogoVistas();
  }

  // Tamaño con el que la foto se ve COMPLETA en el marco actual.
  function zoomCompleta() {
    var marco = document.getElementById(_marcoLogo === "carta" ? "logoEdBanner" : "logoEdCuadro");
    var img = marco && marco.querySelector("img");
    if (!img || !img.naturalWidth) return 1;
    var W = marco.clientWidth, H = marco.clientHeight, w = img.naturalWidth, h = img.naturalHeight;
    return Math.min(W / w, H / h) / Math.max(W / w, H / h);
  }

  // Color de fondo = color promedio del borde de la foto (así no se nota el marco).
  function fondoAutomatico(forzar) {
    if (!editando || !editando.logo) return;
    if (!forzar && posLogo(editando).b) return;
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function () {
      try {
        var c = document.createElement("canvas"), N = 40;
        c.width = N; c.height = N;
        var ctx = c.getContext("2d");
        ctx.drawImage(im, 0, 0, N, N);
        var d = ctx.getImageData(0, 0, N, N).data, rr = 0, gg = 0, bb = 0, n = 0;
        for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
          if (x > 1 && x < N - 2 && y > 1 && y < N - 2) continue; // solo el borde
          var i = (y * N + x) * 4;
          if (d[i + 3] < 30) continue; // transparente
          rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++;
        }
        var hex = n ? "#" + [rr, gg, bb].map(function (v) { return ("0" + Math.round(v / n).toString(16)).slice(-2); }).join("") : "#ffffff";
        var p = Object.assign({}, posLogo(editando)); p.b = hex;
        editando.logoPos = p;
        pintarLogoVistas();
      } catch (e) {
        if (forzar) toast("No se pudo leer el color de la foto. Elige uno con “Elegir color”.", true);
      }
    };
    im.onerror = function () { if (forzar) toast("No se pudo leer la foto.", true); };
    im.src = editando.logo;
  }

  // Arrastrar con un dedo / el mouse; agrandar o achicar con dos dedos.
  var _dedos = {}, _gesto = null;
  function nDedos() { return Object.keys(_dedos).length; }
  function distDedos() {
    var k = Object.keys(_dedos), a = _dedos[k[0]], b = _dedos[k[1]];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function iniciarGesto(el) {
    var m = marcoActual(editando), k = Object.keys(_dedos), d = _dedos[k[0]];
    _gesto = { el: el, x0: d.x, y0: d.y, px: m.x, py: m.y, pz: m.z, d0: nDedos() > 1 ? distDedos() : 0 };
  }
  document.addEventListener("pointerdown", function (e) {
    var el = e.target.closest && e.target.closest("#logoEdBanner, #logoEdCuadro");
    if (!el || !editando || !editando.logo) return;
    e.preventDefault();
    var marco = el.id === "logoEdBanner" ? "carta" : "lista";
    if (marco !== _marcoLogo) { _marcoLogo = marco; pintarLogoVistas(); }
    _dedos[e.pointerId] = { x: e.clientX, y: e.clientY };
    el.classList.add("logo-ed--arrastrando");
    iniciarGesto(el);
    try { if (el.setPointerCapture) el.setPointerCapture(e.pointerId); } catch (ex) { /* sin captura: igual funciona */ }
  });
  document.addEventListener("pointermove", function (e) {
    if (!_gesto || !_dedos[e.pointerId]) return;
    _dedos[e.pointerId] = { x: e.clientX, y: e.clientY };
    var g = _gesto;
    if (nDedos() > 1 && g.d0) { cambiarLogo({ z: g.pz * distDedos() / g.d0 }); return; }
    // La foto sigue exactamente al dedo. Sobra = marco − foto (negativo si la
    // foto es más grande); la posición x/y es el % de ese sobrante.
    var W = g.el.clientWidth, H = g.el.clientHeight, a = posLogo(editando).a || (W / H);
    var ancho = Math.max(W, H * a) * g.pz, alto = ancho / a;
    var sobraX = W - ancho, sobraY = H - alto;
    cambiarLogo({
      x: Math.abs(sobraX) < 1 ? g.px : g.px + (e.clientX - g.x0) / sobraX * 100,
      y: Math.abs(sobraY) < 1 ? g.py : g.py + (e.clientY - g.y0) / sobraY * 100,
    });
  });
  function soltarDedo(e) {
    if (!_dedos[e.pointerId]) return;
    delete _dedos[e.pointerId];
    if (!nDedos()) { if (_gesto) _gesto.el.classList.remove("logo-ed--arrastrando"); _gesto = null; }
    else if (_gesto) iniciarGesto(_gesto.el);
  }
  document.addEventListener("pointerup", soltarDedo);
  document.addEventListener("pointercancel", soltarDedo);
  document.addEventListener("wheel", function (e) {
    var el = e.target.closest && e.target.closest("#logoEdBanner, #logoEdCuadro");
    if (!el || !editando) return;
    e.preventDefault();
    var marco = el.id === "logoEdBanner" ? "carta" : "lista";
    if (marco !== _marcoLogo) _marcoLogo = marco;
    cambiarLogo({ z: marcoActual(editando).z * (e.deltaY < 0 ? 1.06 : 1 / 1.06) });
  }, { passive: false });

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !editando) return;
    if (t.id === "logoZoom") cambiarLogo({ z: Number(t.value) / 100 });
    else if (t.id === "logoFondo") { var p = Object.assign({}, posLogo(editando)); p.b = t.value; editando.logoPos = p; pintarLogoVistas(); }
  });
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t.closest || !editando) return;
    var mb = t.closest("[data-logo-marco]");
    if (mb) { _marcoLogo = mb.getAttribute("data-logo-marco"); pintarLogoVistas(); return; }
    var zb = t.closest("[data-logo-zoom]");
    if (zb) { cambiarLogo({ z: marcoActual(editando).z + Number(zb.getAttribute("data-logo-zoom")) / 100 }); return; }
    var aj = t.closest("[data-logo-ajustar]");
    if (aj) {
      cambiarLogo(aj.getAttribute("data-logo-ajustar") === "completa" ? { z: zoomCompleta(), x: 50, y: 50 } : { z: 1, x: 50, y: 50 });
      return;
    }
    if (t.closest("[data-logo-fondo-auto]")) { fondoAutomatico(true); return; }
    if (t.closest("[data-logo-reset]")) {
      var forma = posLogo(editando).a;
      editando.logoPos = forma ? { z: 1, x: 50, y: 50, a: forma } : null;
      _marcoLogo = "carta"; pintarLogoVistas(); fondoAutomatico(true);
    }
  });

  function urlVistaPrevia(id) {
    return location.href.replace(/admin\.html.*$/, "index.html") + "#r=" + encodeURIComponent(id) + "&previa=1";
  }

  function pintarEditor() {
    var r = editando;
    var seccionesHTML = "";
    for (var si = 0; si < r.carta.length; si++) {
      seccionesHTML += seccionHTML(r.carta[si], si);
    }

    elEditorBody.innerHTML =
      importadorHTML(r) +
      publicacionHTML(r) +
      '<h3 class="editor-section__title" style="margin:4px 0 8px">Foto de perfil</h3>' +
      (r.logo ? logoEditorHTML(r) : '<div class="foto-preview" id="fotoPreview">Tu logo o una foto del local (opcional)</div>') +
      '<div class="inline-actions" style="margin-bottom:14px">' +
        '<label class="btn-primary" style="cursor:pointer">' +
          '<span id="subirTxt">' + (r.logo ? "Cambiar foto" : "Subir foto") + "</span>" +
          '<input type="file" id="fotoInput" accept="image/*" hidden />' +
        "</label>" +
        (r.logo ? '<button type="button" class="btn-danger" data-quitar-foto>Quitar foto</button>' : "") +
      "</div>" +

      '<div class="grid-2">' +
        campo("Nombre", "nombre", r.nombre, "text", "Ej: Obleas y Más") +
        campo("Categoría", "cat", r.cat, "text", "Ej: Postres, Pizza…") +
        campo("Tiempo estimado", "tiempo", r.tiempo, "text", "Ej: 20-30 min") +
        campoColor(r.color) +
      "</div>" +
      campoTextarea("Descripción", "desc", r.desc, "Frase corta sobre el restaurante") +
      // WhatsApp propio para recibir los pedidos (si está vacío, llegan a Servicios Ghost).
      '<div class="field campo-wa">' +
        '<label class="field__label" for="campoWhatsapp">WhatsApp para recibir tus pedidos <span class="muted">(opcional)</span></label>' +
        '<input class="field__input" id="campoWhatsapp" data-campo="whatsapp" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="' +
          esc(r.whatsapp ? String(r.whatsapp).replace(/^57(?=3\d{9}$)/, "") : "") + '" placeholder="Ej: 321 428 6626" />' +
        '<p class="muted campo-wa__ayuda" id="campoWhatsappAyuda">' + ayudaWhatsapp(r.whatsapp) + "</p>" +
      "</div>" +
      // Datos de transferencia: se los ve el cliente cuando elige "Transferencia".
      '<div class="field campo-transferencia">' +
        '<label class="field__label" for="campoTransferencia">Datos para transferencia <span class="muted">(opcional)</span></label>' +
        '<textarea class="field__textarea" id="campoTransferencia" data-campo="transferencia" rows="3" maxlength="400" ' +
          'placeholder="Nequi: 300 123 4567&#10;Bancolombia: cuenta 123-4567890">' + esc(r.transferencia || "") + "</textarea>" +
        '<p class="muted">El cliente ve estos datos al elegir <strong>Transferencia</strong> como forma de pago. ' +
          "Ej: Nequi, Daviplata, número de cuenta y a nombre de quién es.</p>" +
      "</div>" +
      '<div class="publicar publicar--abierto"><label class="publicar__switch"><input type="checkbox" id="campoAbierto"' + (r.abierto ? " checked" : "") + " />" +
        "<span><strong>Recibe pedidos</strong><small>Desmárcalo para cerrarlo ya; queda cerrado hasta que lo vuelvas a marcar. " +
        "Si tiene horario, abre y cierra solo.</small></span></label></div>" +
      horarioEditorHTML(r) +

      '<h3 class="editor-section__title" style="margin:18px 0 6px">Carta</h3>' +
      '<p class="muted carta-ayuda">Tus productos están agrupados por <strong>categorías</strong>. Toca una categoría para abrirla y editar sus productos.</p>' +
      '<div id="secciones" class="cat-lista">' + seccionesHTML + "</div>" +
      categoriasPieHTML(r) +

      '<div class="actions">' +
        '<button type="button" class="btn-primary" id="btnGuardar">Guardar cambios</button>' +
      "</div>";

    enlazarEditor();
    pintarLogoVistas();
    mostrarCategoria(catActiva);
  }

  /* ------------------- Categorías de la carta --------------------- */
  var catActiva = 0;
  var CATEGORIAS_SUGERIDAS = ["Platos fuertes", "Entradas", "Hamburguesas", "Pizzas", "Comidas rápidas", "Bebidas", "Postres", "Acompañamientos", "Desayunos"];
  function categoriasPieHTML(r) {
    var sugeridas = CATEGORIAS_SUGERIDAS.filter(function (c) {
      return !r.carta.some(function (sc) { return (sc.sec || "").toLowerCase() === c.toLowerCase(); });
    }).slice(0, 6).map(function (c) {
      return '<button type="button" class="btn-copy btn-sm" data-add-seccion="' + esc(c) + '">+ ' + esc(c) + "</button>";
    }).join("");
    return '<button type="button" class="btn-copy cat-nueva" data-add-seccion="">+ Nueva categoría</button>' +
      (sugeridas ? '<div class="cat-sugeridas"><span class="muted">Crear rápido:</span> ' + sugeridas + "</div>" : "");
  }
  function mostrarCategoria(i) {
    var secs = elEditorBody.querySelectorAll("[data-seccion]");
    if (i >= secs.length) i = secs.length - 1;
    if (i < -1) i = -1;
    catActiva = secs.length ? i : -1;
    Array.prototype.forEach.call(secs, function (el, k) {
      var abierta = k === catActiva;
      var body = el.querySelector(".cat-row__body");
      if (body) body.hidden = !abierta;
      el.classList.toggle("is-open", abierta);
    });
  }


  /* ---------------------------- Horario --------------------------- */
  var DIAS_H = [
    ["lun", "Lunes"], ["mar", "Martes"], ["mie", "Miércoles"], ["jue", "Jueves"],
    ["vie", "Viernes"], ["sab", "Sábado"], ["dom", "Domingo"],
  ];
  function filasHorarioHTML(h) {
    return DIAS_H.map(function (d) {
      var x = h[d[0]];
      return '<div class="hor-fila" data-hor="' + d[0] + '">' +
          '<label class="agotado-check hor-dia"><input type="checkbox" data-hor-abre-dia="' + d[0] + '"' + (x ? " checked" : "") + " /> " + d[1] + "</label>" +
          '<input class="field__input hor-hora" type="time" data-hor-abre="' + d[0] + '" value="' + esc(x ? x.abre : "11:00") + '"' + (x ? "" : " disabled") + ' aria-label="Abre ' + d[1] + '" />' +
          '<span class="muted">a</span>' +
          '<input class="field__input hor-hora" type="time" data-hor-cierra="' + d[0] + '" value="' + esc(x ? x.cierra : "22:00") + '"' + (x ? "" : " disabled") + ' aria-label="Cierra ' + d[1] + '" />' +
        "</div>";
    }).join("");
  }
  function horarioEditorHTML(r) {
    var filas = filasHorarioHTML(r.horario || {});
    var activo = !!r.horario;
    return '<details class="editor-section hor"' + (activo ? " open" : "") + ">" +
        '<summary class="editor-section__title">Horario de atención ' +
          '<span class="muted" style="font-weight:500">' + (activo ? "(se abre y cierra solo)" : "(opcional)") + "</span></summary>" +
        '<p class="muted" style="font-size:.82rem;margin:8px 0">Marca los días que abre. Si cierra después de medianoche, ' +
          "pon la hora de cierre normal (ej. 6:00 p. m. a 2:00 a. m.). Hora de Colombia.</p>" +
        filas +
        '<div class="inline-actions" style="margin-top:8px">' +
          '<button type="button" class="btn-copy btn-sm" data-hor-copiar>Copiar el lunes a todos los días</button>' +
          '<button type="button" class="btn-danger btn-sm" data-hor-limpiar>Quitar horario</button>' +
        "</div>" +
      "</details>";
  }
  function leerHorario(caja) {
    caja = caja || elEditorBody;
    var out = {}, alguno = false;
    DIAS_H.forEach(function (d) {
      var on = caja.querySelector('[data-hor-abre-dia="' + d[0] + '"]');
      var a = caja.querySelector('[data-hor-abre="' + d[0] + '"]');
      var c = caja.querySelector('[data-hor-cierra="' + d[0] + '"]');
      if (on && on.checked && a && c && a.value && c.value) { out[d[0]] = { abre: a.value, cierra: c.value }; alguno = true; }
      else out[d[0]] = null;
    });
    return alguno ? out : null;
  }

  /* ------------------- Fotos (comprimidas al subir) ---------------- */
  // Una foto de celular pesa 3-8 MB; la reducimos a ~150 KB antes de subirla
  // para que la carta cargue rápido incluso con datos móviles.
  function comprimirImagen(file, maxLado, calidad) {
    return new Promise(function (resolve) {
      if (!file || !/^image\//.test(file.type) || /gif|svg/.test(file.type)) { resolve(file); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var esc2 = Math.min(1, maxLado / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.round(img.naturalWidth * esc2), h = Math.round(img.naturalHeight * esc2);
        var c = document.createElement("canvas");
        c.width = w; c.height = h;
        var ctx = c.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        var tipo = c.toDataURL("image/webp").indexOf("image/webp") === 5 ? "image/webp" : "image/jpeg";
        c.toBlob(function (blob) {
          if (!blob || blob.size >= file.size) { resolve(file); return; }
          var ext = tipo === "image/webp" ? "webp" : "jpg";
          try { resolve(new File([blob], "foto." + ext, { type: tipo })); }
          catch (e) { blob.name = "foto." + ext; resolve(blob); }
        }, tipo, calidad);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  async function subirFotoComprimida(file, carpeta, maxLado) {
    var lista = await comprimirImagen(file, maxLado || 1200, 0.8);
    // Cada aliado sube a su propia carpeta (las reglas de Supabase lo exigen).
    if (esAliado()) carpeta = "aliados/" + perfil.restaurante_id + "/" + carpeta;
    return window.Store.subirFoto(lista, carpeta);
  }

  // Publicado o no en la tienda + vista previa.
  function publicacionHTML(r) {
    if (r._esNuevo) return "";
    var visible = r.visible !== false;
    return '<div class="publicar' + (visible ? " publicar--on" : "") + '">' +
        '<label class="publicar__switch"><input type="checkbox" id="campoVisible"' + (visible ? " checked" : "") + ' /> ' +
          "<span><strong>" + (visible ? "Publicado en la tienda" : "Oculto: aún no sale en la tienda") + "</strong>" +
          "<small>" + (visible ? "Los clientes ven este negocio y pueden pedir." : "Organiza tu carta con calma. Cuando esté lista, marca esta casilla y pulsa Guardar.") + "</small></span></label>" +
        '<a class="btn-copy btn-sm" href="' + esc(urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener">Ver cómo se ve</a>' +
      "</div>";
  }

  // Caja "Pegar carta": convierte texto en carta automáticamente.
  function importadorHTML(r) {
    var abierto = r._esNuevo || r._importTexto || r._importMsg;
    return (
      '<details class="importar"' + (abierto ? " open" : "") + ">" +
        '<summary class="importar__summary">Pegar carta (se llena sola)</summary>' +
        '<div class="importar__body">' +
          '<ol class="importar__pasos muted">' +
            "<li>Toca <strong>“Copiar prompt”</strong> y pégalo en ChatGPT junto con la foto del menú.</li>" +
            "<li>Copia lo que te responda y pégalo aquí abajo (también sirve una lista simple: <code>Plato - 15000</code>).</li>" +
            "<li>Toca <strong>“Llenar carta”</strong>, revisa y pulsa <strong>Guardar cambios</strong>.</li>" +
          "</ol>" +
          '<textarea class="field__textarea importar__texto" id="importTexto" rows="9" placeholder="NOMBRE: …&#10;CATEGORÍA: …&#10;&#10;[Hamburguesas]&#10;Sencilla | Carne, queso y vegetales | 12000&#10;Doble carne || 15000">' +
            esc(r._importTexto || "") + "</textarea>" +
          '<div class="inline-actions">' +
            '<button type="button" class="btn-primary" data-import="reemplazar">Llenar carta</button>' +
            (r.carta && r.carta.length
              ? '<button type="button" class="btn-copy" data-import="agregar">+ Agregar a la carta actual</button>' : "") +
            '<button type="button" class="btn-copy" data-copiar-prompt>Copiar prompt para ChatGPT</button>' +
          "</div>" +
          '<div class="importar__msg" id="importMsg">' + (r._importMsg || "") + "</div>" +
        "</div>" +
      "</details>"
    );
  }

  // Lee el texto pegado y llena el restaurante en edición.
  function importarCarta(modo) {
    leerEditor();
    var r = editando;
    var texto = r._importTexto || "";
    if (!texto.trim()) { toast("Primero pega el texto de la carta", true); return; }
    if (!window.Importar) { toast("No se cargó el importador. Recarga la página.", true); return; }

    // 1ª pasada para conocer el nombre (y así armar ids con prefijo del restaurante)
    var previo = window.Importar.parsearCarta(texto, "r").datos;
    var prefijo = r.id || slug(previo.nombre || r.nombre || "rest");
    var res = window.Importar.parsearCarta(texto, prefijo);
    var d = res.datos;
    var nPlatos = 0;
    d.carta.forEach(function (s) { nPlatos += s.items.length; });

    if (!nPlatos && !d.almuerzo && !d.desayuno && !d.nombre) {
      toast("No encontré platos en el texto. Revisa el formato.", true);
      return;
    }
    if (modo === "reemplazar" && r.carta && r.carta.length && nPlatos &&
        !confirm("Esto reemplazará la carta actual (" + contarPlatos(r) + " platos) por la nueva (" + nPlatos + " platos). ¿Continuar?")) {
      return;
    }

    // Datos generales: en "reemplazar" mandan los del texto; en "agregar" solo llenan vacíos.
    ["nombre", "cat", "tiempo", "desc"].forEach(function (k) {
      if (d[k] && (modo === "reemplazar" || !r[k])) r[k] = d[k];
    });
    if (typeof d.abierto === "boolean") r.abierto = d.abierto;

    if (modo === "agregar") {
      var usados = {};
      (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { usados[it.id] = true; }); });
      d.carta.forEach(function (s) {
        s.items.forEach(function (it) {
          var base = it.id, k = 2;
          while (usados[it.id]) it.id = base + "-" + (k++);
          usados[it.id] = true;
        });
      });
      r.carta = (r.carta || []).concat(d.carta);
    } else if (nPlatos) {
      conservarAdiciones(r.carta, d.carta);
      r.carta = d.carta;
    }
    if (d.almuerzo) { d.almuerzo.fecha = hoyISO(); r.almuerzo = d.almuerzo; }
    if (d.desayuno) { d.desayuno.fecha = hoyISO(); r.desayuno = d.desayuno; }

    var msg = "Listo: " + d.carta.length + " secciones y " + nPlatos + " platos" +
      (d.almuerzo ? " + almuerzo del día" : "") + (d.desayuno ? " + desayuno del día" : "") + ". Revisa abajo y pulsa <strong>Guardar cambios</strong>.";
    if (res.avisos.length) {
      msg += '<div class="importar__avisos">Revisa:<ul>' +
        res.avisos.slice(0, 10).map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") +
        (res.avisos.length > 10 ? "<li>… y " + (res.avisos.length - 10) + " más</li>" : "") + "</ul></div>";
    }
    r._importTexto = "";
    r._importMsg = msg;
    pintarEditor();
    toast("Carta cargada: " + nPlatos + " platos ✓");
  }

  // Copia el prompt de ChatGPT al portapapeles.
  function copiarPrompt() {
    var texto = window.Importar ? window.Importar.PROMPT : "";
    function ok() { toast("Prompt copiado ✓ Pégalo en ChatGPT con la foto del menú"); }
    function respaldo() {
      var ta = document.createElement("textarea");
      ta.value = texto; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { toast("No se pudo copiar", true); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(ok, respaldo);
    } else {
      respaldo();
    }
  }

  // Editor del "almuerzo del día": activar, precio, grupos y opciones (con agotados).
  function avisoWhatsapp(html) {
    var a = document.getElementById("campoWhatsappAyuda");
    var w = document.getElementById("campoWhatsapp");
    if (a) { a.innerHTML = html; a.classList.add("campo-wa__ayuda--error"); }
    if (w) { w.scrollIntoView({ block: "center", behavior: "smooth" }); w.focus({ preventScroll: true }); }
    toast(html.replace(/<[^>]+>/g, "").split(":")[0], true);
  }

  function ayudaWhatsapp(v) {
    var n = window.Store && window.Store.normalizarWhatsapp ? window.Store.normalizarWhatsapp(v) : "";
    if (n) return "Los pedidos de este negocio le llegan directo a <strong>+" + esc(n.replace(/^(\d{2})(\d{3})(\d{3})(\d+)$/, "$1 $2 $3 $4")) + "</strong> por WhatsApp.";
    if (String(v || "").replace(/\D/g, "")) return "Ese número no es válido. Escribe un celular colombiano de 10 dígitos que empiece por 3 (ej. 321 428 6626).";
    return "Si lo dejas vacío, los pedidos le llegan a Servicios Ghost y nosotros te avisamos.";
  }
  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "campoWhatsapp") {
      // Solo dígitos colombianos: máximo 12 (10 del celular + 57).
      var limpio = String(e.target.value || "").replace(/\D/g, "").slice(0, 12);
      if (limpio !== e.target.value) e.target.value = limpio;
      var a = document.getElementById("campoWhatsappAyuda");
      if (a) { a.innerHTML = ayudaWhatsapp(limpio); a.classList.remove("campo-wa__ayuda--error"); }
    }
  });

  function campo(label, key, val, tipo, ph) {
    return '<div class="field"><label class="field__label">' + esc(label) + "</label>" +
      '<input class="field__input" data-campo="' + key + '" type="' + tipo + '" value="' + esc(val || "") +
      '" placeholder="' + esc(ph || "") + '" /></div>';
  }
  function campoTextarea(label, key, val, ph) {
    return '<div class="field"><label class="field__label">' + esc(label) + "</label>" +
      '<textarea class="field__textarea" data-campo="' + key + '" placeholder="' + esc(ph || "") +
      '">' + esc(val || "") + "</textarea></div>";
  }
  function campoColor(val) {
    return '<div class="field"><label class="field__label">Color (si no hay foto)</label>' +
      '<input class="field__input" data-campo="color" type="color" value="' + esc(val || "#3b82f6") +
      '" style="height:46px; padding:4px" /></div>';
  }

  // Flechas dibujadas (los símbolos ⤒ ↑ no se ven en todos los equipos).
  var svgO = function (d) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var ICO_ORDEN = {
    primero: svgO('<path d="M5 4h14M12 20V9M7 13l5-5 5 5"/>'),
    arriba: svgO('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    abajo: svgO('<path d="M12 5v14M6 13l6 6 6-6"/>'),
    ultimo: svgO('<path d="M5 20h14M12 4v11M7 11l5 5 5-5"/>'),
  };
  // Flechas para cambiar el orden: primero, subir, bajar, último.
  function ordenHTML(tipo, clave, pos, total, que) {
    if (total < 2) return "";
    var b = function (dir, ico, txt, off) {
      return '<button type="button" class="orden-btn" data-orden="' + tipo + "|" + clave + "|" + dir + '" title="' + txt + " este " + que + '" aria-label="' + txt + '"' + (off ? " disabled" : "") + ">" + ico + "</button>";
    };
    return '<span class="orden">' +
      b("primero", ICO_ORDEN.primero, "Poner de primero", pos === 0) + b("arriba", ICO_ORDEN.arriba, "Subir", pos === 0) +
      b("abajo", ICO_ORDEN.abajo, "Bajar", pos === total - 1) + b("ultimo", ICO_ORDEN.ultimo, "Poner de último", pos === total - 1) + "</span>";
  }
  function moverEnLista(lista, i, dir) {
    var j = dir === "arriba" ? i - 1 : dir === "abajo" ? i + 1 : dir === "primero" ? 0 : lista.length - 1;
    if (j < 0 || j >= lista.length || j === i) return -1;
    var x = lista.splice(i, 1)[0];
    lista.splice(j, 0, x);
    return j;
  }

  function seccionHTML(sec, idx) {
    var platos = "";
    for (var i = 0; i < (sec.items || []).length; i++) {
      platos += platoHTML(sec.items[i], idx, i);
    }
    var n = (sec.items || []).length;
    return (
      '<div class="editor-section cat-row" data-seccion="' + idx + '">' +
        '<div class="cat-row__head">' +
          '<button type="button" class="cat-row__toggle" data-cat-ir="' + idx + '" aria-label="Abrir o cerrar la categoría">' +
            '<span class="cat-row__n">' + (idx + 1) + "</span>" +
            '<span class="cat-row__chev" aria-hidden="true">›</span>' +
          "</button>" +
          '<input class="field__input cat-row__nombre" data-sec-nombre="' + idx + '" value="' + esc(sec.sec || "") +
            '" placeholder="Ej. Bebidas frías, Postres…" aria-label="Nombre de la categoría" />' +
          '<span class="cat-row__count">' + n + (n === 1 ? " producto" : " productos") + "</span>" +
          '<button type="button" class="btn-danger btn-sm cat-row__quitar" data-del-seccion="' + idx + '" title="Quitar esta categoría">✕</button>' +
        "</div>" +
        '<div class="cat-row__body" hidden>' +
          '<div class="cat-row__tools">' +
            '<span class="muted">Posición ' + (idx + 1) + " de " + editando.carta.length + "</span>" +
            ordenHTML("sec", String(idx), idx, editando.carta.length, "sección") +
          "</div>" +
          '<div data-platos="' + idx + '">' + platos +
            (n ? "" : '<p class="muted cat-vacia">Esta categoría aún no tiene productos. Agrega el primero </p>') + "</div>" +
          '<button type="button" class="btn-primary cat-add-prod" data-add-plato="' + idx + '">+ Agregar producto</button>' +
          adicionesSeccionHTML(sec, idx) +
        "</div>" +
      "</div>"
    );
  }


  // Adiciones de la sección: el cliente puede marcar las que quiera en
  // cualquier plato de esta sección, y cada una suma su precio.
  function adicionesSeccionHTML(sec, idx) {
    var lista = sec.adiciones || [];
    var n = lista.filter(function (a) { return a.n; }).length;
    return (
      '<details class="plato-opc sec-adic"' + (lista.length ? " open" : "") + ' data-ad="' + idx + '">' +
        "<summary>Adiciones de esta sección <span class=\"muted\">(queso extra, tocineta…)</span>" + (n ? " · " + n : "") + "</summary>" +
        '<p class="muted plato-opc__ayuda" style="margin-top:0">El cliente puede marcar las que quiera en <strong>cualquier producto de esta sección</strong>, y cada una suma su precio.</p>' +
        lista.map(function (a, oi) { return filaOpcionHTML("data-ad-o", a, 'data-ad-del="' + idx + "|" + oi + '"'); }).join("") +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-ad-add="' + idx + '">+ Agregar adición</button>' +
          (n ? '<button type="button" class="btn-link btn-sm" data-adic-todas="' + idx + '">Usar en todas las secciones</button>' : "") +
        "</div>" +
      "</details>"
    );
  }
  function leerAdicionesSeccion(secEl) {
    var out = [];
    secEl.querySelectorAll("[data-ad-o]").forEach(function (oEl) {
      var a = { n: (oEl.querySelector("[data-op-n]").value || "").trim(), precio: Number(oEl.querySelector("[data-op-p]").value) || 0 };
      if (oEl.querySelector("[data-op-ag]").checked) a.agotado = true;
      out.push(a);
    });
    return out;
  }

  function platoHTML(it, si, pi) {
    return (
      '<div class="plato-row" data-plato="' + si + "-" + pi + '" data-plato-id="' + esc(it.id || "") + '">' +
        '<div class="plato-row__top">' +
          '<input class="field__input plato-row__nombre" data-plato-n="' + si + "-" + pi + '" value="' + esc(it.n || "") +
            '" placeholder="Nombre del producto (ej: Frappé de caramelo)" aria-label="Nombre del producto" />' +
          '<button type="button" class="btn-danger" data-del-plato="' + si + "-" + pi + '" title="Quitar este producto">✕</button>' +
        "</div>" +
        '<div class="plato-row__precio">' +
          '<label class="op-fila__p op-fila__p--grande"><span>$</span><input class="field__input" data-plato-p="' + si + "-" + pi + '" type="number" min="0" step="100" inputmode="numeric" value="' +
            esc(it.p != null ? it.p : "") + '" placeholder="Precio" aria-label="Precio' + (Array.isArray(it.opciones) && it.opciones.length ? " (el más bajo)" : "") + '" /></label>' +
          '<label class="agotado-check"><input type="checkbox" data-plato-ag="' + si + "-" + pi + '"' +
            (it.agotado ? " checked" : "") + " /> Agotado</label>" +
          '<label class="agotado-check" title="Se guarda en la carta, pero el cliente no lo ve"><input type="checkbox" data-plato-oculto' +
            (it.oculto ? " checked" : "") + " /> Oculto</label>" +
        "</div>" +
        (it.p > 0 || !it.n ? "" : '<span class="falta-precio">Falta el precio</span>') +
        '<input class="field__input" data-plato-d="' + si + "-" + pi + '" value="' + esc(it.d || "") +
          '" placeholder="Descripción corta (opcional)" aria-label="Descripción" />' +
        '<div class="plato-foto">' +
          (it.foto ? '<img src="' + esc(it.foto) + '" alt="" loading="lazy" />' : "") +
          '<input type="hidden" data-plato-foto="' + si + "-" + pi + '" value="' + esc(it.foto || "") + '" />' +
          '<label class="btn-copy btn-sm" style="cursor:pointer">' +
            '<span data-plato-foto-txt="' + si + "-" + pi + '">' + (it.foto ? "Cambiar foto" : "Foto del plato") + "</span>" +
            '<input type="file" accept="image/*" hidden data-plato-foto-input="' + si + "-" + pi + '" />' +
          "</label>" +
          (it.foto ? '<button type="button" class="btn-danger btn-sm" data-plato-foto-quitar="' + si + "-" + pi + '">Quitar</button>' : "") +
        "</div>" +
        '<details class="plato-mas"><summary>Más opciones <span class="muted">(etiqueta, tamaños, mensaje, orden)</span></summary>' +
          '<div class="orden-fila"><span class="muted">Posición ' + (pi + 1) + " de " + editando.carta[si].items.length + "</span>" +
            ordenHTML("plato", si + "-" + pi, pi, editando.carta[si].items.length, "producto") +
          "</div>" +
          platoMensajeHTML(it, si + "-" + pi) +
          platoDedicatoriaHTML(it) +
          platoOpcionesHTML(it, si + "-" + pi) +
        "</details>" +
      "</div>"
    );
  }

  // Mensaje en el producto: el negocio decide si se muestra o no.
  var MENSAJES_LISTOS = ["El más pedido", "Recomendado", "Nuevo", "Picante", "Vegetariano", "Hecho en casa", "Tarda un poco más", "Promoción"];
  function platoMensajeHTML(it, key) {
    var m = it.msg && it.msg.texto ? it.msg : null;
    var on = m ? m.mostrar !== false : true;
    return '<details class="plato-opc plato-msg plato-extra"' + (m ? " open" : "") + ' data-msg-box="' + key + '">' +
        extraSummary("Etiqueta en la carta", "Ej. El más pedido, Nuevo",
          m ? (on ? chip("Se muestra", "on") : chip("Oculta")) : chip("Sin etiqueta")) +
        '<div class="plato-extra__body">' +
        '<label class="plato-msg__on"><input type="checkbox" data-plato-msg-on' + (on ? " checked" : "") + " /> Mostrarlo a los clientes</label>" +
        '<input class="field__input" data-plato-msg maxlength="60" value="' + esc(m ? m.texto : "") + '" placeholder="Ej: El más pedido · Solo fines de semana · Pídelo bien frío" aria-label="Mensaje en el producto" />' +
        '<div class="op-plantillas"><span class="muted">Ideas:</span>' +
          MENSAJES_LISTOS.map(function (t) { return '<button type="button" class="btn-copy btn-sm" data-msg-listo="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") +
        "</div>" +
        '<p class="muted plato-opc__ayuda">Sale en la carta junto al producto. Para quitarlo un tiempo sin borrarlo, desmarca “Mostrarlo a los clientes”.</p>' +
      "</div></details>";
  }
  // Mensaje en vaso o tarjeta: el negocio decide en qué productos el cliente
  // puede escribir un mensaje (bebidas, tortas…) y cuántas letras caben.
  var DED_MAX_DEF = 100, DED_MAX_TOPE = 500;
  var DED_LISTOS = [{ t: "Vaso pequeño", n: 30 }, { t: "Vaso grande", n: 60 }, { t: "Tarjeta", n: 150 }];
  function dedSub(on, n) { return on ? "El cliente puede escribir hasta " + n + " letras" : "Apagado · el cliente no ve esta opción"; }
  function platoDedicatoriaHTML(it) {
    var on = !!(it.ded && it.ded.max > 0);
    var max = on ? it.ded.max : DED_MAX_DEF;
    return '<div class="plato-extra plato-ded' + (on ? " plato-ded--on" : "") + '" data-ded-box>' +
        '<label class="plato-extra__head">' +
          '<span class="plato-extra__txt"><strong>Mensaje en vaso o tarjeta</strong><small data-ded-sub>' + dedSub(on, max) + "</small></span>" +
          '<span class="disp-toggle"><input type="checkbox" data-plato-ded-on' + (on ? " checked" : "") + ' aria-label="Permitir mensaje en vaso o tarjeta" /><span class="disp-switch"></span></span>' +
        "</label>" +
        '<div class="plato-ded__body">' +
          '<span class="plato-ded__lbl">¿Cuántas letras caben?</span>' +
          '<div class="plato-ded__opts">' +
            DED_LISTOS.map(function (d) {
              return '<button type="button" class="plato-ded__opt' + (d.n === max ? " is-on" : "") + '" data-ded-listo="' + d.n + '">' +
                esc(d.t) + " <b>" + d.n + "</b></button>";
            }).join("") +
            '<label class="plato-ded__otro">Otro: <input class="field__input" type="number" inputmode="numeric" min="5" max="' + DED_MAX_TOPE + '" step="1" data-plato-ded-max value="' + max + '" aria-label="Máximo de letras" /></label>' +
          "</div>" +
          '<p class="muted plato-opc__ayuda">Si tiene varios tamaños, usa las letras del más pequeño.</p>' +
        "</div>" +
      "</div>";
  }
  // Interruptor y letras: el cambio se ve al instante.
  function pintarDed(box) {
    var on = box.querySelector("[data-plato-ded-on]").checked;
    var n = Math.min(DED_MAX_TOPE, Math.max(5, Math.round(Number(box.querySelector("[data-plato-ded-max]").value) || DED_MAX_DEF)));
    box.classList.toggle("plato-ded--on", on);
    box.querySelector("[data-ded-sub]").textContent = dedSub(on, n);
    box.querySelectorAll("[data-ded-listo]").forEach(function (b) { b.classList.toggle("is-on", Number(b.getAttribute("data-ded-listo")) === n); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ded-listo]");
    if (!b) return;
    var box = b.closest("[data-ded-box]");
    box.querySelector("[data-plato-ded-max]").value = b.getAttribute("data-ded-listo");
    pintarDed(box);
  });
  ["change", "input"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.matches("[data-plato-ded-on], [data-plato-ded-max]")) return;
      var box = t.closest("[data-ded-box]");
      if (box) pintarDed(box);
    });
  });

  // Encabezado común de las secciones de un producto: título, ayuda y estado.
  function extraSummary(titulo, sub, estado) {
    return '<summary class="plato-extra__head">' +
      '<span class="plato-extra__txt"><strong>' + esc(titulo) + "</strong><small>" + esc(sub) + "</small></span>" +
      (estado || "") + '<span class="plato-extra__flecha" aria-hidden="true">›</span>' +
    "</summary>";
  }
  function chip(txt, tipo) { return '<span class="plato-chip' + (tipo ? " plato-chip--" + tipo : "") + '">' + esc(txt) + "</span>"; }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-msg-listo]");
    if (!b) return;
    var box = b.closest("[data-msg-box]");
    var inp = box && box.querySelector("[data-plato-msg]");
    if (!inp) return;
    inp.value = b.getAttribute("data-msg-listo");
    var on = box.querySelector("[data-plato-msg-on]");
    if (on) on.checked = true;
    inp.focus();
  });

  // Opciones que elige el cliente (tamaño, sabor, salsa…): sin códigos, con casillas.
  var PLANTILLAS_OPC = {
    tamano: { t: "Tamaños", g: { nombre: "Tamaño", opciones: [{ n: "Pequeño" }, { n: "Mediano" }, { n: "Grande" }] } },
    chantilly: { t: "Con / sin chantilly", g: { nombre: "Chantilly", opciones: [{ n: "Sin chantilly" }, { n: "Con chantilly" }] } },
    salsa: { t: "Salsas", g: { nombre: "Salsa", opciones: [{ n: "" }, { n: "" }] } },
    otro: { t: "Otra cosa", g: { nombre: "", opciones: [{ n: "" }, { n: "" }] } },
  };

  function editarFilasOpciones(btn) {
    leerEditor();
    var y = elEditorBody.scrollTop;
    var plato = function (k) { var p = k.split("-"); return editando.carta[Number(p[0])].items[Number(p[1])]; };
    var v;
    if ((v = btn.getAttribute("data-po-plantilla"))) {
      var pp = v.split("|"), it = plato(pp[0]);
      it.opciones = (it.opciones || []).concat([JSON.parse(JSON.stringify(PLANTILLAS_OPC[pp[1]].g))]);
    } else if ((v = btn.getAttribute("data-po-add-o"))) {
      var pa = v.split("|"); plato(pa[0]).opciones[Number(pa[1])].opciones.push({ n: "" });
    } else if ((v = btn.getAttribute("data-po-del-o"))) {
      var pd = v.split("|"); plato(pd[0]).opciones[Number(pd[1])].opciones.splice(Number(pd[2]), 1);
    } else if ((v = btn.getAttribute("data-po-del-g"))) {
      var pg = v.split("|"); plato(pg[0]).opciones.splice(Number(pg[1]), 1);
    } else if ((v = btn.getAttribute("data-ad-add"))) {
      var sc = editando.carta[Number(v)]; sc.adiciones = (sc.adiciones || []).concat([{ n: "", precio: 0 }]);
    } else if ((v = btn.getAttribute("data-ad-del"))) {
      var px = v.split("|"); editando.carta[Number(px[0])].adiciones.splice(Number(px[1]), 1);
    }
    pintarEditor();
    elEditorBody.scrollTop = y;
    // Poner el cursor en la primera casilla vacía de lo que se agregó.
    var cont = btn.getAttribute("data-ad-add") != null ? elEditorBody.querySelector('[data-ad="' + btn.getAttribute("data-ad-add") + '"]')
      : elEditorBody.querySelector('[data-po="' + String(v).split("|")[0] + '"]');
    var vacio = cont && [].filter.call(cont.querySelectorAll("[data-po-gn],[data-op-n]"), function (i) { return !i.value; }).pop();
    if (vacio && !btn.hasAttribute("data-po-del-o") && !btn.hasAttribute("data-po-del-g") && !btn.hasAttribute("data-ad-del")) vacio.focus({ preventScroll: true });
  }

  // "El cliente ve" se actualiza mientras escribe.
  function refrescarVistaOpc(el) {
    var pEl = el.closest("[data-plato]");
    if (!pEl) return;
    var base = Number((pEl.querySelector("[data-plato-p]") || {}).value) || 0;
    var grupos = leerOpcionesPlato(pEl);
    pEl.querySelectorAll("[data-po-g]").forEach(function (gEl, gi) {
      var v = gEl.querySelector("[data-po-vista]");
      var txt = vistaOpcTexto(base, grupos[gi] || {});
      if (v) v.textContent = txt ? "El cliente ve: " + txt : "";
    });
  }
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("#editorBody") && (t.closest("[data-po-g]") || t.hasAttribute("data-plato-p"))) refrescarVistaOpc(t);
  });

  function precioTxtAdm(n) { return "$" + Number(n || 0).toLocaleString("es-CO"); }

  // "Así lo ve el cliente: Pequeño $14.000 · Mediano $17.000"
  function vistaOpcTexto(base, g) {
    var ops = (g.opciones || []).filter(function (o) { return o.n; });
    if (!ops.length) return "";
    return ops.map(function (o) {
      return o.n + (base > 0 ? " " + precioTxtAdm(base + (Number(o.precio) || 0)) : (o.precio > 0 ? " +" + precioTxtAdm(o.precio) : "")) + (o.agotado ? " (agotado)" : "");
    }).join(" · ");
  }

  function filaOpcionHTML(attrs, o, quitar) {
    return '<div class="op-fila" ' + attrs + ">" +
        '<input class="field__input op-fila__n" data-op-n value="' + esc(o.n || "") + '" placeholder="Nombre (ej. Grande)" />' +
        '<label class="op-fila__p"><span>+ $</span><input class="field__input" data-op-p type="number" min="0" step="500" inputmode="numeric" value="' +
          (Number(o.precio) > 0 ? Number(o.precio) : "") + '" placeholder="0" aria-label="Cuánto más cuesta" /></label>' +
        '<label class="op-fila__ag" title="Se acabó"><input type="checkbox" data-op-ag' + (o.agotado ? " checked" : "") + " /> Agotado</label>" +
        '<button type="button" class="btn-danger btn-sm op-fila__x" ' + quitar + ' aria-label="Quitar">✕</button>' +
      "</div>";
  }

  function platoOpcionesHTML(it, key) {
    var grupos = Array.isArray(it.opciones) ? it.opciones : [];
    var base = Number(it.p) || 0;
    var html = '<details class="plato-opc plato-extra"' + (grupos.length ? " open" : "") + ' data-po="' + key + '">' +
      extraSummary("¿El cliente elige algo?", "Tamaño, sabor, salsa…",
        grupos.length ? chip(grupos.map(function (g) { return g.nombre || "Opción"; }).join(" · "), "on") : chip("No")) +
      '<div class="plato-extra__body">';
    grupos.forEach(function (g, gi) {
      var k = key + "|" + gi;
      html += '<div class="op-grupo" data-po-g="' + k + '">' +
        '<div class="op-grupo__head">' +
          '<input class="field__input op-grupo__n" data-po-gn value="' + esc(g.nombre || "") + '" placeholder="¿Qué elige? (ej. Tamaño)" />' +
          '<button type="button" class="btn-link btn-sm" data-po-del-g="' + k + '">Quitar</button>' +
        "</div>" +
        (g.opciones || []).map(function (o, oi) { return filaOpcionHTML("data-po-o", o, 'data-po-del-o="' + k + "|" + oi + '"'); }).join("") +
        '<button type="button" class="btn-copy btn-sm" data-po-add-o="' + k + '">+ Otra opción</button>' +
        '<p class="op-vista" data-po-vista>' + (vistaOpcTexto(base, g) ? "El cliente ve: " + esc(vistaOpcTexto(base, g)) : "") + "</p>" +
      "</div>";
    });
    html += '<div class="op-plantillas"><span class="muted">' + (grupos.length ? "Agregar otra:" : "Agregar:") + "</span>" +
      Object.keys(PLANTILLAS_OPC).map(function (k) {
        return '<button type="button" class="btn-copy btn-sm" data-po-plantilla="' + key + "|" + k + '">' + PLANTILLAS_OPC[k].t + "</button>";
      }).join("") + "</div>" +
      '<p class="muted plato-opc__ayuda">En <strong>+ $</strong> pon cuánto <strong>más</strong> cuesta esa opción (ej. Grande + $3.000). Si cuesta lo mismo, déjalo vacío.</p>' +
      "</div></details>";
    return html;
  }

  // Lee las opciones de un plato desde las casillas.
  function leerOpcionesPlato(pEl) {
    var grupos = [];
    pEl.querySelectorAll("[data-po-g]").forEach(function (gEl) {
      var nombre = (gEl.querySelector("[data-po-gn]") || {}).value || "";
      var ops = [];
      gEl.querySelectorAll("[data-po-o]").forEach(function (oEl) {
        var n = (oEl.querySelector("[data-op-n]").value || "").trim();
        var o = { n: n };
        var pr = Number(oEl.querySelector("[data-op-p]").value) || 0;
        if (pr > 0) o.precio = pr;
        if (oEl.querySelector("[data-op-ag]").checked) o.agotado = true;
        ops.push(o);
      });
      grupos.push({ nombre: nombre.trim(), opciones: ops });
    });
    return grupos;
  }
  // Al guardar: fuera filas y grupos vacíos.
  function limpiarOpciones(grupos) {
    return (grupos || []).map(function (g) {
      return Object.assign({}, g, { nombre: g.nombre || "Opción", opciones: (g.opciones || []).filter(function (o) { return o.n; }) });
    }).filter(function (g) { return g.opciones.length; });
  }

  /* ------------- Carta nueva en el código (data.js) vs. la guardada ------------- */
  // La tienda muestra la copia de Supabase. Si en data.js hay una carta
  // distinta para el mismo restaurante, ofrecemos pasarla a Supabase.
  function huellaCarta(carta) {
    return JSON.stringify((carta || []).map(function (s) {
      return [s.sec, (s.items || []).map(function (it) {
        return [it.id, it.n, it.d || "", Number(it.p) || 0, JSON.stringify((it.opciones || []).map(function (g) {
          return [g.nombre, (g.opciones || []).map(function (o) { return [o.n, Number(o.precio) || 0]; })];
        }))];
      })];
    }));
  }
  function cartaDelCodigo(id) {
    var base = typeof RESTAURANTES !== "undefined" ? RESTAURANTES : [];
    for (var i = 0; i < base.length; i++) if (base[i].id === id) return base[i];
    return null;
  }
  function cartaNueva(r) {
    if (!r || !r._nube) return false;
    var c = cartaDelCodigo(r.id);
    if (c && c.cartaPropia) return false;  // el negocio maneja su carta: nunca se reemplaza
    return !!c && huellaCarta(c.carta) !== huellaCarta(r.carta);
  }

  // Qué cambia entre la carta guardada (panel) y la del código (lo que pegaste en el chat).
  function diferenciasCarta(guardada, codigo) {
    function mapa(carta) {
      var m = {};
      (carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { m[it.id] = it; }); });
      return m;
    }
    var a = mapa(guardada), b = mapa(codigo), d = { nuevos: [], quitados: [], precios: [], textos: 0 };
    Object.keys(b).forEach(function (k) {
      if (!a[k]) { d.nuevos.push(b[k].n); return; }
      if ((Number(a[k].p) || 0) !== (Number(b[k].p) || 0)) d.precios.push({ n: b[k].n, de: Number(a[k].p) || 0, a: Number(b[k].p) || 0 });
      else if (a[k].n !== b[k].n || (a[k].d || "") !== (b[k].d || "")) d.textos++;
    });
    Object.keys(a).forEach(function (k) { if (!b[k]) d.quitados.push(a[k].n); });
    return d;
  }
  function lista(arr, n) { return arr.slice(0, n).join(", ") + (arr.length > n ? " y " + (arr.length - n) + " más" : ""); }

  async function sincronizarCarta(id, boton) {
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    var c = cartaDelCodigo(id);
    if (!r || !c || c.cartaPropia) return;
    var nPlatos = c.carta.reduce(function (n, s) { return n + (s.items || []).length; }, 0);
    var df = diferenciasCarta(r.carta, c.carta);
    var bajanACero = df.precios.filter(function (x) { return x.de > 0 && x.a === 0; });
    var lineas = ["Carta de " + r.nombre.toUpperCase() + " (solo este restaurante).", ""];
    if (df.nuevos.length) lineas.push("Se agregan " + df.nuevos.length + ": " + lista(df.nuevos, 4));
    if (df.precios.length) lineas.push("Cambian " + df.precios.length + " precios: " + lista(df.precios.map(function (x) {
      return x.n + " " + (x.de ? money(x.de) : "$0") + " → " + (x.a ? money(x.a) : "$0"); }), 4));
    if (df.textos) lineas.push("Cambian nombres o descripciones de " + df.textos + " productos");
    if (df.quitados.length) lineas.push("Se QUITAN " + df.quitados.length + ": " + lista(df.quitados, 4));
    if (!df.nuevos.length && !df.precios.length && !df.textos && !df.quitados.length) lineas.push("Solo cambian secciones u opciones.");
    lineas.push("");
    if (df.quitados.length || bajanACero.length) {
      lineas.push("OJO: la copia del panel tiene productos o precios que la carta nueva no tiene. " +
        "Si los agregaste o corregiste tú desde el panel, se perderán. En ese caso toca Cancelar.");
      lineas.push("");
    }
    lineas.push("Se conservan: fotos, agotados, mensajes, adiciones, horario, portada, menús del día y si está abierto.");
    lineas.push("¿Usar la carta nueva?");
    if (!confirm(lineas.join("\n"))) return;
    if (df.quitados.length && !confirm("Segunda confirmación: se van a BORRAR " + df.quitados.length +
      " productos de " + r.nombre + " (" + lista(df.quitados, 3) + ").\n\nSi el negocio los subió desde su panel, se pierden. ¿Seguro?")) return;
    // Fotos y agotados de la copia actual, por id de plato.
    var previos = {};
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { previos[it.id] = it; }); });
    var nueva = JSON.parse(JSON.stringify(c.carta));
    nueva.forEach(function (s) {
      (s.items || []).forEach(function (it) {
        var p = previos[it.id];
        if (p && p.foto && !it.foto) it.foto = p.foto;
        if (p && p.agotado) it.agotado = true;
        if (p && p.oculto) it.oculto = true;
        if (p && p.msg && !it.msg) it.msg = p.msg;
        if (p && p.ded && !it.ded) it.ded = p.ded;
      });
    });
    conservarAdiciones(r.carta, nueva);
    var copia = JSON.parse(JSON.stringify(r));
    copia.carta = nueva;
    copia.nombre = c.nombre; copia.cat = c.cat; copia.tiempo = c.tiempo; copia.desc = c.desc;
    if (!copia.color) copia.color = c.color;
    delete copia._nube;
    var texto = boton.textContent;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>Actualizando…';
    try {
      await window.Store.guardar(copia);
      toast("Carta de " + c.nombre + " actualizada ✓ (" + nPlatos + " productos)");
      await recargarLista();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      boton.textContent = texto;
    }
  }

  // Al reemplazar una carta, cada sección conserva sus adiciones (por nombre),
  // salvo que la carta nueva ya traiga las suyas.
  function conservarAdiciones(vieja, nueva) {
    var porNombre = {};
    (vieja || []).forEach(function (s) { if (s.adiciones && s.adiciones.length) porNombre[slug(s.sec || "")] = s.adiciones; });
    (nueva || []).forEach(function (s) {
      var prev = porNombre[slug(s.sec || "")];
      if (prev && !(s.adiciones && s.adiciones.length)) s.adiciones = JSON.parse(JSON.stringify(prev));
    });
  }

  function contarConFoto(r) {
    var n = 0;
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (it.foto) n++; }); });
    return n;
  }

  function contarSinPrecio(r) {
    var n = 0;
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (!(it.p > 0)) n++; }); });
    return n;
  }

  // Las casillas solo muestran nombre, precio y agotado. Lo demás que tenga una opción
  // (su foto, si es obligatoria…) se conserva buscándola por su nombre.
  function conservarDatosOpciones(grupos, antes) {
    return grupos.map(function (g) {
      var previo = (antes || []).find(function (x) { return x.nombre === g.nombre; });
      if (!previo) return g;
      return Object.assign({}, previo, g, { opciones: g.opciones.map(function (o) {
        var op = Object.assign({}, (previo.opciones || []).find(function (x) { return x.n === o.n; }));
        delete op.precio; delete op.agotado;
        return Object.assign(op, o);
      }) });
    });
  }

  // Lee los valores actuales del formulario hacia el objeto "editando".
  function leerEditor() {
    var r = editando;
    elEditorBody.querySelectorAll("[data-campo]").forEach(function (el) {
      var k = el.getAttribute("data-campo");
      if (k === "color") r.color = el.value;
      else r[k] = el.value;
    });
    var ab = $("#campoAbierto");
    r.abierto = ab ? ab.checked : true;
    var vis = $("#campoVisible");
    if (vis) r.visible = vis.checked;
    var aj = elEditorBody.querySelector("input[name=logoAjuste]:checked");
    if (aj) r.logoAjuste = aj.value;
    var imp = $("#importTexto");
    if (imp) r._importTexto = imp.value;
    if (elEditorBody.querySelector("[data-hor]")) r.horario = leerHorario();
    var usadosIds = {}, previos = {};
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { previos[it.id] = it; }); });

    // Secciones y platos
    var nuevasSecs = [];
    elEditorBody.querySelectorAll("[data-seccion]").forEach(function (secEl) {
      var si = secEl.getAttribute("data-seccion");
      var nombreSec = secEl.querySelector('[data-sec-nombre="' + si + '"]');
      var items = [];
      secEl.querySelectorAll("[data-plato]").forEach(function (pEl) {
        var key = pEl.getAttribute("data-plato");
        var n = pEl.querySelector('[data-plato-n="' + key + '"]');
        var d = pEl.querySelector('[data-plato-d="' + key + '"]');
        var p = pEl.querySelector('[data-plato-p="' + key + '"]');
        var ag = pEl.querySelector('[data-plato-ag="' + key + '"]');
        var nombre = n ? n.value.trim() : "";
        if (!nombre) return;
        // Conservar el id existente (así los carritos de clientes no se rompen).
        var idPlato = pEl.getAttribute("data-plato-id") || "";
        if (!idPlato || usadosIds[idPlato]) idPlato = slug(nombre) + "-" + Math.random().toString(36).slice(2, 6);
        usadosIds[idPlato] = true;
        var plato = {
          id: idPlato,
          n: nombre,
          d: d ? d.value.trim() : "",
          p: p ? Number(p.value) || 0 : 0,
          agotado: ag ? ag.checked : false,
        };
        var oculto = pEl.querySelector("[data-plato-oculto]");
        if (oculto && oculto.checked) plato.oculto = true;
        var fotoEl = pEl.querySelector('[data-plato-foto="' + key + '"]');
        if (fotoEl && fotoEl.value) plato.foto = fotoEl.value;
        var msgEl = pEl.querySelector("[data-plato-msg]");
        if (msgEl && msgEl.value.trim()) {
          var msgOn = pEl.querySelector("[data-plato-msg-on]");
          plato.msg = { texto: msgEl.value.trim().slice(0, 60), mostrar: msgOn ? msgOn.checked : true };
        }
        var dedOn = pEl.querySelector("[data-plato-ded-on]");
        if (dedOn && dedOn.checked) {
          var dedMax = pEl.querySelector("[data-plato-ded-max]");
          var nMax = Math.round(Number(dedMax && dedMax.value) || DED_MAX_DEF);
          plato.ded = { max: Math.min(DED_MAX_TOPE, Math.max(5, nMax)) };
        }
        // Opciones del plato (salsa, tamaño…). Antes se perdían al guardar.
        var gruposOpc = conservarDatosOpciones(leerOpcionesPlato(pEl), (previos[idPlato] || {}).opciones);
        if (gruposOpc.length) plato.opciones = gruposOpc;
        items.push(plato);
      });
      var secNueva = { sec: nombreSec ? nombreSec.value.trim() : "Sección", items: items };
      var adic = secEl.querySelector("[data-ad]") ? leerAdicionesSeccion(secEl) : [];
      if (adic.length) secNueva.adiciones = adic;
      nuevasSecs.push(secNueva);
    });
    r.carta = nuevasSecs;
  }

  function enlazarEditor() {
    // Subir foto
    var fotoInput = $("#fotoInput");
    if (fotoInput) {
      fotoInput.addEventListener("change", async function () {
        var file = fotoInput.files && fotoInput.files[0];
        if (!file) return;
        var txt = $("#subirTxt");
        txt.innerHTML = '<span class="spinner"></span>Subiendo…';
        try {
          var url = await subirFotoComprimida(file, "restaurantes", 1400);
          editando.logo = url;
          editando.logoPos = null;  // foto nueva: empieza centrada
          leerEditor();           // conservar lo escrito
          pintarEditor();         // repintar con la foto
          toast("Foto subida ✓");
        } catch (ex) {
          toast("No se pudo subir: " + (ex && ex.message ? ex.message : "error"), true);
          txt.textContent = "Subir foto";
        }
      });
    }
  }

  /* --------------------- Menú del día (desayuno / almuerzo) ------------------------ */
  var elListaAlm = $("#listaAlmuerzos");
  var elAlmSheet = $("#almSheet");
  var elAlmBody = $("#almSheetBody");
  var almEditando = null; // restaurante cuyo menú se está publicando
  var MENUS_ADM = {
    desayuno: { campo: "desayuno", titulo: "Desayuno del día", nombre: "desayuno",
      partes: ["Huevos", "Acompañante", "Bebida"], ejemploDesc: "Ej: Incluye bebida caliente",
      ejemploPrecio: "Ej: 8000" },
    almuerzo: { campo: "almuerzo", titulo: "Almuerzo del día", nombre: "almuerzo",
      partes: ["Sopa", "Proteína", "Principio", "Bebida"], ejemploDesc: "Ej: Incluye arroz, ensalada y jugo",
      ejemploPrecio: "Ej: 13000" },
  };
  var tipoAdm = "almuerzo";
  try { tipoAdm = localStorage.getItem("ghost_admin_tipo_menu") === "desayuno" ? "desayuno" : "almuerzo"; } catch (e) { /* nada */ }

  function menuHoy(r, tipo) {
    var a = r && r[MENUS_ADM[tipo].campo];
    return !!(a && a.activo && (!a.fecha || a.fecha === hoyISO()));
  }

  function pintarAlmuerzos() {
    if (!elListaAlm) return;
    var tabs = $("#menuTiposAdm");
    if (tabs) {
      tabs.innerHTML = ["desayuno", "almuerzo"].map(function (t) {
        var M = MENUS_ADM[t];
        var n = restaurantes.filter(function (r) { return menuHoy(r, t); }).length;
        return '<button type="button" class="tab-mini' + (t === tipoAdm ? " tab-mini--on" : "") + '" data-tipo-menu="' + t + '">' +
          (t === "desayuno" ? "Desayunos" : "Almuerzos") + (n ? " · " + n + " hoy" : "") + "</button>";
      }).join("");
    }
    if (!restaurantes.length) {
      elListaAlm.innerHTML = '<p class="muted">Aún no hay restaurantes.</p>';
      return;
    }
    var M = MENUS_ADM[tipoAdm];
    // Primero los publicados hoy, luego los que ya lo han ofrecido, luego el resto.
    var lista = restaurantes.slice().sort(function (a, b) {
      function peso(r) { return menuHoy(r, tipoAdm) ? 0 : (r[M.campo] && r[M.campo].grupos ? 1 : 2); }
      return peso(a) - peso(b);
    });
    elListaAlm.innerHTML = lista.map(function (r) {
      var a = r[M.campo] || {};
      var hoy = menuHoy(r, tipoAdm);
      var estado = hoy
        ? '<span class="estado-badge estado-badge--entregado">Publicado hoy</span>'
        : (a.fecha ? "Última vez: " + esc(fechaLarga(a.fecha))
                   : '<span class="estado-badge estado-badge--preparando">Sin publicar</span>');
      var resumen = hoy ? esc((a.titulo || M.titulo) + (a.precio ? " · " + money(a.precio) : "")) : "";
      return '<div class="admin-card">' +
          (a.foto ? '<div class="admin-card__cover" style="background-image:url(\'' + esc(a.foto) + '\')"></div>' : "") +
          '<div class="admin-card__info">' +
            '<div class="admin-card__name">' + esc(r.nombre) + "</div>" +
            '<div class="admin-card__meta">' + estado + (resumen ? " " + resumen : "") + "</div>" +
          "</div>" +
          '<div class="admin-card__actions">' +
            '<button type="button" class="btn-primary btn-sm" data-alm-publicar="' + esc(r.id) + '">' +
              (hoy ? "Cambiar" : "Publicar hoy") + "</button>" +
            (!hoy && a.precio ? '<button type="button" class="btn-copy btn-sm" data-alm-repetir="' + esc(r.id) + '">Repetir el último</button>' : "") +
            (hoy ? '<button type="button" class="btn-danger btn-sm" data-alm-quitar="' + esc(r.id) + '">Quitar</button>' : "") +
          "</div>" +
        "</div>";
    }).join("");
  }

  function fechaLarga(iso) {
    return new Date(iso + "T12:00:00-05:00").toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Bogota" });
  }

  function cambiarTipoMenu(t) {
    tipoAdm = t === "desayuno" ? "desayuno" : "almuerzo";
    try { localStorage.setItem("ghost_admin_tipo_menu", tipoAdm); } catch (e) { /* nada */ }
    pintarAlmuerzos();
  }

  function abrirPublicarAlmuerzo(id) {
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    var M = MENUS_ADM[tipoAdm];
    almEditando = JSON.parse(JSON.stringify(r));
    almEditando._tipoMenu = tipoAdm;
    var a = almEditando[M.campo] || {};
    menuEnEdicion = leerMenuGuardado(a, tipoAdm);
    $("#almSheetTitle").textContent = (tipoAdm === "desayuno" ? "Desayuno" : "Almuerzo") + " de hoy · " + r.nombre;
    var faltaColumna = tipoAdm === "desayuno" && window.Store.columnasFaltantes().indexOf("desayuno") !== -1;
    elAlmBody.innerHTML =
      (faltaColumna ? '<p class="aviso-sql aviso-sql--inline">Para guardar desayunos falta un paso en Supabase: mira el aviso amarillo de arriba.</p>' : "") +
      '<p class="muted menu-hoy">Hoy es <strong>' + esc(fechaLarga(hoyISO())) + "</strong>. Toca lo que hay hoy y publica.</p>" +
      (tipoAdm === "almuerzo" && window.MenuWhatsapp ? '<details class="importar">' +
        '<summary class="importar__summary">Pegar el menú que el local manda por WhatsApp</summary>' +
        '<div class="importar__body"><textarea class="field__textarea importar__texto" id="pubWhatsapp" rows="6" ' +
          'aria-label="Mensaje de WhatsApp del local" placeholder="Pega aquí el mensaje tal como llegó, con emojis y todo"></textarea>' +
          '<button type="button" class="btn-copy" id="btnLeerWhatsapp">Llenar con este mensaje</button>' +
          '<div class="importar__msg" id="pubWhatsappMsg" role="status"></div></div></details>' : "") +
      '<div class="field"><label class="field__label" for="pubPrecio">Precio' + (tipoAdm === "almuerzo" ? " del completo" : "") + "</label>" +
        '<input class="field__input" id="pubPrecio" type="number" inputmode="numeric" min="0" step="500" value="' +
          esc(menuEnEdicion.precio || "") + '" placeholder="' + M.ejemploPrecio + '" /></div>' +
      (tipoAdm === "almuerzo"
        ? '<label class="menu-check"><input type="checkbox" id="pubSinSopa"' + (menuEnEdicion.sinSopa ? " checked" : "") + " /> También lo vendo sin sopa</label>" +
          '<div class="field" id="pubSinSopaCaja"' + (menuEnEdicion.sinSopa ? "" : " hidden") + '><label class="field__label" for="pubPrecioSinSopa">Precio sin sopa</label>' +
            '<input class="field__input" id="pubPrecioSinSopa" type="number" inputmode="numeric" min="0" step="500" value="' + esc(menuEnEdicion.sinSopa || "") + '" placeholder="Ej: 10000" /></div>'
        : "") +
      '<div id="pubGrupos"></div>' +
      '<div class="menu-agregar"><input class="field__input" id="pubGrupoNuevo" maxlength="40" aria-label="Nombre de otra parte del menú" placeholder="Otra parte. Ej: Ensalada" />' +
        '<button type="button" class="btn-copy" data-menu-grupo-agregar>Agregar</button></div>' +
      '<details class="menu-mas"' + (a.foto || a.desc ? " open" : "") + "><summary>Foto, nombre y qué incluye</summary>" +
        '<div class="pub-foto" id="pubFotoBox">' + pubFotoHTML(a.foto) + "</div>" +
        '<div class="field"><label class="field__label" for="pubTitulo">Nombre</label>' +
          '<input class="field__input" id="pubTitulo" maxlength="60" value="' + esc(a.titulo || M.titulo) + '" /></div>' +
        '<div class="field"><label class="field__label" for="pubDesc">¿Qué incluye? (opcional)</label>' +
          '<input class="field__input" id="pubDesc" maxlength="160" value="' + esc(a.desc || "") + '" placeholder="' + M.ejemploDesc + '" /></div>' +
      "</details>" +
      '<input type="hidden" id="pubFoto" value="' + esc(a.foto || "") + '" />' +
      '<div class="actions menu-publicar">' +
        '<button type="button" class="btn-primary" id="btnPublicarAlm">Publicar para hoy</button>' +
      "</div>";
    pintarGruposMenu();
    elAlmSheet.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function pubFotoHTML(foto) {
    return (foto ? '<img src="' + esc(foto) + '" alt="" />' : '<div class="pub-foto__vacia">Foto del plato de hoy (opcional)</div>') +
      '<div class="inline-actions">' +
        '<label class="btn-copy btn-sm" style="cursor:pointer"><span id="pubFotoTxt">' + (foto ? "Cambiar foto" : "Subir foto") + "</span>" +
          '<input type="file" accept="image/*" hidden id="pubFotoInput" /></label>' +
        (foto ? '<button type="button" class="btn-danger btn-sm" data-pub-foto-quitar>Quitar foto</button>' : "") +
      "</div>";
  }

  async function subirFotoMenu(file) {
    var txt = $("#pubFotoTxt");
    if (txt) txt.innerHTML = '<span class="spinner"></span>Subiendo…';
    try {
      var url = await subirFotoComprimida(file, "menus", 1200);
      $("#pubFoto").value = url;
      $("#pubFotoBox").innerHTML = pubFotoHTML(url);
      toast("Foto lista ✓ (pulsa Publicar)");
    } catch (ex) {
      toast("No se pudo subir la foto: " + (ex && ex.message ? ex.message : "error"), true);
      if (txt) txt.textContent = "Subir foto";
    }
  }

  function cerrarPublicarAlmuerzo() {
    elAlmSheet.hidden = true;
    document.body.classList.remove("no-scroll");
    almEditando = null;
  }

  async function guardarRestauranteAlm(r, msgOk) {
    if (typeof r.orden !== "number") r.orden = restaurantes.length;
    delete r._tipoMenu;
    await window.Store.guardar(r, { soloActualizar: esAliado() });
    var faltan = window.Store.columnasFaltantes();
    if (faltan.indexOf("desayuno") !== -1 && r.desayuno && r.desayuno.activo) {
      toast("El desayuno no se guardó: falta ejecutar la línea de SQL del aviso amarillo.", true);
    } else {
      toast(msgOk);
    }
    await recargarLista();
  }

  async function publicarAlmuerzo() {
    var r = almEditando;
    if (!r) return;
    var tipo = r._tipoMenu || tipoAdm, M = MENUS_ADM[tipo];
    // Lo que quedó escrito sin tocar "Agregar" también cuenta.
    elAlmBody.querySelectorAll("[data-menu-nueva]").forEach(function (campo) { agregarOpcionesMenu(campo, true); });
    var sinSopa = $("#pubSinSopa")?.checked ? Number($("#pubPrecioSinSopa").value) || 0 : 0;
    var precio = Number($("#pubPrecio").value) || 0;
    if ($("#pubSinSopa")?.checked && !sinSopa) { toast("Escribe el precio sin sopa o quita la marca", true); return; }
    var armado = gruposParaGuardar(menuEnEdicion.grupos, precio, sinSopa);
    if (armado.error) { toast(armado.error, true); return; }
    var grupos = armado.grupos;
    var hayPrecioOpcion = grupos.some(function (g) {
      return (g.opciones || []).some(function (o) { return o.precio > 0; });
    });
    if (!precio && !hayPrecioOpcion) { toast("Ponle precio al " + M.nombre, true); return; }

    r[M.campo] = {
      activo: true,
      titulo: $("#pubTitulo").value.trim() || M.titulo,
      desc: $("#pubDesc").value.trim(),
      precio: precio,
      fecha: hoyISO(),
      foto: $("#pubFoto").value || "",
      grupos: grupos,
    };
    var btn = $("#btnPublicarAlm");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Publicando…';
    try {
      await guardarRestauranteAlm(r, (tipo === "desayuno" ? "Desayuno" : "Almuerzo") + " publicado para hoy ✓");
      cerrarPublicarAlmuerzo();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      btn.disabled = false;
      btn.textContent = "Publicar para hoy";
    }
  }

  // Publica hoy lo mismo de la última vez, con un toque. Si algo cambió, "Cambiar" lo corrige.
  async function repetirMenu(id, btn) {
    var M = MENUS_ADM[tipoAdm], r = restPorId(id);
    if (!r || !r[M.campo]) return;
    var copia = JSON.parse(JSON.stringify(r));
    copia[M.campo].activo = true;
    copia[M.campo].fecha = hoyISO();
    var menu = leerMenuGuardado(copia[M.campo], tipoAdm), armado = gruposParaGuardar(menu.grupos, menu.precio, menu.sinSopa);
    if (armado.error) { abrirPublicarAlmuerzo(id); toast(armado.error, true); return; }
    copia[M.campo].grupos = armado.grupos;
    btn.disabled = true;
    try {
      await guardarRestauranteAlm(copia, (tipoAdm === "desayuno" ? "Desayuno" : "Almuerzo") + " publicado para hoy. Si algo cambió, toca Cambiar.");
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      btn.disabled = false;
    }
  }

  // Llena el menú con el mensaje de WhatsApp del local. No publica: se revisa
  // y se pulsa "Publicar para hoy" como siempre. Las condiciones (principio y
  // proteína solo con el corriente) viajan en los grupos aunque no se vean.
  function llenarDesdeWhatsapp() {
    var leido = window.MenuWhatsapp.leer($("#pubWhatsapp").value), msg = $("#pubWhatsappMsg");
    if (!almEditando || !menuEnEdicion || !leido.grupos.length) {
      msg.innerHTML = '<div class="importar__avisos">No encontré sopas, principios ni proteínas en ese mensaje.</div>';
      return;
    }
    menuEnEdicion.grupos = leido.grupos.map(function (g) {
      g.opciones.forEach(function (o) { o.agotado = false; if (!o.precio) delete o.precio; });
      return g;
    });
    if (leido.precio) { menuEnEdicion.precio = leido.precio; $("#pubPrecio").value = leido.precio; }
    // El mensaje trae su propio "Plato": la marca "sin sopa" de la vez pasada se quitaría la sopa al especial.
    menuEnEdicion.sinSopa = 0;
    if ($("#pubSinSopa")) { $("#pubSinSopa").checked = false; $("#pubSinSopaCaja").hidden = true; $("#pubPrecioSinSopa").value = ""; }
    if (leido.desc) { $("#pubDesc").value = leido.desc.slice(0, 160); $("#pubDesc").closest("details").open = true; }
    pintarGruposMenu();
    msg.innerHTML = "Listo: revisa el precio y lo que hay hoy, y pulsa Publicar para hoy." +
      (leido.avisos.length ? '<div class="importar__avisos"><ul>' + leido.avisos.map(function (x) {
        return "<li>" + esc(x) + "</li>";
      }).join("") + "</ul></div>" : "");
  }

  async function quitarAlmuerzo(id) {
    var M = MENUS_ADM[tipoAdm];
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    if (!r || !r[M.campo]) return;
    if (!confirm("¿Quitar el " + M.nombre + " de hoy de " + r.nombre + "?")) return;
    var copia = JSON.parse(JSON.stringify(r));
    copia[M.campo].activo = false;
    try {
      await guardarRestauranteAlm(copia, (tipoAdm === "desayuno" ? "Desayuno" : "Almuerzo") + " quitado");
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
    }
  }

  /* ================== Herramientas del negocio (tablero del aliado) ================== */
  // Disponibilidad rápida, abrir/cerrar, promoción propia, mis ventas y compartir con QR.
  var elAli = $("#aliSheet");
  var elAliBody = $("#aliBody");
  var dispCopia = null, dispTimer = null, dispGuardando = null;

  function restPorId(id) { return restaurantes.filter(function (x) { return x.id === id; })[0]; }
  /* ------------- Partes del menú del día: se tocan, no se escriben códigos ------------- */
  // menuEnEdicion = { precio, sinSopa, grupos:[{ nombre, tipo, obligatorio, opciones:[{ n, precio, agotado }] }] }
  // "agotado" es lo que hoy no hay: queda guardado para prenderlo otro día.
  var menuEnEdicion = null;
  var OPCION_SOPA = "Opción", CON_SOPA = "Completo (con sopa)", SIN_SOPA = "Sin sopa";

  function esSopa(g) { return /^sopas?$/i.test(String(g.nombre || "").trim()); }

  // El grupo "Completo / Sin sopa" se maneja con los dos precios, no como una parte más.
  function esGrupoSinSopa(g) {
    var ops = g.opciones || [];
    return ops.length === 2 && ops.every(function (o) { return o.precio > 0; }) &&
      ops.some(function (o) { return /^sin sopa$/i.test(o.n); });
  }

  function leerMenuGuardado(a, tipo) {
    var grupos = JSON.parse(JSON.stringify(Array.isArray(a.grupos) ? a.grupos : []));
    var m = { precio: a.precio || 0, sinSopa: 0, grupos: grupos };
    var doble = grupos.find(esGrupoSinSopa);
    if (doble && grupos.some(esSopa)) {
      doble.opciones.forEach(function (o) {
        if (/^sin sopa$/i.test(o.n)) m.sinSopa = o.precio; else m.precio = o.precio;
      });
      m.grupos = grupos.filter(function (g) { return g !== doble; });
      m.grupos.forEach(function (g) { if (g.mostrarSi && g.mostrarSi.grupo === doble.nombre) delete g.mostrarSi; });
    }
    if (!m.grupos.length) {
      m.grupos = MENUS_ADM[tipo].partes.map(function (n) { return { nombre: n, tipo: "unico", opciones: [] }; });
    }
    return m;
  }

  // Deja los grupos como los entiende la tienda. Las partes vacías no se guardan.
  function gruposParaGuardar(grupos, precio, sinSopa) {
    var lista = JSON.parse(JSON.stringify(grupos)).filter(function (g) { return g.opciones.length; });
    var apagado = lista.find(function (g) { return g.obligatorio && g.opciones.every(function (o) { return o.agotado; }); });
    if (apagado) return { error: "Marca qué hay hoy en " + apagado.nombre };
    if (sinSopa) {
      var sopa = lista.find(esSopa);
      if (!sopa || sopa.opciones.every(function (o) { return o.agotado; })) return { error: "Marca cuál sopa hay hoy, o quita “sin sopa”" };
      if (!precio) return { error: "Ponle precio al completo" };
      sopa.mostrarSi = { grupo: OPCION_SOPA, valor: CON_SOPA };
      lista.unshift({ nombre: OPCION_SOPA, tipo: "unico", opciones: [{ n: CON_SOPA, precio: precio, agotado: false }, { n: SIN_SOPA, precio: sinSopa, agotado: false }] });
    }
    return { grupos: lista };
  }

  function pintarGruposMenu() {
    $("#pubGrupos").innerHTML = menuEnEdicion.grupos.map(function (g, i) {
      return '<section class="menu-parte" aria-label="' + esc(g.nombre) + '">' +
        '<div class="menu-parte__head"><strong>' + esc(g.nombre) + "</strong>" +
          '<button type="button" class="btn-link" data-menu-grupo-quitar="' + i + '" aria-label="Quitar ' + esc(g.nombre) + '">Quitar</button></div>' +
        (g.opciones.length ? '<div class="menu-fichas">' + g.opciones.map(function (o, k) {
          return '<span class="menu-ficha' + (o.agotado ? "" : " menu-ficha--si") + '">' +
            '<button type="button" data-menu-opcion="' + i + "-" + k + '" aria-pressed="' + !o.agotado + '">' + esc(o.n) +
              (o.precio ? " <small>" + esc(money(o.precio)) + "</small>" : "") + "</button>" +
            '<button type="button" class="menu-ficha__x" data-menu-opcion-borrar="' + i + "-" + k + '" aria-label="Borrar ' + esc(o.n) + '">×</button></span>';
        }).join("") + "</div>" : "") +
        '<div class="menu-agregar"><input class="field__input" data-menu-nueva="' + i + '" aria-label="Agregar a ' + esc(g.nombre) + '" placeholder="Escribe y agrega" enterkeyhint="done" />' +
          '<button type="button" class="btn-copy" data-menu-opcion-agregar>Agregar</button></div>' +
        '<label class="menu-check"><input type="checkbox" data-menu-obligatorio="' + i + '"' + (g.obligatorio ? " checked" : "") + " /> El cliente tiene que escoger</label>" +
      "</section>";
    }).join("");
  }

  // Acepta varias separadas por coma, y un precio distinto al final: "Costilla 15000".
  function agregarOpcionesMenu(campo, sinPintar) {
    var i = Number(campo.getAttribute("data-menu-nueva")), g = menuEnEdicion.grupos[i];
    if (!campo.value.trim()) return;
    window.Importar.parsearAdiciones(campo.value).forEach(function (o) {
      var igual = g.opciones.find(function (x) { return x.n.toLowerCase() === o.n.toLowerCase(); });
      var dato = igual || { n: o.n };
      dato.agotado = false;
      if (o.precio) dato.precio = o.precio;
      if (!igual) g.opciones.push(dato);
    });
    campo.value = "";
    if (sinPintar) return;
    pintarGruposMenu();
    $('[data-menu-nueva="' + i + '"]').focus();
  }

  function agregarParteMenu() {
    var campo = $("#pubGrupoNuevo"), nombre = campo.value.trim();
    if (!nombre) return;
    if (menuEnEdicion.grupos.some(function (g) { return g.nombre.toLowerCase() === nombre.toLowerCase(); })) { toast("Ya tienes " + nombre, true); return; }
    menuEnEdicion.grupos.push({ nombre: nombre, tipo: "unico", opciones: [] });
    campo.value = "";
    pintarGruposMenu();
    $('[data-menu-nueva="' + (menuEnEdicion.grupos.length - 1) + '"]').focus();
  }

  elAlmBody.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || !menuEnEdicion) return;
    var d = b.dataset, par = (d.menuOpcion || d.menuOpcionBorrar || "").split("-").map(Number);
    if (d.menuOpcion) {
      var o = menuEnEdicion.grupos[par[0]].opciones[par[1]];
      o.agotado = !o.agotado;
      pintarGruposMenu();
      $('[data-menu-opcion="' + d.menuOpcion + '"]').focus();
    } else if (d.menuOpcionBorrar) {
      menuEnEdicion.grupos[par[0]].opciones.splice(par[1], 1);
      pintarGruposMenu();
    } else if (d.menuGrupoQuitar) {
      var g = menuEnEdicion.grupos[Number(d.menuGrupoQuitar)];
      if (g.opciones.length && !confirm("¿Quitar " + g.nombre + " con todo lo que tiene?")) return;
      menuEnEdicion.grupos.splice(Number(d.menuGrupoQuitar), 1);
      pintarGruposMenu();
    } else if ("menuOpcionAgregar" in d) agregarOpcionesMenu(b.parentElement.querySelector("input"));
    else if ("menuGrupoAgregar" in d) agregarParteMenu();
  });
  elAlmBody.addEventListener("change", function (e) {
    var i = e.target.getAttribute("data-menu-obligatorio");
    if (i !== null) { if (e.target.checked) menuEnEdicion.grupos[i].obligatorio = true; else delete menuEnEdicion.grupos[i].obligatorio; }
    if (e.target.id === "pubSinSopa") $("#pubSinSopaCaja").hidden = !e.target.checked;
  });
  elAlmBody.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    if (e.target.hasAttribute("data-menu-nueva")) { e.preventDefault(); agregarOpcionesMenu(e.target); }
    if (e.target.id === "pubGrupoNuevo") { e.preventDefault(); agregarParteMenu(); }
  });

  function enlaceTienda(id) { return location.href.replace(/admin\.html.*$/, "index.html") + "#r=" + encodeURIComponent(id); }
  function fechaBonita(iso) {
    try { return new Date(iso + "T12:00:00-05:00").toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" }); }
    catch (e) { return iso; }
  }
  function reemplazarEnMemoria(copia) {
    for (var i = 0; i < restaurantes.length; i++) {
      if (restaurantes[i].id === copia.id) { restaurantes[i] = JSON.parse(JSON.stringify(copia)); return; }
    }
  }

  function abrirAli(titulo, html) {
    $("#aliTitle").textContent = titulo;
    elAliBody.innerHTML = html;
    elAli.hidden = false;
    elAliBody.scrollTop = 0;
    document.body.classList.add("no-scroll");
  }
  async function cerrarAli() {
    if (!elAli || elAli.hidden) return;
    if (dispTimer) { clearTimeout(dispTimer); dispTimer = null; await guardarDisp(); }
    if (dispGuardando) await dispGuardando;
    elAli.hidden = true;
    liberarFotoEstado();
    elAliBody.innerHTML = "";
    dispCopia = null;
    document.body.classList.remove("no-scroll");
    pintarLista();
  }

  function horarioHoyTexto(r) {
    var h = r.horario;
    if (!h || !Object.keys(h).some(function (k) { return h[k]; })) return "Sin horario: en la tienda sale “Horario por confirmar”";
    var dia = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"][new Date(hoyISO() + "T12:00:00-05:00").getDay()];
    var x = h[dia];
    return x ? "Horario de hoy: " + x.abre + " a " + x.cierra : "Según tu horario, hoy no abres";
  }

  function tileWa(r) {
    var n = window.Store.normalizarWhatsapp(r.whatsapp);
    return '<button type="button" class="tile' + (n ? " tile--on" : "") + '" data-editar="' + esc(r.id) + '" data-ir-wa>' +
      '<span class="tile__ico">' + gaIcon("phone") + '</span><strong>WhatsApp de pedidos</strong><small>' +
      (n ? "Tus pedidos te llegan al " + esc(n.replace(/^57/, "")) : "Pon tu número y recibe tus pedidos directo") + "</small></button>";
  }

  function tile(ico, titulo, detalle, attr, valor, destacado) {
    return '<button type="button" class="tile' + (destacado === "falta" ? " tile--falta" : destacado ? " tile--on" : "") + '" ' + attr + '="' + esc(valor) + '">' +
      '<span class="tile__ico">' + gaIcon(ico) + "</span>" +
      "<strong>" + esc(titulo) + "</strong><small>" + esc(detalle) + "</small></button>";
  }

  function tableroAtemporalHTML(r) {
    var items = (r.carta || []).flatMap(function(sec){return sec.items || [];});
    var foto = items.find(function(it){return it.foto && /manzana.*ginger/i.test(it.n);}) || items.find(function(it){return it.foto && /ginger|latte/i.test(it.n);});
    var abierto = r.abierto !== false, agotados = items.filter(function(it){return it.agotado;}).length;
    return '<section class="at-home" style="grid-column:1/-1"><div class="at-home-hero"><div class="at-home-copy"><p>ATEMPORAL COFFEE · MI NEGOCIO</p><h1>Bienvenido a tu espacio</h1><p>Gestiona tu carta, tus pedidos y lo que tus clientes ven en Servicios Ghost.</p><button type="button" class="at-home-cta" data-tab-ir="especial">Personalizar especial de la semana</button></div>' +
      (foto ? '<img class="at-home-image" src="' + esc(foto.foto) + '" alt="' + esc(foto.n) + '">' : '') + '</div>' +
      '<div class="at-home-kpis"><div class="at-home-kpi"><small>Productos en carta</small><strong>' + items.length + '</strong></div><div class="at-home-kpi"><small>Productos agotados</small><strong>' + agotados + '</strong></div><div class="at-home-kpi"><small>Estado del negocio</small><strong>' + (abierto ? 'Abierto' : 'Cerrado') + '</strong></div></div>' +
      '<div class="tablero__estado' + (abierto ? ' tablero__estado--on' : '') + '"><div><strong>' + (abierto ? 'Recibiendo pedidos' : 'Cerrado temporalmente') + '</strong><small>' + esc(horarioHoyTexto(r)) + '</small></div><button type="button" class="' + (abierto ? 'btn-danger' : 'btn-primary') + '" data-ali-abrir="' + esc(r.id) + '">' + (abierto ? 'Cerrar ahora' : 'Abrir ahora') + '</button></div>' +
      '<h2>Pedidos y clientes</h2><div class="at-home-tools">' +
      tile("cart","Pedidos","Gestiona tus pedidos en tiempo real","data-tab-ir","pedidos") + tileWa(r) + tile("share","Compartir mi carta","Enlace y código QR","data-ali-compartir",r.id) + tile("chart","Mis ventas","Consulta pedidos y ventas","data-ali-ventas",r.id) +
      '</div><h2>Tu carta y promociones</h2><div class="at-home-tools">' +
      tile("bolt","Disponibilidad rápida","Precios y productos agotados","data-ali-disp",r.id,agotados>0) + tarjetaEstado(r) + tile("megaphone","Mi promoción","Destaca una oferta","data-ali-promo",r.id) + tile("cloche","Menú del día","Desayunos y almuerzos","data-tab-ir","almuerzos") + tile("edit","Editar mi carta","Fotos, precios y horarios","data-editar",r.id) + tile("star","Especial de la semana","Personaliza tu espacio en portada","data-tab-ir","especial") +
      '</div><div class="inline-actions"><a class="btn-copy" href="' + esc(urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener">Ver mi carta</a><button type="button" class="btn-copy" data-editar="' + esc(r.id) + '">Editar perfil y portada</button></div></section>';
  }

  function tableroAliadoHTML(r) {
    var abierto = r.abierto !== false;
    var agotados = 0;
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (it.agotado) agotados++; }); });
    var platos = contarPlatos(r);
    var hoyMenu = [menuHoy(r, "desayuno") ? "Desayuno" : "", almuerzoHoy(r) ? "Almuerzo" : ""].filter(Boolean).join(" y ");
    var logo = r.logo
      ? LogoGhost.recuadro(r, "negocio-head__logo", { mosaico: true })
      : '<div class="negocio-head__logo negocio-head__logo--vacio" style="background:' + esc(r.color || "#3b82f6") + '">' + esc(iniciales(r.nombre)) + "</div>";
    var sinFoto = platosSinFoto(r).length, conHorario = tieneHorario(r);
    return '<section class="tablero" style="grid-column:1/-1">' +
        // 1) Quién es el negocio y las acciones principales.
        '<header class="negocio-head">' + logo +
          '<div class="negocio-head__info">' +
            '<h3 class="negocio-head__nombre">' + esc(r.nombre) +
              (r.visible === false ? ' <span class="estado-badge estado-badge--preparando">Sin publicar</span>' : "") + "</h3>" +
            '<p class="muted negocio-head__meta">' + esc(r.cat) + " · " + platos + (platos === 1 ? " producto" : " productos") +
              (agotados ? ' · <span class="falta-precio">' + agotados + " agotado(s)</span>" : "") + "</p>" +
          "</div>" +
          '<div class="negocio-head__acc">' +
            '<button type="button" class="btn-primary" data-editar="' + esc(r.id) + '">Editar mi carta</button>' +
            '<a class="btn-copy" href="' + esc(urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener">Ver</a>' +
          "</div>" +
        "</header>" +
        // 2) ¿Está recibiendo pedidos ahora?
        '<div class="tablero__estado' + (abierto ? " tablero__estado--on" : "") + '">' +
          "<div><strong>" + (abierto ? "Recibiendo pedidos" : "Cerrado temporalmente") + "</strong>" +
            "<small>" + esc(horarioHoyTexto(r)) + (r.visible === false ? " · Aún no publicado en la tienda" : "") + "</small></div>" +
          '<button type="button" class="' + (abierto ? "btn-danger" : "btn-primary") + '" data-ali-abrir="' + esc(r.id) + '">' +
            (abierto ? "Cerrar ahora" : "Abrir ahora") + "</button>" +
        "</div>" +
        // 3) Lo que falta para vender; desaparece cuando está completo.
        bienvenidaAliadoHTML(r) +
        // 4) Herramientas: primero lo de todos los días.
        '<div class="tablero__grupo">' +
          '<h4 class="tablero__rotulo">Todos los días</h4>' +
          '<div class="tablero__grid">' +
            tile("bolt", "Agotados y precios", agotados ? agotados + " agotado(s) ahora" : "Apaga lo que se acabó y cambia precios", "data-ali-disp", r.id, agotados > 0) +
            tile("calendar", "Mi horario", conHorario ? horarioHoyTexto(r) : "Te falta ponerlo. Toca aquí", "data-ali-horario", r.id, !conHorario && "falta") +
            tile("cart", "Pedidos", "Mira y avanza los pedidos que llegan", "data-tab-ir", "pedidos") +
            tile("image", "Fotos de productos", sinFoto ? (sinFoto === 1 ? "Falta la foto de 1 producto" : "Faltan fotos de " + sinFoto + " productos") : "Todos tienen foto", "data-ali-fotos", r.id, sinFoto > 0) +
          "</div>" +
        "</div>" +
        '<div class="tablero__grupo">' +
          '<h4 class="tablero__rotulo">Para vender más</h4>' +
          '<div class="tablero__grid">' +
            tileWa(r) +
            tile("share", "Compartir mi carta", "Enlace y código QR para redes y mesas", "data-ali-compartir", r.id) +
            tile("chart", "Mis ventas", "Pedidos, ventas y lo que más se vende", "data-ali-ventas", r.id) +
            tarjetaEstado(r) +
            tile("megaphone", "Mi promoción", promoVigente(r) ? "“" + r.promo.texto + "”" + (r.promo.hasta ? " · hasta " + fechaBonita(r.promo.hasta) : "") : "Destaca una oferta en tu tarjeta", "data-ali-promo", r.id, promoVigente(r)) +
            tile("cloche", "Menú del día", hoyMenu ? hoyMenu + ": publicado hoy" : "Publica tu desayuno o almuerzo de hoy", "data-tab-ir", "almuerzos", !!hoyMenu) +
          "</div>" +
        "</div>" +
        '<div class="tablero__grupo">' +
          '<h4 class="tablero__rotulo">Tu negocio</h4>' +
          '<div class="tablero__grid">' +
            tile("store", "Foto de portada", r.logo ? "Cámbiala o acomódala" : "Aún no tienes: súbela aquí", "data-editar", r.id, !r.logo) +
            tile("box", "Empaques", "Empaques que elige el cliente y su costo", "data-tab-ir", "empaques") +
          "</div>" +
        "</div>" +
      "</section>";
  }


  /* ---- Abrir / cerrar ya ---- */
  async function alternarAbierto(id, boton) {
    var r = restPorId(id);
    if (!r) return;
    var copia = JSON.parse(JSON.stringify(r));
    copia.abierto = !(r.abierto !== false);
    if (!copia.abierto && !confirm("¿Cerrar " + r.nombre + " ahora? Los clientes verán “Cerrado” y no podrán pedir hasta que lo vuelvas a abrir.")) return;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>';
    try {
      await window.Store.guardar(copia, { soloActualizar: esAliado() });
      reemplazarEnMemoria(copia);
      toast(copia.abierto ? r.nombre + " ya recibe pedidos" : r.nombre + " quedó cerrado");
      pintarLista();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      pintarLista();
    }
  }

  /* ---- Disponibilidad rápida: agotados y precios, se guarda solo ---- */
  function abrirDisponibilidad(id) {
    var r = restPorId(id);
    if (!r) return;
    dispCopia = JSON.parse(JSON.stringify(r));
    var html =
      '<p class="muted" style="margin-top:0">Apaga lo que se te acabó y ajusta precios aquí mismo. <strong>Todo se guarda solo</strong> y se ve en la tienda al instante.</p>' +
      '<div class="disp-barra">' +
        '<input class="field__input" id="dispBuscar" type="search" placeholder="Buscar producto…" autocomplete="off" />' +
        '<span class="disp-estado" id="dispEstado" role="status" aria-live="polite"></span>' +
      "</div>";
    (dispCopia.carta || []).forEach(function (s, si) {
      html += '<div class="disp-sec" data-disp-sec><h4>' + esc(s.sec) + "</h4>";
      (s.items || []).forEach(function (it, pi) {
        var k = si + "-" + pi;
        html +=
          '<div class="disp-fila' + (it.agotado ? " disp-fila--agotado" : "") + '" data-disp-fila data-n="' + esc(String(it.n || "").toLowerCase()) + '">' +
            '<label class="disp-toggle" title="Disponible / agotado"><input type="checkbox" data-disp-ag="' + k + '"' + (it.agotado ? "" : " checked") +
              ' aria-label="' + esc(it.n) + ' disponible" /><span class="disp-switch"></span></label>' +
            '<span class="disp-nombre">' + esc(it.n) +
              (Array.isArray(it.opciones) && it.opciones.length ? ' <small class="muted">· con opciones</small>' : "") +
              '<small class="disp-tag">' + (it.agotado ? "Agotado" : "Disponible") + "</small></span>" +
            '<span class="disp-precio"><span>$</span><input class="field__input" type="number" min="0" step="100" inputmode="numeric" data-disp-p="' + k + '" value="' +
              esc(it.p || "") + '" aria-label="Precio de ' + esc(it.n) + '" /></span>' +
          opcionesRapidas(it, k) +
          "</div>";
      });
      html += "</div>";
    });
    if (!(dispCopia.carta || []).length) html += '<p class="muted">Aún no tienes productos. Agrégalos en “Editar mi carta”.</p>';
    abrirAli("Productos y precios · " + r.nombre, html);
  }
  function opcionesRapidas(it, clave) {
    var grupos = it.opciones || [];
    if (!grupos.length) return "";
    return '<details class="disp-opciones"><summary>Precios de opciones</summary>' + grupos.map(function (g, i) {
      return '<fieldset><legend>' + esc(g.nombre) + '</legend>' + (g.opciones || []).map(function (o, j) {
        return '<label>' + esc(o.n) + '<span>Adicional $ <input type="number" min="0" step="1" inputmode="numeric" data-disp-extra="' + clave +
          '" data-grupo="' + i + '" data-opcion="' + j + '" value="' + (Number(o.precio) || 0) + '"></span></label>';
      }).join("") + '</fieldset>';
    }).join("") + '</details>';
  }
  function itemDisp(k) {
    var p = k.split("-");
    var s = dispCopia && dispCopia.carta[Number(p[0])];
    return s && s.items[Number(p[1])];
  }
  function programarGuardadoDisp() {
    var est = $("#dispEstado");
    if (est) { est.textContent = "Guardando…"; est.className = "disp-estado"; }
    if (dispTimer) clearTimeout(dispTimer);
    dispTimer = setTimeout(function () { dispTimer = null; guardarDisp(); }, 700);
  }
  async function guardarDisp() {
    if (!dispCopia) return;
    var copia = JSON.parse(JSON.stringify(dispCopia));
    var est = $("#dispEstado");
    dispGuardando = (async function () {
      try {
        await window.Store.guardar(copia, { soloActualizar: esAliado() });
        if (dispCopia && dispCopia.id === copia.id) dispCopia._base = copia._base;
        reemplazarEnMemoria(copia);
        if (est) { est.textContent = "✓ Guardado"; est.className = "disp-estado disp-estado--ok"; }
      } catch (ex) {
        if (est) { est.textContent = mensajeErrorGuardar(ex); est.className = "disp-estado disp-estado--error"; }
      } finally { dispGuardando = null; }
    })();
    return dispGuardando;
  }

  /* ---- Promoción propia ---- */
  function abrirPromo(id) {
    var r = restPorId(id);
    if (!r) return;
    var p = r.promo || {};
    var faltaSql = window.Store.columnasFaltantes().indexOf("promo") !== -1;
    abrirAli("Mi promoción · " + r.nombre,
      (faltaSql ? '<p class="aviso-sql aviso-sql--inline">Las promociones se activan cuando el equipo de Servicios Ghost termine de configurar el sistema.</p>' : "") +
      '<p class="muted" style="margin-top:0">Sale como una etiqueta dorada en tu tarjeta y arriba de tu carta. Que sea corta y clara.</p>' +
      '<div class="promo-ideas">' + ["2x1 en granizados", "10% en tu primer pedido", "Postre gratis desde $40.000", "Combo del día $15.000"].map(function (t) {
        return '<button type="button" class="chip chip--sm" data-promo-idea="' + esc(t) + '">' + esc(t) + "</button>";
      }).join("") + "</div>" +
      '<div class="field"><label class="field__label" for="promoTexto">Texto de la promoción <span class="muted">(máx. 40 letras)</span></label>' +
        '<input class="field__input" id="promoTexto" maxlength="40" value="' + esc(p.texto || "") + '" placeholder="Ej: 2x1 en granizados" /></div>' +
      '<div class="field"><label class="field__label" for="promoHasta">Válida hasta <span class="muted">(opcional; se quita sola)</span></label>' +
        '<input class="field__input" id="promoHasta" type="date" min="' + esc(hoyISO()) + '" value="' + esc(p.hasta || "") + '" /></div>' +
      '<div class="promo-vista" id="promoVista"></div>' +
      '<div class="actions">' +
        '<button type="button" class="btn-primary" data-promo-guardar="' + esc(id) + '">Guardar promoción</button>' +
        (p.texto ? '<button type="button" class="btn-danger" data-promo-quitar="' + esc(id) + '">Quitar promoción</button>' : "") +
      "</div>");
    pintarVistaPromo();
  }
  function pintarVistaPromo() {
    var v = $("#promoVista"), t = (($("#promoTexto") || {}).value || "").trim();
    if (v) v.innerHTML = t ? 'Así se verá: <span class="promo-badge">' + esc(t) + "</span>" : "";
  }
  async function guardarPromo(id, quitar, boton) {
    var r = restPorId(id);
    if (!r) return;
    var texto = quitar ? "" : (($("#promoTexto") || {}).value || "").trim();
    if (!quitar && !texto) { toast("Escribe el texto de la promoción", true); return; }
    var copia = JSON.parse(JSON.stringify(r));
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      copia.promo = await window.Store.actualizarPromoParcial(id, {texto:texto, hasta:($("#promoHasta") || {}).value || ""});
      reemplazarEnMemoria(copia);
      toast(texto ? "Promoción publicada" : "Promoción quitada");
      cerrarAli();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      boton.textContent = quitar ? "Quitar promoción" : "Guardar promoción";
    }
  }

  var fotoEstadoTemporal;
  function liberarFotoEstado() {
    if (fotoEstadoTemporal) URL.revokeObjectURL(fotoEstadoTemporal);
    fotoEstadoTemporal = null;
  }

  function tiempoEstado(estado) {
    var minutos = Math.max(1, Math.ceil((Date.parse(estado.hasta) - Date.now()) / 60000));
    var horas = Math.floor(minutos / 60);
    return horas ? "Quedan " + horas + " h " + minutos % 60 + " min" : "Quedan " + minutos + " min";
  }

  function tarjetaEstado(local) {
    var estados = window.Store.estadosActivos(local.promo);
    return tile("play", "Mi estado", estados.length ? estados.length + (estados.length === 1 ? " publicado ahora" : " publicados ahora") : "Comparte una foto o video por 24 horas",
      "data-ali-estado", local.id, estados.length > 0);
  }

  function esVideoArchivoEstado(archivo) {
    return !!archivo && /^video\/(mp4|webm)$/.test(archivo.type) && /\.(mp4|webm)$/i.test(archivo.name);
  }

  function abrirEstado(id) {
    var local=restPorId(id);
    if(!local || (esAliado()&&perfil.restaurante_id!==id))return;
    liberarFotoEstado();
    if(!window.GhostHistoriasAdmin){toast("No se pudo cargar el editor de estados. Recarga la página.",true);return;}
    abrirAli("Estados e historias · "+local.nombre,'<div id="ghStoryEditor"></div>');
    window.GhostHistoriasAdmin.mount($("#ghStoryEditor"),{
      local:local, toast:toast,
      upload:function(file){return esVideoArchivoEstado(file)?window.Store.subirFoto(file,esAliado()?"aliados/"+id+"/estados":"estados"):subirFotoComprimida(file,"estados",1440);},
      save:async function(transform){local.promo=await window.Store.actualizarPromoParcial(id,function(promo){return {estados:transform((Array.isArray(promo?.estados)?promo.estados:promo?.estado?[promo.estado]:[]).filter(x=>Date.parse(x.hasta)>Date.now()))};});return local.promo;},
      close:cerrarAli,
      draftKey:"ghost-historias:"+id+":"+String(perfil?.id||$("#adminUser").textContent||"")
    });
  }
  async function guardarEstado(boton, quitar) {
    // Compatibilidad con controles antiguos; el nuevo editor gestiona la publicación.
    if(quitar){var id=boton.dataset.estadoQuitar,local=restPorId(id);if(!local||(esAliado()&&perfil.restaurante_id!==id))return;
      try{local.promo=await window.Store.actualizarPromoParcial(id,p=>({estados:(p?.estados|| (p?.estado?[p.estado]:[])).filter(x=>x.id!==boton.dataset.estadoId)}));abrirEstado(id);}catch(e){toast(mensajeErrorGuardar(e),true);}}
  }

  /* ---- Horario del negocio: hoja propia, sin entrar a la carta ---- */
  function tieneHorario(r) {
    return !!r.horario && Object.keys(r.horario).some(function (k) { return r.horario[k]; });
  }
  function abrirHorario(id) {
    var r = restPorId(id);
    if (!r) return;
    abrirAli("Mi horario · " + r.nombre,
      '<p class="muted hoja-nota">La tienda abre y cierra sola con este horario. Hora de Colombia.</p>' +
      '<fieldset class="hor-todos"><legend>¿Abres a la misma hora todos los días?</legend>' +
        '<label>Abre <input class="field__input" type="time" id="horTodosAbre" /></label>' +
        '<label>Cierra <input class="field__input" type="time" id="horTodosCierra" /></label>' +
        '<button type="button" class="btn-copy" data-hor-todos>Poner en los 7 días</button>' +
      "</fieldset>" +
      '<p class="hoja-rotulo">O cambia solo los días que necesites</p>' +
      '<div class="hor">' + filasHorarioHTML(r.horario || {}) + "</div>" +
      '<p class="muted hoja-nota">Si cierras después de medianoche, pon la hora normal: de 6:00 p. m. a 2:00 a. m.</p>' +
      '<div class="actions"><button type="button" class="btn-primary" data-hor-guardar="' + esc(id) + '">Guardar horario</button></div>');
  }
  function ponerTodosLosDias() {
    var abre = $("#horTodosAbre").value, cierra = $("#horTodosCierra").value;
    if (!abre || !cierra) { toast("Pon la hora en que abres y la hora en que cierras", true); return; }
    DIAS_H.forEach(function (d) {
      var fila = elAliBody.querySelector('[data-hor="' + d[0] + '"]');
      fila.querySelector("[data-hor-abre-dia]").checked = true;
      [["[data-hor-abre]", abre], ["[data-hor-cierra]", cierra]].forEach(function (x) {
        var campo = fila.querySelector(x[0]);
        campo.disabled = false; campo.value = x[1];
      });
    });
    toast("Listo en los 7 días. Revisa y pulsa Guardar horario");
  }
  async function guardarHorario(id, boton) {
    var r = restPorId(id), horario = leerHorario(elAliBody);
    if (!r) return;
    if (!horario) { toast("Marca al menos un día y pon sus horas", true); return; }
    var malo = DIAS_H.find(function (d) {
      var fila = elAliBody.querySelector('[data-hor="' + d[0] + '"]'), x = horario[d[0]];
      return fila.querySelector("[data-hor-abre-dia]").checked && (!x || x.abre === x.cierra);
    });
    if (malo) { toast("Revisa las horas del " + malo[1].toLowerCase(), true); return; }
    var copia = JSON.parse(JSON.stringify(r));
    copia.horario = horario;
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      await window.Store.guardar(copia, { soloActualizar: esAliado() });
      reemplazarEnMemoria(copia);
      toast("Horario guardado. Ya se ve en la tienda");
      cerrarAli();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      boton.textContent = "Guardar horario";
    }
  }

  /* ---- Productos sin foto: se sube y queda guardada ---- */
  function platosSinFoto(r) {
    return (r.carta || []).flatMap(function (s) {
      return (s.items || []).filter(function (it) { return !it.foto && !it.oculto; }).map(function (it) { return { sec: s.sec, it: it }; });
    });
  }
  function abrirSinFoto(id) {
    var r = restPorId(id);
    if (!r) return;
    var lista = platosSinFoto(r);
    abrirAli("Fotos de tus productos · " + r.nombre,
      '<p class="muted hoja-nota">' + (lista.length
        ? "Estos productos no tienen foto. Toca Subir foto y elígela: queda guardada y se ve en la tienda."
        : "Todos tus productos tienen foto. Para cambiar una, entra a Editar mi carta.") + "</p>" +
      '<div class="sin-foto">' + lista.map(function (x) {
        return '<div class="sin-foto__fila" data-sin-foto="' + esc(x.it.id) + '">' +
          '<span class="sin-foto__nombre"><strong>' + esc(x.it.n) + "</strong><small>" + esc(x.sec) + "</small></span>" +
          '<label class="btn-copy"><span>Subir foto</span><input type="file" accept="image/*" data-foto-rapida="' + esc(x.it.id) + '" data-rest="' + esc(id) +
          '" aria-label="Subir foto de ' + esc(x.it.n) + '" /></label></div>';
      }).join("") + "</div>");
  }
  // Una foto a la vez: dos guardados juntos chocarían entre sí.
  var colaFotos = Promise.resolve();
  function subirFotoRapida(entrada) {
    var platoId = entrada.dataset.fotoRapida, restId = entrada.dataset.rest, archivo = entrada.files[0];
    var fila = entrada.closest("[data-sin-foto]"), texto = fila.querySelector("label span");
    entrada.disabled = true;
    texto.textContent = "Subiendo…";
    colaFotos = colaFotos.then(async function () {
      try {
        var url = await subirFotoComprimida(archivo, "platos", 800);
        var copia = JSON.parse(JSON.stringify(restPorId(restId)));
        var plato = copia.carta.flatMap(function (s) { return s.items || []; }).find(function (it) { return it.id === platoId; });
        if (!plato) throw new Error("Ese producto ya no está en tu carta.");
        plato.foto = url;
        await window.Store.guardar(copia, { soloActualizar: esAliado() });
        reemplazarEnMemoria(copia);
        fila.classList.add("sin-foto__fila--ok");
        fila.querySelector("label").outerHTML = '<img src="' + esc(url) + '" alt="Foto de ' + esc(plato.n) + '" />';
        toast("Foto de " + plato.n + " guardada");
      } catch (ex) {
        toast("No se pudo guardar la foto: " + mensajeErrorGuardar(ex), true);
        entrada.disabled = false;
        entrada.value = "";
        texto.textContent = "Subir foto";
      }
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ali-horario],[data-ali-fotos],[data-hor-todos],[data-hor-guardar]");
    if (!b) return;
    if (b.dataset.aliHorario) abrirHorario(b.dataset.aliHorario);
    else if (b.dataset.aliFotos) abrirSinFoto(b.dataset.aliFotos);
    else if (b.dataset.horGuardar) guardarHorario(b.dataset.horGuardar, b);
    else ponerTodosLosDias();
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t.closest || !t.closest("#aliBody")) return;
    if (t.matches("[data-hor-abre-dia]"))
      t.closest("[data-hor]").querySelectorAll("[type=time]").forEach(function (x) { x.disabled = !t.checked; });
    else if (t.matches("[data-foto-rapida]") && t.files[0]) subirFotoRapida(t);
  });

  /* ---- Mis ventas ---- */
  function abrirVentasAliado(id) {
    var r = restPorId(id);
    if (!r) return;
    abrirAli("Mis ventas · " + r.nombre,
      '<div class="inline-actions" style="margin-bottom:12px"><select class="field__select" id="aliRango" aria-label="Periodo">' +
        '<option value="hoy">Hoy</option><option value="7">Últimos 7 días</option><option value="30" selected>Últimos 30 días</option><option value="mes">Este mes</option><option value="todo">Todo</option>' +
      "</select></div>" +
      '<div id="aliVentas"><p class="muted">Calculando…</p></div>');
    cargarVentasAliado();
  }
  async function cargarVentasAliado() {
    var cont = $("#aliVentas");
    if (!cont) return;
    var rango = ($("#aliRango") || {}).value || "30";
    cont.innerHTML = '<p class="muted">Calculando…</p>';
    try {
      var d = await window.Store.misVentas(desdeRango(rango));
      if (!$("#aliVentas")) return;
      if (!d.pedidos && !d.cancelados) {
        cont.innerHTML = '<p class="muted">Todavía no hay pedidos en este periodo. ¡Comparte tu carta para recibir los primeros! </p>';
        return;
      }
      var kpis = [
        ["Ventas entregadas", money(Number(d.ventas) || 0)],
        ["Pedidos entregados", (d.entregados || 0) + " de " + (d.pedidos || 0)],
        ["En curso", String(d.en_curso || 0)],
        ["Productos vendidos", String(d.unidades || 0)],
      ];
      var dias = Object.keys(d.por_dia || {}).sort();
      cont.innerHTML =
        '<div class="kpis">' + kpis.map(function (k) {
          return '<div class="kpi"><span class="kpi__etq">' + esc(k[0]) + '</span><strong class="kpi__val">' + esc(k[1]) + "</strong></div>";
        }).join("") + "</div>" +
        (dias.length > 1 ? '<div class="ventas-card"><h3>Ventas por día</h3>' +
          barrasHTML(dias.map(function (x) { return [x.slice(8, 10) + "/" + x.slice(5, 7), Number(d.por_dia[x]) || 0]; }), money) + "</div>" : "") +
        ((d.top || []).length ? '<div class="ventas-card"><h3>Lo que más te piden</h3><ol class="top-platos">' +
          d.top.map(function (t) { return "<li><span>" + esc(t.plato) + "</span><strong>" + esc(t.unidades) + "</strong></li>"; }).join("") +
          "</ol></div>" : "") +
        '<p class="muted" style="font-size:.8rem">Las ventas cuentan solo pedidos entregados. Por privacidad, aquí no se muestran datos de los clientes.</p>';
    } catch (ex) {
      cont.innerHTML = ex && ex.code === "SIN_SQL"
        ? '<p class="aviso-sql aviso-sql--inline">Las estadísticas se activan cuando el equipo de Servicios Ghost termine de configurar el sistema.</p>'
        : '<p class="muted">No se pudieron cargar las ventas: ' + esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  /* ---- Compartir mi carta (enlace + QR) ---- */
  function abrirCompartir(id) {
    var r = restPorId(id);
    if (!r) return;
    var url = enlaceTienda(id);
    var qr = "https://api.qrserver.com/v1/create-qr-code/?size=480x480&margin=16&data=" + encodeURIComponent(url);
    var wa = "https://wa.me/?text=" + encodeURIComponent("Mira la carta de " + r.nombre + " y pide a domicilio 🛵👻 " + url);
    abrirAli("Compartir · " + r.nombre,
      (r.visible === false ? '<p class="aviso-sql aviso-sql--inline">Tu negocio aún no está publicado: el enlace y el QR funcionarán cuando lo publiques.</p>' : "") +
      '<div class="compartir">' +
        '<figure class="compartir__qr"><img src="' + esc(qr) + '" alt="Código QR de la carta de ' + esc(r.nombre) + '" width="220" height="220" />' +
          "<figcaption>Escanea y pide a domicilio</figcaption></figure>" +
        '<div class="compartir__acc">' +
          '<p class="muted" style="margin-top:0">Imprime el QR y ponlo en tus mesas, el mostrador o tus bolsas. Comparte el enlace en tus estados de WhatsApp, Instagram y Facebook.</p>' +
          '<input class="field__input" readonly value="' + esc(url) + '" id="aliUrl" aria-label="Enlace de tu carta" />' +
          '<div class="inline-actions">' +
            '<button type="button" class="btn-primary btn-sm" data-ali-copiar>Copiar enlace</button>' +
            '<a class="btn-copy btn-sm" href="' + esc(wa) + '" target="_blank" rel="noopener">Enviar por WhatsApp</a>' +
            '<a class="btn-copy btn-sm" href="' + esc(qr.replace("480x480", "1000x1000")) + '" target="_blank" rel="noopener">QR para imprimir</a>' +
          "</div>" +
        "</div>" +
      "</div>");
  }
  function copiarEnlaceAli() {
    var inp = $("#aliUrl");
    if (!inp) return;
    function ok() { toast("Enlace copiado ✓ Pégalo donde quieras"); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(inp.value).then(ok, function () { inp.select(); document.execCommand("copy"); ok(); });
    } else { inp.select(); document.execCommand("copy"); ok(); }
  }

  /* ---- Eventos de las herramientas ---- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("[data-ali-close]")) { cerrarAli(); return; }
    var x;
    if ((x = t.closest("[data-ali-abrir]"))) { alternarAbierto(x.getAttribute("data-ali-abrir"), x); return; }
    if ((x = t.closest("[data-ali-disp]"))) { abrirDisponibilidad(x.getAttribute("data-ali-disp")); return; }
    if ((x = t.closest("[data-ali-estado]"))) { abrirEstado(x.getAttribute("data-ali-estado")); return; }
    if ((x = t.closest("[data-estado-publicar],[data-estado-quitar]"))) { guardarEstado(x, x.hasAttribute("data-estado-quitar")); return; }
    if ((x = t.closest("[data-ali-promo]"))) { abrirPromo(x.getAttribute("data-ali-promo")); return; }
    if ((x = t.closest("[data-ali-ventas]"))) { abrirVentasAliado(x.getAttribute("data-ali-ventas")); return; }
    if ((x = t.closest("[data-ali-compartir]"))) { abrirCompartir(x.getAttribute("data-ali-compartir")); return; }
    if (t.closest("[data-ali-copiar]")) { copiarEnlaceAli(); return; }
    if ((x = t.closest("[data-tab-ir]"))) { cambiarTab(x.getAttribute("data-tab-ir")); window.scrollTo(0, 0); return; }
    if ((x = t.closest("[data-promo-idea]"))) { $("#promoTexto").value = x.getAttribute("data-promo-idea"); pintarVistaPromo(); return; }
    if ((x = t.closest("[data-promo-guardar]"))) { guardarPromo(x.getAttribute("data-promo-guardar"), false, x); return; }
    if ((x = t.closest("[data-promo-quitar]"))) { guardarPromo(x.getAttribute("data-promo-quitar"), true, x); return; }
  });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var k = t.getAttribute("data-disp-ag");
    if (k) {
      var it = itemDisp(k);
      if (!it) return;
      it.agotado = !t.checked;
      var fila = t.closest("[data-disp-fila]");
      fila.classList.toggle("disp-fila--agotado", it.agotado);
      fila.querySelector(".disp-tag").textContent = it.agotado ? "Agotado" : "Disponible";
      programarGuardadoDisp();
      return;
    }
    if (t.hasAttribute("data-disp-extra")) {
      var producto = itemDisp(t.dataset.dispExtra);
      var opcion = producto.opciones[t.dataset.grupo].opciones[t.dataset.opcion];
      if (!t.value || !t.validity.valid) { t.value = Number(opcion.precio) || 0; return; }
      opcion.precio = Number(t.value);
      programarGuardadoDisp();
      return;
    }
    k = t.getAttribute("data-disp-p");
    if (k) {
      var it2 = itemDisp(k);
      if (!it2) return;
      var v = Math.max(0, Math.round(Number(t.value) || 0));
      if (v === (Number(it2.p) || 0)) return;
      it2.p = v;
      programarGuardadoDisp();
      return;
    }
    if (t.id === "aliRango") cargarVentasAliado();
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "promoTexto") { pintarVistaPromo(); return; }
    if (t.id === "dispBuscar") {
      var q = t.value.trim().toLowerCase();
      elAliBody.querySelectorAll("[data-disp-sec]").forEach(function (sec) {
        var alguna = false;
        sec.querySelectorAll("[data-disp-fila]").forEach(function (f) {
          var ver = !q || f.getAttribute("data-n").indexOf(q) !== -1;
          f.hidden = !ver;
          if (ver) alguna = true;
        });
        sec.hidden = !alguna;
      });
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && elAli && !elAli.hidden) cerrarAli();
  });

  /* ------------------- Delegación de eventos ---------------------- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t.closest) return;

    // Cerrar editor
    if (t.closest("[data-editor-close]")) { cerrarEditor(); return; }

    // Nuevo restaurante
    if (t.closest("#btnNuevo")) { abrirEditor(nuevoRestaurante()); return; }

    // Pegar carta automática / copiar prompt
    var imp = t.closest("[data-import]");
    if (imp) { importarCarta(imp.getAttribute("data-import")); return; }
    if (t.closest("[data-copiar-prompt]")) { copiarPrompt(); return; }

    // Menú del día (desayunos y almuerzos)
    if (t.closest("[data-alm-close]")) { cerrarPublicarAlmuerzo(); return; }
    var pub = t.closest("[data-alm-publicar]");
    if (pub) { abrirPublicarAlmuerzo(pub.getAttribute("data-alm-publicar")); return; }
    var rep = t.closest("[data-alm-repetir]");
    if (rep) { repetirMenu(rep.getAttribute("data-alm-repetir"), rep); return; }
    var qui = t.closest("[data-alm-quitar]");
    if (qui) { quitarAlmuerzo(qui.getAttribute("data-alm-quitar")); return; }
    if (t.closest("#btnPublicarAlm")) { publicarAlmuerzo(); return; }
    if (t.closest("#btnLeerWhatsapp")) { llenarDesdeWhatsapp(); return; }
    var tm = t.closest("[data-tipo-menu]");
    if (tm) { cambiarTipoMenu(tm.getAttribute("data-tipo-menu")); return; }
    if (t.closest("[data-pub-foto-quitar]")) { $("#pubFoto").value = ""; $("#pubFotoBox").innerHTML = pubFotoHTML(""); return; }
    if (t.closest("#btnNuevoLugarAlm")) {
      var nl = nuevoRestaurante();
      nl.cat = "Almuerzos corrientes";
      nl.almuerzo = { activo: false, titulo: "Almuerzo del día", desc: "", precio: 0, grupos: [] };
      abrirEditor(nl);
      return;
    }

    // Pestañas
    var tab = t.closest("[data-tab]");
    if (tab) { cambiarTab(tab.dataset.tab); window.scrollTo(0, 0); return; }

    // Pedidos: refrescar
    if (t.closest("#btnRefrescarPedidos")) { recargarPedidos(); return; }

    // Visitas: refrescar
    if (t.closest("#btnRefrescarVisitas")) { cargarVisitas(); return; }

    // Pedidos: avanzar estado
    var av = t.closest("[data-avanzar]");
    if (av) { avanzarPedido(av.getAttribute("data-avanzar"), av.getAttribute("data-estado")); return; }

    // Pedidos: cancelar
    var ca = t.closest("[data-cancelar]");
    if (ca) { cancelarPedido(ca.getAttribute("data-cancelar")); return; }

    // Editar / borrar en la lista
    var ed = t.closest("[data-editar]");
    if (ed) {
      var id = ed.getAttribute("data-editar");
      var r = restaurantes.filter(function (x) { return x.id === id; })[0];
      if (r) abrirEditor(r);
      if (r && ed.hasAttribute("data-ir-horario")) {
        var horario = elEditorBody.querySelector("[data-hor]")?.closest("details");
        if (horario) {
          horario.open = true;
          horario.scrollIntoView({block:"start"});
        }
      }
      // "WhatsApp de pedidos": abre el editor justo en ese campo.
      if (r && ed.hasAttribute("data-ir-wa")) setTimeout(function () {
        var w = document.getElementById("campoWhatsapp");
        if (w) { w.scrollIntoView({ block: "center" }); w.focus({ preventScroll: true }); }
      }, 80);
      return;
    }
    var sinc = t.closest("[data-sincronizar]");
    if (sinc) { sincronizarCarta(sinc.getAttribute("data-sincronizar"), sinc); return; }
    var bo = t.closest("[data-borrar]");
    if (bo) { borrar(bo.getAttribute("data-borrar")); return; }

    // Horario: copiar el lunes a todos / quitar
    if (t.closest("[data-hor-copiar]")) {
      var on = elEditorBody.querySelector('[data-hor-abre-dia="lun"]');
      var a0 = elEditorBody.querySelector('[data-hor-abre="lun"]').value;
      var c0 = elEditorBody.querySelector('[data-hor-cierra="lun"]').value;
      DIAS_H.forEach(function (d) {
        elEditorBody.querySelector('[data-hor-abre-dia="' + d[0] + '"]').checked = on.checked;
        var a = elEditorBody.querySelector('[data-hor-abre="' + d[0] + '"]');
        var c = elEditorBody.querySelector('[data-hor-cierra="' + d[0] + '"]');
        a.value = a0; c.value = c0; a.disabled = c.disabled = !on.checked;
      });
      toast("Horario del lunes copiado a toda la semana");
      return;
    }
    if (t.closest("[data-hor-limpiar]")) {
      elEditorBody.querySelectorAll("[data-hor-abre-dia]").forEach(function (x) { x.checked = false; });
      elEditorBody.querySelectorAll("[data-hor-abre],[data-hor-cierra]").forEach(function (x) { x.disabled = true; });
      return;
    }

    // Quitar la foto de un plato
    var qf = t.closest("[data-plato-foto-quitar]");
    if (qf) {
      leerEditor();
      var pq = qf.getAttribute("data-plato-foto-quitar").split("-");
      var itq = editando.carta[Number(pq[0])].items[Number(pq[1])];
      if (itq) delete itq.foto;
      pintarEditor();
      return;
    }

    // Ajustes / ventas / avisos
    if (t.closest("#btnAvisos")) { alternarAvisos(); return; }
    if (t.closest("#btnCsv")) { descargarCsv(); return; }
    var aj = t.closest("[data-aj]");
    if (aj) {
      var accion = aj.getAttribute("data-aj");
      if (accion === "guardar-empaques") { guardarEmpaques(aj); return; }
      if (accion === "activar-mantenimiento" || accion === "desactivar-mantenimiento") { guardarMantenimiento(aj,accion === "activar-mantenimiento"); return; }
      if (accion === "guardar-especial-atemporal") { if (!esAliado() || perfil.restaurante_id === "atemporal") guardarEspecialAtemporal(aj); return; }
      if (accion === "restablecer-especial-atemporal") { if (esAliado()) pintarEspecialAliado(); else cargarVitrinaPrincipal(); return; }
      if (perfil?.rol === "admin" && accion === "guardar-vitrina") { guardarVitrina(aj); return; }
      if (perfil?.rol === "admin" && accion === "descartar-vitrina") {
        if (!vitrinaGuardando && vitrinaPublicada) {
          vitrinaBorrador = structuredClone(vitrinaPublicada);
          renderControlesVitrina();
          directorio.pintar();
        }
        return;
      }
      accionAjustes(accion, aj); return;
    }

    // Quitar foto
    if (t.closest("[data-quitar-foto]")) {
      leerEditor(); editando.logo = ""; editando.logoPos = null; pintarEditor(); return;
    }

    // Secciones
    // Cambiar el orden de secciones y productos
    var ord = t.closest("[data-orden]");
    if (ord) {
      leerEditor();
      var po = ord.getAttribute("data-orden").split("|"), dir = po[2], nueva, sel;
      if (po[0] === "sec") {
        nueva = moverEnLista(editando.carta, Number(po[1]), dir);
        sel = '[data-seccion="' + nueva + '"]';
      } else {
        var k = po[1].split("-"), siO = Number(k[0]);
        nueva = moverEnLista(editando.carta[siO].items, Number(k[1]), dir);
        sel = '[data-plato="' + siO + "-" + nueva + '"]';
      }
      if (nueva < 0) return;
      pintarEditor();
      var movido = elEditorBody.querySelector(sel);
      if (movido) {
        movido.scrollIntoView({ block: "center" });
        movido.classList.add("orden-movido");
        setTimeout(function () { movido.classList.remove("orden-movido"); }, 900);
      }
      toast("Orden cambiado ✓ (recuerda Guardar cambios)");
      return;
    }
    var addSec = t.closest("[data-add-seccion]");
    if (addSec) {
      leerEditor();
      var nombreCat = addSec.getAttribute("data-add-seccion") || "";
      editando.carta.push({ sec: nombreCat, items: nombreCat ? [{ n: "", d: "", p: 0, agotado: false }] : [] });
      catActiva = editando.carta.length - 1;
      pintarEditor();
      if (!nombreCat) { var inpC = elEditorBody.querySelector('[data-sec-nombre="' + catActiva + '"]'); if (inpC) inpC.focus(); }
      return;
    }
    var irCat = t.closest("[data-cat-ir]");
    if (irCat) {
      var kCat = Number(irCat.getAttribute("data-cat-ir"));
      var estaba = catActiva;
      mostrarCategoria(kCat === estaba ? -1 : kCat);
      if (kCat !== estaba) {
        var fila = irCat.closest("[data-seccion]");
        if (fila) setTimeout(function () { fila.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 30);
      }
      return;
    }
    var delSec = t.closest("[data-del-seccion]");
    if (delSec) {
      leerEditor();
      var nSec = ((editando.carta[Number(delSec.getAttribute("data-del-seccion"))] || {}).items || []).length;
      if (nSec && !confirm("¿Quitar esta categoría y sus " + nSec + " productos? (Se aplica al pulsar Guardar cambios)")) return;
      editando.carta.splice(Number(delSec.getAttribute("data-del-seccion")), 1);
      catActiva = Math.max(0, Math.min(catActiva, editando.carta.length - 1));
      pintarEditor(); return;
    }
    // Copiar las adiciones de una sección a todas
    var adicTodas = t.closest("[data-adic-todas]");
    if (adicTodas) {
      leerEditor();
      var origen = editando.carta[Number(adicTodas.getAttribute("data-adic-todas"))];
      var lista = origen && origen.adiciones ? origen.adiciones : [];
      if (!lista.length) return;
      if (!confirm("¿Poner estas " + lista.length + " adiciones en todas las secciones? Reemplaza las que tengan las otras secciones.")) return;
      editando.carta.forEach(function (sc) { sc.adiciones = JSON.parse(JSON.stringify(lista)); });
      var yA = elEditorBody.scrollTop;
      pintarEditor();
      elEditorBody.scrollTop = yA;
      toast("Adiciones copiadas a " + editando.carta.length + " secciones ✓ (falta Guardar cambios)");
      return;
    }
    // Opciones del plato y adiciones: agregar / quitar filas
    var po = t.closest("[data-po-plantilla],[data-po-add-o],[data-po-del-o],[data-po-del-g],[data-ad-add],[data-ad-del]");
    if (po) { editarFilasOpciones(po); return; }
    var addPlato = t.closest("[data-add-plato]");
    if (addPlato) {
      leerEditor();
      var si = Number(addPlato.getAttribute("data-add-plato"));
      editando.carta[si].items.push({ n: "", d: "", p: 0, agotado: false });
      pintarEditor(); return;
    }
    var delPlato = t.closest("[data-del-plato]");
    if (delPlato) {
      leerEditor();
      var parts = delPlato.getAttribute("data-del-plato").split("-");
      editando.carta[Number(parts[0])].items.splice(Number(parts[1]), 1);
      pintarEditor(); return;
    }

    // Guardar
    if (t.closest("#btnGuardar")) { guardar(); return; }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && elAlmSheet && !elAlmSheet.hidden) { cerrarPublicarAlmuerzo(); return; }
    if (e.key === "Escape" && !elEditorSheet.hidden) cerrarEditor();
  });

  // Filtro de pedidos por estado
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t) return;
    if (perfil?.rol === "admin" && t.closest("#ajVitrina")) {
      leerControlesVitrina();
      pintarEstadoVitrina();
      directorio.pintarPrevia();
      return;
    }
    if (t.id === "rangoVentas") { cargarVentas(); return; }
    if (t.id === "rangoVisitas") { cargarVisitas(); return; }
    if (t.id === "noContarVisitas") {
      try { localStorage.setItem("ghost-sin-visitas", t.checked ? "1" : "0"); } catch (e) { /* nada */ }
      toast(t.checked ? "Listo: tus visitas desde este navegador no se contarán" : "Tus visitas volverán a contarse");
      return;
    }

    // Horario: activar/desactivar las horas del día
    var dia = t.getAttribute && t.getAttribute("data-hor-abre-dia");
    if (dia) {
      elEditorBody.querySelectorAll('[data-hor-abre="' + dia + '"],[data-hor-cierra="' + dia + '"]')
        .forEach(function (x) { x.disabled = !t.checked; });
      return;
    }

    if (t.id === "pubFotoInput" && t.files && t.files[0]) { subirFotoMenu(t.files[0]); return; }

    // Foto de perfil (logo/foto) y publicar: repintar para ver el resultado al instante
    if ((t.name === "logoAjuste" || t.id === "campoVisible" || t.getAttribute("data-campo") === "color") && editando) {
      var y = elEditorBody.scrollTop;
      leerEditor(); pintarEditor();
      elEditorBody.scrollTop = y;
      return;
    }

    // Foto de un plato
    var key = t.getAttribute && t.getAttribute("data-plato-foto-input");
    if (key && t.files && t.files[0]) subirFotoPlato(key, t.files[0]);
  });

  async function subirFotoPlato(key, file) {
    var txt = elEditorBody.querySelector('[data-plato-foto-txt="' + key + '"]');
    if (txt) txt.innerHTML = '<span class="spinner"></span>Subiendo…';
    try {
      var url = await subirFotoComprimida(file, "platos", 800);
      leerEditor();
      var p = key.split("-");
      var it = editando.carta[Number(p[0])] && editando.carta[Number(p[0])].items[Number(p[1])];
      if (it) it.foto = url;
      pintarEditor();
      toast("Foto del plato lista ✓ (recuerda Guardar cambios)");
    } catch (ex) {
      toast("No se pudo subir la foto: " + (ex && ex.message ? ex.message : "error"), true);
      if (txt) txt.textContent = "Foto del plato";
    }
  }

  async function guardar() {
    leerEditor();
    var r = editando;
    // Fuera filas vacías (opciones sin nombre, grupos sin opciones, adiciones sin nombre).
    (r.carta || []).forEach(function (sc) {
      (sc.items || []).forEach(function (it) {
        if (it.opciones) { it.opciones = limpiarOpciones(it.opciones); if (!it.opciones.length) delete it.opciones; }
      });
      if (sc.adiciones) { sc.adiciones = sc.adiciones.filter(function (a) { return a.n; }); if (!sc.adiciones.length) delete sc.adiciones; }
    });
    if (!r.nombre.trim()) { toast("Ponle un nombre al restaurante", true); return; }
    if (!r.cat.trim()) { toast("Ponle una categoría", true); return; }
    // WhatsApp de pedidos: si escribieron algo, tiene que ser un número válido.
    var waEscrito = String(r.whatsapp || "").replace(/\D/g, "");
    if (waEscrito && !window.Store.normalizarWhatsapp(waEscrito)) {
      avisoWhatsapp("Ese WhatsApp no es válido. Escribe un celular colombiano de 10 dígitos que empiece por 3, por ejemplo 321 428 6626.");
      return;
    }
    if (!r.id) r.id = slug(r.nombre);
    // Si se edita un restaurante de data.js sin "orden", darle uno coherente.
    if (typeof r.orden !== "number") r.orden = restaurantes.length;

    var btn = $("#btnGuardar");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Guardando…';
    try {
      delete r._esNuevo;
      delete r._importTexto;
      delete r._importMsg;
      try {
        await window.Store.guardar(r, { soloActualizar: esAliado() });
      } catch (ex) {
        if (ex.code !== "CAMBIO_AJENO") throw ex;
        if (!confirm(ex.message + "\n\nAceptar: queda lo tuyo y se pierde lo que puso la otra persona.\nCancelar: no se guarda nada y sigues editando.")) {
          btn.disabled = false;
          btn.textContent = "Guardar cambios";
          return;
        }
        await window.Store.guardar(r, { soloActualizar: esAliado(), encima: true });
      }
      var falta = window.Store.columnasFaltantes();
      // Los datos de transferencia no se pudieron guardar porque a la base le falta la columna.
      if (String(r.transferencia || "").trim() && window.Store.columnasRechazadas().indexOf("transferencia") !== -1) {
        btn.disabled = false;
        btn.textContent = "Guardar cambios";
        toast("Lo demás quedó guardado, pero los datos de transferencia no: en Supabase → SQL Editor ejecuta " +
          "alter table public.restaurantes add column if not exists transferencia text default null; y vuelve a guardar.", true);
        await recargarLista();
        return;
      }
      // El número no se pudo guardar porque a la base de datos le falta ese espacio.
      if (waEscrito && window.Store.columnasRechazadas().indexOf("whatsapp") !== -1) {
        btn.disabled = false;
        btn.textContent = "Guardar cambios";
        avisoWhatsapp(esAliado()
          ? "Lo demás quedó guardado, pero <strong>tu número de WhatsApp todavía no</strong>: falta un ajuste de Servicios Ghost. Avísales y vuelve a guardar cuando te confirmen."
          : "Lo demás quedó guardado, pero <strong>el número de WhatsApp no</strong>: a la base de datos le falta ese espacio. En Supabase → <em>SQL Editor</em> ejecuta estas dos líneas, recarga esta página y vuelve a guardar:" +
            '<code class="sql-linea">alter table public.restaurantes add column if not exists whatsapp text default null;\nnotify pgrst, \'reload schema\';</code>');
        await recargarLista();
        return;
      }
      toast(falta.indexOf("horario") !== -1 && r.horario
        ? "Guardado ✓ (el horario se activará al ejecutar supabase/migraciones/003_mejoras.sql)"
        : "Guardado ✓");
      cerrarEditor();
      await recargarLista();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      btn.disabled = false;
      btn.textContent = "Guardar cambios";
    }
  }

  // Traduce errores comunes de Supabase a algo accionable para el admin.
  function mensajeErrorGuardar(ex) {
    var msg = (ex && ex.message) ? String(ex.message) : "";
    var code = ex && ex.code ? String(ex.code) : "";
    // Columna inexistente (p. ej. falta "almuerzo" en la tabla) → 400 PGRST204 / 42703
    if (code === "PGRST204" || code === "42703" || /column .* does not exist/i.test(msg) ||
        /Could not find the '.*' column/i.test(msg)) {
      return "Falta una columna en la base de datos. Ejecuta el SQL de supabase/migraciones/001_setup.sql " +
             "(o el ALTER TABLE de la columna almuerzo) en Supabase y vuelve a intentar.";
    }
    if (code === "CAMBIO_AJENO") return msg + " Recarga el panel y vuelve a intentarlo.";
    if (/No tienes permiso para editar/i.test(msg)) return msg;
    // Sesión caducada / sin permisos → RLS
    if (code === "42501" || /row-level security|JWT|not authorized|permission denied/i.test(msg)) {
      return "Tu sesión caducó o no tienes permisos. Cierra sesión y vuelve a entrar.";
    }
    return "No se pudo guardar: " + (msg || "error desconocido");
  }

  async function borrar(id) {
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    if (!confirm('¿Borrar "' + r.nombre + '"? Esta acción no se puede deshacer.')) return;
    try {
      await window.Store.eliminar(id);
      toast("Restaurante borrado");
      await recargarLista();
    } catch (ex) {
      toast("No se pudo borrar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }

  /* ---------- Quedarse en el panel: el logo y "atrás" nunca llevan a la tienda ---------- */
  // Ventana abierta encima (editor, menú del día, herramientas del negocio).
  function capaAbierta() {
    if (elAlmSheet && !elAlmSheet.hidden) return "alm";
    if (elAli && !elAli.hidden) return "ali";
    if (!elEditorSheet.hidden) return "editor";
    return null;
  }
  function inicioPanel() { return perfil?.rol === "admin" ? "resumen" : "restaurantes"; }
  function tabActual() {
    var t = document.querySelector(".tab.tab--active");
    return t ? t.getAttribute("data-tab") : inicioPanel();
  }
  // Cierra lo que esté abierto y vuelve a la primera pestaña.
  function irAlInicioPanel() {
    var c = capaAbierta();
    if (c === "editor" && !confirm("¿Salir sin guardar los cambios de este restaurante?")) return;
    if (c === "alm") cerrarPublicarAlmuerzo();
    else if (c === "ali") cerrarAli();
    else if (c === "editor") cerrarEditor();
    if (!elVistaPanel || elVistaPanel.hidden) return; // aún en la pantalla de entrar
    cambiarTab(inicioPanel());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  var elLogoPanel = document.getElementById("logoPanel");
  if (elLogoPanel) elLogoPanel.addEventListener("click", function (e) { e.preventDefault(); irAlInicioPanel(); });

  // Botón "atrás" del celular o del navegador: primero cierra lo abierto,
  // luego vuelve a la primera pestaña, y nunca sale del panel a la tienda.
  try {
    history.replaceState({ ghostPanel: "base" }, "");
    history.pushState({ ghostPanel: "panel" }, "");
  } catch (e) { /* navegador sin historial */ }
  window.addEventListener("popstate", function () {
    try { history.pushState({ ghostPanel: "panel" }, ""); } catch (e) { /* nada */ }
    if(mapaDialogo){cerrarMapaGhost();return;}
    var c = capaAbierta();
    if (c === "alm") { cerrarPublicarAlmuerzo(); return; }
    if (c === "ali") { cerrarAli(); return; }
    if (c === "editor") {
      if (confirm("¿Salir sin guardar los cambios de este restaurante?")) cerrarEditor();
      return;
    }
    if (elVistaPanel && !elVistaPanel.hidden && tabActual() !== inicioPanel()) { cambiarTab(inicioPanel()); window.scrollTo(0, 0); return; }
    toast("Estás en tu panel. Para salir, toca “Cerrar sesión”.");
  });

  /* ------------------------- Pestañas ----------------------------- */
  function cambiarTab(cual, vistaVitrina) {
    var admin = perfil?.rol === "admin";
    if (cual === "laboratorio" && (!admin || perfil?.legado)) return;
    if (admin && cual === "restaurantes") {
      cual = "vitrina";
      vistaVitrina = "portada";
    }
    var activo = document.querySelector('.panel-nav [data-tab="' + cual + '"]');
    if (!activo || activo.hidden || (esAliado() && activo.closest("[data-solo-admin]"))) return;
    document.querySelectorAll(".panel-nav [data-tab]").forEach(function (t) {
      t.classList.toggle("tab--active", t === activo);
      if (t === activo) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
    $("#nombreSeccion").textContent = activo.querySelector("span").textContent;
    var paneles = { laboratorio:"tabLaboratorio", resumen:"tabResumen", repartos:"tabRepartos", clientes:"tabClientes", vitrina: "tabVitrina", especial: "tabEspecial", empaques:"tabEmpaques", restaurantes: "tabRestaurantes", almuerzos: "tabAlmuerzos", pedidos: "tabPedidos",
      ventas: "tabVentas", visitas: "tabVisitas", ajustes: "tabAjustes" };
    Object.keys(paneles).forEach(function (k) {
      if (admin && k === "restaurantes") return;
      var el = document.getElementById(paneles[k]);
      if (el) el.hidden = k !== cual;
    });
    if (admin) {
      document.body.classList.remove("ga-menu-open");
      $("#gaMenu")?.setAttribute("aria-expanded", "false");
      if (cual === "vitrina") {
        gaVitrinaVista = vistaVitrina || "portada";
        seleccionarVitrinaGeneral();
      }
    }
    if (cual === "especial" && restPorId("atemporal")) pintarEspecialAliado();
    if (cual === "empaques") pintarEmpaques();
    if (cual === "almuerzos") pintarAlmuerzos();
    if (["resumen","repartos","clientes"].includes(cual) && !(cual==="resumen" && elVistaPanel.hidden)) cargarOperacion(cual, $("#"+paneles[cual]));
    if (cual === "ventas") { cargarVentas(); prepararInforme(); }
    if (cual === "visitas") cargarVisitas();
    if (cual === "ajustes") { pintarHorariosRapidos(); pintarAjustes(); }
    if (cual === "pedidos") recargarPedidos();
    if (cual === "laboratorio") window.GhostLabAdmin?.abrir($("#tabLaboratorio"));
    else window.GhostLabAdmin?.cerrar();
  }

  /* ------------------------- Pedidos ------------------------------ */
  async function recargarPedidos() {
    var cont = document.getElementById("listaPedidos");
    if (cont) cont.innerHTML = '<p class="muted">Cargando pedidos…</p>';
    try {
      // Se cargan TODOS los estados y el filtro de estado se aplica aquí,
      // para poder mostrar cuántos pedidos hay en cada filtro y cambiarlo
      // al instante (sin volver a pegarle a la base de datos).
      pedidos = await window.Store.listarPedidos("todos");
      pintarPedidos();
    } catch (ex) {
      if (cont) cont.innerHTML = '<p class="muted">No se pudieron cargar los pedidos: ' +
        esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  // Filtros de pedidos: estado, fecha, hora y negocio (selectores).
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.id) return;
    if (t.id === "pedGrupo") { pedEstado = "todos"; pedSel = {}; pintarPedidos(); return; }
    if (t.id === "filtroEstado") { pedEstado = t.value || "todos"; pedSel = {}; pintarPedidos(); return; }
    if (t.id === "filtroFecha") {
      pedFecha = t.value || "7";
      var campoDia = document.getElementById("pedCampoDia");
      if (campoDia) campoDia.hidden = pedFecha !== "dia";
      if (pedFecha === "dia") {
        var inp = document.getElementById("pedFechaDia");
        pedFecha = inp && inp.value ? inp.value : "todos";
      }
      pedSel = {};
      pintarPedidos();
      return;
    }
    if (t.id === "pedFechaDia") {
      if (t.value) pedFecha = t.value;
      else pedFecha = "todos";
      pedSel = {};
      pintarPedidos();
      return;
    }
    if (t.id === "filtroHora") { pedHora = t.value || "todas"; pedSel = {}; pintarPedidos(); return; }
    if (t.id === "filtroRest") { pedRest = t.value || ""; pedSel = {}; pintarPedidos(); return; }
  });
  // "Limpiar filtros": vuelve a la vista normal.
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ped-limpiar]");
    if (!b) return;
    pedEstado = "todos";
    $("#pedGrupo").value = "todos";
    pedFecha = "7";
    pedHora = "todas";
    pedRest = esAliado() ? perfil.restaurante_id : "";
    pedSel = {};
    var inp = document.getElementById("pedFechaDia");
    if (inp) inp.value = "";
    pintarPedidos();
  });

  function haceCuanto(iso) {
    var min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (!(min >= 0)) return "";
    if (min < 1) return "ahora";
    if (min < 60) return "hace " + min + " min";
    var h = Math.floor(min / 60);
    if (h < 24) return "hace " + h + " h";
    return "";
  }

  /* ---- Fechas: filtros, contadores y agrupación (día de Colombia) ---- */
  // Filtro de fecha: por defecto "7" (últimos 7 días). El filtro "hoy" es el
  // día calendario y en un negocio que trabaja de noche deja fuera los pedidos
  // tomados a las 8-11 p.m. (pasan a "ayer" al pasar la medianoche), así que
  // el panel abre mostrando toda la semana, agrupada por fecha.
  var pedFecha = "7";    // hoy | 24h | ayer | 7 | mes | todos | YYYY-MM-DD
  var pedEstado = "todos";
  function claveDia(iso) {
    var d = new Date(iso);
    return isNaN(d.getTime()) ? "" : fechaColombia(d);
  }
  function claveHoy(offset) {
    var p = fechaColombia(new Date()).split("-");
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12));
    d.setUTCDate(d.getUTCDate() + (offset || 0));
    return d.toISOString().slice(0, 10);
  }
  function etiquetaDia(k) {
    if (!k) return "Sin fecha";
    var p = k.split("-"), txt = p[2] + "/" + p[1] + "/" + p[0];
    if (k === claveHoy(0)) return "Hoy · " + txt;
    if (k === claveHoy(-1)) return "Ayer · " + txt;
    return txt;
  }
  function filtrarPorFecha(lista) {
    if (pedFecha === "todos") return lista;
    if (/^\d{4}-\d{2}-\d{2}$/.test(pedFecha)) {
      return lista.filter(function (p) { return claveDia(p.creado_en) === pedFecha; });
    }
    var hoy = claveHoy(0);
    if (pedFecha === "hoy") return lista.filter(function (p) { return claveDia(p.creado_en) === hoy; });
    if (pedFecha === "24h") {
      // Últimas 24 horas exactas (cubre el turno de noche del negocio).
      var limite = Date.now() - 24 * 60 * 60 * 1000;
      return lista.filter(function (p) {
        var t = new Date(p.creado_en).getTime();
        return isFinite(t) && t >= limite;
      });
    }
    if (pedFecha === "ayer") {
      var ayer = claveHoy(-1);
      return lista.filter(function (p) { return claveDia(p.creado_en) === ayer; });
    }
    if (pedFecha === "7") {
      var desde = claveHoy(-6);
      return lista.filter(function (p) {
        var k = claveDia(p.creado_en);
        return k && k >= desde && k <= hoy;
      });
    }
    if (pedFecha === "mes") {
      var mes = hoy.slice(0, 7);
      return lista.filter(function (p) { return claveDia(p.creado_en).slice(0, 7) === mes; });
    }
    return lista;
  }

  // Cuántos pedidos hay en cada filtro (para que se vea dónde están).
  function contarPorFecha(lista) {
    var hoy = claveHoy(0), ayer = claveHoy(-1), mes = hoy.slice(0, 7), desde = claveHoy(-6);
    var limite24 = Date.now() - 24 * 60 * 60 * 1000;
    var c = { hoy: 0, "24h": 0, ayer: 0, "7": 0, mes: 0, todos: lista.length };
    lista.forEach(function (p) {
      var t = new Date(p.creado_en).getTime();
      if (!isFinite(t)) return;
      var k = claveDia(p.creado_en);
      if (k === hoy) c.hoy++;
      if (k === ayer) c.ayer++;
      if (k >= desde && k <= hoy) c["7"]++;
      if (k.slice(0, 7) === mes) c.mes++;
      if (t >= limite24) c["24h"]++;
    });
    return c;
  }
  function contarPorEstado(lista) {
    var c = { todos: lista.length, recibido: 0, proceso: 0, preparando: 0, listo: 0, "en-camino": 0, entregado: 0, cancelado: 0 };
    lista.forEach(function (p) { if (c[p.estado] !== undefined) c[p.estado]++; if (EN_PROCESO.includes(p.estado)) c.proceso++; });
    return c;
  }

  /* ---- Dividir por restaurante y borrar pedidos de prueba ---- */
  var pedRest = "";          // "" = todos los negocios
  var pedSel = {};           // ids seleccionados para borrar
  function restDeItem(it) { return String(it.restaurante_id || it.restaurante || "?"); }
  function restaurantesEnPedidos() {
    var m = {}, orden = [];
    var base = filtrarPorFecha(pedidos);
    if (pedEstado && pedEstado !== "todos") {
      base = base.filter(enEstado);
    }
    base.forEach(function (p) {
      var vistos = {};
      (p.items || []).forEach(function (it) {
        var k = restDeItem(it);
        if (vistos[k]) return;
        vistos[k] = true;
        if (!m[k]) { m[k] = { id: k, nombre: it.restaurante || k, n: 0 }; orden.push(m[k]); }
        m[k].n++;
      });
    });
    return orden.sort(function (a, b) { return b.n - a.n; });
  }
  function pintarFiltroRest() {
    var campo = document.getElementById("pedCampoRest");
    var sel = document.getElementById("filtroRest");
    if (!campo || !sel) return;
    var lista = restaurantesEnPedidos();
    // El aliado siempre ve su restaurante: no se le desmarca el filtro.
    if (!esAliado() && pedRest && !lista.some(function (r) { return r.id === pedRest; })) pedRest = "";
    campo.hidden = esAliado() || lista.length < 2;
    if (campo.hidden) pedRest = esAliado() ? perfil.restaurante_id : "";
    sel.innerHTML = '<option value="">Todos los negocios</option>' +
      lista.map(function (r) {
        return '<option value="' + esc(r.id) + '"' + (pedRest === r.id ? " selected" : "") + ">" +
          esc(r.nombre) + " (" + r.n + ")</option>";
      }).join("");
  }
  // Hora del día en Colombia (0-23) y su etiqueta ("8 p. m.").
  function horaDia(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return -1;
    try {
      var txt = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Bogota", hour: "2-digit", hourCycle: "h23" }).format(d);
      var n = parseInt(txt, 10);
      return isNaN(n) ? -1 : (n === 24 ? 0 : n);
    } catch (e) {
      var u = new Date(d.getTime() - 5 * 3600000);
      return u.getUTCHours();
    }
  }
  function horaEtiqueta(h) {
    var hh = h % 12; if (hh === 0) hh = 12;
    return hh + (h < 12 ? " a. m." : " p. m.");
  }
  var pedHora = "todas";   // "todas" o "0"…"23"
  function horasEnPedidos() {
    var m = {}, orden = [];
    filtrarPorFecha(pedidosBase()).forEach(function (p) {
      var h = horaDia(p.creado_en);
      if (h < 0) return;
      if (!m[h]) { m[h] = { h: h, n: 0 }; orden.push(m[h]); }
      m[h].n++;
    });
    return orden.sort(function (a, b) { return a.h - b.h; });
  }
  function pintarFiltroHora() {
    var campo = document.getElementById("pedCampoHora");
    var sel = document.getElementById("filtroHora");
    if (!campo || !sel) return;
    var lista = horasEnPedidos();
    if (pedHora !== "todas" && !lista.some(function (x) { return String(x.h) === String(pedHora); })) pedHora = "todas";
    // Solo tiene sentido si hay más de una hora con pedidos.
    campo.hidden = lista.length < 2;
    if (campo.hidden) pedHora = "todas";
    sel.innerHTML = '<option value="todas">Todas las horas</option>' +
      lista.map(function (x) {
        return '<option value="' + x.h + '"' + (String(pedHora) === String(x.h) ? " selected" : "") + ">" +
          esc(horaEtiqueta(x.h)) + " (" + x.n + ")</option>";
      }).join("");
  }
  // Estado: opciones con su conteo (sobre el rango de fecha elegido).
  function pintarFiltroEstado() {
    var sel = document.getElementById("filtroEstado");
    if (!sel) return;
    var c = contarPorEstado(filtrarPorFecha(pedidosPorRestaurante()));
    var ops = [
      ["todos", "Todos"], ["recibido", "Recibidos"], ["proceso", "En proceso"], ["preparando", "Preparando"],
      ["listo", "Listos"], ["en-camino", "En camino"], ["entregado", "Entregados"],
      ["cancelado", "Cancelados"],
    ];
    var grupo = $("#pedGrupo").value;
    ops = ops.filter(function (o) {
      return o[0] === "todos" || grupo === "todos" || (grupo === "historial") === ["entregado", "cancelado"].includes(o[0]);
    });
    sel.innerHTML = ops.map(function (o) {
      return '<option value="' + o[0] + '"' + (pedEstado === o[0] ? " selected" : "") + ">" +
        esc(o[1]) + " (" + (c[o[0]] || 0) + ")</option>";
    }).join("");
  }
  // Fecha: opciones con su conteo (sobre el estado y negocio elegidos).
  function pintarFiltroFecha() {
    var sel = document.getElementById("filtroFecha");
    if (!sel) return;
    var c = contarPorFecha(pedidosBase());
    var ops = [
      ["hoy", "Hoy"], ["24h", "Últimas 24 h"], ["ayer", "Ayer"],
      ["7", "Últimos 7 días"], ["mes", "Este mes"], ["todos", "Todas las fechas"],
      ["dia", "Elegir un día…"],
    ];
    var actual = /^\d{4}-\d{2}-\d{2}$/.test(pedFecha) ? "dia" : pedFecha;
    sel.innerHTML = ops.map(function (o) {
      var n = c[o[0]];
      var txt = o[1] + (n !== undefined ? " (" + n + ")" : "");
      return '<option value="' + o[0] + '"' + (actual === o[0] ? " selected" : "") + ">" + esc(txt) + "</option>";
    }).join("");
    var campoDia = document.getElementById("pedCampoDia");
    if (campoDia) campoDia.hidden = actual !== "dia";
  }
  function enEstado(p) { return pedEstado === "proceso" ? EN_PROCESO.includes(p.estado) : p.estado === pedEstado; }
  function pedidosPorRestaurante() {
    var grupo = $("#pedGrupo").value;
    var lista = pedidos.filter(function (p) {
      var terminado = p.estado === "entregado" || p.estado === "cancelado";
      return grupo === "todos" || (grupo === "historial" ? terminado : !terminado);
    });
    if (!pedRest) return lista;
    return lista.filter(function (p) {
      return (p.items || []).some(function (it) { return restDeItem(it) === pedRest; });
    });
  }
  function pedidosBase() {
    var base = pedidosPorRestaurante();
    if (pedEstado && pedEstado !== "todos") {
      base = base.filter(enEstado);
    }
    return base;
  }
  function pintarSeleccion() {
    var n = Object.keys(pedSel).length;
    var bar = document.getElementById("pedSelBar");
    if (bar) bar.hidden = !pedEligiendo;
    var elegir = document.getElementById("pedElegir");
    if (elegir) elegir.textContent = pedEligiendo ? "Terminar selección" : "Seleccionar varios";
    var t = document.getElementById("pedSelTxt");
    if (t) t.textContent = n + (n === 1 ? " pedido seleccionado" : " pedidos seleccionados");
  }
  function pedidosVisibles() {
    if (pedBusca) return pedidos.filter(coincidePedido);
    var lista = filtrarPorFecha(pedidosBase());
    if (pedHora !== "todas") {
      lista = lista.filter(function (p) { return String(horaDia(p.creado_en)) === String(pedHora); });
    }
    return lista;
  }
  // Un aliado solo puede borrar pedidos CANCELADOS que sean exclusivamente suyos.
  // El administrador puede borrar cualquiera (igual que antes).
  function pedidoSoloDeMiRestaurante(p) {
    if (!esAliado()) return true;
    var propio = perfil && perfil.restaurante_id;
    var items = p.items || [];
    return !!propio && items.length > 0 && items.every(function (it) { return restDeItem(it) === propio; });
  }
  function puedeBorrarPedido(p) {
    if (!esAliado()) return true;
    return p.estado === "cancelado" && pedidoSoloDeMiRestaurante(p);
  }
  async function borrarPedidosUI(ids) {
    var lista = pedidos.filter(function (p) { return ids.indexOf(p.id) !== -1 && puedeBorrarPedido(p); });
    if (!lista.length) return;
    var codigos = lista.map(function (p) { return p.codigo || p.id.slice(0, 6); });
    if (!confirm("¿Borrar " + (lista.length === 1 ? "el pedido " + codigos[0] : "estos " + lista.length + " pedidos") + " para siempre?\n\n" +
      codigos.slice(0, 12).join(", ") + (codigos.length > 12 ? " y " + (codigos.length - 12) + " más" : "") +
      "\n\nÚsalo solo para pedidos de prueba: también desaparecen de Ventas. No se puede deshacer.")) return;
    try {
      var n = await window.Store.borrarPedidos(lista.map(function (p) { return p.id; }));
      if (!n) {
        toast(esAliado()
          ? "No se borró: para borrar cancelados, ejecuta supabase/migraciones/004_pedidos_aliados.sql en Supabase (SQL Editor → Run)."
          : "No se borró nada: falta dar permiso en Supabase. Ejecuta de nuevo supabase/migraciones/003_mejoras.sql (SQL Editor → Run).", true);
        return;
      }
      lista.forEach(function (p) { delete pedSel[p.id]; });
      toast(n === 1 ? "Pedido borrado ✓" : n + " pedidos borrados ✓");
      await recargarPedidos();
    } catch (ex) {
      toast("No se pudo borrar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b1 = t.closest("[data-ped-borrar]");
    if (b1) { borrarPedidosUI([b1.getAttribute("data-ped-borrar")]); return; }
    if (t.closest("[data-ped-borrar-sel]")) { borrarPedidosUI(Object.keys(pedSel)); return; }
    if (t.closest("[data-ped-sel-todos]")) {
      pedidosVisibles().forEach(function (p) { pedSel[p.id] = true; });
      pintarPedidos();
      return;
    }
    if (t.closest("[data-ped-sel-nada]")) { pedSel = {}; pintarPedidos(); }
  });
  document.addEventListener("change", function (e) {
    var c = e.target;
    if (!c || !c.hasAttribute) return;
    if (!c.hasAttribute("data-ped-sel")) return;
    var id = c.getAttribute("data-ped-sel");
    if (c.checked) pedSel[id] = true; else delete pedSel[id];
    var art = c.closest(".ped-tarjeta");
    if (art) art.classList.toggle("pedido--sel", c.checked);
    pintarSeleccion();
  });

  function pintarPedidos() {
    var cont = document.getElementById("listaPedidos");
    if (!cont) return;
    var ids = {};
    pedidos.forEach(function (p) { ids[p.id] = true; });
    Object.keys(pedSel).forEach(function (id) { if (!ids[id]) delete pedSel[id]; });
    // Para el aliado, su restaurante es siempre el filtro (antes de contar).
    if (esAliado()) pedRest = perfil.restaurante_id;
    pintarFiltroRest();
    pintarFiltroEstado();
    pintarFiltroFecha();
    pintarFiltroHora();
    pintarAccesosPedidos();
    var lista = pedidosVisibles();
    var cnt = document.getElementById("pedContador");
    if (cnt) cnt.textContent = lista.length ? lista.length + (lista.length === 1 ? " pedido" : " pedidos") : "";
    // La pestaña cuenta los pendientes del mismo rango visible.
    var badge = document.getElementById("badgePedidos");
    if (badge) {
      var pend = lista.filter(function (p) { return p.estado === "recibido"; }).length;
      badge.hidden = !pend;
      badge.textContent = String(pend);
    }
    pintarSeleccion();
    if (!lista.length) {
      cont.innerHTML = '<p class="muted ped-vacio">No hay pedidos ' + (pedBusca ? "que coincidan con la búsqueda." : pedFecha === "todos" ? "para mostrar." : "con este filtro.") + "</p>";
      return;
    }
    var desplegados = new Set(Array.from(cont.querySelectorAll("details[data-pedido-detalle][open]"), function (d) { return d.dataset.pedidoDetalle; }));
    var html = "", dia = null;
    // Se ordenan por fecha (más reciente primero) para que los grupos por día
    // queden juntos aunque la consulta venga en otro orden.
    var ordenados = lista.slice().sort(function (a, b) {
      return new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime();
    });
    ordenados.forEach(function (p) {
      var k = claveDia(p.creado_en);
      if (k !== dia) {
        dia = k;
        html += '<h3 class="ped-fecha">' + esc(etiquetaDia(k)) +
          (pedHora !== "todas" ? " · " + esc(horaEtiqueta(Number(pedHora))) : "") + "</h3>";
      }
      html += tarjetaPedidoHTML(p, desplegados.has(p.id));
    });
    cont.innerHTML = html;
    pintarEnviosMap(lista);
  }

  /* ---- La tarjeta de un pedido: todo lo necesario para atenderlo, sin abrirlo ---- */
  var EN_PROCESO = ["preparando", "listo", "en-camino"];
  // Lo normal que sigue. Ghost pasa directo a "En camino"; el negocio avisa cuando está listo.
  function siguientePaso(p) {
    if (p.estado === "recibido") return ["preparando", "Aceptar"];
    if (p.estado === "preparando") return esAliado() ? ["listo", "Ya está listo"] : ["en-camino", "Va en camino"];
    if (p.estado === "listo") return ["en-camino", "Va en camino"];
    return null;
  }
  function botonEstado(p, estado, texto, clase) {
    return '<button type="button" class="' + clase + '" data-avanzar="' + esc(p.id) + '" data-estado="' + estado + '">' + texto + "</button>";
  }
  function enlaceTarjeta(href, icono, texto) {
    return '<a class="ped-enlace" href="' + esc(href) + '"' + (/^tel:/.test(href) ? "" : ' target="_blank" rel="noopener"') + ">" +
      gaIcon(icono) + esc(texto) + "</a>";
  }
  function urlMapa(u) { return "https://maps.google.com/?q=" + u.lat + "," + u.lng; }

  // Renglón "rótulo | dato": todas las tarjetas leen igual, en el mismo orden.
  function datoTarjeta(rotulo, valor) {
    return valor ? '<div class="ped-fila"><span>' + rotulo + "</span><span>" + valor + "</span></div>" : "";
  }
  function tarjetaPedidoHTML(p, abierto) {
    var c = p.cliente || {}, regalo = c.modo === "regalo" && c.destinatario;
    var items = (p.items || []).filter(function (it) { return !pedRest || restDeItem(it) === pedRest; });
    var locales = Array.from(new Set(items.map(function (it) { return it.restaurante || restDeItem(it); })));
    var lugar = (regalo ? ["Para " + (c.destinatario.nombre || "quien recibe"), c.destinatario.referencia] : [c.barrio, c.direccion]).filter(Boolean).join(" · ");
    var total = money((Number(p.total) || 0) + (Number(c.domicilio) || 0)) + (c.domicilio == null ? " + dom." : "");
    var terminado = p.estado === "entregado" || p.estado === "cancelado", paso = siguientePaso(p);
    var enlaces = (c.telefono ? enlaceTarjeta("https://wa.me/" + telWa(c.telefono), "chat", "WhatsApp") +
        enlaceTarjeta("tel:+" + telWa(c.telefono), "phone", "Llamar") : "");
    var negocio = !esAliado() && pedidoSinRespuesta(p) && restPorId(restDeItem(items[0] || {}));
    var waNegocio = negocio && window.Store.normalizarWhatsapp(negocio.whatsapp);
    function enLinea(href, texto) { return ' <a class="ped-enlinea" target="_blank" rel="noopener" href="' + esc(href) + '">' + texto + "</a>"; }
    var mapa = ubicacionValida(c.ubicacion) && !regalo ? enLinea(urlMapa(c.ubicacion), "Ver mapa") : "";
    var avisar = waNegocio ? enLinea("https://wa.me/" + waNegocio + "?text=" + encodeURIComponent("Hola, ¿vieron el pedido " + p.codigo + "?"), "Escribirle") : "";
    var hace = haceCuanto(p.creado_en) || fechaCorta(p.creado_en);
    return '<article class="ped-tarjeta estado-' + esc(p.estado) + (pedSel[p.id] ? " pedido--sel" : "") + '" data-ped="' + esc(p.id) + '">' +
        (pedEligiendo ? '<label class="ped-check"><input type="checkbox" data-ped-sel="' + esc(p.id) + '"' + (pedSel[p.id] ? " checked" : "") + " /> Seleccionar</label>" : "") +
        '<header><strong>' + esc(c.nombre || "Sin nombre") + (regalo ? ' <span class="ped-tag ped-tag--regalo">Regalo</span>' : "") + "</strong><b>" + esc(total) + "</b></header>" +
        '<p class="ped-tarjeta__estado"><span class="estado-badge estado-badge--' + esc(p.estado) + '">' + esc(ESTADO_LABEL[p.estado] || p.estado) + "</span>" +
          (pedidoSinRespuesta(p) ? '<b class="op-alerta">' + esc(hace) + " sin responder</b>" : "<span>" + esc(hace) + "</span>") +
          "<span>" + esc(p.codigo || p.id.slice(0, 6)) + "</span></p>" +
        '<div class="ped-tarjeta__datos">' +
          datoTarjeta("Pedido", '<span class="ped-tarjeta__items">' + items.map(function (it) {
            return "<span>" + (Number(it.cantidad) || 1) + " × " + esc(it.plato) + (it.nota ? " <em>(" + esc(it.nota) + ")</em>" : "") + "</span>";
          }).join("") + "</span>") +
          (esAliado() ? "" : datoTarjeta("Negocio", esc(locales.join(", ")) + avisar)) +
          datoTarjeta("Entrega", (esc(lugar) || "Sin dirección: confirmar por WhatsApp") + mapa) +
          datoTarjeta("Pago", esc(c.pago || "")) +
        "</div>" +
        '<div class="ped-tarjeta__pie">' +
          (terminado ? "" : '<div class="ped-pasos">' + (paso ? botonEstado(p, paso[0], paso[1], "btn-primary") : "") +
            botonEstado(p, "entregado", "Entregado", paso ? "btn-copy" : "btn-primary") + "</div>") +
          '<div class="ped-enlaces">' + enlaces + '<button type="button" class="ped-enlace" data-ped-detalle-ver aria-expanded="' + !!abierto + '">' + (abierto ? "Ocultar" : "Detalle") + "</button></div>" +
        "</div>" +
        '<details data-pedido-detalle="' + esc(p.id) + '"' + (abierto ? " open" : "") + "><summary hidden></summary>" + pedidoHTML(p, pedRest) + "</details>" +
      "</article>";
  }
  // "Detalle" abre y cierra el pedido completo dentro de su tarjeta.
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ped-detalle-ver]");
    if (!b) return;
    var d = b.closest(".ped-tarjeta").querySelector("details[data-pedido-detalle]");
    d.open = !d.open;
    b.textContent = d.open ? "Ocultar" : "Detalle";
    b.setAttribute("aria-expanded", String(d.open));
  });

  /* ---- Accesos de arriba: Activos, Nuevos, En proceso, Terminados ---- */
  var ACCESOS_PED = [["activos", "Activos"], ["nuevos", "Nuevos"], ["proceso", "En proceso"], ["terminados", "Terminados"]];
  function accesoActual() {
    var grupo = $("#pedGrupo").value;
    if (grupo === "historial") return pedEstado === "todos" ? "terminados" : "";
    if (grupo !== "activos") return "";
    return { todos: "activos", recibido: "nuevos", proceso: "proceso" }[pedEstado] || "";
  }
  function pintarAccesosPedidos() {
    var cont = $("#pedAccesos");
    if (!cont) return;
    var c = contarPorEstado(filtrarPorFecha(pedidos.filter(function (p) {
      return !pedRest || (p.items || []).some(function (it) { return restDeItem(it) === pedRest; });
    })));
    var n = { nuevos: c.recibido, proceso: c.proceso, activos: c.recibido + c.proceso, terminados: c.entregado + c.cancelado }, actual = accesoActual();
    cont.innerHTML = ACCESOS_PED.map(function (a) {
      return '<button type="button" data-ped-acceso="' + a[0] + '" aria-pressed="' + (a[0] === actual) + '">' + a[1] + " <b>" + n[a[0]] + "</b></button>";
    }).join("");
    var fecha = $("#filtroFecha"), resumen = $("#pedFiltrosResumen");
    if (fecha && resumen) resumen.textContent = fecha.options[fecha.selectedIndex] ? fecha.options[fecha.selectedIndex].text.replace(/ \(\d+\)$/, "") : "";
  }

  /* ---- Buscar por nombre, teléfono, código, dirección o plato (en todas las fechas) ---- */
  var pedBusca = "", pedEligiendo = false;
  function coincidePedido(p) {
    var c = p.cliente || {}, d = c.destinatario || {};
    var texto = textoBusquedaAdmin([p.codigo, c.nombre, c.telefono, c.barrio, c.direccion, d.nombre, d.telefono, d.referencia]
      .concat((p.items || []).map(function (it) { return it.plato + " " + it.restaurante; })).join(" "));
    return pedBusca.split(" ").every(function (x) { return texto.indexOf(x) !== -1; });
  }
  document.addEventListener("input", function (e) {
    if (e.target.id !== "pedBuscar") return;
    pedBusca = textoBusquedaAdmin(e.target.value);
    pintarPedidos();
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-ped-acceso],#pedElegir,[data-ped-deshacer]");
    if (!t) return;
    if (t.id === "pedElegir") {
      pedEligiendo = !pedEligiendo;
      if (!pedEligiendo) pedSel = {};
    } else if (t.hasAttribute("data-ped-deshacer")) {
      t.parentNode.remove();
      var cual = t.getAttribute("data-ped-deshacer"), era = pedidos.find(function (p) { return p.id === cual; });
      cambiarEstadoPedido(cual, t.getAttribute("data-estado"), false, era && era.estado === "cancelado" ? "" : undefined);
      return;
    } else {
      var a = t.getAttribute("data-ped-acceso");
      $("#pedGrupo").value = a === "terminados" ? "historial" : "activos";
      pedEstado = a === "nuevos" ? "recibido" : a === "proceso" ? "proceso" : "todos";
      pedSel = {};
    }
    pintarPedidos();
  });

  /* ---- Cambiar de estado, con opción de deshacer ---- */
  // Pone en pantalla el pedido ya guardado, sin volver a bajar todos los demás.
  function aplicarPedido(fila, id) {
    if (!fila) throw new Error("no tienes permiso o el pedido ya no existe");
    pedidos = pedidos.map(function (p) { return p.id === id ? fila : p; });
    pintarPedidos();
  }
  async function cambiarEstadoPedido(id, estado, conDeshacer, motivo) {
    var antes = (pedidos.find(function (p) { return p.id === id; }) || {}).estado;
    var botones = document.querySelectorAll('[data-ped="' + cssEsc(id) + '"] button');
    botones.forEach(function (b) { b.disabled = true; });
    try {
      aplicarPedido(await window.Store.actualizarEstadoPedido(id, estado, motivo), id);
      var aviso = toast("Pedido: " + (ESTADO_LABEL[estado] || estado).toLowerCase(), false, conDeshacer && antes ? 6000 : 0);
      if (conDeshacer && antes) aviso.insertAdjacentHTML("beforeend", ' <button type="button" data-ped-deshacer="' + esc(id) + '" data-estado="' + esc(antes) + '">Deshacer</button>');
    } catch (ex) {
      botones.forEach(function (b) { b.disabled = false; });
      toast("No se pudo actualizar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }
  async function avanzarPedido(id, estado) { return cambiarEstadoPedido(id, estado, true); }
  async function cancelarPedido(id) {
    var motivo = prompt("Motivo de la cancelación (opcional). El cliente lo verá al seguir su pedido:", "");
    if (motivo !== null) return cambiarEstadoPedido(id, "cancelado", true, motivo || "");
  }
  /* ---- ¿Llegó a map? (si está conectada la integración) ---- */
  var _mapActivo = true;
  var MAP_TXT = { ok: "En map", error: "No llegó a map", enviando: "Enviando a map…" };
  async function pintarEnviosMap(lista) {
    if (!_mapActivo || !window.Store.estadoEnviosMap) return;
    var ids = lista.slice(0, 200).map(function (p) { return p.id; });
    var est;
    try { est = await window.Store.estadoEnviosMap(ids); } catch (e) { return; }
    if (est === null) { _mapActivo = false; return; }  // falta supabase/migraciones/006_map.sql: no se muestra nada
    lista.forEach(function (p) {
      var slot = document.querySelector('[data-map-slot="' + cssEsc(p.id) + '"]');
      if (!slot) return;
      var e = est[p.id], tipo = e ? e.estado : "";
      slot.innerHTML = (tipo ? '<span class="ped-map ped-map--' + esc(tipo) + '">' + esc(MAP_TXT[tipo] || tipo) + "</span>" : "") +
        (tipo !== "ok" && p.estado !== "cancelado"
          ? '<button type="button" class="btn-copy btn-sm" data-map-enviar="' + esc(p.id) + '">' + (tipo ? "Reenviar a map" : "Enviar a map") + "</button>" : "");
    });
  }
  function cssEsc(v) { return String(v).replace(/["\\]/g, "\\$&"); }
  document.addEventListener("click", async function (e) {
    var b = e.target.closest && e.target.closest("[data-map-enviar]");
    if (!b) return;
    b.disabled = true; b.textContent = "Enviando…";
    try {
      var ok = await window.Store.reenviarPedidoMap(b.getAttribute("data-map-enviar"));
      toast(ok ? "Enviado a map ✓ (revisa en unos segundos)" : "La integración con map está apagada", !ok);
      setTimeout(function () { pintarEnviosMap(pedidosVisibles()); }, 6000);
    } catch (ex) {
      toast("No se pudo enviar: " + (ex && ex.message ? ex.message : "error"), true);
      b.disabled = false; b.textContent = "Reenviar a map";
    }
  });

  function fechaCorta(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleString("es-CO", { timeZone: "America/Bogota", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch (e) { return ""; }
  }

  // Ubicación GPS que mandó el cliente (viene del navegador: se valida antes de usarla).
  function ubicacionValida(u) {
    return !!(u && typeof u.lat === "number" && typeof u.lng === "number" &&
      isFinite(u.lat) && isFinite(u.lng) && Math.abs(u.lat) <= 90 && Math.abs(u.lng) <= 180);
  }

  // Etiqueta de la dedicatoria según el tipo de producto.
  function etiquetaDedicatoria(nombre) {
    var n = String(nombre || "").toLowerCase();
    if (/bebida|caf|frapp|latte|milo|chocolate|smoothie|granizado|jugo|soda|ginger|agua|vaso/.test(n)) return "Mensaje para este vaso";
    return "Dedicatoria para este producto";
  }

  // Un producto del pedido, con su dedicatoria debajo (como en la carta del cliente).
  function productoHTML(it, idx, mostrarRest) {
    var qty = Number(it.cantidad) || 1;
    var unit = Number(it.precio_unit) || 0;
    var sub = it.subtotal != null ? Number(it.subtotal) : unit * qty;
    var lista = Array.isArray(it.tarjeta) ? it.tarjeta : it.tarjeta ? [it.tarjeta] : [];
    var conMsg = lista.filter(function (t) { return t && t.msg; });
    var deds = conMsg.map(function (t, i) {
      var lbl = etiquetaDedicatoria(it.plato);
      if (conMsg.length > 1) lbl += " · unidad " + (i + 1) + " de " + conMsg.length;
      else if (qty > 1) lbl += " · unidad " + (t.u || i + 1);
      return '<div class="ped-ded">' +
          '<span class="ped-ded__lbl">' + esc(lbl) + "</span>" +
          (t.para ? '<div class="ped-ded__fila"><span>Para:</span><strong>' + esc(t.para) + "</strong></div>" : "") +
          (t.de ? '<div class="ped-ded__fila"><span>De:</span><strong>' + esc(t.de) + "</strong></div>" : "") +
          '<blockquote class="ped-ded__txt">«' + esc(t.msg) + "»</blockquote>" +
        "</div>";
    }).join("");
    return '<li class="ped-prod">' +
        '<div class="ped-prod__top">' +
          '<span class="ped-prod__n">' + qty + " × " + esc(it.plato) +
            (mostrarRest ? '<small class="muted">' + esc(it.restaurante || "") + "</small>" : "") +
          "</span>" +
        "</div>" +
        '<div class="ped-prod__val">Valor: <strong>' + (it.precio_por_confirmar ? esc(money(sub))+" + precio por confirmar" : unit > 0 ? esc(money(sub)) : "por confirmar") + "</strong>" +
          (qty > 1 ? ' <span class="muted">(' + qty + " × " + esc(money(unit)) + ")</span>" : "") +
        "</div>" +
        (it.nota ? '<div class="pedido-nota">' + esc(it.nota) + "</div>" : "") +
        deds +
      "</li>";
  }

  function pedidoHTML(p, soloRest) {
    var c = p.cliente || {};
    var todos = p.items || [];
    var items = soloRest ? todos.filter(function (it) { return restDeItem(it) === soloRest; }) : todos;
    var otros = soloRest ? todos.filter(function (it) { return restDeItem(it) !== soloRest; })
      .map(function (it) { return it.restaurante || restDeItem(it); })
      .filter(function (n, i, a) { return a.indexOf(n) === i; }) : [];
    var regalo = c.modo === "regalo" && c.destinatario;

    // Productos
    var lineas = items.map(function (it, idx) { return productoHTML(it, idx, !soloRest); }).join("");

    var total = p.total || 0, dom = typeof c.domicilio === "number" ? c.domicilio : null;
    var subRest = soloRest ? items.reduce(function (s, it) { return s + (Number(it.subtotal) || 0); }, 0) : 0;
    var precioPendiente=items.some(it=>it.precio_por_confirmar || !(Number(it.precio_unit)>0));
    var totales = (precioPendiente?'<p class="muted">Hay precios pendientes. Confirma el valor antes de cobrar.</p>':"") + (soloRest && otros.length
      ? '<div class="ped-tot"><div class="ped-tot__final"><span>Subtotal de ' + esc(items[0] ? items[0].restaurante || soloRest : soloRest) + "</span><span>" + esc(money(subRest)) + "</span></div>" +
        '<div class="muted">También pidió en: ' + esc(otros.join(", ")) + " · pedido completo " + esc(money(total)) + "</div></div>"
      : "") + (soloRest && otros.length ? "" : '<div class="ped-tot">' +
        '<div><span>Total de productos</span><span>' + esc(money(total)) + "</span></div>" +
        '<div><span>Domicilio</span><span>' + (dom == null ? '<em class="muted">por confirmar</em>' : esc(dom > 0 ? money(dom) : "gratis")) + "</span></div>" +
        '<div class="ped-tot__final"><span>' + (precioPendiente?"Subtotal conocido":"Total a cobrar") + '</span><span>' + esc(money(total + (dom || 0))) + (dom == null ? " + dom." : "") + "</span></div>" +
      "</div>");

    // Personas
    function fila(rotulo, html) { return html ? '<div class="ped-fila"><span>' + rotulo + "</span><span>" + html + "</span></div>" : ""; }
    // Cada persona con sus propios botones: en un regalo, quien compra y quien recibe son distintos.
    function contacto(t) {
      return t ? '<div class="ped-enlaces">' + enlaceTarjeta("https://wa.me/" + telWa(t), "chat", "WhatsApp") +
        enlaceTarjeta("tel:+" + telWa(t), "phone", "Llamar") + "</div>" : "";
    }
    var lugar = [c.barrio, c.direccion].filter(Boolean).map(esc).join(" · ");
    var mapa = !regalo && ubicacionValida(c.ubicacion) ? '<div class="ped-enlaces">' + enlaceTarjeta(urlMapa(c.ubicacion), "mapa",
      "Ver en el mapa" + (c.ubicacion.precision ? " (±" + Math.round(c.ubicacion.precision) + " m)" : "")) + "</div>" : "";
    var pago = fila("Pago", esc(c.pago || "—") + (c.pago && !/efectivo/i.test(c.pago) ? ' <small class="muted">· revisa que haya llegado</small>' : ""));
    var entrega = regalo
      ? '<section class="ped-bloque"><h4>Entregar a</h4>' +
          fila("Nombre", esc(c.destinatario.nombre || "—")) +
          fila("Teléfono", esc(c.destinatario.telefono || "")) +
          fila("Dirección", esc(c.destinatario.referencia || "") || '<em class="muted">Confirmar con quien recibe</em>') +
          fila("Notas", esc(c.notas || "")) +
          fila("Mensaje", c.destinatario.mensaje ? "“" + esc(c.destinatario.mensaje) + "”" : "") +
          contacto(c.destinatario.telefono) +
        "</section>"
      : "";
    var cliente = '<section class="ped-bloque"><h4>' + (regalo ? "Quien compra" : "Cliente") + "</h4>" +
        fila("Nombre", esc(c.nombre || "—")) +
        fila("Teléfono", esc(c.telefono || "")) +
        (regalo ? "" : fila("Dirección", lugar || '<em class="muted">Sin dirección: confirmar por WhatsApp</em>')) +
        pago +
        (regalo ? "" : fila("Notas", esc(c.notas || ""))) +
        contacto(c.telefono) + mapa +
      "</section>";

    // Progreso y acciones
    var idx = ESTADOS.indexOf(p.estado);
    var progreso = p.estado === "cancelado" ? "" : '<ol class="ped-prog">' + ESTADOS.map(function (e, i) {
      return '<li class="' + (i < idx ? "hecho" : i === idx ? "actual" : "") + '">' + esc(ESTADO_LABEL[e]) + "</li>";
    }).join("") + "</ol>";
    var acciones = '<label class="ped-corregir">Cambiar estado <select class="field__select" data-ped-corregir="' + esc(p.id) + '">' +
      ESTADOS.concat(p.estado === "cancelado" ? ["cancelado"] : []).map(function (e) {
        return '<option value="' + e + '"' + (e === p.estado ? " selected" : "") + ">" + esc(ESTADO_LABEL[e]) + "</option>";
      }).join("") + "</select></label>";
    if (p.estado !== "entregado" && p.estado !== "cancelado") acciones += '<button type="button" class="btn-danger" data-cancelar="' + esc(p.id) + '">Cancelar pedido</button>';
    if (puedeBorrarPedido(p)) acciones += '<button type="button" class="btn-link ped-borrar" data-ped-borrar="' + esc(p.id) + '" title="' + (esAliado() ? "Borrar este pedido cancelado" : "Borrar para siempre (pedidos de prueba)") + '">Borrar</button>';

    return (
      '<div class="pedido">' +
        progreso +
        (p.incidencia ? '<p class="ped-incidencia">' + esc(p.incidencia) + "</p>" : "") +
        '<div class="ped-cuerpo">' +
          '<section class="ped-bloque"><h4>Productos</h4><ul class="ped-items">' + lineas + "</ul>" + totales + "</section>" +
          entrega + cliente +
        "</div>" +
        '<footer class="ped-acciones">' + acciones + '<div class="ped-map-slot" data-map-slot="' + esc(p.id) + '"></div></footer>' +
      "</div>"
    );
  }

  /* ------------------------- Utilidades --------------------------- */
  // Teléfono → número de WhatsApp (Colombia por defecto).
  function telWa(tel) {
    var d = String(tel || "").replace(/\D/g, "");
    if (d.length === 10 && d[0] === "3") d = "57" + d;
    return d;
  }
  function pct(n, total) { return total ? Math.round((n / total) * 100) : 0; }
  function idBase(platoId) { return String(platoId || "").split("--")[0]; }

  /* ---------------------------- Ventas ---------------------------- */
  var ventasPedidos = [];

  // Fecha ISO desde la que se cuentan las ventas (medianoche de Colombia).
  function desdeRango(v) {
    var hoy = fechaColombia();
    function medianoche(fecha) { return new Date(fecha + "T00:00:00-05:00").toISOString(); }
    if (v === "hoy") return medianoche(hoy);
    if (v === "mes") return medianoche(hoy.slice(0, 8) + "01");
    if (v === "7" || v === "30") {
      var d = new Date(new Date(hoy + "T12:00:00-05:00").getTime() - (Number(v) - 1) * 86400000);
      return medianoche(fechaColombia(d));
    }
    return null;
  }

  /* --------------------------- Visitas ---------------------------- */
  // Contador anónimo de entradas a la tienda (solo lo ve el administrador).
  async function cargarVisitas() {
    var cont = $("#contVisitas");
    if (!cont) return;
    var rango = ($("#rangoVisitas") || {}).value || "7";
    var chk = $("#noContarVisitas");
    if (chk) { try { chk.checked = localStorage.getItem("ghost-sin-visitas") === "1"; } catch (e) { /* nada */ } }
    cont.innerHTML = '<p class="muted">Calculando visitas…</p>';
    try {
      var d = await window.Store.resumenVisitas(desdeRango(rango));
      if (!$("#contVisitas")) return;
      var kpis = [
        ["Visitas hoy", String(d.hoy || 0)],
        ["Personas hoy", String(d.personas_hoy || 0)],
        ["Visitas en el periodo", String(d.total || 0)],
        ["Personas en el periodo", String(d.personas || 0)],
      ];
      var html = '<div class="kpis">' + kpis.map(function (k) {
        return '<div class="kpi"><span class="kpi__etq">' + esc(k[0]) + '</span><strong class="kpi__val">' + esc(k[1]) + "</strong></div>";
      }).join("") + "</div>";

      if (!d.total) {
        html += '<div class="ventas-card"><p class="muted" style="margin:0">Aún no hay visitas registradas en este periodo. En cuanto alguien abra la tienda, aparecerá aquí.</p></div>';
        cont.innerHTML = html;
        return;
      }

      // Visitas por día
      var dias = Object.keys(d.por_dia || {}).sort().slice(-31);
      if (dias.length) {
        html += '<div class="ventas-card"><h3>Visitas por día</h3>' +
          barrasHTML(dias.map(function (x) { return [x.slice(8, 10) + "/" + x.slice(5, 7), Number(d.por_dia[x]) || 0]; }), function (n) { return n + (n === 1 ? " visita" : " visitas"); }) + "</div>";
      }

      // Horas con más entradas
      var horas = [];
      for (var h = 0; h < 24; h++) horas.push([h + "h", Number((d.por_hora || {})[h]) || 0]);
      if (horas.some(function (x) { return x[1] > 0; })) {
        html += '<div class="ventas-card"><h3>Horas con más visitas</h3>' +
          barrasHTML(horas, function (n) { return n + (n === 1 ? " visita" : " visitas"); }) + "</div>";
      }

      // Dispositivos y tipo de visitante
      var disp = Object.keys(d.dispositivos || {}).map(function (k) {
        var nombre = k === "movil" ? "Móvil" : k === "escritorio" ? "Computador" : "Otro";
        return { n: nombre, v: Number(d.dispositivos[k]) || 0 };
      }).sort(function (a, b) { return b.v - a.v; });
      var totDisp = disp.reduce(function (s, x) { return s + x.v; }, 0) || 1;
      var filasDisp = disp.map(function (x) {
        return '<div class="visita-disp"><span>' + esc(x.n) + '</span><strong>' + x.v + ' (' + Math.round(x.v / totDisp * 100) + '%)</strong></div>';
      }).join("");
      html += '<div class="ventas-card"><h3>¿Desde dónde entran?</h3>' + (filasDisp || '<p class="muted">Sin datos.</p>') +
        '<p class="muted visitas-nota">' + (d.nuevas || 0) + " entraron por primera vez · " + (d.recurrentes || 0) + " ya habían entrado antes.</p>" +
        (d.ultima ? '<p class="muted visitas-nota">Última visita: ' + esc(fechaCorta(d.ultima)) + " · " + esc(haceCuanto(d.ultima)) + "</p>" : "") +
        "</div>";

      cont.innerHTML = html;
    } catch (ex) {
      cont.innerHTML = ex && ex.code === "SIN_SQL"
        ? '<p class="aviso-sql aviso-sql--inline">El contador de visitas se activa cuando se ejecute <code>supabase/migraciones/005_visitas.sql</code> en Supabase (SQL Editor → Run).</p>'
        : '<p class="muted">No se pudieron cargar las visitas: ' + esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  async function cargarVentas() {
    var cont = $("#contVentas");
    if (!cont) return;
    cont.innerHTML = '<p class="muted">Calculando ventas…</p>';
    var rango = ($("#rangoVentas") || {}).value || "7";
    try {
      await window.Store.leerAjustes();
      ventasPedidos = await window.Store.listarPedidos("todos", desdeRango(rango));
      cont.innerHTML = ventasHTML(ventasPedidos, rango);
      publicarPopulares(ventasPedidos, rango);
    } catch (ex) {
      cont.innerHTML = '<p class="muted">No se pudieron cargar las ventas: ' + esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  /* Administración general: navegación agrupada y resumen con datos reales. */
  var gaVitrinaVista="portada", gaAjustesVista="horarios", gaResumenVersion=0;
  // Mapa privado. Solo se carga al abrirlo desde una sesión de administración.
  // Los borradores no sustituyen las tarifas que valida el servidor de pedidos.
  var mapaDialogo = null;
  function cerrarMapaGhost(){
    if(!mapaDialogo)return;
    var modal=mapaDialogo;
    if(modal.puedeCerrar && !modal.puedeCerrar())return;
    mapaDialogo=null;
    modal.close();modal.remove();
    document.documentElement.style.overflow=modal.overflowAnterior;
    if(location.hash==="#mapa")history.replaceState(history.state,"",location.pathname+location.search);
  }
  async function abrirMapaGhost(){
    if(perfil?.rol!=="admin" || elVistaPanel.hidden || mapaDialogo)return;
    document.body.classList.remove("ga-menu-open");
    $("#gaMenu")?.setAttribute("aria-expanded","false");
    var modal=document.createElement("dialog");
    mapaDialogo=modal;
    modal.id="gaMapa";
    modal.setAttribute("aria-label","Mapa de domicilios");
    modal.style.cssText="position:fixed;inset:0;margin:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;border:0;border-radius:0;background:#101216;color:white;overflow:hidden;box-sizing:border-box";
    modal.innerHTML='<div style="padding:20px"><button type="button" class="btn-copy">Volver al panel</button> <span role="status">Cargando mapa…</span></div>';
    modal.querySelector("button").onclick=cerrarMapaGhost;
    modal.addEventListener("cancel",function(e){e.preventDefault();cerrarMapaGhost();});
    modal.overflowAnterior=document.documentElement.style.overflow;
    document.documentElement.style.overflow="hidden";
    document.body.appendChild(modal);modal.showModal();
    if(location.hash!=="#mapa")history.replaceState(history.state,"","#mapa");
    var clave="mapa_sectores",datos=await window.Store.leerAjustes(true).catch(()=>null);
    if(mapaDialogo!==modal||perfil?.rol!=="admin"||elVistaPanel.hidden)return;
    var marco=document.createElement("iframe");
    marco.title="Editor del mapa de domicilios";
    marco.style.cssText="position:absolute;inset:0;width:100%;height:100%;border:0;display:block;visibility:hidden";
    var revision=datos?.[clave]?.revision || null;
    marco.mapaGhost={
      datos:datos?.[clave]?.sectores, conectado:!!datos,
      listo:function(puedeCerrar){
        modal.puedeCerrar=puedeCerrar;
        modal.querySelector("div").hidden=true;
        marco.style.visibility="visible";marco.focus();
      },
      cerrar:cerrarMapaGhost,
      guardar:async function(sectores){
        if(mapaDialogo!==modal||perfil?.rol!=="admin"||elVistaPanel.hidden)throw Error("sesion");
        var actual=await window.Store.leerAjustes(true);
        if(!actual)throw Error("conexion");
        if((actual[clave]?.revision||null)!==revision)throw Error("conflicto");
        var siguiente=new Date().toISOString();
        await window.Store.guardarAjuste(clave,{revision:siguiente,sectores:sectores});
        revision=siguiente;
      }
    };
    marco.srcdoc='<!doctype html><html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="css/mapa-admin.css?v=5ad936542b"></head><body><script src="js/mapa-admin.js?v=b9f7364418"></script></body></html>';
    modal.appendChild(marco);
    setTimeout(function(){if(mapaDialogo===modal&&!modal.puedeCerrar)modal.querySelector("span").textContent="El mapa está tardando. Revisa tu conexión y vuelve a abrirlo.";},10000);
  }
  window.addEventListener("hashchange",function(){
    if(location.hash==="#mapa")abrirMapaGhost();
    else if(mapaDialogo)cerrarMapaGhost();
  });

  function configurarAdminGeneral(){
    var nav=$(".panel-nav__principal");if(!nav||nav.dataset.gaOrganizado)return;
    nav.dataset.gaOrganizado="1";
    nav.querySelector('[data-tab="restaurantes"]').hidden = true;
    $("#tabVitrina").appendChild($("#tabRestaurantes"));
    var grupos=[
      ["Operación",[["resumen","Resumen","home"],["pedidos","Pedidos","cart"],["repartos","Repartos","bike"]]],
      ["Negocios",[["almuerzos","Corrientazos","cloche"],["empaques","Empaques","box"]]],
      ["Tienda",[["vitrina","Vitrina","store"],["@estado","Estados","play"],["@promo","Promociones","megaphone"]]],
      ["Análisis",[["ventas","Ventas","chart"],["clientes","Clientes","users"],["visitas","Visitas","eye"]]],
      ["Administración",[["laboratorio","Laboratorio de pruebas","tool"],["ajustes","Configuración","settings"]]]
    ];
    grupos.forEach(function(grupo){
      var box=document.createElement("div");box.className="ga-nav-group";
      var title=document.createElement("p");title.textContent=grupo[0];box.appendChild(title);
      grupo[1].forEach(function(item){var key=item[0],sel=key[0]==="@"?'[data-acceso="'+key.slice(1)+'"]':'[data-tab="'+key+'"]';var btn=nav.querySelector(sel);if(!btn)return;btn.querySelector("span").textContent=item[1];btn.querySelector("i").innerHTML=gaIcon(item[2]);box.appendChild(btn);});
      nav.appendChild(box);
    });
    var tienda=nav.querySelectorAll(".ga-nav-group")[2], admin=nav.querySelectorAll(".ga-nav-group")[4];
    function extra(box,label,icon,attr,value){var b=document.createElement("button");b.type="button";b.className="tab";b.setAttribute(attr,value);b.innerHTML="<i>"+gaIcon(icon)+"</i><span>"+label+"</span>";box.appendChild(b);}
    extra(tienda,"Especial de la semana","star","data-ga-vitrina","especial");extra(admin,"Mapa de domicilios","mapa","data-ga-mapa","abrir");extra(admin,"Tarifas","tag","data-ga-settings","tarifas");extra(admin,"Permisos","shield","data-ga-settings","permisos");
    // Mantener el acceso existente desde la ficha del establecimiento y los accesos rápidos.
    var disp=nav.querySelector('[data-acceso="disp"]');if(disp)disp.classList.add("ga-redundante");
    var right=$("#headerRight"),bar=document.createElement("div");bar.className="ga-header-tools";
    bar.innerHTML='<span class="ga-store-state" id="gaStoreState">Comprobando tienda…</span><button type="button" class="ga-maint" data-ga-vitrina="mantenimiento">'+gaIcon("tool")+' <span>Mantenimiento</span><i id="gaMaintSwitch" aria-hidden="true"></i></button><a class="ga-view-store" href="index.html" target="_blank" rel="noopener">Ver tienda</a>';
    right.prepend(bar);
    var avis=$("#btnAvisos");if(avis){avis.classList.add("ga-notify");} var user=$("#adminUser"), salir=$("#btnSalir");var cuenta=document.createElement("details");cuenta.className="ga-account";cuenta.innerHTML="<summary aria-label=\"Cuenta\">"+gaIcon("user")+"</summary><div></div>";right.appendChild(cuenta);cuenta.querySelector("div").append(user,salir);
    var title=document.createElement("div");title.className="ga-header-title";title.innerHTML='<strong>Panel de operación</strong><small>Administrador general</small>';$("#logoPanel").after(title);
    var menu=document.createElement("button");menu.type="button";menu.id="gaMenu";menu.className="ga-menu-btn";menu.innerHTML=gaIcon("menu");menu.setAttribute("aria-label","Abrir menú");menu.setAttribute("aria-expanded","false");$("#logoPanel").before(menu);
    menu.addEventListener("click",function(){var abierto=document.body.classList.toggle("ga-menu-open");menu.setAttribute("aria-expanded",String(abierto));});
    // Tocar fuera del menú lo cierra.
    document.addEventListener("click",function(e){if(!document.body.classList.contains("ga-menu-open")||e.target.closest(".panel-nav,#gaMenu,[data-ga-menu]"))return;document.body.classList.remove("ga-menu-open");menu.setAttribute("aria-expanded","false");});
    var dock=document.createElement("nav");dock.className="ga-mobile-dock";dock.setAttribute("aria-label","Accesos rápidos");dock.innerHTML='<button data-tab-ir="resumen">'+gaIcon("home")+'<small>Resumen</small></button><button data-tab-ir="pedidos">'+gaIcon("cart")+'<small>Pedidos</small></button><button data-tab-ir="vitrina">'+gaIcon("store")+'<small>Vitrina</small></button><button type="button" data-ga-menu>'+gaIcon("menu")+'<small>Más</small></button>';elVistaPanel.appendChild(dock);
  }
  function actualizarEstadoAdmin(c){
    var el=$("#gaStoreState"),sw=$("#gaMaintSwitch");if(!el)return;
    var activo=c?.activo===true;el.textContent=activo?"En mantenimiento":"Tienda abierta";el.classList.toggle("ga-maint-on",activo);if(sw)sw.classList.toggle("is-on",activo);
  }
  function seleccionarVitrinaGeneral() {
    if (perfil?.rol !== "admin") return;
    var portada = gaVitrinaVista === "portada";
    $("#vitrinaPrincipal").hidden = portada;
    $("#tabRestaurantes").hidden = !portada;
    var especial = $("#vitrinaHerramientas #ajEspecialAtemporal");
    var mantenimiento = $("#ajMantenimiento");
    if (especial) especial.hidden = gaVitrinaVista !== "especial";
    if (mantenimiento) mantenimiento.hidden = gaVitrinaVista !== "mantenimiento";
  }
  document.addEventListener("click",function(e){
    if(perfil?.rol!=="admin")return;
    if(e.target.closest("[data-ga-mapa]")){abrirMapaGhost();return;}
    if(e.target.closest("[data-ga-alertas]")){document.querySelector(".ga-alert-card")?.scrollIntoView({behavior:"smooth",block:"center"});return;}
    var v=e.target.closest("[data-ga-vitrina]");
    if (v) { cambiarTab("vitrina", v.dataset.gaVitrina); window.scrollTo(0,0); return; }
    if(e.target.closest("[data-ga-menu]")){var menu=$("#gaMenu");if(menu)menu.click();return;}
    var f=e.target.closest("[data-ga-settings]");if(f){gaAjustesVista=f.dataset.gaSettings; if(tabActual()!=="ajustes")cambiarTab("ajustes");else seleccionarAjustesGeneral();return;}
  });
  function seleccionarAjustesGeneral(){
    if(perfil?.rol!=="admin")return;
    var cont=$("#contAjustes");if(!cont||!$("#ajBarrios"))return;
    var vistas=[["horarios","Horarios",$("#contHorarios")],["general","Portada del enlace",$("#ajPortada")],["tarifas","Tarifas y comisión",$("#ajBarrios").closest(".aj-card"),$("#ajComision")?.closest(".aj-card")],["promos","Promociones de inicio",$("#ajPromos")?.closest(".aj-card")],["permisos","Permisos y aliados",$("#ajAliados")?.closest(".aj-card")]];
    var tabs=cont.querySelector(".ga-subnav");
    if(!tabs){tabs=document.createElement("div");tabs.className="ga-subnav";cont.prepend(tabs);}
    tabs.innerHTML=vistas.map(v=>'<button type="button" data-ga-settings="'+v[0]+'" aria-pressed="'+(v[0]===gaAjustesVista)+'">'+v[1]+'</button>').join("");
    vistas.forEach(v=>v.slice(2).forEach(el=>{if(el)el.hidden=v[0]!==gaAjustesVista;}));
  }
  function gaIcon(name){
    var paths={
      menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',phone:'<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
      chat:'<path d="M21 11.5a8.4 8.4 0 0 1-12.5 7.4L3 21l2-5.500A8.500 8.500 0 1 1 21 11.500Z"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.700 10.600 6.600-4M8.700 13.400l6.600 4"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
      mapa:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
      home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',cart:'<path d="M2 3h3l3 13h12l3-10H6M9 20h.01M19 20h.01"/><circle cx="9" cy="20" r="1.5"/><circle cx="19" cy="20" r="1.5"/>',
      bike:'<circle cx="5" cy="18" r="4"/><circle cx="19" cy="18" r="4"/><path d="m5 18 5-9 5 9h4l-4-13h4M8 9h5"/>',store:'<path d="M3 9l3-6h12l3 6M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9zM5 15v7h14v-7M10 22v-6h4v6"/>',cloche:'<path d="M2 18h20M4 16a8 8 0 0 1 16 0M12 5v2M2 21h20"/>',
      image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 3-3 5 5"/>',play:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',chart:'<path d="M4 20V12M10 20V7M16 20V3M22 20H2"/>',users:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-3a7 7 0 0 1 14 0v3M17 4a3 3 0 0 1 0 6M22 20v-3a6 6 0 0 0-4-5"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m9 2-1 4-4 1-2 4 3 3-1 4 4 3 4-2 4 2 4-3-1-4 3-3-2-4-4-1-1-4z"/>',tag:'<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1"/>',shield:'<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6"/>',alert:'<path d="M12 3 2 21h20zM12 9v5M12 17h.01"/>',box:'<path d="m12 2 10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',book:'<path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1zM12 5v16"/>',megaphone:'<path d="m3 9 15-6v18L3 15zM3 9v6H1V9zM6 16l2 6h4l-2-5M21 9v6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18"/>',tool:'<path d="m14 7 4-4a6 6 0 0 1-7 8L3 19l2 2 8-8a6 6 0 0 0 8-7l-4 4z"/>',bell:'<path d="M4 17h16l-2-3V8a6 6 0 0 0-12 0v6zM10 21h4"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',plus:'<path d="M12 4v16M4 12h16"/>'};
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.box)+'</svg>';
  }
  function resumenAdminHTML(lista){
    var v=calcularVentas(lista), activos=lista.filter(p=>!["cancelado","entregado"].includes(p.estado)), recibidos=activos.filter(p=>p.estado==="recibido"), reparto=activos.filter(p=>["listo","en-camino"].includes(p.estado));
    var locales=restaurantes.filter(r=>r.visible!==false), abiertos=locales.filter(r=>r.abierto!==false), agotados=locales.reduce((n,r)=>n+(r.carta||[]).reduce((m,sec)=>m+(sec.items||[]).filter(it=>it.agotado).length,0),0), sinPrecio=locales.reduce((n,r)=>n+contarSinPrecio(r),0);
    var dia=new Intl.DateTimeFormat("es-CO",{dateStyle:"full",timeZone:"America/Bogota"}).format(new Date());
    function link(t,tab){return '<button type="button" class="ga-link" data-tab-ir="'+tab+'">'+t+'</button>';}
    function card(cls,ico,title,tab,html){return '<section class="ga-card '+cls+'"><header><h3><i>'+gaIcon(ico)+'</i>'+title+'</h3>'+(tab?link(tab==="ventas"?"Ver ventas":"Ver todos",tab):"")+'</header>'+html+'</section>';}
    var rows=lista.slice().sort((a,b)=>new Date(b.creado_en)-new Date(a.creado_en)).slice(0,5).map(function(p){var nombres=Array.from(new Set((p.items||[]).map(it=>it.restaurante||it.restaurante_id).filter(Boolean)));return '<tr><td><b>'+esc(p.cliente?.nombre||"Sin nombre")+'</b><small>'+esc(p.codigo||"")+'</small></td><td>'+esc(nombres.join(", ")||"—")+'</td><td>'+esc(money((Number(p.total)||0)+(Number(p.cliente?.domicilio)||0)))+'</td><td><span class="ga-status ga-status-'+esc(p.estado)+'">'+esc(ESTADO_LABEL[p.estado]||p.estado)+'</span></td><td>'+botonAbrirPedido(p)+'</td></tr>';}).join("");
    var tabla='<div class="ga-table-wrap"><table class="ga-table"><thead><tr><th>Cliente</th><th>Negocio</th><th>Total</th><th>Estado</th><th></th></tr></thead><tbody>'+(rows||'<tr><td colspan="5" class="ga-empty-row">No hay pedidos de hoy.</td></tr>')+'</tbody></table></div>';
    var sinResp=recibidos.filter(pedidoSinRespuesta).length;
    var avisos=[["Pedidos sin respuesta hace más de "+MINUTOS_SIN_RESPUESTA+" min",sinResp,'data-tab-ir="pedidos"'],["Pedidos nuevos",recibidos.length-sinResp,'data-tab-ir="pedidos"'],["Negocios sin horario",localesSinHorario().length,'data-ga-settings="horarios"'],["Productos agotados",agotados,'data-tab-ir="restaurantes"'],["Productos sin precio",sinPrecio,'data-tab-ir="restaurantes"']].filter(a=>a[1]);
    var kpis=[["cart","Pedidos del día",v.pedidos,"No cancelados","pedidos"],["bike","Pedidos en reparto",reparto.length,"Listos o en camino","repartos"],["store","Establecimientos habilitados",abiertos.length+" / "+locales.length,(locales.length-abiertos.length)+(locales.length-abiertos.length===1?" cerrado":" cerrados"),"restaurantes"],["alert","Alertas pendientes",avisos.length,avisos.length===1?"Tema por revisar":"Temas por revisar","alertas"]];
    var alertas=avisos.length?avisos.map(a=>'<button class="ga-alert" '+a[2]+'><span>'+esc(a[0])+'</span><b>'+a[1]+'</b></button>').join(""):'<p class="ga-empty">Sin alertas de operación.</p>';
    var localesHTML=abiertos.length?'<div class="ga-local-grid">'+abiertos.slice(0,5).map(r=>'<button type="button" class="ga-local-tile" data-tab-ir="restaurantes"><i class="ga-live-dot"></i>'+(r.logo?'<img loading="lazy" src="'+esc(r.logo)+'" alt="">':'<span class="ga-local-inicial">'+esc(iniciales(r.nombre))+'</span>')+'<b>'+esc(r.nombre)+'</b></button>').join("")+'<button class="ga-local-tile" data-tab-ir="restaurantes"><b>Ver todos</b></button></div>':'<p class="ga-empty">No hay establecimientos habilitados.</p>';
    var repHTML=reparto.length?reparto.slice(0,3).map(p=>'<div class="ga-local"><span><b>'+esc(p.cliente?.nombre||p.codigo||"Pedido")+'</b><small>'+esc(p.cliente?.barrio||p.codigo||"")+'</small></span><span class="ga-status ga-status-'+esc(p.estado)+'">'+esc(ESTADO_LABEL[p.estado])+'</span></div>').join(""):'<div class="ga-reparto-empty">'+gaIcon("bike")+'<span>No hay pedidos listos ni en camino hoy.</span></div>';
    var acciones=[["cart","Gestionar pedidos","data-tab-ir","pedidos"],["book","Gestionar carta","data-acceso","disp"],["image","Subir estado","data-acceso","estado"],["megaphone","Crear promoción","data-acceso","promo"],["settings","Ajustes","data-tab-ir","ajustes"]];
    var horas=Array(24).fill(0);lista.filter(p=>p.estado!=="cancelado").forEach(p=>{var h=Number(new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hourCycle:"h23",timeZone:"America/Bogota"}).format(new Date(p.creado_en)));if(Number.isInteger(h)&&h>=0&&h<24)horas[h]+=Number(p.total)||0;});
    var acum=0, vals=horas.map(x=>(acum+=x)), max=Math.max(1,...vals), puntos=vals.map((x,i)=>(i*300/23).toFixed(1)+","+(76-x/max*65).toFixed(1)).join(" ");
    var grafico='<svg class="ga-sales-chart" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Valor de los pedidos acumulado por hora"><defs><linearGradient id="gaArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e7b22c" stop-opacity=".55"/><stop offset="1" stop-color="#e7b22c" stop-opacity=".03"/></linearGradient></defs><polygon points="0,80 '+puntos+' 300,80" fill="url(#gaArea)"/><polyline points="'+puntos+'" fill="none" stroke="#f7ce59" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
    return '<div class="ga-overview"><div class="ga-overview-heading"><div><h1>Resumen de operación</h1><p>Hoy, '+esc(dia)+'</p></div><button type="button" class="ga-refresh" data-tab-ir="resumen">Actualizar</button></div><div class="ga-kpis">'+kpis.map(k=>'<button type="button" class="ga-kpi ga-kpi-'+k[0]+'" '+(k[4]==="alertas"?'data-ga-alertas':'data-tab-ir="'+k[4]+'"')+'><i>'+gaIcon(k[0])+'</i><span><small>'+k[1]+'</small><strong>'+esc(k[2])+'</strong><em>'+k[3]+'</em></span></button>').join("")+'</div><div class="ga-overview-grid">'+card("ga-orders","cart","Pedidos del día","pedidos",tabla)+'<div class="ga-col ga-right">'+card("ga-delivery","users","Pedidos en reparto","repartos",repHTML)+card("ga-business","store","Establecimientos habilitados","restaurantes",localesHTML)+'</div>'+card("ga-sales-card","chart","Ventas del día","ventas",'<div class="ga-sales"><div><strong>'+esc(money(v.ventas+v.ventasPendientes))+'</strong><span>'+v.pedidos+(v.pedidos===1?' pedido · ':' pedidos · ')+v.entregados+' con entrega confirmada</span></div>'+grafico+'</div>')+card("ga-actions-card","bolt","Acciones rápidas",null,'<div class="ga-actions">'+acciones.map(a=>'<button type="button" '+a[2]+'="'+a[3]+'"><i>'+gaIcon(a[0])+'</i>'+a[1]+'</button>').join("")+'</div>')+card("ga-alert-card","alert","Atención requerida",null,alertas)+'</div></div>';
  }
  function botonAbrirPedido(p){return '<button type="button" class="ga-eye" data-ped-abrir="'+esc(p.codigo||"")+'" aria-label="Abrir pedido '+esc(p.codigo||"")+'">'+gaIcon("eye")+'</button>';}
  // Lleva a Pedidos con ese pedido ya buscado.
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-ped-abrir]");if(!b)return;
    $("#pedGrupo").value="todos";pedFecha="todos";pedEstado="todos";pedHora="todas";pedRest="";
    $("#pedBuscar").value=b.dataset.pedAbrir;pedBusca=textoBusquedaAdmin(b.dataset.pedAbrir);
    cambiarTab("pedidos");window.scrollTo(0,0);
  });
  function filaContacto(tel,extra){return '<div class="ped-enlaces">'+(tel?enlaceTarjeta("https://wa.me/"+telWa(tel),"chat","WhatsApp")+enlaceTarjeta("tel:+"+telWa(tel),"phone","Llamar"):"")+(extra||"")+'</div>';}
  async function cargarOperacion(tipo, panel) {
    if (perfil?.rol !== "admin") return;
    if(tipo==="resumen"){
      var version=++gaResumenVersion;
      panel.innerHTML='<h2 class="panel__title">Resumen de operación</h2><p role="status">Consultando pedidos…</p>';
      try{
        var hoy=await Store.listarPedidos("todos",desdeRango("hoy"),"codigo,estado,total,creado_en,items,cliente");
        if(version===gaResumenVersion&&!panel.hidden&&perfil?.rol==="admin")panel.innerHTML=resumenAdminHTML(hoy);
      }catch(e){if(version===gaResumenVersion&&!panel.hidden)panel.innerHTML='<h2>Resumen de operación</h2><p>No se pudieron cargar los datos.</p><button class="btn-copy" data-tab-ir="resumen">Reintentar</button>';}
      return;
    }
    var titulo = {resumen:"Resumen de operación",repartos:"Pedidos para reparto",clientes:"Clientes de los últimos 7 días"}[tipo];
    var cabecera = '<h2 class="panel__title">' + titulo + '</h2>';
    panel.innerHTML = cabecera + '<p role="status">Consultando pedidos…</p>';
    try {
      var lista = tipo === "repartos"
        ? (await Promise.all(["listo","en-camino"].map(estado=>Store.listarPedidos(estado,null,"codigo,estado,creado_en,total,cliente,items")))).flat()
        : await Store.listarPedidos("todos",desdeRango("7"),tipo === "clientes" ? "nombre:cliente->>nombre,tel:cliente->>telefono" : "estado,total,creado_en,items");
      if (panel.hidden || perfil?.rol !== "admin") return;
      if (tipo === "resumen") {
        var v = calcularVentas(lista);
        panel.innerHTML = cabecera + '<p>Últimos 7 días</p><div class="kpis">' +
          [["Pedidos",v.pedidos],["En curso",v.pendientes],["Entregados",v.entregados],["Ventas entregadas",money(v.ventas)]].map(([k,n])=>
            '<div class="kpi"><span>'+k+'</span><strong class="kpi__val">'+esc(n)+'</strong></div>').join("")+'</div>';
      } else if (tipo === "clientes") {
        var clientes = new Map();
        lista.forEach(function(p){
          var key = p.tel || p.nombre;
          if (!key) return;
          var c = clientes.get(key) || {nombre:p.nombre || "Cliente",tel:p.tel,n:0};
          c.n++; clientes.set(key,c);
        });
        panel.innerHTML = cabecera + (clientes.size ? '<ul class="dir-operacion">'+Array.from(clientes.values()).sort((a,b)=>b.n-a.n).map(c=>'<li><span><b>'+esc(c.nombre)+'</b><small>'+c.n+(c.n===1?' pedido':' pedidos')+'</small></span>'+filaContacto(c.tel)+'</li>').join("")+'</ul>' : '<p>Todavía no hay clientes con pedidos en este periodo.</p>');
      } else {
        panel.innerHTML = cabecera + (lista.length ? '<ul class="dir-operacion">'+lista.map(p=>'<li><span><b>'+esc(p.cliente?.nombre||p.codigo)+'</b><small>'+esc([p.cliente?.barrio,p.cliente?.direccion].filter(Boolean).join(" · ")||"Sin dirección")+'</small><small>'+esc(money((Number(p.total)||0)+(Number(p.cliente?.domicilio)||0)))+' · '+esc(p.codigo)+'</small><span class="ga-status ga-status-'+esc(p.estado)+'">'+esc(ESTADO_LABEL[p.estado])+'</span></span>'+filaContacto(p.cliente?.telefono,'<button type="button" class="ped-enlace" data-ped-abrir="'+esc(p.codigo)+'">Abrir</button>')+'</li>').join("")+'</ul>' : '<p>No hay pedidos listos ni en camino.</p>') + '<button class="btn-copy" data-tab-ir="pedidos">Gestionar pedidos</button>';
      }
    } catch (e) {
      panel.innerHTML = cabecera + '<p>No se pudieron cargar los datos.</p><button class="btn-copy" data-tab-ir="'+tipo+'">Reintentar</button>';
    }
  }

  function calcularVentas(lista) {
    // Lo cobrado (ventas, comisión, domicilios) = SOLO pedidos marcados "Entregado".
    // "valor" = todo lo pedido que no se canceló, esté o no marcado.
    // Lo demás (popularidad, horas pico) cuenta todo lo que no se canceló.
    var r = { pedidos: 0, cancelados: 0, entregados: 0, ventas: 0, domicilios: 0,
      pendientes: 0, ventasPendientes: 0,
      porRest: {}, porPlato: {}, porDia: {}, porHora: new Array(24).fill(0) };
    lista.forEach(function (p) {
      if (p.estado === "cancelado") { r.cancelados++; return; }
      r.pedidos++;
      var entregado = p.estado === "entregado";
      if (!entregado) { r.pendientes++; r.ventasPendientes += Number(p.total) || 0; }
      if (entregado) {
        r.entregados++;
        r.ventas += Number(p.total) || 0;
        var c = p.cliente || {};
        if (typeof c.domicilio === "number") r.domicilios += c.domicilio;
      }
      var dia = fechaColombia(new Date(p.creado_en));
      r.porDia[dia] = (r.porDia[dia] || 0) + (Number(p.total) || 0);
      try {
        var h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Bogota", hour: "2-digit", hourCycle: "h23" })
          .format(new Date(p.creado_en))) % 24;
        r.porHora[h]++;
      } catch (e) { r.porHora[new Date(p.creado_en).getHours()]++; }
      var restEnPedido = {};
      (p.items || []).forEach(function (it) {
        var rid = it.restaurante_id || it.restaurante || "?";
        var R = r.porRest[rid] || (r.porRest[rid] = { nombre: it.restaurante || rid, recibidos: 0, valor: 0, pedidos: 0, unidades: 0, ventas: 0 });
        R.valor += Number(it.subtotal) || 0;
        if (entregado) {
          R.unidades += Number(it.cantidad) || 0;
          R.ventas += Number(it.subtotal) || 0;
        }
        if (!restEnPedido[rid]) { R.recibidos++; if (entregado) R.pedidos++; restEnPedido[rid] = true; }
        if (/^(almuerzo|desayuno)-/.test(it.plato_id || "")) return; // el menú del día cambia cada día
        var kb = rid + "::" + idBase(it.plato_id);
        var P = r.porPlato[kb] || (r.porPlato[kb] = { rest: rid, item: idBase(it.plato_id), restNombre: it.restaurante,
          nombre: String(it.plato || "").replace(/\s*\(.*\)\s*$/, ""), unidades: 0, ventas: 0 });
        P.unidades += Number(it.cantidad) || 0;
        P.ventas += Number(it.subtotal) || 0;
      });
    });
    return r;
  }

  function barrasHTML(pares, formato) {
    var max = Math.max.apply(null, pares.map(function (x) { return x[1]; }).concat([1]));
    return '<div class="barras">' + pares.map(function (x) {
      return '<div class="barra" title="' + esc(x[0] + ": " + formato(x[1])) + '">' +
          '<div class="barra__valor" style="height:' + Math.max(2, Math.round((x[1] / max) * 100)) + '%"></div>' +
          '<span class="barra__etq">' + esc(x[0]) + "</span>" +
        "</div>";
    }).join("") + "</div>";
  }

  function ventasHTML(lista, rango) {
    var v = calcularVentas(lista);
    if (!lista.length) return '<p class="muted">Todavía no hay pedidos en este periodo.</p>';
    var filasRestVacias = !Object.keys(v.porRest).length;
    var aj = window.Store.ajustesDisponibles() ? (cacheAjustes().comision || 0) : 0;
    var comision = Number(aj) || 0;
    var kpis = [
      ["Valor de los pedidos", money(v.ventas + v.ventasPendientes)],
      ["Pedidos", String(v.pedidos)],
      ["Valor promedio", money(v.pedidos ? Math.round((v.ventas + v.ventasPendientes) / v.pedidos) : 0)],
      ["Entregas confirmadas", v.entregados + " · " + money(v.ventas)],
      ["Domicilios confirmados", money(v.domicilios)],
      ["Cancelados", String(v.cancelados)],
    ];
    if (comision) kpis.splice(1, 0, ["Comisión (" + comision + "%)", money(Math.round(v.ventas * comision / 100))]);
    var avisoPend = v.pendientes
      ? '<p class="aviso-sql aviso-sql--inline">Falta confirmar la entrega de ' + v.pendientes + (v.pendientes === 1 ? " pedido (" : " pedidos (") + esc(money(v.ventasPendientes)) + "). " +
        "La comisión solo cuenta los entregados: márcalos en Pedidos.</p>"
      : "";

    var rest = Object.keys(v.porRest).map(function (k) { return v.porRest[k]; })
      .sort(function (a, b) { return b.valor - a.valor; });
    var filasRest = rest.map(function (R) {
      return "<tr><td>" + esc(R.nombre) + "</td><td>" + R.recibidos + "</td><td>" + esc(money(R.valor)) + "</td><td>" + esc(money(R.ventas)) + "</td>" +
        (comision ? "<td>" + esc(money(Math.round(R.ventas * comision / 100))) + "</td>" : "") + "</tr>";
    }).join("");

    var platos = Object.keys(v.porPlato).map(function (k) { return v.porPlato[k]; })
      .sort(function (a, b) { return b.unidades - a.unidades || b.ventas - a.ventas; }).slice(0, 10);

    var dias = Object.keys(v.porDia).sort();
    var graficoDias = dias.length > 1
      ? '<div class="ventas-card"><h3>Valor de los pedidos por día</h3>' +
          barrasHTML(dias.map(function (d) { return [d.slice(8, 10) + "/" + d.slice(5, 7), v.porDia[d]]; }), money) + "</div>"
      : "";
    var horas = [];
    for (var h = 6; h < 24; h++) horas.push([(h % 12 || 12) + (h < 12 ? "a" : "p"), v.porHora[h]]);

    return avisoPend + '<div class="kpis">' + kpis.map(function (k) {
        return '<div class="kpi"><span class="kpi__etq">' + esc(k[0]) + '</span><strong class="kpi__val">' + esc(k[1]) + "</strong></div>";
      }).join("") + "</div>" +
      graficoDias +
      '<div class="ventas-grid">' +
        '<div class="ventas-card"><h3>Por restaurante</h3><div class="tabla-scroll"><table class="tabla">' +
          "<thead><tr><th>Restaurante</th><th>Pedidos</th><th>Valor</th><th>Entregado</th>" + (comision ? "<th>Comisión</th>" : "") + "</tr></thead>" +
          "<tbody>" + (filasRestVacias ? '<tr><td colspan="5" class="muted">Aún no hay pedidos.</td></tr>' : filasRest) + "</tbody></table></div>" +
          (comision ? "" : '<p class="muted" style="font-size:.82rem">Configura tu % de comisión en Ajustes para ver cuánto le corresponde a Ghost de cada aliado.</p>') +
        "</div>" +
        '<div class="ventas-card"><h3>Platos más vendidos</h3><ol class="top-platos">' +
          platos.map(function (P) {
            return "<li><span>" + esc(P.nombre) + ' <span class="muted">· ' + esc(P.restNombre) + "</span></span><strong>" + P.unidades + "</strong></li>";
          }).join("") + "</ol>" +
          '<p class="muted" style="font-size:.82rem" id="notaPopulares"></p>' +
        "</div>" +
      "</div>" +
      '<div class="ventas-card"><h3>Horas con más pedidos</h3>' +
        barrasHTML(horas, function (n) { return n + (n === 1 ? " pedido" : " pedidos"); }) + "</div>";
  }

  function cacheAjustes() {
    return window.Store._ajustesCache ? window.Store._ajustesCache() : {};
  }

  // Publica en la tienda la sección "Lo más pedido" con los datos del periodo.
  async function publicarPopulares(lista, rango) {
    var nota = $("#notaPopulares");
    if (rango === "hoy") { if (nota) nota.textContent = "Elige 7 días o más para actualizar “Lo más pedido” en la tienda."; return; }
    if (window.Store.ajustesDisponibles() === false) {
      if (nota) nota.textContent = "Ejecuta supabase/migraciones/003_mejoras.sql para mostrar estos platos en la tienda como “Lo más pedido”.";
      return;
    }
    var v = calcularVentas(lista);
    var top = Object.keys(v.porPlato).map(function (k) { return v.porPlato[k]; })
      .sort(function (a, b) { return b.unidades - a.unidades; });
    // Máximo 2 por negocio: la portada se reparte entre todos.
    top = limitarPorLocal(top, 2, function (P) { return P.rest; }).slice(0, 8)
      .map(function (P) { return { rest: P.rest, item: P.item, veces: P.unidades }; });
    if (top.length < 3) { if (nota) nota.textContent = "Con al menos 3 platos vendidos aparecerá “Lo más pedido” en la tienda."; return; }
    var antes = JSON.stringify(cacheAjustes().populares || []);
    try {
      if (antes !== JSON.stringify(top)) await window.Store.guardarAjuste("populares", top);
      if (nota) nota.textContent = "✓ Estos platos se muestran en la tienda como “Lo más pedido”.";
    } catch (ex) {
      if (nota) nota.textContent = ex.message || "No se pudo publicar en la tienda.";
    }
  }

  function descargarCsv() {
    if (!ventasPedidos.length) { toast("No hay pedidos en este periodo", true); return; }
    var cab = ["fecha", "codigo", "estado", "cliente", "telefono", "barrio", "direccion", "pago",
      "restaurante", "plato", "cantidad", "precio_unitario", "subtotal", "total_productos", "domicilio", "ubicacion", "tipo", "recibe", "telefono_recibe", "referencia"];
    function celda(x) {
      x = x == null ? "" : String(x);
      // Evita que Excel ejecute como fórmula lo que escribió un cliente (=, +, -, @).
      if (/^[=+\-@\t\r]/.test(x) && !/^-?\d+(\.\d+)?$/.test(x)) x = "'" + x;
      return /[;"\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
    }
    var filas = [cab.join(";")];
    ventasPedidos.forEach(function (p) {
      var c = p.cliente || {};
      (p.items && p.items.length ? p.items : [{}]).forEach(function (it) {
        filas.push([fechaColombia(new Date(p.creado_en)) + " " + new Date(p.creado_en).toLocaleTimeString("es-CO", { timeZone: "America/Bogota", hour: "2-digit", minute: "2-digit" }),
          p.codigo, p.estado, c.nombre, c.telefono, c.barrio, c.direccion, c.pago,
          it.restaurante, it.plato, it.cantidad, it.precio_unit, it.subtotal, p.total,
          typeof c.domicilio === "number" ? c.domicilio : "",
          ubicacionValida(c.ubicacion) ? "https://maps.google.com/?q=" + c.ubicacion.lat + "," + c.ubicacion.lng : "",
          c.modo === "regalo" ? "regalo" : "personal",
          c.destinatario ? c.destinatario.nombre : "", c.destinatario ? c.destinatario.telefono : "",
          c.destinatario ? c.destinatario.referencia : ""].map(celda).join(";"));
      });
    });
    var blob = new Blob(["\ufeff" + filas.join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ventas-servicios-ghost-" + fechaColombia() + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------------------------- Ajustes --------------------------- */
  var ajLocal = null; // copia editable { barrios: [], promos: [], comision: 0 }

  async function pintarAjustes() {
    var cont = $("#contAjustes");
    if (!cont) return;
    cont.innerHTML = '<p class="muted">Cargando…</p>';
    var a = (await window.Store.leerAjustes(true)) || {};
    ajLocal = {
      barrios: ((a.domicilios && a.domicilios.barrios) || []).map(function (b) { return { n: b.n, p: b.p }; }),
      horarios: ((a.domicilios && a.domicilios.horarios) || []).map(function (h) { return { desde: h.desde, hasta: h.hasta, p: h.p }; }),
      promos: Array.isArray(a.promos) ? a.promos.slice()
        : (typeof PROMOCIONES !== "undefined" ? PROMOCIONES.map(function (p) { return Object.assign({ activo: true }, p); }) : []),
      comision: Number(a.comision) || 0,
    };
    renderAjustes();
    asegurarPortadaEnlace();
    cargarAliados();
  }

  function opcionesRestaurantes(sel) {
    return '<option value="">— Ninguno —</option>' + restaurantes.map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (r.id === sel ? " selected" : "") + ">" + esc(r.nombre) + "</option>";
    }).join("");
  }

  function renderAjustes() {
    var sinSql = window.Store.ajustesDisponibles() === false;
    var avisoSql = sinSql ? '<p class="aviso-sql aviso-sql--inline">Para guardar esto, ejecuta <code>supabase/migraciones/003_mejoras.sql</code> en Supabase (una sola vez).</p>' : "";
    var a = ajLocal;
    $("#contAjustes").innerHTML =
      portadaEnlaceHTML() +
      // Domicilios
      '<section class="aj-card">' +
        "<h3>Domicilio por barrio</h3>" +
        '<p class="muted">El cliente elige su barrio al pedir y ve el valor del domicilio y el total a pagar. ' +
          "Si su barrio no está en la lista, se confirma por WhatsApp. Déjala vacía para confirmar siempre por WhatsApp.</p>" +
        avisoSql +
        '<div class="aj-filas" id="ajBarrios">' + (a.barrios.length ? a.barrios.map(function (b, i) {
          return '<div class="aj-fila" data-barrio="' + i + '">' +
              '<input class="field__input" data-b-n value="' + esc(b.n || "") + '" placeholder="Barrio" />' +
              '<input class="field__input aj-precio" data-b-p type="number" min="0" step="500" value="' + esc(b.p != null ? b.p : "") + '" placeholder="Valor" />' +
              '<button type="button" class="btn-danger btn-sm" data-aj="del-barrio" data-i="' + i + '" aria-label="Quitar barrio">✕</button>' +
            "</div>";
        }).join("") : '<p class="muted">Aún no hay barrios.</p>') + "</div>" +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-aj="add-barrio">+ Agregar barrio</button>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-barrios">Guardar domicilios</button>' +
        "</div>" +
        '<details class="aj-pegar"><summary>Pegar una lista de barrios</summary>' +
          '<textarea class="field__textarea" id="ajPegarBarrios" rows="4" placeholder="Centro - 3000&#10;El Progreso - 4000&#10;Villa del Río 5.000"></textarea>' +
          '<button type="button" class="btn-copy btn-sm" data-aj="pegar-barrios">Agregar estos barrios</button>' +
        "</details>" +
        // Domicilio por horario
        '<h3 class="aj-sub">Domicilio por horario <span class="muted">(opcional)</span></h3>' +
        '<p class="aj-horario-nota">Cuando el pedido entra dentro de un rango, ese valor manda sobre el del barrio. ' +
          "Sirve para cobrar más de noche. Si el pedido entra fuera de todos los rangos, se usa el valor del barrio.</p>" +
        '<div class="aj-filas" id="ajHorarios">' + ((a.horarios || []).length ? a.horarios.map(function (h, i) {
          return '<div class="aj-fila" data-horario="' + i + '">' +
              '<input class="field__input aj-hora" data-h-desde type="time" value="' + esc(h.desde || "") + '" aria-label="Desde" />' +
              '<span class="muted">a</span>' +
              '<input class="field__input aj-hora" data-h-hasta type="time" value="' + esc(h.hasta || "") + '" aria-label="Hasta" />' +
              '<input class="field__input aj-precio" data-h-p type="number" min="0" step="500" value="' + esc(h.p != null ? h.p : "") + '" placeholder="Valor" aria-label="Valor" />' +
              '<button type="button" class="btn-danger btn-sm" data-aj="del-horario" data-i="' + i + '" aria-label="Quitar horario">✕</button>' +
            "</div>";
        }).join("") : '<p class="muted">Sin horarios: se usa el valor del barrio a cualquier hora.</p>') + "</div>" +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-aj="add-horario">+ Agregar horario</button>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-barrios">Guardar domicilios</button>' +
          '<button type="button" class="btn-copy btn-sm" data-ga-mapa="abrir">Ver mapa de domicilios</button>' +
        "</div>" +
      "</section>" +

      // Promociones
      '<section class="aj-card">' +
        "<h3>Promociones del inicio</h3>" +
        '<p class="muted">Se muestran en la franja de la tienda. Si eliges un restaurante, al tocarla se abre su carta.</p>' +
        avisoSql +
        '<div class="aj-filas" id="ajPromos">' + (a.promos.length ? a.promos.map(function (p, i) {
          return '<div class="aj-promo" data-promo="' + i + '">' +
              '<input type="hidden" data-p-emoji value="' + esc(p.emoji || "") + '" />' +
              '<input class="field__input" data-p-titulo value="' + esc(p.titulo || "") + '" placeholder="Título (ej. 2x1 en hamburguesas)" />' +
              '<input class="field__input" data-p-texto value="' + esc(p.texto || "") + '" placeholder="Texto corto" />' +
              '<select class="field__input field__select" data-p-rest aria-label="Restaurante">' + opcionesRestaurantes(p.rest) + "</select>" +
              '<label class="agotado-check"><input type="checkbox" data-p-activo' + (p.activo !== false ? " checked" : "") + " /> Visible</label>" +
              '<button type="button" class="btn-danger btn-sm" data-aj="del-promo" data-i="' + i + '" >Quitar</button>' +
            "</div>";
        }).join("") : '<p class="muted">No hay promociones.</p>') + "</div>" +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-aj="add-promo">+ Agregar promoción</button>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-promos">Guardar promociones</button>' +
        "</div>" +
      "</section>" +

      // Comisión
      '<section class="aj-card">' +
        "<h3>Comisión de Servicios Ghost</h3>" +
        '<p class="muted">Porcentaje que cobras a los restaurantes sobre sus ventas. Se usa en la pestaña Ventas.</p>' +
        avisoSql +
        '<div class="inline-actions">' +
          '<input class="field__input aj-precio" id="ajComision" type="number" min="0" max="100" step="0.5" value="' + esc(a.comision || "") + '" placeholder="Ej: 10" />' +
          '<span class="muted">%</span>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-comision">Guardar comisión</button>' +
        "</div>" +
      "</section>" +

      // Aliados
      '<section class="aj-card">' +
        "<h3>Cuentas de restaurantes aliados</h3>" +
        '<p class="muted">Cada aliado entra a este mismo panel con su correo y <strong>solo</strong> puede editar su carta, ' +
          "marcar agotados, cambiar su horario, publicar su menú del día y atender sus propios pedidos. No ve los pedidos ni las ventas de los demás.</p>" +
        '<ol class="muted aj-pasos">' +
          "<li>En Supabase → <em>Authentication → Users → Add user</em>, crea la cuenta con el correo del aliado y una contraseña (marca <em>Auto Confirm User</em>).</li>" +
          "<li>Aquí abajo escribe ese correo, elige su restaurante y toca <strong>Dar acceso</strong>.</li>" +
          "<li>Pásale al aliado el enlace del panel, su correo y su contraseña.</li>" +
        "</ol>" +
        '<div class="aj-fila">' +
          '<input class="field__input" id="ajAliadoEmail" type="email" placeholder="correo@del-aliado.com" />' +
          '<select class="field__input field__select" id="ajAliadoRest" aria-label="Restaurante">' + opcionesRestaurantes("") + "</select>" +
          '<button type="button" class="btn-primary btn-sm" data-aj="asignar">Dar acceso</button>' +
        "</div>" +
        '<div id="ajAliados" class="aj-aliados"><p class="muted">Cargando aliados…</p></div>' +
      "</section>";
    seleccionarAjustesGeneral();
  }

  // Pasa lo escrito en pantalla a ajLocal (para no perderlo al repintar).
  function leerAjustesDOM() {
    if (!ajLocal) return;
    var bs = [];
    document.querySelectorAll("#ajBarrios [data-barrio]").forEach(function (f) {
      bs.push({ n: f.querySelector("[data-b-n]").value.trim(), p: Number(f.querySelector("[data-b-p]").value) || 0 });
    });
    if (document.querySelector("#ajBarrios")) ajLocal.barrios = bs;
    var hs = [];
    document.querySelectorAll("#ajHorarios [data-horario]").forEach(function (f) {
      hs.push({
        desde: f.querySelector("[data-h-desde]").value,
        hasta: f.querySelector("[data-h-hasta]").value,
        p: Number(f.querySelector("[data-h-p]").value) || 0,
      });
    });
    if (document.querySelector("#ajHorarios")) ajLocal.horarios = hs;
    var ps = [];
    document.querySelectorAll("#ajPromos [data-promo]").forEach(function (f) {
      ps.push({
        emoji: f.querySelector("[data-p-emoji]").value.trim(),
        titulo: f.querySelector("[data-p-titulo]").value.trim(),
        texto: f.querySelector("[data-p-texto]").value.trim(),
        rest: f.querySelector("[data-p-rest]").value || "",
        activo: f.querySelector("[data-p-activo]").checked,
      });
    });
    if (document.querySelector("#ajPromos")) ajLocal.promos = ps;
    var c = $("#ajComision");
    if (c) ajLocal.comision = Number(c.value) || 0;

  }

  /* ------------- Portada del enlace (vista previa al compartir) ------------- */
  function portadaEnlaceHTML() {
    var url = window.Store.urlPortadaEnlace ? window.Store.urlPortadaEnlace() : "";
    return '<section class="aj-card" id="ajPortada">' +
      "<h3>Portada del enlace</h3>" +
      '<p class="muted">Es la imagen que sale cuando compartes el enlace de la tienda por WhatsApp, Facebook o Instagram. ' +
        "Se recorta sola a 1200 × 630 (horizontal). Pon lo importante en el centro.</p>" +
      '<figure class="og-prev"><img id="ajPortadaImg" src="' + esc(url ? url + "?t=" + Date.now() : "assets/og.jpg") + '" alt="Portada actual del enlace" ' +
        'data-respaldo="assets/og.jpg" />' +
        '<figcaption class="og-prev__txt"><strong>Servicios Ghost · Domicilios en Cartagena del Chairá</strong>' +
        "<span>servicioghost.es</span></figcaption></figure>" +
      '<div class="inline-actions">' +
        '<label class="btn-primary btn-sm" style="cursor:pointer">Cambiar portada<input type="file" accept="image/*" hidden id="ajPortadaFile" /></label>' +
        '<button type="button" class="btn-copy btn-sm" data-aj="portada-original">Volver a la original</button>' +
      "</div>" +
      '<p class="muted plato-opc__ayuda">WhatsApp guarda la vista previa un tiempo: los enlaces que ya compartiste pueden seguir mostrando la anterior. ' +
        "Para ver la nueva ya, comparte <code>servicioghost.es/?v=2</code> (cambia el número cada vez).</p>" +
    "</section>";
  }
  // Recorta y ajusta cualquier imagen a 1200 × 630 JPEG (lo que piden WhatsApp y Facebook).
  function imagenParaEnlace(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        // WhatsApp solo muestra la foto GRANDE si es horizontal y pesa poco
        // (menos de ~300 KB). Bajamos la calidad, y si hace falta el tamaño, hasta lograrlo.
        var LIMITE = 250 * 1024;
        var pasos = [[1200, 0.85], [1200, 0.75], [1200, 0.65], [1200, 0.55], [1000, 0.6], [900, 0.55], [800, 0.5]];
        function intento(i) {
          var W = pasos[i][0], H = Math.round(W * 630 / 1200), c = document.createElement("canvas");
          c.width = W; c.height = H;
          var ctx = c.getContext("2d");
          ctx.fillStyle = "#0b0b0b"; ctx.fillRect(0, 0, W, H);
          var e = Math.max(W / img.naturalWidth, H / img.naturalHeight);
          var w = img.naturalWidth * e, h = img.naturalHeight * e;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
          c.toBlob(function (b) {
            if (!b) { reject(new Error("No se pudo preparar la imagen")); return; }
            if (b.size > LIMITE && i < pasos.length - 1) { intento(i + 1); return; }
            b._ancho = W; b._alto = H;
            resolve(b);
          }, "image/jpeg", pasos[i][1]);
        }
        intento(0);
      };
      img.onerror = function () { reject(new Error("Ese archivo no es una imagen que el navegador pueda abrir (prueba con JPG o PNG).")); };
      img.src = src;
    });
  }
  async function cambiarPortadaEnlace(src, okMsg) {
    var img = $("#ajPortadaImg");
    try {
      var blob = await imagenParaEnlace(src);
      var url = await window.Store.subirPortadaEnlace(blob);
      if (img) img.src = url + "?t=" + Date.now();
      toast(okMsg);
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo cambiar la portada", true);
    }
  }
  document.addEventListener("change", function (e) {
    var f = e.target;
    if (!f || f.id !== "ajPortadaFile" || !f.files || !f.files[0]) return;
    var u = URL.createObjectURL(f.files[0]);
    toast("Subiendo portada…");
    cambiarPortadaEnlace(u, "Portada del enlace cambiada ✓").then(function () { URL.revokeObjectURL(u); f.value = ""; });
  });
  // Si la portada aún no está en la nube (primera vez), se sube la original para que el enlace nunca quede sin imagen.
  async function asegurarPortadaEnlace() {
    var url = window.Store.urlPortadaEnlace && window.Store.urlPortadaEnlace();
    if (!url || !window.Store.subirPortadaEnlace) return;
    try {
      var r = await fetch(url, { method: "HEAD", cache: "no-store" });
      if (r.ok) return;
      if (r.status !== 400 && r.status !== 404) return;
      await cambiarPortadaEnlace("assets/og.jpg", "Portada del enlace lista ✓");
    } catch (e) { /* sin conexión: se intenta la próxima vez */ }
  }

  /* ------------------ Modo vitrina (lanzamiento) ------------------ */
  // Por un tiempo la tienda muestra SOLO los negocios elegidos (y se puede pedir).
  // Se apaga sola a la hora fijada. Las horas son de Colombia (UTC-5).
  var VIT_MSG_DEF = "Muy pronto más negocios en Servicios Ghost";
  var vitrinaPublicada = null, vitrinaBorrador = null, vitrinaGuardando = false;
  function isoCol(fecha, hora) { return fecha ? fecha + "T" + (hora || "00:00") + ":00-05:00" : ""; }
  function partesCol(iso) {
    var t = Date.parse(iso || "");
    if (isNaN(t)) return { f: "", h: "" };
    var d = new Date(t - 5 * 3600000).toISOString();
    return { f: d.slice(0, 10), h: d.slice(11, 16) };
  }
  async function cargarVitrinaPrincipal() {
    var panel = $("#vitrinaHerramientas");
    panel.textContent = "Cargando la vitrina…";
    var ajustes = await window.Store.leerAjustes();
    if (!ajustes) {
      panel.textContent = "No se pudo cargar la configuración.";
      if (!vitrinaBorrador) $("#dirCambios").textContent = "No se pudo cargar la vitrina. Recarga para reintentar.";
      return;
    }
    panel.innerHTML = mantenimientoAdminHTML(ajustes.vitrina?.mantenimiento || {}) + especialAtemporalAdminHTML(Object.assign({}, ajustes.vitrina?.especialAtemporal || {}, restPorId("atemporal")?.promo?.especialAtemporal || {}, {activo: ajustes.vitrina?.especialAtemporal?.activo !== false && restPorId("atemporal")?.promo?.especialAtemporal?.activo !== false}));
    conectarEspecial();
    if (perfil?.rol === "admin") {
      if (!vitrinaBorrador) {
        vitrinaPublicada = modeloVitrina(ajustes.vitrina || {});
        vitrinaBorrador = structuredClone(vitrinaPublicada);
      }
      renderControlesVitrina();
      directorio.pintar();
      actualizarEstadoAdmin(ajustes.vitrina?.mantenimiento);
      seleccionarVitrinaGeneral();
    }
  }

  function mantenimientoAdminHTML(c) {
    return '<section class="aj-card" id="ajMantenimiento"><h2 class="panel__title">Modo mantenimiento de la tienda</h2><p class="muted">Suspende temporalmente el acceso de clientes. Tú y los restaurantes con sesión podrán revisar los cambios. No se enviarán pedidos reales desde la tienda mientras esté activo.</p><p id="ajMantEstado" role="status" class="mant-estado">'+(c.activo?"Mantenimiento activo":"Tienda abierta")+'</p><label class="vit-campo">Mensaje al cliente<textarea id="ajMantMensaje" class="field__input" maxlength="220" rows="2" placeholder="Estamos realizando algunas modificaciones. Volveremos pronto.">'+esc(c.mensaje||"")+'</textarea></label><div class="inline-actions"><button type="button" class="btn-primary" data-aj="activar-mantenimiento" '+(c.activo?"disabled":"")+'>Activar mantenimiento</button><button type="button" class="btn-copy" data-aj="desactivar-mantenimiento" '+(!c.activo?"disabled":"")+'>Reabrir tienda</button><a class="btn-copy" href="index.html" target="_blank" rel="noopener">Ver tienda / vista de prueba</a></div></section>';
  }
  async function guardarMantenimiento(boton,activo){
    if(perfil?.rol!=="admin"||perfil.legado)return;
    if(activo&&!confirm("¿Activar mantenimiento? Los clientes no podrán hacer pedidos hasta que reabras la tienda."))return;
    boton.disabled=true;
    try{
      var actual=await window.Store.leerAjustes(true);
      if(!actual)throw Error("No se pudo leer la configuración actual.");
      var cfg={activo:activo,mensaje:$("#ajMantMensaje").value.trim().slice(0,220)};
      await window.Store.guardarAjuste("vitrina",Object.assign({},actual.vitrina||{},{mantenimiento:cfg}));
      var respuesta=await fetch(SUPABASE_URL+"/rest/v1/ajustes?select=valor&clave=eq.vitrina",{headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY},cache:"no-store"});
      if(!respuesta.ok)throw Error("Guardado, pero no se pudo verificar la lectura pública.");
      var filas=await respuesta.json();
      if(filas[0]?.valor?.mantenimiento?.activo!==activo)throw Error("Guardado, pero el estado público no coincide. Revisa las políticas de Supabase.");
      toast(activo?"Mantenimiento activo ✓":"Tienda abierta ✓");
    }catch(e){toast(e.message||"No se pudo guardar mantenimiento",true);}
    finally{boton.disabled=false;cargarVitrinaPrincipal();}
  }

  async function pintarEspecialAliado() {
    if (!esAliado() || perfil.restaurante_id !== "atemporal") return;
    var zona = $("#tabEspecial");
    var local = restPorId("atemporal");
    if (!local) { zona.textContent = "Cargando tu carta…"; return; }
    var a = await window.Store.leerAjustes();
    zona.innerHTML = especialAtemporalAdminHTML(Object.assign({}, a?.vitrina?.especialAtemporal || {}, local.promo?.especialAtemporal || {}));
    conectarEspecial();
  }

  function especialAtemporalAdminHTML(c) {
    var local = restPorId("atemporal");
    var items = (local?.carta || []).flatMap(function (sec) {
      return (sec.items || []).filter(function(it){return it.n && Number(it.p)>0 && !it.agotado;}).map(function(it){return Object.assign({},it,{categoria:sec.sec});});
    });
    var categorias = Array.from(new Set(items.map(function(it){return it.categoria;})));
    var seleccion = Array.isArray(c.productos) ? c.productos : [];
    return '<section class="aj-card" id="ajEspecialAtemporal"><h2 class="panel__title">Especial de la semana · Atemporal Coffee</h2>' +
      '<p class="muted">Personaliza el espacio de Atemporal en la portada de Servicios Ghost.</p><div class="at-editor"><div class="at-controls">' +
      '<label class="vit-on"><span><input type="checkbox" id="atAdminActivo"' + (c.activo !== false ? " checked" : "") + '> Mostrar mi especial en Servicios Ghost</span></label>' +
      '<div class="at-switches"><label><span><input type="checkbox" id="atAdminBanner"' + (c.banner !== false ? " checked" : "") + '> Mostrar banner</span></label>' +
      '<label><span><input type="checkbox" id="atAdminRecomendaciones"' + (c.recomendaciones !== false ? " checked" : "") + '> Mostrar recomendaciones</span></label></div>' +
      '<label>Título<input class="field__input" id="atAdminTitulo" maxlength="70" value="' + esc(c.titulo || "Especial de la semana") + '"></label>' +
      '<label>Mensaje promocional<input class="field__input" id="atAdminMensaje" maxlength="140" value="' + esc(c.mensaje || "") + '" placeholder="Refresca tu semana con nuestros Iced Ginger"></label>' +
      '<label>Imagen principal<select class="field__input" id="atAdminPortada"><option value="">Automática</option>' +
      items.filter(function(it){return it.foto;}).map(function(it){return '<option value="' + esc(it.id) + '" data-foto="' + esc(it.foto) + '"' + (c.portada === it.id ? " selected" : "") + '>' + esc(it.n) + '</option>';}).join("") + '</select></label>' +
      '<div class="at-upload"><input type="hidden" id="atFotoPersonalizada" value="' + esc(c.fotoPersonalizada || "") + '"><label for="atFotoArchivo">Subir foto personalizada del banner</label><small class="muted">Medida recomendada: 900 × 1200 px (vertical, proporción 3:4). Centra el producto y deja espacio alrededor para evitar recortes en celulares y computadores.</small><input class="field__input" type="file" id="atFotoArchivo" accept="image/jpeg,image/png,image/webp"><div class="inline-actions"><button type="button" class="btn-copy btn-sm" id="atQuitarFoto">Quitar foto personalizada</button><small id="atFotoEstado" role="status">' + (c.fotoPersonalizada ? "Foto personalizada seleccionada" : "JPG, PNG o WebP · máximo 10 MB") + '</small></div></div>' +
      '<label><span><input type="checkbox" id="atAdminAuto"' + (!Array.isArray(c.productos) ? " checked" : "") + '> Selección automática de recomendaciones</span></label></div>' +
      '<div><p class="muted">Vista previa del banner</p><div class="at-preview" id="atPreview"><img id="atPreviewFoto" alt="" hidden><span class="at-preview-tag" id="atPreviewTitulo"></span><h2>ATEMPORAL COFFEE</h2><p id="atPreviewMensaje"></p><div class="at-preview-actions"><span>Ver carta</span><span>Pedir ahora</span></div></div><p class="muted" id="atPreviewEstado"></p></div></div>' +
      '<h3>Productos recomendados (máximo 3)</h3><div class="at-tools"><input type="search" class="field__input" id="atBuscar" placeholder="Buscar producto…"><select class="field__input" id="atCategoria" aria-label="Categoría"><option value="">Todas las categorías</option>' +
      categorias.map(function(cat){return '<option value="' + esc(cat) + '">' + esc(cat) + '</option>';}).join("") + '</select><strong id="atContador"></strong></div><div class="at-products">' +
      items.map(function(it){return '<label class="at-tile" data-at-nombre="' + esc(it.n.toLowerCase()) + '" data-at-categoria="' + esc(it.categoria) + '"><input type="checkbox" data-at-producto value="' + esc(it.id) + '" data-foto="' + esc(it.foto || "") + '"' + (seleccion.includes(it.id) ? " checked" : "") + '>' +
      (it.foto ? '<img src="' + esc(it.foto) + '" alt="" loading="lazy">' : '<span class="at-no-photo"></span>') + '<b>' + esc(it.n) + '</b><small>' + esc(money(it.p)) + '</small></label>';}).join("") +
      '</div><div class="inline-actions" style="margin-top:18px"><button type="button" class="btn-copy btn-sm" data-aj="restablecer-especial-atemporal">Restablecer</button><button type="button" class="btn-primary btn-sm" data-aj="guardar-especial-atemporal">Guardar cambios</button></div></section>';
  }

  function conectarEspecial() {
    var zona = $("#ajEspecialAtemporal");
    if (!zona) return;
    function actualizar(ev) {
      var checks = Array.from(zona.querySelectorAll("[data-at-producto]:checked"));
      if (ev?.target?.matches("[data-at-producto]")) {
        $("#atAdminAuto").checked = false;
        if (checks.length > 3) { ev.target.checked = false; checks = checks.filter(function(x){return x !== ev.target;}); toast("Máximo tres productos",true); }
      }
      $("#atContador").textContent = $("#atAdminAuto").checked ? "Automático" : checks.length + " de 3 seleccionados";
      var bus = $("#atBuscar").value.toLowerCase(), cat = $("#atCategoria").value;
      zona.querySelectorAll(".at-tile").forEach(function(tile){tile.hidden = !tile.dataset.atNombre.includes(bus) || (!!cat && tile.dataset.atCategoria !== cat);});
      $("#atPreviewTitulo").textContent = $("#atAdminTitulo").value || "Especial de la semana";
      $("#atPreviewMensaje").textContent = $("#atAdminMensaje").value || "Refresca tu semana con nuestros Iced Ginger";
      var select = $("#atAdminPortada"), foto = $("#atFotoPersonalizada").value || select.selectedOptions[0]?.dataset.foto || checks.find(function(x){return x.dataset.foto;})?.dataset.foto || Array.from(select.options).find(function(o){return /manzana.*ginger/i.test(o.textContent);})?.dataset.foto || Array.from(select.options).find(function(o){return /ginger|latte/i.test(o.textContent);})?.dataset.foto || select.options[1]?.dataset.foto;
      var img = $("#atPreviewFoto"); img.hidden = !foto; if(foto && img.getAttribute("src") !== foto) img.src = foto;
      $("#atPreviewEstado").textContent = !$("#atAdminActivo").checked ? "Especial oculto" : !$("#atAdminBanner").checked ? "Banner oculto" : "Banner visible";
    }
    var archivo = $("#atFotoArchivo"), estadoFoto = $("#atFotoEstado"), quitar = $("#atQuitarFoto"), guardar = zona.querySelector('[data-aj="guardar-especial-atemporal"]');
    archivo.addEventListener("change", async function () {
      var file = archivo.files && archivo.files[0]; if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10*1024*1024) { estadoFoto.textContent = "Elige JPG, PNG o WebP de máximo 10 MB."; archivo.value = ""; return; }
      archivo.disabled = quitar.disabled = guardar.disabled = true; estadoFoto.textContent = "Subiendo fotografía…";
      try {
        var url = await subirFotoComprimida(file,"especial-atemporal",1600);
        if (!/^https:\/\//i.test(url || "")) throw new Error("No se obtuvo la URL de la foto");
        zona.querySelector("#atFotoPersonalizada").value = url;
        estadoFoto.textContent = "Foto lista. Guarda los cambios para publicarla.";
        if (zona.isConnected) actualizar();
      } catch(ex) { estadoFoto.textContent = mensajeErrorGuardar(ex); }
      finally { archivo.disabled = quitar.disabled = guardar.disabled = false; archivo.value = ""; }
    });
    quitar.addEventListener("click",function(){ $("#atFotoPersonalizada").value = ""; estadoFoto.textContent = "Se usará una foto de la carta al guardar."; actualizar(); });
    zona.addEventListener("input",actualizar); zona.addEventListener("change",actualizar); actualizar();
  }

  async function guardarEspecialAtemporal(boton) {
    if (esAliado() && perfil.restaurante_id !== "atemporal") return;
    var auto = $("#atAdminAuto").checked;
    var ids = Array.from(document.querySelectorAll("#ajEspecialAtemporal [data-at-producto]:checked"),function(el){return el.value;});
    if (!auto && ids.length > 3) { toast("Selecciona máximo tres productos",true); return; }
    var c = {activo:$("#atAdminActivo").checked,banner:$("#atAdminBanner").checked,recomendaciones:$("#atAdminRecomendaciones").checked,titulo:$("#atAdminTitulo").value.trim(),mensaje:$("#atAdminMensaje").value.trim(),portada:$("#atAdminPortada").value,fotoPersonalizada:$("#atFotoPersonalizada").value,productos:auto ? null : ids};
    var local = restPorId("atemporal");
    if (!local) {toast("No se encontró Atemporal",true);return;}
    boton.disabled = true;
    try {
      var promo = await window.Store.actualizarPromoParcial(local.id,{especialAtemporal:c});
      reemplazarEnMemoria(Object.assign({},local,{promo:promo}));
      if (!esAliado()) {
        var actual = await window.Store.leerAjustes(true);
        if (!actual) throw new Error("No se pudo actualizar el permiso general");
        await window.Store.guardarAjuste("vitrina",Object.assign({},actual.vitrina || {},{especialAtemporal:c}));
      }
      toast("Especial de Atemporal guardado ✓");
    } catch(ex){toast(mensajeErrorGuardar(ex),true);} finally {boton.disabled=false;}
  }

  function pintarEmpaques() {
    var panel = $("#tabEmpaques");
    var id = esAliado() ? perfil.restaurante_id : panel.dataset.local || restaurantes[0]?.id;
    var r = restPorId(id);
    if (!r) return;
    var selector = document.createElement("select");
    selector.className = "field__input";
    selector.setAttribute("aria-label","Establecimiento");
    restaurantes.forEach(local => selector.add(new Option(local.nombre, local.id, false, local.id === id)));
    selector.onchange = () => { panel.dataset.local = selector.value; pintarEmpaques(); };
    if (id === "atemporal") {
      panel.textContent = "Atemporal Coffee opera sin empaques.";
      panel.prepend(selector);
      return;
    }
    var c = r.promo?.empaques || {};
    var secciones = r.carta || [];
    var items = secciones.flatMap(sec=>(sec.items||[]).map(it=>Object.assign({},it,{sec:sec.sec})));
    var esPack = it=>/empaque|portavaso|porta vaso|bolsa|aislante|bowl|vaso de cart[oó]n|vaso to go/i.test(it.n+" "+it.sec);
    var candidatos = items.filter(it=>esPack(it)||(c.ids||[]).includes(it.id));
    var productos = items.filter(it=>!esPack(it)&&!(c.ids||[]).includes(it.id));
    panel.innerHTML = '<section id="atEmpaquesAdmin"><div class="panel__row"><div><h2 class="panel__title">Empaques · '+esc(r.nombre)+'</h2><p class="muted">Administra los empaques existentes de tu carta y su costo adicional.</p></div><button class="btn-primary" data-editar="'+esc(id)+'">+ Nuevo empaque / editar carta</button></div><label class="vit-on"><input type="checkbox" id="packActivo" '+(c.activo !== false?'checked':'')+'> Habilitar selección de empaques</label><div class="at-pack-table"><div class="at-pack-row at-pack-head"><b>Empaque</b><b>Precio adicional</b><b>Estado</b><b>Acciones</b></div>'+
      (candidatos.length ? "" : '<p class="at-pack-vacio">Esta carta aún no tiene empaques. Agrega uno como producto, en una categoría llamada “Empaques”.</p>') +
      candidatos.map(it=>'<div class="at-pack-row"><div class="at-pack-item">'+(it.foto?'<img src="'+esc(it.foto)+'" alt="" loading="lazy">':'<span></span>')+'<div><strong>'+esc(it.n)+'</strong><small>'+esc(it.d||"")+'</small></div></div><b class="at-pack-price">'+(it.p?'+ '+money(it.p):'Sin costo')+'</b><label><input type="checkbox" data-pack-id value="'+esc(it.id)+'" '+((c.ids||[]).includes(it.id)?'checked':'')+' '+(it.agotado?'disabled':'')+'> '+(it.agotado?'Agotado':'Mostrar')+'</label><button class="btn-copy btn-sm" data-ali-disp="'+esc(id)+'">Editar</button></div>').join("")+
      '</div><div class="at-pack-settings"><section class="aj-card"><h3>Mensaje al cliente</h3><textarea class="field__input" id="packMensaje" maxlength="160" rows="2" placeholder="El valor del empaque se cobra por separado y puede variar según la presentación seleccionada.">'+esc(c.mensaje||"")+'</textarea><small class="at-pack-counter" id="packContador"></small></section><section class="aj-card"><h3>Asignación</h3><p class="muted">¿En qué productos se mostrará?</p><div class="pack-scope-options"><label><input type="radio" name="packScope" value="all" '+(!Array.isArray(c.productos)?'checked':'')+'> En todo el menú</label><label><input type="radio" name="packScope" value="selected" '+(Array.isArray(c.productos)?'checked':'')+'> En productos seleccionados</label></div><p id="packCantidad" class="muted"></p></section></div><section class="pack-exclusive"><h3>Empaques exclusivos por producto</h3><p class="muted">Selecciona uno o varios productos y asigna los mismos empaques en un solo paso.</p><div class="pack-workspace"><div class="pack-product-browser"><input type="search" id="packIndividualBuscar" class="field__input" placeholder="Buscar producto…" aria-label="Buscar producto para asignar"><select id="packIndividualCategoria" class="field__input" aria-label="Categoría"><option value="">Todas las categorías</option>'+Array.from(new Set(productos.map(it=>it.sec||"Otros"))).map(cat=>'<option value="'+esc(cat)+'">'+esc(cat)+'</option>').join("")+'</select><div class="pack-bulk"><button type="button" class="btn-copy btn-sm" id="packMarcar">Seleccionar visibles</button><button type="button" class="btn-copy btn-sm" id="packLimpiar">Limpiar selección</button><button type="button" class="btn-copy btn-sm" id="packGeneralGrupo">Incluir en asignación general</button></div><div class="pack-browser-list">'+productos.map(it=>'<button type="button" class="pack-browser-product" data-pack-pick="'+esc(it.id)+'" data-nombre="'+esc(String(it.n||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""))+'" data-cat="'+esc(it.sec||"Otros")+'">'+(it.foto?'<img src="'+esc(it.foto)+'" alt="" loading="lazy">':'<span class="pack-placeholder"></span>')+'<span><strong>'+esc(it.n)+'</strong><small>'+esc(it.sec||"Otros")+'</small></span><i aria-hidden="true"></i></button>').join("")+'</div><select id="packProductoIndividual" hidden aria-label="Producto para asignar empaques"><option value="">Selecciona un producto</option>'+productos.map(it=>'<option value="'+esc(it.id)+'">'+esc(it.n)+'</option>').join("")+'</select></div><div class="pack-workspace-detail"><div id="packIndividualVacio" class="pack-empty-detail">Selecciona uno o varios productos para configurar sus empaques.</div><div id="packIndividualOpciones" hidden><div class="pack-selected-head" id="packSelectedHead"></div><p id="packIndividualEstado" class="muted"></p><h4>Selecciona los empaques permitidos:</h4><div id="packIndividualGrid" class="at-pack-assign">'+candidatos.map(it=>'<label class="pack-product"><input type="checkbox" data-pack-exclusive value="'+esc(it.id)+'">'+(it.foto?'<img src="'+esc(it.foto)+'" alt="" loading="lazy">':'<span class="pack-placeholder"></span>')+'<span class="pack-product-info"><strong>'+esc(it.n)+'</strong><b>'+esc(money(it.p||0))+'</b></span></label>').join("")+'</div><div class="pack-individual-actions"><button type="button" id="packUsarGeneral" class="btn-copy btn-sm">Usar configuración general</button><button type="button" id="packNinguno" class="btn-copy btn-sm">Limpiar selección</button><button type="button" id="packAplicar" class="btn-primary">✓ Aplicar a seleccionados</button></div></div></div></div><details class="pack-rules"><summary id="packReglasResumen"></summary><div id="packReglasLista"></div></details></section><div class="inline-actions"><button type="button" class="btn-primary" data-aj="guardar-empaques">Guardar cambios</button></div></section>';
    panel.prepend(selector);
    var mensaje = panel.querySelector("#packMensaje"), contador = panel.querySelector("#packContador");
    if(mensaje && contador){var contar=function(){contador.textContent=mensaje.value.length+"/160";};mensaje.addEventListener("input",contar);contar();}
    var reglas=Object.assign(Object.create(null),c.porProducto||{});
    var generalIds=new Set(c.productos||[]), seleccion=new Set();
    var root=panel.querySelector("#atEmpaquesAdmin");
    root._packReglas=reglas;root._packGeneral=generalIds;
    var opciones=panel.querySelector("#packIndividualOpciones"), listaReglas=panel.querySelector("#packReglasLista");
    var exclusivos=Array.from(panel.querySelectorAll("[data-pack-exclusive]"));
    var botones=Array.from(panel.querySelectorAll("[data-pack-pick]"));
    var buscarIndividual=panel.querySelector("#packIndividualBuscar"), catIndividual=panel.querySelector("#packIndividualCategoria");
    var scope=()=>panel.querySelector('[name=packScope]:checked').value;
    var habilitados=()=>Array.from(panel.querySelectorAll("[data-pack-id]:checked:not(:disabled)"),x=>x.value);
    function refrescarReglas(){
      var ids=Object.keys(reglas);
      panel.querySelector("#packReglasResumen").textContent=ids.length+" productos con configuración personalizada";
      listaReglas.innerHTML=ids.map(id=>{var p=productos.find(x=>x.id===id);return p?'<button type="button" class="btn-copy btn-sm" data-pack-rule="'+esc(id)+'">'+esc(p.n)+' · '+(reglas[id].length?reglas[id].length+" empaques":"Sin empaques")+'</button>':"";}).join("");
      panel.querySelector("#packCantidad").textContent=scope()==="all"?"Configuración general en todo el menú":"Configuración general en "+generalIds.size+" productos. Usa el selector inferior para incluirlos o quitarlos.";
      panel.querySelector("#packGeneralGrupo").hidden=scope()==="all";
    }
    function mostrar(){
      var ids=Array.from(seleccion), disponibles=habilitados();
      opciones.hidden=!ids.length;panel.querySelector("#packIndividualVacio").hidden=!!ids.length;
      botones.forEach(x=>{var activo=seleccion.has(x.dataset.packPick);x.classList.toggle("is-active",activo);x.setAttribute("aria-pressed",String(activo));x.classList.toggle("pack-general-included",scope()==="selected"&&generalIds.has(x.dataset.packPick));});
      refrescarReglas();if(!ids.length)return;
      var p=productos.find(x=>x.id===ids[0]);
      panel.querySelector("#packSelectedHead").innerHTML=ids.length===1&&p?(p.foto?'<img src="'+esc(p.foto)+'" alt="">':"")+'<span><small>Producto seleccionado</small><strong>'+esc(p.n)+'</strong></span>':'<span><small>Asignación múltiple</small><strong>'+ids.length+' productos seleccionados</strong></span>';
      var listas=ids.map(id=>Object.prototype.hasOwnProperty.call(reglas,id)?reglas[id]:(scope()==="all"||generalIds.has(id)?disponibles:[]));
      exclusivos.forEach(x=>{x.disabled=!disponibles.includes(x.value);x.checked=!x.disabled&&listas.every(l=>l.includes(x.value));x.indeterminate=!x.disabled&&!x.checked&&listas.some(l=>l.includes(x.value));x.closest("label").classList.toggle("pack-disabled",x.disabled);});
      panel.querySelector("#packIndividualEstado").textContent=ids.length>1?"Marca los empaques y aplica. Se reemplazarán las asignaciones exclusivas de los productos seleccionados.":"Marca los empaques y aplica a este producto.";
    }
    function filtrar(){var q=buscarIndividual.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""),cat=catIndividual.value;botones.forEach(x=>{x.hidden=!(x.dataset.nombre.includes(q)&&(!cat||x.dataset.cat===cat));});}
    buscarIndividual.addEventListener("input",filtrar);catIndividual.addEventListener("change",filtrar);
    botones.forEach(x=>x.addEventListener("click",()=>{var id=x.dataset.packPick;if(seleccion.has(id))seleccion.delete(id);else seleccion.add(id);mostrar();}));
    panel.querySelector("#packMarcar").addEventListener("click",()=>{botones.filter(x=>!x.hidden).forEach(x=>seleccion.add(x.dataset.packPick));mostrar();});
    panel.querySelector("#packLimpiar").addEventListener("click",()=>{seleccion.clear();mostrar();});
    panel.querySelector("#packGeneralGrupo").addEventListener("click",()=>{var todos=Array.from(seleccion).every(id=>generalIds.has(id));seleccion.forEach(id=>todos?generalIds.delete(id):generalIds.add(id));mostrar();});
    panel.querySelector("#packAplicar").addEventListener("click",()=>{var ids=exclusivos.filter(x=>x.checked&&!x.disabled).map(x=>x.value);seleccion.forEach(id=>reglas[id]=ids.slice());mostrar();toast("Asignación preparada para "+seleccion.size+" productos. Guarda los cambios.");});
    panel.querySelector("#packUsarGeneral").addEventListener("click",()=>{seleccion.forEach(id=>delete reglas[id]);mostrar();});
    panel.querySelector("#packNinguno").addEventListener("click",()=>{exclusivos.forEach(x=>{x.checked=false;x.indeterminate=false;});});
    listaReglas.addEventListener("click",e=>{var btn=e.target.closest("[data-pack-rule]");if(btn){seleccion.clear();seleccion.add(btn.dataset.packRule);mostrar();}});
    root.addEventListener("change",e=>{if(e.target.matches("[data-pack-id],[name=packScope]"))mostrar();});
    mostrar();
  }
  async function guardarEmpaques(boton) {
    var id = $("#tabEmpaques select").value;
    if (id === "atemporal" || esAliado() && id !== perfil.restaurante_id) return;
    var r = restPorId(id);
    if (!r) return;
    var ids=Array.from(document.querySelectorAll("[data-pack-id]:checked"),el=>el.value);
    var productos=document.querySelector('[name=packScope]:checked').value==="all"?null:Array.from($("#atEmpaquesAdmin")._packGeneral||[]);
    var c={activo:$("#packActivo").checked,ids:ids,productos:productos,porProducto:$("#atEmpaquesAdmin")._packReglas||{},mensaje:$("#packMensaje").value.trim()};

    boton.disabled=true;
    try{var promo=await window.Store.actualizarPromoParcial(r.id,{empaques:c});reemplazarEnMemoria(Object.assign({},r,{promo:promo}));toast("Empaques guardados ✓");}catch(ex){toast(mensajeErrorGuardar(ex),true);}finally{boton.disabled=false;}
  }

  function ordenVitrina(v) {
    var pendientes = new Map(restaurantes.map(function (r) { return [r.id, r]; }));
    var ordenados = [];
    (Array.isArray(v.orden) ? v.orden : []).forEach(function (id) {
      if (pendientes.has(id)) ordenados.push(pendientes.get(id));
      pendientes.delete(id);
    });
    return ordenados.concat(Array.from(pendientes.values()));
  }

  function fechaBonita(iso) {
    var t = Date.parse(iso);
    if (isNaN(t)) return "";
    try {
      return new Date(t).toLocaleString("es-CO", { timeZone: "America/Bogota", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    } catch (e) { return new Date(t).toLocaleString(); }
  }
  // Estado legible de lo que está GUARDADO (no de lo que se está escribiendo).
  function vitrinaEstado(g) {
    if (!g?.activo || !g.ids?.length || (!g.hasta && !g.gestionarCartas)) return { cls: "off", txt: "La tienda muestra las cartas publicadas." };
    var nombres = g.ids.map(function (id) { var r = restaurantes.filter(function (x) { return x.id === id; })[0]; return r ? r.nombre : id; }).join(", ");
    var ahora = Date.now(), de = g.desde ? Date.parse(g.desde) : 0, ha = Date.parse(g.hasta);
    if (g.hasta && !(ahora < ha)) return { cls: "off", txt: "Terminó el " + fechaBonita(g.hasta) + " · La tienda ya muestra las cartas publicadas." };
    if (de && ahora < de) return { cls: "prog", txt: "Programado: desde el " + fechaBonita(g.desde) + (g.hasta ? " hasta el " + fechaBonita(g.hasta) : "") + " · Solo se verá: " + nombres };
    return { cls: "on", txt: "Activo ahora: la tienda solo muestra " + nombres + (g.hasta ? " hasta el " + fechaBonita(g.hasta) : "") + " · Se puede pedir normal" };
  }
  function modeloVitrina(v) {
    var lista = ordenVitrina(v);
    var ids = new Set(Array.isArray(v.ids) ? v.ids : lista.filter(r => r.visible !== false).map(r => r.id));
    return {
      activo: v.activo === true && (v.gestionarCartas === true || !!v.hasta),
      gestionarCartas: v.gestionarCartas === true,
      ids: lista.filter(r => ids.has(r.id) && (v.gestionarCartas === true || r.visible !== false)).map(r => r.id),
      orden: lista.map(r => r.id),
      opcionesEnTarjetas: Array.isArray(v.opcionesEnTarjetas) ? v.opcionesEnTarjetas.slice().sort() : ["chino-el-fenix"],
      desde: v.desde || null,
      hasta: v.hasta || null,
      mensaje: String(v.mensaje || ""),
    };
  }

  function renderControlesVitrina() {
    var v = vitrinaBorrador, opciones = new Set(v.opcionesEnTarjetas);
    var ajustesAbiertos = $("#ajVitrina .dir-programar")?.open;
    var desde = partesCol(v.desde), hasta = partesCol(v.hasta);
    $("#dirVitrina").innerHTML = '<section id="ajVitrina" class="dir-modo">' +
      '<div class="dir-modo-barra"><label class="dir-modo-control">Modo vitrina <input class="dir-switch-vitrina" type="checkbox" role="switch" id="ajVitOn" ' +
      (v.activo ? 'checked' : '') + '></label><span id="ajVitEstado"></span><span id="dirTotalVitrina"></span></div>' +
      '<details class="dir-programar"' + (ajustesAbiertos ? ' open' : '') + '><summary>' + gaIcon("calendar") + 'Programar horario</summary>' +
      '<div class="dir-programar-form"><div class="vit-fechas">' +
      '<label class="vit-campo">Empieza <span class="vit-fh"><input class="field__input" type="date" id="ajVitDesdeF" value="' + esc(desde.f) +
      '" aria-label="Fecha de inicio"><input class="field__input" type="time" id="ajVitDesdeH" value="' + esc(desde.h) + '" aria-label="Hora de inicio"></span></label>' +
      '<label class="vit-campo">Fin (opcional) <span class="vit-fh"><input class="field__input" type="date" id="ajVitHastaF" value="' + esc(hasta.f) +
      '" aria-label="Fecha de fin"><input class="field__input" type="time" id="ajVitHastaH" value="' + esc(hasta.h) + '" aria-label="Hora de fin"></span></label></div>' +
      '<p class="muted">Hora de Colombia. Deja el fin vacío para mantener la vitrina activa.</p>' +
      '<label class="vit-campo">Aviso en la tienda <input class="field__input" id="ajVitMsg" maxlength="100" value="' + esc(v.mensaje) + '" placeholder="' + esc(VIT_MSG_DEF) + '"></label>' +
      '<details><summary>Mostrar tamaños y precios en tarjetas</summary><div class="vit-rests" id="vitOpcionesEnTarjetas">' +
      ordenVitrina(v).map(r => '<label class="vit-rest"><input type="checkbox" value="' + esc(r.id) + '"' +
        (opciones.has(r.id) ? ' checked' : '') + '> ' + esc(r.nombre) + '</label>').join("") + '</div></details></div></details></section>';
    pintarEstadoVitrina();
  }

  function leerControlesVitrina() {
    var v = vitrinaBorrador;
    if (!v) return;
    v.activo = $("#ajVitOn").checked;
    v.desde = isoCol($("#ajVitDesdeF").value, $("#ajVitDesdeH").value) || null;
    v.hasta = isoCol($("#ajVitHastaF").value, $("#ajVitHastaH").value || "23:59") || null;
    v.mensaje = $("#ajVitMsg").value.trim();
    var opciones = Array.from($("#vitOpcionesEnTarjetas").querySelectorAll("input"));
    var existentes = new Set(opciones.map(campo => campo.value));
    v.opcionesEnTarjetas = v.opcionesEnTarjetas.filter(id => !existentes.has(id))
      .concat(opciones.filter(campo => campo.checked).map(campo => campo.value)).sort();
  }

  function cambiosVitrina() {
    return JSON.stringify(vitrinaBorrador) !== JSON.stringify(vitrinaPublicada);
  }

  function pintarEstadoVitrina() {
    var est = vitrinaEstado(vitrinaPublicada), estado = $("#ajVitEstado");
    if (!estado) return;
    estado.dataset.estado = est.cls;
    estado.textContent = {on:"Activa", prog:"Programada", off:"Apagada"}[est.cls];
    estado.title = est.txt;
    var ids = new Set(vitrinaBorrador.ids);
    $("#dirTotalVitrina").textContent = restaurantes.filter(r => ids.has(r.id)).length + " en vitrina · " +
      restaurantes.length + " establecimientos";
    var pendiente = cambiosVitrina();
    $("#dirCambios").textContent = pendiente ? "Cambios sin publicar" : "Sin cambios pendientes";
    document.querySelectorAll(".dir-publicacion [data-aj]").forEach(b => { b.disabled = !pendiente || vitrinaGuardando; });
  }

  function marcarEnVitrina(id, incluir) {
    if (!vitrinaBorrador) return;
    var v = vitrinaBorrador, ids = new Set(v.ids);
    if (incluir) ids.add(id);
    else ids.delete(id);
    v.orden = ordenVitrina(v).map(r => r.id);
    v.ids = v.orden.filter(id => ids.has(id));
    if (incluir) moverEnVitrina(id, v.ids.length);
    pintarEstadoVitrina();
  }

  function moverEnVitrina(id, posicion) {
    var v = vitrinaBorrador;
    if (!v) return;
    var ids = new Set(v.ids), orden = ordenVitrina(v).map(r => r.id);
    var seleccion = orden.filter(id => ids.has(id));
    if (!seleccion.includes(id) || !Number.isInteger(posicion) || posicion < 1 || posicion > seleccion.length) return;
    seleccion.splice(seleccion.indexOf(id), 1);
    seleccion.splice(posicion - 1, 0, id);
    var siguiente = 0;
    v.orden = orden.map(id => ids.has(id) ? seleccion[siguiente++] : id);
    v.ids = seleccion;
    pintarEstadoVitrina();
  }
  // ¿Lo ve el público? Se consulta SIN sesión, como un cliente cualquiera.
  async function vitrinaPublica() {
    if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_ANON_KEY === "undefined" || !SUPABASE_URL) return null;
    try {
      var r = await fetch(SUPABASE_URL + "/rest/v1/ajustes?select=valor&clave=eq.vitrina", {
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + SUPABASE_ANON_KEY },
        cache: "no-store",
      });
      if (!r.ok) return null;
      var d = await r.json();
      return Array.isArray(d) && d.length > 0;
    } catch (e) { return null; }
  }
  async function guardarVitrina(boton) {
    if (!vitrinaBorrador || vitrinaGuardando) return;
    leerControlesVitrina();
    if (!cambiosVitrina()) return;
    var anterior = structuredClone(vitrinaBorrador);
    var g = modeloVitrina(Object.assign({}, anterior, {gestionarCartas:true}));
    if (g.activo && !g.ids.length) { toast("Elige al menos una carta para mostrar", true); return; }
    if (g.activo && g.hasta && (!(Date.parse(g.hasta) > Date.now()) || (g.desde && Date.parse(g.desde) >= Date.parse(g.hasta)))) {
      toast("El fin debe ser posterior al inicio y a la hora actual", true); return;
    }
    vitrinaGuardando = true;
    pintarEstadoVitrina();
    try {
      var ajustes = await window.Store.leerAjustes(true);
      if (!ajustes) { toast("No se pudo leer la configuración actual", true); return; }
      var actual = ajustes.vitrina || {};
      if (JSON.stringify(modeloVitrina(actual)) !== JSON.stringify(modeloVitrina(vitrinaPublicada))) {
        toast("La vitrina cambió en otra sesión. Tu borrador sigue aquí. Revisa la configuración publicada antes de continuar.", true);
        return;
      }
      if (!(await guardarAj("vitrina", Object.assign({}, actual, g), boton, "Vitrina publicada ✓"))) return;
      vitrinaPublicada = g;
      leerControlesVitrina();
      if (JSON.stringify(vitrinaBorrador) === JSON.stringify(anterior)) vitrinaBorrador = structuredClone(g);
      if (g.activo && await vitrinaPublica() === false) toast("Se guardó la vitrina, pero la tienda todavía no puede leerla.", true);
    } catch (err) {
      toast(err?.message || "No se pudo publicar la vitrina.", true);
    } finally {
      vitrinaGuardando = false;
      pintarEstadoVitrina();
      directorio.pintarPrevia();
    }
  }

  async function guardarAj(clave, valor, boton, okMsg) {
    var texto = boton.textContent;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>Guardando…';
    try {
      await window.Store.guardarAjuste(clave, valor);
      toast(okMsg);
      return true;
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo guardar", true);
      return false;
    } finally {
      boton.disabled = false;
      boton.textContent = texto;
    }
  }

  async function accionAjustes(accion, el) {
    leerAjustesDOM();
    var i = Number(el.getAttribute("data-i"));
    switch (accion) {
      case "add-barrio": ajLocal.barrios.push({ n: "", p: "" }); renderAjustes(); cargarAliados();
        var ult = document.querySelectorAll("#ajBarrios [data-b-n]"); if (ult.length) ult[ult.length - 1].focus(); return;
      case "del-barrio": ajLocal.barrios.splice(i, 1); renderAjustes(); cargarAliados(); return;
      case "add-horario":
        ajLocal.horarios = ajLocal.horarios || [];
        ajLocal.horarios.push({ desde: "", hasta: "", p: "" });
        renderAjustes(); cargarAliados();
        var hs = document.querySelectorAll("#ajHorarios [data-h-desde]");
        if (hs.length) hs[hs.length - 1].focus();
        return;
      case "del-horario":
        ajLocal.horarios = ajLocal.horarios || [];
        ajLocal.horarios.splice(i, 1);
        renderAjustes(); cargarAliados();
        return;
      case "pegar-barrios": {
        var txt = ($("#ajPegarBarrios") || {}).value || "";
        var n = 0;
        txt.split(/\r?\n/).forEach(function (l) {
          var m = l.trim().match(/^(.*?)[\s:\-–—|]*\$?\s*([\d.,]+\s*(?:mil|k)?)\s*$/i);
          if (m && m[1].trim()) { ajLocal.barrios.push({ n: m[1].trim(), p: window.Importar ? window.Importar.precio(m[2]) : Number(m[2].replace(/\D/g, "")) }); n++; }
          else if (l.trim()) { ajLocal.barrios.push({ n: l.trim(), p: 0 }); n++; }
        });
        renderAjustes(); cargarAliados();
        toast(n ? n + " barrios agregados. Revisa y pulsa Guardar." : "No encontré barrios en el texto", !n);
        return;
      }
      case "guardar-barrios": {
        var limpios = ajLocal.barrios.filter(function (b) { return b.n; })
          .sort(function (a, b) { return a.n.localeCompare(b.n, "es"); });
        var vistos = {}, dup = limpios.filter(function (b) { var k = b.n.toLowerCase(); if (vistos[k]) return true; vistos[k] = 1; return false; });
        if (dup.length) { toast("Hay barrios repetidos: " + dup.map(function (b) { return b.n; }).join(", "), true); return; }
        // Horarios: se exige desde y hasta; el valor puede ser 0 (domicilio gratis).
        var horas = [], incompleto = false;
        (ajLocal.horarios || []).forEach(function (h) {
          var desde = String(h.desde || "").trim(), hasta = String(h.hasta || "").trim();
          if (!desde && !hasta && !Number(h.p)) return; // fila vacía: se ignora
          if (!desde || !hasta) { incompleto = true; return; }
          horas.push({ desde: desde, hasta: hasta, p: Math.max(0, Number(h.p) || 0) });
        });
        if (incompleto) { toast("Cada horario necesita la hora de inicio y la de fin", true); return; }
        horas.sort(function (a, b) { return a.desde.localeCompare(b.desde); });
        ajLocal.barrios = limpios;
        ajLocal.horarios = horas;
        await guardarAj("domicilios", { barrios: limpios, horarios: horas }, el,
          limpios.length || horas.length
            ? "Domicilios guardados ✓" + (limpios.length ? " (" + limpios.length + " barrios)" : "") +
              (horas.length ? " · " + horas.length + (horas.length === 1 ? " horario" : " horarios") : "")
            : "Listo: el domicilio se confirmará por WhatsApp");
        renderAjustes(); cargarAliados();
        return;
      }
      case "add-promo": ajLocal.promos.push({ emoji: "", titulo: "", texto: "", rest: "", activo: true }); renderAjustes(); cargarAliados(); return;
      case "del-promo": ajLocal.promos.splice(i, 1); renderAjustes(); cargarAliados(); return;
      case "guardar-promos": {
        var promos = ajLocal.promos.filter(function (p) { return p.titulo || p.texto; });
        await guardarAj("promos", promos, el, "Promociones guardadas ✓");
        return;
      }
      case "portada-original": return cambiarPortadaEnlace("assets/og.jpg", "Se volvió a la portada original ✓");
      case "guardar-comision": {
        if (ajLocal.comision < 0 || ajLocal.comision > 100) { toast("La comisión debe estar entre 0 y 100", true); return; }
        await guardarAj("comision", ajLocal.comision, el, "Comisión guardada ✓");
        return;
      }
      case "asignar": return asignarAliadoUI(el);
      case "quitar": return quitarAliadoUI(el.getAttribute("data-email"));
    }
  }

  async function cargarAliados() {
    var cont = $("#ajAliados");
    if (!cont) return;
    try {
      var lista = await window.Store.listarAliados();
      if (!lista.length) { cont.innerHTML = '<p class="muted">Aún no hay aliados con acceso.</p>'; return; }
      cont.innerHTML = lista.map(function (x) {
        var r = restaurantes.filter(function (y) { return y.id === x.restaurante_id; })[0];
        return '<div class="aj-aliado"><span><strong>' + esc(x.email) + "</strong> → " + esc(r ? r.nombre : x.restaurante_id) + "</span>" +
          '<button type="button" class="btn-danger btn-sm" data-aj="quitar" data-email="' + esc(x.email) + '">Quitar acceso</button></div>';
      }).join("");
    } catch (ex) {
      cont.innerHTML = '<p class="aviso-sql aviso-sql--inline">' + esc(ex && ex.code === "SIN_SQL"
        ? "Para crear cuentas de aliados, ejecuta supabase/migraciones/003_mejoras.sql en Supabase."
        : "No se pudieron cargar los aliados: " + (ex && ex.message ? ex.message : "error")) + "</p>";
    }
  }

  async function asignarAliadoUI(boton) {
    var email = ($("#ajAliadoEmail").value || "").trim();
    var rid = $("#ajAliadoRest").value;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast("Escribe un correo válido", true); return; }
    if (!rid) { toast("Elige el restaurante del aliado", true); return; }
    var texto = boton.textContent;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>Dando acceso…';
    try {
      try {
        await window.Store.asignarAliado(email, rid);
      } catch (ex) {
        // Si el restaurante solo estaba en data.js, lo subimos a la nube y reintentamos.
        if (!/no está guardado/i.test(ex && ex.message || "")) throw ex;
        var r = restaurantes.filter(function (x) { return x.id === rid; })[0];
        if (typeof r.orden !== "number") r.orden = restaurantes.indexOf(r);
        await window.Store.guardar(r);
        await window.Store.asignarAliado(email, rid);
      }
      toast("Listo: " + email + " ya puede editar su restaurante ✓");
      $("#ajAliadoEmail").value = "";
      cargarAliados();
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo dar acceso", true);
    } finally {
      boton.disabled = false;
      boton.textContent = texto;
    }
  }

  async function quitarAliadoUI(email) {
    if (!confirm("¿Quitarle el acceso a " + email + "? Ya no podrá editar su restaurante.")) return;
    try {
      await window.Store.quitarAliado(email);
      toast("Acceso quitado");
      cargarAliados();
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo quitar", true);
    }
  }

  /* ---------------- Operación: horarios, entregas e informes ---------------- */
  var MINUTOS_SIN_RESPUESTA = 10; // igual que en la tienda (js/app/14-confirmacion.js)

  // Pedido recibido hace rato y que nadie ha movido: hay que llamar al negocio.
  function pedidoSinRespuesta(p) {
    if (p.estado !== "recibido") return false;
    var minutos = (Date.now() - Date.parse(p.creado_en)) / 60000;
    return minutos >= MINUTOS_SIN_RESPUESTA && minutos < 1440;
  }

  /* ---- Marcar varios pedidos como entregados ---- */
  async function entregarSeleccionados(boton) {
    var lista = pedidos.filter(function (p) {
      return pedSel[p.id] && p.estado !== "entregado" && p.estado !== "cancelado";
    });
    if (!lista.length) { toast("Selecciona pedidos que no estén entregados ni cancelados", true); return; }
    if (!confirm("¿Marcar " + lista.length + (lista.length === 1 ? " pedido" : " pedidos") + " como ENTREGADO?\n\n" +
      "Hazlo solo si de verdad se entregaron: entran a Ventas y a los informes de los negocios.")) return;
    boton.disabled = true;
    var listos = 0, fallos = 0;
    for (var i = 0; i < lista.length; i += 5) {
      var res = await Promise.allSettled(lista.slice(i, i + 5).map(function (p) {
        return window.Store.actualizarEstadoPedido(p.id, "entregado").then(function (fila) {
          if (!fila) throw new Error("sin permiso");
          delete pedSel[p.id];
        });
      }));
      res.forEach(function (r) { if (r.status === "fulfilled") listos++; else fallos++; });
      boton.textContent = "Guardando " + (listos + fallos) + " de " + lista.length + "…";
    }
    boton.disabled = false;
    boton.textContent = "Marcar entregados";
    toast(listos + " entregados ✓" + (fallos ? " · " + fallos + " no se pudieron guardar" : ""), fallos > 0);
    if (!fallos) pedEligiendo = false; // terminó el lote: se cierra la selección
    await recargarPedidos();
  }

  /* ---- Horarios de todos los locales en una sola pantalla ---- */
  function tieneHorarioAdm(r) {
    return !!r.horario && DIAS_H.some(function (d) { return r.horario[d[0]]; });
  }
  function localesSinHorario() {
    return restaurantes.filter(function (r) { return r.visible !== false && !tieneHorarioAdm(r); });
  }
  function enlaceWaLocal(r, texto) {
    var num = window.Store.normalizarWhatsapp(r.whatsapp) || "";
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(texto);
  }
  function horariosRapidosHTML() {
    var faltan = localesSinHorario();
    if (!faltan.length) return '<section class="aj-card op-horarios"><h3>Horarios</h3><p class="muted">Todos los negocios publicados tienen horario. Para cambiar uno, ábrelo en Vitrina y toca Editar.</p></section>';
    return '<section class="aj-card op-horarios"><h3>Negocios sin horario (' + faltan.length + ")</h3>" +
      '<p class="muted">Mientras no tengan horario, la tienda dice “Horario por confirmar”. Marca los días y las horas que te confirme cada negocio.</p>' +
      faltan.map(function (r) {
        var pregunta = "Hola " + r.nombre + ", somos Servicios Ghost 👻. Para mostrar bien tu negocio en la página, ¿qué días abres y a qué hora abres y cierras?";
        return '<details class="op-local"><summary>' + esc(r.nombre) + '</summary><form class="op-horario" data-op-horario="' + esc(r.id) + '">' +
          '<div class="op-dias">' + DIAS_H.map(function (d) {
            return '<label><input type="checkbox" name="dia" value="' + d[0] + '" checked> ' + d[1].slice(0, 3) + "</label>";
          }).join("") + "</div>" +
          '<div class="op-horas"><label>Abre <input class="field__input" type="time" name="abre" required></label>' +
          '<label>Cierra <input class="field__input" type="time" name="cierra" required></label>' +
          '<button type="submit" class="btn-primary">Guardar</button>' +
          '<a class="btn-copy" href="' + esc(enlaceWaLocal(r, pregunta)) + '" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div></form></details>';
      }).join("") + "</section>";
  }
  function pintarHorariosRapidos() {
    var cont = $("#contHorarios");
    if (cont) cont.innerHTML = esAliado() ? "" : horariosRapidosHTML();
  }
  async function guardarHorarioRapido(form) {
    var r = restPorId(form.getAttribute("data-op-horario"));
    var datos = new FormData(form), dias = datos.getAll("dia"), abre = datos.get("abre"), cierra = datos.get("cierra");
    if (!r || !dias.length || !abre || !cierra) { toast("Marca al menos un día y las dos horas", true); return; }
    if (abre === cierra) { toast("La hora de abrir y la de cerrar no pueden ser iguales", true); return; }
    var horario = {};
    DIAS_H.forEach(function (d) { horario[d[0]] = dias.includes(d[0]) ? { abre: abre, cierra: cierra } : null; });
    var boton = form.querySelector("[type=submit]");
    boton.disabled = true;
    try {
      await window.Store.guardarHorario(r.id, horario);
      r.horario = horario;
      toast("Horario de " + r.nombre + " guardado ✓");
      // Se quita solo esta fila: las demás pueden tener horas a medio escribir.
      (form.closest(".op-local") || form).remove();
      if (!localesSinHorario().length) pintarHorariosRapidos();
    } catch (ex) {
      boton.disabled = false;
      toast("No se pudo guardar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }

  /* ---- Informe mensual para cada negocio ---- */
  function mesesInforme() {
    var hoy = hoyISO(), a = Number(hoy.slice(0, 4)), m = Number(hoy.slice(5, 7)), out = [];
    for (var i = 0; i < 6; i++) {
      out.push(a + "-" + String(m).padStart(2, "0"));
      if (--m === 0) { m = 12; a--; }
    }
    return out;
  }
  function nombreMes(mes) {
    return new Date(mes + "-15T12:00:00Z").toLocaleDateString("es-CO", { month: "long", year: "numeric", timeZone: "UTC" });
  }
  function calcularInforme(lista, mes) {
    var porLocal = {};
    lista.forEach(function (p) {
      if (p.estado === "cancelado" || fechaColombia(new Date(p.creado_en)).slice(0, 7) !== mes) return;
      var vistos = {};
      (p.items || []).forEach(function (it) {
        var id = restDeItem(it);
        var L = porLocal[id] || (porLocal[id] = { id: id, nombre: it.restaurante || id, pedidos: 0, entregados: 0, ventas: 0, platos: {} });
        if (!vistos[id]) { vistos[id] = true; L.pedidos++; if (p.estado === "entregado") L.entregados++; }
        L.ventas += Number(it.subtotal) || 0;
        var plato = String(it.plato || "").replace(/\s*\(.*\)\s*$/, "");
        L.platos[plato] = (L.platos[plato] || 0) + (Number(it.cantidad) || 0);
      });
    });
    return Object.values(porLocal).sort(function (a, b) { return b.pedidos - a.pedidos; });
  }
  function textoInforme(L, mes) {
    var top = Object.entries(L.platos).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3)
      .map(function (x) { return "• " + x[0] + " (" + x[1] + ")"; }).join("\n");
    return "Hola " + L.nombre + " 👋 Este es tu resumen de " + nombreMes(mes) + " en Servicios Ghost:\n\n" +
      "🛵 Pedidos enviados desde la página: " + L.pedidos + "\n" +
      "💰 Valor de esos pedidos: " + money(L.ventas) + " (sin domicilio)\n\n" +
      "⭐ Lo que más te pidieron:\n" + top + "\n\n¡Gracias por trabajar con nosotros!";
  }
  async function pintarInforme() {
    var cont = $("#contInforme"), mes = ($("#mesInforme") || {}).value;
    if (!cont || !mes || esAliado()) return;
    cont.innerHTML = '<p class="muted">Calculando…</p>';
    try {
      var desde = new Date(mes + "-01T00:00:00-05:00").toISOString();
      var filas = calcularInforme(await window.Store.listarPedidos("todos", desde), mes);
      if (($("#mesInforme") || {}).value !== mes) return; // cambió de mes mientras cargaba
      cont.innerHTML = !filas.length ? '<p class="muted">No hay pedidos en ' + esc(nombreMes(mes)) + ".</p>" :
        '<p class="muted">Cuenta los pedidos enviados desde la página que no se cancelaron. “Entregados” son los que se marcaron así.</p>' +
        '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Negocio</th><th>Pedidos</th><th>Entregados</th><th>Valor</th><th></th></tr></thead><tbody>' +
        filas.map(function (L) {
          return "<tr><td>" + esc(L.nombre) + "</td><td>" + L.pedidos + "</td><td>" + L.entregados + "</td><td>" + esc(money(L.ventas)) +
            '</td><td><a class="btn-copy btn-sm" href="' + esc(enlaceWaLocal(restPorId(L.id) || {}, textoInforme(L, mes))) +
            '" target="_blank" rel="noopener">Enviar</a></td></tr>';
        }).join("") + "</tbody></table></div>";
    } catch (ex) {
      cont.innerHTML = '<p class="muted">No se pudo calcular el informe. Toca otra vez el mes para reintentar.</p>';
    }
  }
  function prepararInforme() {
    var sel = $("#mesInforme");
    if (!sel || esAliado()) return;
    if (!sel.options.length) sel.innerHTML = mesesInforme().map(function (m) {
      return '<option value="' + m + '">' + esc(nombreMes(m)) + "</option>";
    }).join("");
    pintarInforme();
  }

  // Imagen que no carga: usa la de respaldo (la CSP bloquea onerror en el HTML).
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || !img.dataset || !img.dataset.respaldo) return;
    img.src = img.dataset.respaldo;
    img.removeAttribute("data-respaldo");
  }, true);
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (f && f.matches && f.matches("[data-op-horario]")) { e.preventDefault(); guardarHorarioRapido(f); }
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ped-entregar-sel]");
    if (b) entregarSeleccionados(b);
  });
  document.addEventListener("change", function (e) {
    if (e.target.id === "mesInforme") pintarInforme();
    var corregir = e.target.getAttribute && e.target.getAttribute("data-ped-corregir");
    if (corregir) cambiarEstadoPedido(corregir, e.target.value, true);
  });

  /* ------------------- Avisos de pedidos nuevos ------------------- */
  var LS_AVISOS = "ghost_admin_avisos";
  var avisos = { on: false, vistos: null, timer: null, ctx: null, tituloBase: document.title };
  try { avisos.on = localStorage.getItem(LS_AVISOS) === "1"; } catch (e) { /* nada */ }

  function pintarBotonAvisos() {
    var b = $("#btnAvisos");
    if (!b) return;
    b.hidden = false;
    b.textContent = avisos.on ? "Avisos activos" : "Activar avisos";
    b.classList.toggle("btn-avisos--on", avisos.on);
  }

  function iniciarAvisos() {
    pintarBotonAvisos();
    sondearPedidos();
    if (avisos.timer) clearInterval(avisos.timer);
    avisos.timer = setInterval(sondearPedidos, 20000);
    window.addEventListener("focus", function () { document.title = avisos.tituloBase; });
  }

  function alternarAvisos() {
    avisos.on = !avisos.on;
    try { localStorage.setItem(LS_AVISOS, avisos.on ? "1" : "0"); } catch (e) { /* nada */ }
    if (avisos.on) {
      sonar(); // el primer sonido necesita un toque del usuario para desbloquear el audio
      if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
      toast("Te avisaremos con sonido cuando llegue un pedido. Deja esta pestaña abierta.");
    }
    pintarBotonAvisos();
  }

  // "Ding-dong" generado (no necesita archivos de audio).
  function sonar() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      avisos.ctx = avisos.ctx || new AC();
      var ctx = avisos.ctx;
      if (ctx.state === "suspended") ctx.resume();
      [[880, 0], [660, 0.22], [880, 0.6], [660, 0.82]].forEach(function (n) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, ctx.currentTime + n[1]);
        g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + n[1] + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + n[1] + 0.35);
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + n[1]); o.stop(ctx.currentTime + n[1] + 0.4);
      });
    } catch (e) { /* sin audio */ }
  }

  // Cada 20 segundos: solo la última semana y lo justo para avisar, para no gastar datos.
  async function sondearPedidos() {
    var lista;
    try { lista = await window.Store.listarPedidos("recibido", desdeRango("7"), "id,codigo,total,creado_en,nombre:cliente->>nombre"); } catch (e) { return; }
    var badge = $("#badgePedidos");
    // Mientras la pestaña de Pedidos no está abierta, la insignia cuenta los
    // pendientes del rango de fechas elegido (si no, la pone pintarPedidos).
    var panelPed = document.getElementById("tabPedidos");
    if (badge && panelPed && panelPed.hidden) {
      var pendientes = filtrarPorFecha(lista).length;
      badge.hidden = !pendientes;
      badge.textContent = String(pendientes);
    }
    var ids = {};
    lista.forEach(function (p) { ids[p.id] = true; });
    if (avisos.vistos) {
      var nuevos = lista.filter(function (p) { return !avisos.vistos[p.id]; });
      if (nuevos.length) {
        var txt = nuevos.length === 1
          ? "Pedido nuevo " + (nuevos[0].codigo || "") + " · " + (nuevos[0].nombre || "") + " · " + money(nuevos[0].total || 0)
          : nuevos.length + " pedidos nuevos";
        toast("" + txt);
        if (avisos.on) {
          sonar();
          if (document.hidden || !document.hasFocus()) document.title = "(" + nuevos.length + ") Pedido nuevo · Ghost";
          if ("Notification" in window && Notification.permission === "granted") {
            try { new Notification("Servicios Ghost", { body: txt, icon: "assets/icon-192.png", tag: "pedido-nuevo" }); }
            catch (e) { /* algunos celulares no permiten notificaciones desde la página */ }
          }
        }
        var tabP = $("#tabPedidos");
        if (tabP && !tabP.hidden) recargarPedidos();
        if(perfil?.rol==="admin" && tabActual()==="resumen")cargarOperacion("resumen",$("#tabResumen"));
      }
    }
    avisos.vistos = ids;
  }

  /* --------------------------- Arranque --------------------------- */
  (async function init() {
    if (!window.Store || !window.Store.supabaseDisponible()) {
      mostrar("config");
      // Si la configuración está pero la conexión no cargó, casi siempre es el
      // navegador o un programa del computador bloqueándola (no falta configurar nada).
      var configurado = typeof SUPABASE_URL === "string" && /^https:\/\//.test(SUPABASE_URL) && !/xxxx/.test(SUPABASE_URL);
      if (configurado && typeof window.supabase === "undefined") {
        var av = document.getElementById("avisoConfig");
        if (av) av.innerHTML =
          '<h2 class="panel__title">No pudimos conectar desde este navegador</h2>' +
          '<p class="muted">El panel no logró cargar la conexión. Casi siempre es un <strong>bloqueador de anuncios</strong>, ' +
          "el <strong>antivirus</strong> o un <strong>navegador desactualizado</strong>. Prueba así:</p>" +
          '<ol class="muted" style="line-height:1.7">' +
            "<li>Abre esta página en <strong>Google Chrome</strong> actualizado (o Edge).</li>" +
            "<li>Si tienes un bloqueador de anuncios (AdBlock, uBlock…), desactívalo para esta página.</li>" +
            "<li>Prueba en una <strong>ventana de incógnito</strong> (Ctrl + Shift + N).</li>" +
            "<li>Si estás en una red de oficina o colegio, prueba con otra red o con los datos del celular.</li>" +
          "</ol>" +
          '<button type="button" class="btn-primary" onclick="location.reload()">Volver a intentar</button>';
      }
      return;
    }
    enlazarLogin();
    try {
      await iniciarPanel();
    } catch (ex) {
      mostrar("login");
      var le = $("#loginError");
      if (le) le.textContent = errorEntrada(ex);
    }
  })();
})();
