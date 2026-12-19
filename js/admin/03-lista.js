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
      elListaRest.innerHTML = r ? (r.id === "atemporal" ? tableroAtemporalHTML(r) : tableroAliadoHTML(r) + bienvenidaAliadoHTML(r)) : '<p class="muted">Aún no tienes un establecimiento asignado.</p>';
    } else if (perfil) directorio.pintar();
  }

  // Lista de pasos para el negocio aliado cuando entra al panel.
  function bienvenidaAliadoHTML(r) {
    var tieneHorario = r.horario && Object.keys(r.horario).some(function (k) { return r.horario[k]; });
    var pasos = [
      [!!r.logo, "Sube tu foto de perfil (logo o foto del local)"],
      [contarPlatos(r) > 0 && !contarSinPrecio(r), "Revisa tu carta: nombres, descripciones y precios" + (contarSinPrecio(r) ? " (" + contarSinPrecio(r) + " sin precio)" : "")],
      [contarConFoto(r) > 0, "Agrega fotos a tus productos más vendidos (" + contarConFoto(r) + " de " + contarPlatos(r) + ")"],
      [!!tieneHorario, "Pon tu horario de atención"],
      [r.visible !== false, "Publica tu negocio en la tienda"],
    ];
    var hechos = pasos.filter(function (p) { return p[0]; }).length;
    if (hechos === pasos.length) {
      return '<p class="bienvenida__ok" style="grid-column:1/-1">¡Todo listo! ' + esc(r.nombre) + ' está publicado. Usa las herramientas de arriba en tu día a día.</p>';
    }
    return '<details class="bienvenida" style="grid-column:1/-1"' + (hechos >= 3 ? "" : " open") + ">" +
        '<summary class="bienvenida__head">' +
          '<strong>Primeros pasos</strong>' +
          '<span class="muted">' + hechos + " de " + pasos.length + " listos</span>" +
          '<div class="progreso" aria-label="Avance"><span style="width:' + Math.round(hechos / pasos.length * 100) + '%"></span></div>' +
        "</summary>" +
        '<p class="muted" style="margin:2px 0 0;font-size:.85rem">Completa estos pasos para vender mejor. Los cambios se ven en la tienda al pulsar <strong>Guardar cambios</strong>.</p>' +
        '<ol class="bienvenida__pasos">' + pasos.map(function (p) {
          return '<li class="' + (p[0] ? "hecho" : "") + '">' + (p[0] ? "✓ " : "") + esc(p[1]) + "</li>";
        }).join("") + "</ol>" +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-primary" data-editar="' + esc(r.id) + '">Editar mi carta</button>' +
          '<a class="btn-copy" href="' + esc(urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener">Ver cómo se ve</a>' +
        "</div>" +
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

