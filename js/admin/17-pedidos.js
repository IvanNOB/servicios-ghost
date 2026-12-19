  /* ------------------------- Pedidos ------------------------------ */
  async function recargarPedidos() {
    var cont = document.getElementById("listaPedidos");
    if (cont) cont.innerHTML = '<p class="muted">Cargando pedidos…</p>';
    try {
      // Se cargan TODOS los estados y el filtro de estado se aplica aquí,
      // para poder mostrar cuántos pedidos hay en cada filtro y cambiarlo
      // al instante (sin volver a pegarle a la base de datos).
      pedidos = await window.Store.listarPedidos("todos");
      pintarPedidos();
    } catch (ex) {
      if (cont) cont.innerHTML = '<p class="muted">No se pudieron cargar los pedidos: ' +
        esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  // Filtros de pedidos: estado, fecha, hora y negocio (selectores).
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.id) return;
    if (t.id === "pedGrupo") { pedEstado = "todos"; pedSel = {}; pintarPedidos(); return; }
    if (t.id === "filtroEstado") { pedEstado = t.value || "todos"; pedSel = {}; pintarPedidos(); return; }
    if (t.id === "filtroFecha") {
      pedFecha = t.value || "7";
      var campoDia = document.getElementById("pedCampoDia");
      if (campoDia) campoDia.hidden = pedFecha !== "dia";
      if (pedFecha === "dia") {
        var inp = document.getElementById("pedFechaDia");
        pedFecha = inp && inp.value ? inp.value : "todos";
      }
      pedSel = {};
      pintarPedidos();
      return;
    }
    if (t.id === "pedFechaDia") {
      if (t.value) pedFecha = t.value;
      else pedFecha = "todos";
      pedSel = {};
      pintarPedidos();
      return;
    }
    if (t.id === "filtroHora") { pedHora = t.value || "todas"; pedSel = {}; pintarPedidos(); return; }
    if (t.id === "filtroRest") { pedRest = t.value || ""; pedSel = {}; pintarPedidos(); return; }
  });
  // "Limpiar filtros": vuelve a la vista normal.
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ped-limpiar]");
    if (!b) return;
    pedEstado = "todos";
    $("#pedGrupo").value = "todos";
    pedFecha = "7";
    pedHora = "todas";
    pedRest = esAliado() ? perfil.restaurante_id : "";
    pedSel = {};
    var inp = document.getElementById("pedFechaDia");
    if (inp) inp.value = "";
    pintarPedidos();
  });

  function haceCuanto(iso) {
    var min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (!(min >= 0)) return "";
    if (min < 1) return "ahora";
    if (min < 60) return "hace " + min + " min";
    var h = Math.floor(min / 60);
    if (h < 24) return "hace " + h + " h";
    return "";
  }

  /* ---- Fechas: filtros, contadores y agrupación (día de Colombia) ---- */
  // Filtro de fecha: por defecto "7" (últimos 7 días). El filtro "hoy" es el
  // día calendario y en un negocio que trabaja de noche deja fuera los pedidos
  // tomados a las 8-11 p.m. (pasan a "ayer" al pasar la medianoche), así que
  // el panel abre mostrando toda la semana, agrupada por fecha.
  var pedFecha = "7";    // hoy | 24h | ayer | 7 | mes | todos | YYYY-MM-DD
  var pedEstado = "todos";
  function claveDia(iso) {
    var d = new Date(iso);
    return isNaN(d.getTime()) ? "" : fechaColombia(d);
  }
  function claveHoy(offset) {
    var p = fechaColombia(new Date()).split("-");
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12));
    d.setUTCDate(d.getUTCDate() + (offset || 0));
    return d.toISOString().slice(0, 10);
  }
  function etiquetaDia(k) {
    if (!k) return "Sin fecha";
    var p = k.split("-"), txt = p[2] + "/" + p[1] + "/" + p[0];
    if (k === claveHoy(0)) return "Hoy · " + txt;
    if (k === claveHoy(-1)) return "Ayer · " + txt;
    return txt;
  }
  function filtrarPorFecha(lista) {
    if (pedFecha === "todos") return lista;
    if (/^\d{4}-\d{2}-\d{2}$/.test(pedFecha)) {
      return lista.filter(function (p) { return claveDia(p.creado_en) === pedFecha; });
    }
    var hoy = claveHoy(0);
    if (pedFecha === "hoy") return lista.filter(function (p) { return claveDia(p.creado_en) === hoy; });
    if (pedFecha === "24h") {
      // Últimas 24 horas exactas (cubre el turno de noche del negocio).
      var limite = Date.now() - 24 * 60 * 60 * 1000;
      return lista.filter(function (p) {
        var t = new Date(p.creado_en).getTime();
        return isFinite(t) && t >= limite;
      });
    }
    if (pedFecha === "ayer") {
      var ayer = claveHoy(-1);
      return lista.filter(function (p) { return claveDia(p.creado_en) === ayer; });
    }
    if (pedFecha === "7") {
      var desde = claveHoy(-6);
      return lista.filter(function (p) {
        var k = claveDia(p.creado_en);
        return k && k >= desde && k <= hoy;
      });
    }
    if (pedFecha === "mes") {
      var mes = hoy.slice(0, 7);
      return lista.filter(function (p) { return claveDia(p.creado_en).slice(0, 7) === mes; });
    }
    return lista;
  }

  // Cuántos pedidos hay en cada filtro (para que se vea dónde están).
  function contarPorFecha(lista) {
    var hoy = claveHoy(0), ayer = claveHoy(-1), mes = hoy.slice(0, 7), desde = claveHoy(-6);
    var limite24 = Date.now() - 24 * 60 * 60 * 1000;
    var c = { hoy: 0, "24h": 0, ayer: 0, "7": 0, mes: 0, todos: lista.length };
    lista.forEach(function (p) {
      var t = new Date(p.creado_en).getTime();
      if (!isFinite(t)) return;
      var k = claveDia(p.creado_en);
      if (k === hoy) c.hoy++;
      if (k === ayer) c.ayer++;
      if (k >= desde && k <= hoy) c["7"]++;
      if (k.slice(0, 7) === mes) c.mes++;
      if (t >= limite24) c["24h"]++;
    });
    return c;
  }
  function contarPorEstado(lista) {
    var c = { todos: lista.length, recibido: 0, proceso: 0, preparando: 0, listo: 0, "en-camino": 0, entregado: 0, cancelado: 0 };
    lista.forEach(function (p) { if (c[p.estado] !== undefined) c[p.estado]++; if (EN_PROCESO.includes(p.estado)) c.proceso++; });
    return c;
  }

