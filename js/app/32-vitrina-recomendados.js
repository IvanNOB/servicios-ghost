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

  var estadosVisibles = [];
  var estadoSeleccionado = 0, ghStoryTimer = null, ghStoryFocus = null, ghStoryPaused = false, ghStoryRemaining = 0, ghStoryStarted = 0;
  var visorEstado = $("#estadoVisor");
  var coloresEstado = {"granizados-dbarrio":"#28dfff","chino-el-fenix":"#ff594a",atemporal:"#d89bff","obleas-y-mas":"#ff719a","croasan-bloom":"#8eafff"};
