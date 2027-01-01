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

