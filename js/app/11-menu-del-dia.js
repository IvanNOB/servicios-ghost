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

    if (err) { err.textContent = "¡" + M.nombre.charAt(0).toUpperCase() + M.nombre.slice(1) + " agregado! ✓"; err.classList.add("almuerzo__error--ok"); }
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

