  /* ------------------------- Menú del día (inicio) ------------------------- */
  function menusDeHoy(tipo) { return DATA.filter(function (r) { return menuVigente(r, tipo); }); }

  // La franja sugerida sigue la hora local. Una elección del visitante tiene prioridad.
  var franjaElegida = null;
  var franjas = {
    desayuno: {titulo:"Desayunos de hoy", icono:"desayuno"},
    almuerzo: {titulo:"Corrientazos de hoy", icono:"menus"},
    rapida: {titulo:"Comidas rápidas", icono:"rapida"}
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
    return r.nombre.replace(/^restaurante\s+(?:chino\s+)?/i, "") || r.nombre;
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
    var rapido = tipo === "rapida";
    var destino = rapido ? 'data-ir-rest="' + esc(r.id) + '" data-ir-item="' + esc(plato.id) + '"' :
      'data-menu-detalle="' + esc(r.id) + '" data-tipo="' + tipo + '"';
    var precio = rapido ? plato.p : plato.precio;
    var etiqueta = rapido && tieneOpciones(plato) && precio ? 'Desde ' : '';
    var foto = plato.foto || r.logo;
    return '<button type="button" class="sg-plato" ' + destino + '><span class="sg-plato__foto">' +
      visualLocal(r, foto && fotoMiniatura(foto)) + '</span><span class="sg-plato__contenido"><small>' +
      esc(r.nombre) + '</small><strong>' + esc(plato.titulo || plato.n || MENUS[tipo]?.titulo || r.nombre) +
      '</strong><b class="sg-precio">' + etiqueta + esc(precioTxt(precio)) + '</b>' + estadoHTML(r, false) +
      '<span class="sg-ver">Ver ' + (rapido ? 'plato' : 'menú') + '</span></span></button>';
  }
  // Los dos negocios que salen en el menú de la franja actual.
  function localesDelMenu(tipo) {
    return rotarPorDia(restaurantesDia(tipo)).filter(function (r) { return platoDestacado(r, tipo); })
      .sort(function (a,b) {
        // Primero los abiertos; entre ellos, los que tienen foto real del plato.
        return Number(abiertoAhora(b)) - Number(abiertoAhora(a)) ||
          Number(!!fotoDeHoy(b, tipo)) - Number(!!fotoDeHoy(a, tipo));
      }).slice(0, 2);
  }
  // Platos que el cliente acaba de ver arriba, para que "Recomendados" no los repita.
  // Se calcula una sola vez por pintada: hacerlo plato por plato congela el celular.
  function platosDelMenu() {
    var tipo = franjaActual();
    return localesDelMenu(tipo).map(function (r) { return platoDestacado(r, tipo); });
  }
  function renderMenuDia() {
    var tipo = franjaActual();
    var meta = franjas[tipo];
    $("#tituloDia").innerHTML = iconoInicio(meta.icono) + esc(meta.titulo);
    document.querySelectorAll("[data-franja]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.franja === tipo)); });
    var html = localesDelMenu(tipo).map(function (r) { return tarjetaDeHoy(r, tipo); }).join("");
    if (!html) {
      html = '<div class="sg-sin-menu"><span>' + (tipo === "rapida" ? "Por ahora no hay cartas de comidas rápidas en la vitrina." :
        "Los locales aún no han publicado " + (tipo === "almuerzo" ? "el corrientazo" : "el desayuno") + " de hoy.") +
        '</span><button class="sg-enlace" type="button" data-destino="restaurantes">Explorar restaurantes</button></div>';
    }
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
