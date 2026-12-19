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
    var url = location.pathname + location.search + hash;
    if (history.state?.sgVentana) history.replaceState(estadoHistorialGhost(false), "", url);
    else history.pushState(estadoHistorialGhost(false), "", url);
    ghostUltimaURL = location.href;
  }
  function reemplazarRutaGhost(hash) {
    history.replaceState(estadoHistorialGhost(false), "", location.pathname + location.search + hash);
    ghostUltimaURL = location.href;
  }
  function prepararHistorialGhost() {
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
    if (_mostrandoConfirmacion || !elSheetBody.querySelector("#pedidoForm") || !pasoEntrega) closeSheet();
    else {
      if (datosAbiertos) datosAbiertos = false;
      else pasoEntrega = false;
      distribuirBolsa();
      elSheetBody.scrollTop = 0;
      $("#sheetTitle").focus({preventScroll:true});
    }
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

