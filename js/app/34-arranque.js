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
