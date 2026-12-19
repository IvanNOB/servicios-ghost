  /* ---- Dividir por restaurante y borrar pedidos de prueba ---- */
  var pedRest = "";          // "" = todos los negocios
  var pedSel = {};           // ids seleccionados para borrar
  function restDeItem(it) { return String(it.restaurante_id || it.restaurante || "?"); }
  function restaurantesEnPedidos() {
    var m = {}, orden = [];
    var base = filtrarPorFecha(pedidos);
    if (pedEstado && pedEstado !== "todos") {
      base = base.filter(function (p) { return p.estado === pedEstado; });
    }
    base.forEach(function (p) {
      var vistos = {};
      (p.items || []).forEach(function (it) {
        var k = restDeItem(it);
        if (vistos[k]) return;
        vistos[k] = true;
        if (!m[k]) { m[k] = { id: k, nombre: it.restaurante || k, n: 0 }; orden.push(m[k]); }
        m[k].n++;
      });
    });
    return orden.sort(function (a, b) { return b.n - a.n; });
  }
  function pintarFiltroRest() {
    var campo = document.getElementById("pedCampoRest");
    var sel = document.getElementById("filtroRest");
    if (!campo || !sel) return;
    var lista = restaurantesEnPedidos();
    // El aliado siempre ve su restaurante: no se le desmarca el filtro.
    if (!esAliado() && pedRest && !lista.some(function (r) { return r.id === pedRest; })) pedRest = "";
    campo.hidden = esAliado() || lista.length < 2;
    if (campo.hidden) pedRest = esAliado() ? perfil.restaurante_id : "";
    sel.innerHTML = '<option value="">Todos los negocios</option>' +
      lista.map(function (r) {
        return '<option value="' + esc(r.id) + '"' + (pedRest === r.id ? " selected" : "") + ">" +
          esc(r.nombre) + " (" + r.n + ")</option>";
      }).join("");
  }
  // Hora del día en Colombia (0-23) y su etiqueta ("8 p. m.").
  function horaDia(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return -1;
    try {
      var txt = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Bogota", hour: "2-digit", hourCycle: "h23" }).format(d);
      var n = parseInt(txt, 10);
      return isNaN(n) ? -1 : (n === 24 ? 0 : n);
    } catch (e) {
      var u = new Date(d.getTime() - 5 * 3600000);
      return u.getUTCHours();
    }
  }
  function horaEtiqueta(h) {
    var hh = h % 12; if (hh === 0) hh = 12;
    return hh + (h < 12 ? " a. m." : " p. m.");
  }
  var pedHora = "todas";   // "todas" o "0"…"23"
  function horasEnPedidos() {
    var m = {}, orden = [];
    filtrarPorFecha(pedidosBase()).forEach(function (p) {
      var h = horaDia(p.creado_en);
      if (h < 0) return;
      if (!m[h]) { m[h] = { h: h, n: 0 }; orden.push(m[h]); }
      m[h].n++;
    });
    return orden.sort(function (a, b) { return a.h - b.h; });
  }
  function pintarFiltroHora() {
    var campo = document.getElementById("pedCampoHora");
    var sel = document.getElementById("filtroHora");
    if (!campo || !sel) return;
    var lista = horasEnPedidos();
    if (pedHora !== "todas" && !lista.some(function (x) { return String(x.h) === String(pedHora); })) pedHora = "todas";
    // Solo tiene sentido si hay más de una hora con pedidos.
    campo.hidden = lista.length < 2;
    if (campo.hidden) pedHora = "todas";
    sel.innerHTML = '<option value="todas">Todas las horas</option>' +
      lista.map(function (x) {
        return '<option value="' + x.h + '"' + (String(pedHora) === String(x.h) ? " selected" : "") + ">" +
          esc(horaEtiqueta(x.h)) + " (" + x.n + ")</option>";
      }).join("");
  }
  // Estado: opciones con su conteo (sobre el rango de fecha elegido).
  function pintarFiltroEstado() {
    var sel = document.getElementById("filtroEstado");
    if (!sel) return;
    var c = contarPorEstado(filtrarPorFecha(pedidosPorRestaurante()));
    var ops = [
      ["todos", "Todos"], ["recibido", "Recibidos"], ["preparando", "Preparando"],
      ["listo", "Listos"], ["en-camino", "En camino"], ["entregado", "Entregados"],
      ["cancelado", "Cancelados"],
    ];
    var grupo = $("#pedGrupo").value;
    ops = ops.filter(function (o) {
      return o[0] === "todos" || grupo === "todos" || (grupo === "historial") === ["entregado", "cancelado"].includes(o[0]);
    });
    sel.innerHTML = ops.map(function (o) {
      return '<option value="' + o[0] + '"' + (pedEstado === o[0] ? " selected" : "") + ">" +
        esc(o[1]) + " (" + (c[o[0]] || 0) + ")</option>";
    }).join("");
  }
  // Fecha: opciones con su conteo (sobre el estado y negocio elegidos).
  function pintarFiltroFecha() {
    var sel = document.getElementById("filtroFecha");
    if (!sel) return;
    var c = contarPorFecha(pedidosBase());
    var ops = [
      ["hoy", "Hoy"], ["24h", "Últimas 24 h"], ["ayer", "Ayer"],
      ["7", "Últimos 7 días"], ["mes", "Este mes"], ["todos", "Todas las fechas"],
      ["dia", "Elegir un día…"],
    ];
    var actual = /^\d{4}-\d{2}-\d{2}$/.test(pedFecha) ? "dia" : pedFecha;
    sel.innerHTML = ops.map(function (o) {
      var n = c[o[0]];
      var txt = o[1] + (n !== undefined ? " (" + n + ")" : "");
      return '<option value="' + o[0] + '"' + (actual === o[0] ? " selected" : "") + ">" + esc(txt) + "</option>";
    }).join("");
    var campoDia = document.getElementById("pedCampoDia");
    if (campoDia) campoDia.hidden = actual !== "dia";
  }
  function pedidosPorRestaurante() {
    var grupo = $("#pedGrupo").value;
    var lista = pedidos.filter(function (p) {
      var terminado = p.estado === "entregado" || p.estado === "cancelado";
      return grupo === "todos" || (grupo === "historial" ? terminado : !terminado);
    });
    if (!pedRest) return lista;
    return lista.filter(function (p) {
      return (p.items || []).some(function (it) { return restDeItem(it) === pedRest; });
    });
  }
  function pedidosBase() {
    var base = pedidosPorRestaurante();
    if (pedEstado && pedEstado !== "todos") {
      base = base.filter(function (p) { return p.estado === pedEstado; });
    }
    return base;
  }
  function pintarSeleccion() {
    var n = Object.keys(pedSel).length;
    var bar = document.getElementById("pedSelBar");
    if (bar) bar.hidden = !n;
    var t = document.getElementById("pedSelTxt");
    if (t) t.textContent = n + (n === 1 ? " pedido seleccionado" : " pedidos seleccionados");
  }
  function pedidosVisibles() {
    var lista = filtrarPorFecha(pedidosBase());
    if (pedHora !== "todas") {
      lista = lista.filter(function (p) { return String(horaDia(p.creado_en)) === String(pedHora); });
    }
    return lista;
  }
  // Un aliado solo puede borrar pedidos CANCELADOS que sean exclusivamente suyos.
  // El administrador puede borrar cualquiera (igual que antes).
  function pedidoSoloDeMiRestaurante(p) {
    if (!esAliado()) return true;
    var propio = perfil && perfil.restaurante_id;
    var items = p.items || [];
    return !!propio && items.length > 0 && items.every(function (it) { return restDeItem(it) === propio; });
  }
  function puedeBorrarPedido(p) {
    if (!esAliado()) return true;
    return p.estado === "cancelado" && pedidoSoloDeMiRestaurante(p);
  }
  async function borrarPedidosUI(ids) {
    var lista = pedidos.filter(function (p) { return ids.indexOf(p.id) !== -1 && puedeBorrarPedido(p); });
    if (!lista.length) return;
    var codigos = lista.map(function (p) { return p.codigo || p.id.slice(0, 6); });
    if (!confirm("¿Borrar " + (lista.length === 1 ? "el pedido " + codigos[0] : "estos " + lista.length + " pedidos") + " para siempre?\n\n" +
      codigos.slice(0, 12).join(", ") + (codigos.length > 12 ? " y " + (codigos.length - 12) + " más" : "") +
      "\n\nÚsalo solo para pedidos de prueba: también desaparecen de Ventas. No se puede deshacer.")) return;
    try {
      var n = await window.Store.borrarPedidos(lista.map(function (p) { return p.id; }));
      if (!n) {
        toast(esAliado()
          ? "No se borró: para borrar cancelados, ejecuta supabase/migraciones/004_pedidos_aliados.sql en Supabase (SQL Editor → Run)."
          : "No se borró nada: falta dar permiso en Supabase. Ejecuta de nuevo supabase/migraciones/003_mejoras.sql (SQL Editor → Run).", true);
        return;
      }
      lista.forEach(function (p) { delete pedSel[p.id]; });
      toast(n === 1 ? "Pedido borrado ✓" : n + " pedidos borrados ✓");
      await recargarPedidos();
    } catch (ex) {
      toast("No se pudo borrar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b1 = t.closest("[data-ped-borrar]");
    if (b1) { borrarPedidosUI([b1.getAttribute("data-ped-borrar")]); return; }
    if (t.closest("[data-ped-borrar-sel]")) { borrarPedidosUI(Object.keys(pedSel)); return; }
    if (t.closest("[data-ped-sel-todos]")) {
      pedidosVisibles().forEach(function (p) { if (puedeBorrarPedido(p)) pedSel[p.id] = true; });
      pintarPedidos();
      return;
    }
    if (t.closest("[data-ped-sel-nada]")) { pedSel = {}; pintarPedidos(); }
  });
  document.addEventListener("change", function (e) {
    var c = e.target;
    if (!c || !c.hasAttribute) return;
    if (!c.hasAttribute("data-ped-sel")) return;
    var id = c.getAttribute("data-ped-sel");
    if (c.checked) pedSel[id] = true; else delete pedSel[id];
    var art = c.closest(".pedido");
    if (art) art.classList.toggle("pedido--sel", c.checked);
    pintarSeleccion();
  });

  function pintarPedidos() {
    var cont = document.getElementById("listaPedidos");
    if (!cont) return;
    var ids = {};
    pedidos.forEach(function (p) { ids[p.id] = true; });
    Object.keys(pedSel).forEach(function (id) { if (!ids[id]) delete pedSel[id]; });
    // Para el aliado, su restaurante es siempre el filtro (antes de contar).
    if (esAliado()) pedRest = perfil.restaurante_id;
    pintarFiltroRest();
    pintarFiltroEstado();
    pintarFiltroFecha();
    pintarFiltroHora();
    var lista = pedidosVisibles();
    var cnt = document.getElementById("pedContador");
    if (cnt) cnt.textContent = lista.length ? lista.length + (lista.length === 1 ? " pedido" : " pedidos") : "";
    // La pestaña cuenta los pendientes del mismo rango visible.
    var badge = document.getElementById("badgePedidos");
    if (badge) {
      var pend = lista.filter(function (p) { return p.estado === "recibido"; }).length;
      badge.hidden = !pend;
      badge.textContent = String(pend);
    }
    pintarSeleccion();
    if (!lista.length) {
      cont.innerHTML = '<p class="muted">No hay pedidos ' + (pedFecha === "todos" ? "para mostrar." : "con este filtro.") + "</p>";
      return;
    }
    var desplegados = new Set(Array.from(cont.querySelectorAll("details[data-pedido-detalle][open]"), function (d) { return d.dataset.pedidoDetalle; }));
    var html = "", dia = null;
    // Se ordenan por fecha (más reciente primero) para que los grupos por día
    // queden juntos aunque la consulta venga en otro orden.
    var ordenados = lista.slice().sort(function (a, b) {
      return new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime();
    });
    ordenados.forEach(function (p) {
      var k = claveDia(p.creado_en);
      if (k !== dia) {
        dia = k;
        html += '<h3 class="ped-fecha">' + esc(etiquetaDia(k)) +
          (pedHora !== "todas" ? " · " + esc(horaEtiqueta(Number(pedHora))) : "") + "</h3>";
      }
      var locales = Array.from(new Set((p.items || []).filter(function (it) {
        return !pedRest || restDeItem(it) === pedRest;
      }).map(function (it) { return it.restaurante || restDeItem(it); })));
      var dom = (p.cliente || {}).domicilio;
      var importe = money((Number(p.total) || 0) + (Number(dom) || 0)) + (dom == null ? " + dom." : "");
      html += '<details class="pedido-ficha" data-pedido-detalle="' + esc(p.id) + '"' + (desplegados.has(p.id) ? " open" : "") + '><summary>' +
        '<span><strong>' + esc(p.codigo || p.id.slice(0, 6)) + '</strong> · ' + esc(locales.join(", ")) +
        '<small>' + esc(ESTADO_LABEL[p.estado] || p.estado) + ' · ' + esc(haceCuanto(p.creado_en) || fechaCorta(p.creado_en)) + '</small>' +
        (pedidoSinRespuesta(p) ? '<em class="op-alerta">' + (esAliado() ? "Sin responder: confírmale al cliente" : "Sin respuesta: llama al negocio") + "</em>" : '') + '</span>' +
        '<b>' + esc(importe) + '</b></summary>' + pedidoHTML(p, pedRest) + '</details>';
    });
    cont.innerHTML = html;
    pintarEnviosMap(lista);
  }

