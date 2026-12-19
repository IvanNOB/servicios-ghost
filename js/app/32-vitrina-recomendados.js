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
    var txt = String(v.mensaje || "").trim() || "Muy pronto más negocios en Servicios Ghost";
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
    var yaVistos = platosDelMenu();
    var grupos = locales.map(function (r) {
      var disponibles = productosDisponibles(r).filter(function (it) { return it.p > 0 && !yaVistos.includes(it); });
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
      return items.filter(function (x) { return x.it.foto; });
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
  function renderRecomendados() {
    var sec = document.getElementById("recomendado");
    var grid = document.getElementById("gridRecomendados");
    var aviso = document.getElementById("recomendadosAviso");
    // Solo reemplaza a "Lo más pedido" cuando todavía no hay ventas para mostrarlo.
    if (enModoFiltro() || platosPopulares().length) { sec.hidden = true; return; }

    var abiertos = DATA.filter(abiertoAhora);
    var populares = Array.isArray(AJUSTES.populares) ? AJUSTES.populares : [];
    var lista = enPares(seleccionarRecomendados(abiertos.length ? abiertos : DATA, populares)).slice(0, 4);
    sec.hidden = !lista.length;
    aviso.hidden = !!abiertos.length;
    var html = lista.map(function (x) { return tarjetaPlato(x.r, x.it); }).join("");
    if (_recomendadosHTML !== html) {
      grid.innerHTML = html;
      _recomendadosHTML = html;
    }
  }

  var estadosVisibles = [];
  var estadoSeleccionado = 0, ghStoryTimer = null, ghStoryFocus = null, ghStoryPaused = false, ghStoryRemaining = 0, ghStoryStarted = 0;
  var visorEstado = $("#estadoVisor");
  var coloresEstado = {"granizados-dbarrio":"#28dfff","chino-el-fenix":"#ff594a",atemporal:"#d89bff","obleas-y-mas":"#ff719a","croasan-bloom":"#8eafff"};
