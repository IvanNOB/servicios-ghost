  // Espacio independiente de Atemporal: solo productos publicados y disponibles.
  function renderEspecialAtemporal() {
    var zona = document.getElementById("especialAtemporal");
    if (!zona) return;
    var r = DATA.find(function (local) { return local.id === "atemporal" && local.visible !== false; });
    var config = Object.assign({}, AJUSTES.vitrina?.especialAtemporal || {}, r?.promo?.especialAtemporal || {});
    if (AJUSTES.vitrina?.especialAtemporal?.activo === false) config.activo = false;
    if (!r || enModoFiltro() || config.activo === false) { zona.hidden = true; return; }
    var items = productosDisponibles(r).filter(function (it) { return Number(it.p) > 0; });
    if (!items.length) { zona.hidden = true; return; }
    var patrones = [/manzana.*ginger|ginger.*manzana/i, /fresa.*kiwi|kiwi.*fresa/i, /panini/i];
    var elegidos = [];
    patrones.forEach(function (patron) {
      var item = items.find(function (it) { return patron.test(it.n) && !elegidos.includes(it); });
      if (item) elegidos.push(item);
    });
    items.slice().sort(function (a,b) { return Number(!!b.foto)-Number(!!a.foto); }).forEach(function (it) {
      if (elegidos.length < 3 && !elegidos.includes(it)) elegidos.push(it);
    });
    if (Array.isArray(config.productos)) elegidos = config.productos.map(function (id) { return items.find(function (it) { return it.id === id; }); }).filter(Boolean).slice(0, 3);
    var portada = config.fotoPersonalizada && /^https:\/\//i.test(config.fotoPersonalizada) ? {foto:config.fotoPersonalizada} : items.find(function (it) { return it.id === config.portada && it.foto; }) || elegidos.find(function (it) { return it.foto; }) || items.find(function (it) { return it.foto; });
    var ginger = items.some(function (it) { return /ginger/i.test(it.n); });
    var destino = ' data-ir-rest="' + esc(r.id) + '"';
    var itemDestacado = items.find(function (it) { return it.id === config.portada; }) || elegidos[0];
    var accionDestacada = destino + (itemDestacado ? ' data-ir-item="' + esc(itemDestacado.id) + '"' : '');
    var html = '<div class="at-hero">' +
      (portada ? '<img class="at-hero-photo" src="' + esc(portada.foto) + '" alt="" loading="lazy" decoding="async">' : '') +
      '<span class="at-tag">' + esc(config.titulo || "Especial de la semana") + '</span><div class="at-brand">' +
      (r.logo ? '<img class="at-logo" src="' + esc(r.logo) + '" alt="" loading="lazy" decoding="async">' : '') +
      '<div><h2 class="at-name">Atemporal Coffee</h2><p class="at-sub">' + esc(r.cat || "Café y bebidas") + '</p></div></div>' +
      '<p class="at-slogan">' + esc(config.mensaje || (ginger ? "Refresca tu semana con nuestros Iced Ginger" : "Sabor que cambia tu rutina")) + '</p>' +
      '<div class="at-actions"><button type="button" class="at-cta at-outline"' + destino + '>Ver carta</button><button type="button" class="at-cta"' + accionDestacada + '>' + (abiertoAhora(r) ? "Pedir ahora" : "Consultar carta") + '</button></div></div>' +
      '<details class="at-recomendaciones"><summary>Recomendaciones Atemporal</summary><div class="at-grid">' +
      elegidos.map(function (it) {
        return '<article class="at-product">' +
          (it.foto ? '<img class="at-photo" src="' + esc(fotoMiniatura(it.foto)) + '" alt="' + esc(it.n) + '" loading="lazy" decoding="async">' : '<span class="at-photo at-placeholder" aria-hidden="true">' + esc(iniciales(r.nombre)) + '</span>') +
          '<div class="at-info"><strong>' + esc(it.n) + '</strong>' +
          (it.d ? '<p class="at-desc">' + esc(it.d) + '</p>' : '') +
          '<span class="at-price">' + esc((tieneOpciones(it) ? "Desde " : "") + money(it.p)) + '</span>' +
          '<button type="button" class="at-cta"' + destino + ' data-ir-item="' + esc(it.id) + '">' + (abiertoAhora(r) ? "Pedir ahora" : "Ver producto") + '</button></div></article>';
      }).join("") + '</div></details>';
    var recomendaciones = html.indexOf('<details class="at-recomendaciones">');
    if (config.recomendaciones === false || !elegidos.length) html = html.slice(0, recomendaciones);
    if (config.banner === false) html = (config.recomendaciones === false || !elegidos.length) ? "" : html.slice(recomendaciones);
    if (!html) { zona.hidden = true; return; }
    if (zona._atHTML !== html) { zona.innerHTML = html; zona._atHTML = html; }
    zona.hidden = false;
  }

  function especialAtemporalCarta(r) {
    if (r.id !== "atemporal") return "";
    var zona = $("#especialAtemporal");
    var original = zona.querySelector(".at-hero");
    if (zona.hidden || !original) return "";
    var banner = original.cloneNode(true);
    banner.querySelector(".at-outline")?.remove();
    return banner.outerHTML;
  }

  function actualizarVista() {
    renderChips();
    var filtrando = enModoFiltro();
    elVistaInicio.classList.toggle("inicio--filtrado", filtrando);
    if (filtrando) document.querySelectorAll("[data-portada]").forEach(function (el) { el.hidden = true; });
    $("#almuerzos").hidden = filtrando;
    if (!filtrando) { renderPromos(); renderPopulares(); }
    renderRecomendados();
    renderEspecialAtemporal();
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
    if (h) document.documentElement.style.setProperty("--alto-header", h.offsetHeight + "px");
  }
  window.addEventListener("resize", medirEncabezado);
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
    // Los abiertos primero (sin cambiar el orden entre ellos).
    var lista = restaurantesFiltrados();
    if (!AJUSTES.vitrina?.orden?.length) lista = lista
      .map(function (r, i) { return { r: r, i: i, a: abiertoAhora(r) ? 0 : 1 }; })
      .sort(function (x, y) { return x.a - y.a || x.i - y.i; })
      .map(function (x) { return x.r; });
    if (lista.length === 0) {
      elGrid.innerHTML = "";
      elSinResultados.hidden = false;
      return;
    }
    elSinResultados.hidden = true;

    if (!enModoFiltro()) lista = lista.slice(0, LOCALES_EN_INICIO);
    var html = "";
    for (var i = 0; i < lista.length; i++) {
      var r = lista[i];
      // Respeta la portada que el negocio configuró. Si falta, usa una foto de su carta.
      var disponibles = productosDisponibles(r);
      var platoFoto = disponibles.find(function (it) { return it.foto; }) ||
        disponibles.find(function (it) { return fotoPlatoPortada(r, it); });
      var foto = (platoFoto && fotoPlatoPortada(r, platoFoto)) || r.logo || "";
      var cover = r.logo && r.logoPos
        ? LogoGhost.recuadro(r, "card__cover", { mosaico: true, sinLazy: i < 2 })
        : '<div class="card__cover card__cover--fondo">' +
          (r.logo ? '<img class="card__foto" src="' + esc(r.logo) + '" alt="" ' + (i < 2 ? "" : 'loading="lazy" ') + 'decoding="async" />'
            : '<span class="card__initials">' + esc(iniciales(r.nombre)) + "</span>") + "</div>";

      var estado = estadoApertura(r);
      var menuHoy = almuerzoVigente(r) ? "Almuerzo de hoy" : menuVigente(r, "desayuno") ? "Desayuno de hoy" : "";
      html +=
        '<button type="button" class="card' + (estado.abierto ? "" : " card--cerrado") + '" data-rest="' + esc(r.id) +
        '" title="' + esc(r.nombre + " · " + r.cat + " · " + r.tiempo) + '"' +
        ' aria-label="Ver la carta de ' + esc(r.nombre + ". " + estado.texto + (estado.detalle ? ". " + estado.detalle : "")) + '">' +
          '<span class="card__plato" aria-hidden="true">' + (foto ? '<img src="' + esc(fotoMiniatura(foto)) + '" alt="" loading="lazy" decoding="async">' : '<span class="card__plato--sin-foto">' + iconoInicio('restaurantes') + '<small>Carta digital</small></span>') + '</span>' + cover +
          '<div class="card__body">' +
            '<div class="card__name">' + esc(r.nombre) + "</div>" +
            '<div class="card__info">' + [r.cat, r.tiempo].filter(Boolean).map(esc).join(" · ") + "</div>" +
            (promoVigente(r) ? '<div class="card__promo">' + esc(r.promo.texto) + "</div>" : "") +
            (menuHoy ? '<div class="card__horario">' + menuHoy + "</div>" : "") +
            '<div class="card__meta">' + estadoHTML(r, false) + '<span class="card__ver" aria-hidden="true">→</span></div>' +
            (!estado.abierto && estado.detalle ? '<div class="card__horario">' + esc(estado.detalle) + "</div>" : "") +
          "</div>" +
        "</button>";
    }
    elGrid.innerHTML = html;
  }

