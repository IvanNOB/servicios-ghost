  /* --------------------------- Arranque --------------------------- */

  // Seguridad: aseguramos que la hoja empiece SIEMPRE cerrada al cargar.
  closeSheet();

  // Si la vitrina empezó o terminó, se recalcula qué negocios se ven y se repinta.
  function aplicarVitrina() {
    var v = vitrinaActiva();
    var clave = claveVitrina(v);
    if (clave !== _vitrinaClave) {
      cargarRestaurantes(catalogoCompleto);
      if (vistaActual && !findRest(vistaActual)) irAInicio();
      pintarTodo();
    } else renderVitrina();
  }
  // Aviso en el inicio mientras la vitrina está activa.
  function renderVitrina() {
    var v = vitrinaActiva();
    if (v?.gestionarCartas && !String(v.mensaje || "").trim()) v = null;
    var el = document.getElementById("vitrinaAviso");
    if (!v) { if (el) el.remove(); document.documentElement.classList.remove("modo-vitrina"); return; }
    document.documentElement.classList.add("modo-vitrina");
    if (!el) {
      var ancla = document.querySelector("#vistaInicio .inicio");
      if (!ancla) return;
      el = document.createElement("div");
      el.id = "vitrinaAviso";
      el.className = "vitrina-aviso";
      el.setAttribute("role", "status");
      ancla.appendChild(el);
    }
    var txt = String(v.mensaje || "").trim() || "✨ Muy pronto más negocios en Servicios Ghost";
    el.innerHTML = '<span class="vitrina-aviso__txt">' + esc(txt) + "</span>";
  }

  function productosDisponibles(r) {
    return r.carta.reduce(function (lista, seccion) {
      return lista.concat(seccion.items.filter(function (it) { return it.n && !it.agotado; }));
    }, []);
  }

  // Cada día empieza un negocio distinto: todos pasan por el primer lugar.
  function rotarPorDia(lista) {
    if (lista.length < 2) return lista;
    var dia = Math.floor(Date.parse(hoyISO() + "T00:00:00Z") / 86400000) % lista.length;
    return lista.slice(dia).concat(lista.slice(0, dia));
  }

  // Respeta el orden de popularidad del panel y alterna locales en cada pasada.
  function seleccionarRecomendados(locales, populares) {
    var grupos = locales.map(function (r) {
      var disponibles = productosDisponibles(r).filter(function (it) { return it.p > 0; });
      var pedidos = populares.filter(function (p) { return p.rest === r.id; })
        .map(function (p) { return p.item; });
      var items = disponibles.map(function (it, i) {
        var ranking = pedidos.indexOf(it.id);
        return { it: it, i: i, ranking: ranking === -1 ? Infinity : ranking };
      }).sort(function (a, b) {
        return a.ranking - b.ranking || Number(!!b.it.foto) - Number(!!a.it.foto) || a.i - b.i;
      }).map(function (x) { return { r: r, it: x.it }; });
      return items;
    }).filter(function (items) { return items.length; });
    // Es una vitrina de fotos: si hay platos con foto real, solo se usan esos.
    var conFoto = grupos.map(function (items) {
      return items.filter(function (x) { return fotoPlatoPortada(x.r, x.it); });
    }).filter(function (items) { return items.length; });
    if (conFoto.length) grupos = conFoto;
    grupos = rotarPorDia(grupos);

    var lista = [];
    for (var turno = 0; turno < (grupos.length === 1 ? 3 : 2) && lista.length < 6; turno++) {
      grupos.forEach(function (items) {
        if (items[turno] && lista.length < 6) lista.push(items[turno]);
      });
    }
    return lista;
  }

  var _recomendadosHTML = "";
  var masRecomendados = document.getElementById("masRecomendados");
  masRecomendados?.addEventListener("click", function () {
    var grid = document.getElementById("gridRecomendados");
    var expandido = grid.classList.toggle("sg-home-expanded");
    masRecomendados.setAttribute("aria-expanded", String(expandido));
    masRecomendados.textContent = expandido ? "Ver menos recomendaciones ↑" : "Ver más recomendaciones ↓";
  });
  function renderRecomendados() {
    var sec = document.getElementById("recomendado");
    var grid = document.getElementById("gridRecomendados");
    var aviso = document.getElementById("recomendadosAviso");
    if (enModoFiltro()) { sec.hidden = true; return; }

    var abiertos = DATA.filter(abiertoAhora);
    var populares = Array.isArray(AJUSTES.populares) ? AJUSTES.populares : [];
    var lista = seleccionarRecomendados(abiertos.length ? abiertos : DATA, populares);
    sec.hidden = !lista.length;
    aviso.hidden = !!abiertos.length;
    if (masRecomendados) masRecomendados.hidden = lista.length <= 2;
    var tarjetas = [];
    lista.forEach(function (x) {
      var r = x.r, it = x.it;
      var foto = fotoPlatoPortada(r, it);
      var imagen = foto
        ? '<img class="recomendado-card__foto" src="' + esc(fotoMiniatura(foto)) + '" alt="" loading="lazy" decoding="async" />'
        : imagenProductoSinFoto(it, r, "recomendado-card__ilustracion");
      var estado = estadoApertura(r);
      var precio = (tieneOpciones(it) ? "Desde " : "") + money(it.p);
      var tarjeta = '<button type="button" class="recomendado-card" data-ir-rest="' + esc(r.id) + '" data-ir-item="' + esc(it.id) + '">' +
        '<span class="recomendado-card__portada">' + imagen + (foto ? '' : '<small class="recomendado-card__sin-foto">Sin foto del plato</small>') + "</span>" +
        '<span class="recomendado-card__info"><strong>' + esc(it.n).replace(/\//g, "/<wbr>") + "</strong>" +
        '<span class="recomendado-card__local">' + esc(r.nombre) + "</span>" +
        (!estado.abierto ? '<span class="recomendado-card__local">' + esc(estado.detalle || estado.texto) + "</span>" : "") +
        '<span class="recomendado-card__pie"><span class="recomendado-card__precio">' + esc(precio) +
        '</span><span class="recomendado-card__accion">' + (estado.abierto ? "Ver plato" : "Ver carta") +
        "</span></span></span></button>";
      tarjetas.push(tarjeta);
    });
    var html = tarjetas.length ? '<div class="recomendados-fotos recomendados-mosaico">' + tarjetas.join("") + "</div>" : "";
    if (_recomendadosHTML !== html) {
      grid.innerHTML = html;
      _recomendadosHTML = html;
    }
  }

  var estadosVisibles = [];
  var estadoSeleccionado = 0, ghStoryTimer = null, ghStoryFocus = null, ghStoryPaused = false, ghStoryRemaining = 0, ghStoryStarted = 0;
  var visorEstado = $("#estadoVisor");
  var coloresEstado = {"granizados-dbarrio":"#28dfff","chino-el-fenix":"#ff594a",atemporal:"#d89bff","obleas-y-mas":"#ff719a","croasan-bloom":"#8eafff"};
