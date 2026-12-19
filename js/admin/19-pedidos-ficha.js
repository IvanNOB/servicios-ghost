  /* ---- ¿Llegó a map? (si está conectada la integración) ---- */
  var _mapActivo = true;
  var MAP_TXT = { ok: "🛵 En map", error: "⚠️ No llegó a map", enviando: "⏳ Enviando a map…" };
  async function pintarEnviosMap(lista) {
    if (!_mapActivo || !window.Store.estadoEnviosMap) return;
    var ids = lista.slice(0, 200).map(function (p) { return p.id; });
    var est;
    try { est = await window.Store.estadoEnviosMap(ids); } catch (e) { return; }
    if (est === null) { _mapActivo = false; return; }  // falta supabase/migraciones/006_map.sql: no se muestra nada
    lista.forEach(function (p) {
      var slot = document.querySelector('[data-map-slot="' + cssEsc(p.id) + '"]');
      if (!slot) return;
      var e = est[p.id], tipo = e ? e.estado : "";
      slot.innerHTML = (tipo ? '<span class="ped-map ped-map--' + esc(tipo) + '">' + esc(MAP_TXT[tipo] || tipo) + "</span>" : "") +
        (tipo !== "ok" && p.estado !== "cancelado"
          ? '<button type="button" class="btn-copy btn-sm" data-map-enviar="' + esc(p.id) + '">' + (tipo ? "Reenviar a map" : "🛵 Enviar a map") + "</button>" : "");
    });
  }
  function cssEsc(v) { return String(v).replace(/["\\]/g, "\\$&"); }
  document.addEventListener("click", async function (e) {
    var b = e.target.closest && e.target.closest("[data-map-enviar]");
    if (!b) return;
    b.disabled = true; b.textContent = "Enviando…";
    try {
      var ok = await window.Store.reenviarPedidoMap(b.getAttribute("data-map-enviar"));
      toast(ok ? "Enviado a map ✓ (revisa en unos segundos)" : "La integración con map está apagada", !ok);
      setTimeout(function () { pintarEnviosMap(pedidosVisibles()); }, 6000);
    } catch (ex) {
      toast("No se pudo enviar: " + (ex && ex.message ? ex.message : "error"), true);
      b.disabled = false; b.textContent = "Reenviar a map";
    }
  });

  function fechaCorta(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleString("es-CO", { timeZone: "America/Bogota", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch (e) { return ""; }
  }

  // Ubicación GPS que mandó el cliente (viene del navegador: se valida antes de usarla).
  function ubicacionValida(u) {
    return !!(u && typeof u.lat === "number" && typeof u.lng === "number" &&
      isFinite(u.lat) && isFinite(u.lng) && Math.abs(u.lat) <= 90 && Math.abs(u.lng) <= 180);
  }

  // Pedido de regalo: datos de quien recibe, aparte de los de quien compra.
  function regaloHTML(c) {
    var d = c && c.modo === "regalo" ? c.destinatario : null;
    if (!d) return "";
    return '<div class="pedido-regalo">🎁 <strong>Es un regalo · entregar a:</strong> ' + esc(d.nombre || "—") + " · 📞 " +
      (d.telefono ? '<a href="https://wa.me/' + esc(telWa(d.telefono)) + '" target="_blank" rel="noopener">' + esc(d.telefono) + "</a>" : "—") +
      (d.referencia ? "<br>📍 " + esc(d.referencia) : "") +
      (d.mensaje ? "<br>💌 “" + esc(d.mensaje) + "”" : "") +
      "</div>";
  }

  // Ícono y etiqueta de la dedicatoria según el tipo de producto.
  function iconoProducto(nombre) {
    var n = String(nombre || "").toLowerCase();
    if (/tarjeta|moño|mono|colecci|regalo|termo/.test(n)) return "🎁";
    if (/panini|hamburg|perro|sandwich|sanduche|pizza|arepa|empanada/.test(n)) return "🥪";
    if (/postre|brownie|pionono|torta|helado|arequipe|migao/.test(n)) return "🍰";
    if (/agua|coca|jugo|hit|soda|ginger/.test(n)) return "🥤";
    if (/caf|frapp|latte|milo|chocolate|smoothie|granizado|bebida|té/.test(n)) return "☕";
    return "🛍️";
  }
  function etiquetaDedicatoria(nombre) {
    var n = String(nombre || "").toLowerCase();
    if (/bebida|caf|frapp|latte|milo|chocolate|smoothie|granizado|jugo|soda|ginger|agua|vaso/.test(n)) return "Mensaje para este vaso";
    return "Dedicatoria para este producto";
  }

  // Un producto del pedido, con su dedicatoria debajo (como en la carta del cliente).
  function productoHTML(it, idx, mostrarRest) {
    var qty = Number(it.cantidad) || 1;
    var unit = Number(it.precio_unit) || 0;
    var sub = it.subtotal != null ? Number(it.subtotal) : unit * qty;
    var lista = Array.isArray(it.tarjeta) ? it.tarjeta : it.tarjeta ? [it.tarjeta] : [];
    var conMsg = lista.filter(function (t) { return t && t.msg; });
    var deds = conMsg.map(function (t, i) {
      var lbl = etiquetaDedicatoria(it.plato);
      if (conMsg.length > 1) lbl += " · unidad " + (i + 1) + " de " + conMsg.length;
      else if (qty > 1) lbl += " · unidad " + (t.u || i + 1);
      return '<div class="ped-ded">' +
          '<span class="ped-ded__lbl">' + esc(lbl) + "</span>" +
          (t.para ? '<div class="ped-ded__fila"><span>Para:</span><strong>' + esc(t.para) + "</strong></div>" : "") +
          (t.de ? '<div class="ped-ded__fila"><span>De:</span><strong>' + esc(t.de) + "</strong></div>" : "") +
          '<blockquote class="ped-ded__txt">«' + esc(t.msg) + "»</blockquote>" +
        "</div>";
    }).join("");
    return '<li class="ped-prod">' +
        '<div class="ped-prod__top">' +
          '<span class="ped-prod__ico" aria-hidden="true">' + iconoProducto(it.plato) + "</span>" +
          '<span class="ped-prod__n">' + esc(it.plato) +
            (mostrarRest ? '<small class="muted">' + esc(it.restaurante || "") + "</small>" : "") +
          "</span>" +
        "</div>" +
        '<div class="ped-prod__val">Valor: <strong>' + (it.precio_por_confirmar ? esc(money(sub))+" + precio por confirmar" : unit > 0 ? esc(money(sub)) : "por confirmar") + "</strong>" +
          (qty > 1 ? ' <span class="muted">(' + qty + " × " + esc(money(unit)) + ")</span>" : "") +
        "</div>" +
        (it.nota ? '<div class="pedido-nota">✏️ ' + esc(it.nota) + "</div>" : "") +
        deds +
      "</li>";
  }

  function pedidoHTML(p, soloRest) {
    var c = p.cliente || {};
    var todos = p.items || [];
    var items = soloRest ? todos.filter(function (it) { return restDeItem(it) === soloRest; }) : todos;
    var otros = soloRest ? todos.filter(function (it) { return restDeItem(it) !== soloRest; })
      .map(function (it) { return it.restaurante || restDeItem(it); })
      .filter(function (n, i, a) { return a.indexOf(n) === i; }) : [];
    var regalo = c.modo === "regalo" && c.destinatario;

    // Productos
    var lineas = items.map(function (it, idx) { return productoHTML(it, idx, !soloRest); }).join("");

    var total = p.total || 0, dom = typeof c.domicilio === "number" ? c.domicilio : null;
    var subRest = soloRest ? items.reduce(function (s, it) { return s + (Number(it.subtotal) || 0); }, 0) : 0;
    var precioPendiente=items.some(it=>it.precio_por_confirmar || !(Number(it.precio_unit)>0));
    var totales = (precioPendiente?'<p class="muted">Hay precios pendientes. Confirma el valor antes de cobrar.</p>':"") + (soloRest && otros.length
      ? '<div class="ped-tot"><div class="ped-tot__final"><span>Subtotal de ' + esc(items[0] ? items[0].restaurante || soloRest : soloRest) + "</span><span>" + esc(money(subRest)) + "</span></div>" +
        '<div class="muted">También pidió en: ' + esc(otros.join(", ")) + " · pedido completo " + esc(money(total)) + "</div></div>"
      : "") + (soloRest && otros.length ? "" : '<div class="ped-tot">' +
        '<div><span>Total de productos</span><span>' + esc(money(total)) + "</span></div>" +
        '<div><span>Domicilio</span><span>' + (dom == null ? '<em class="muted">por confirmar</em>' : esc(dom > 0 ? money(dom) : "gratis")) + "</span></div>" +
        '<div class="ped-tot__final"><span>' + (precioPendiente?"Subtotal conocido":"Total a cobrar") + '</span><span>' + esc(money(total + (dom || 0))) + (dom == null ? " + dom." : "") + "</span></div>" +
      "</div>");

    // Personas
    function fila(ico, html) { return html ? '<div class="ped-fila"><span class="ped-fila__ico">' + ico + "</span><span>" + html + "</span></div>" : ""; }
    function tel(t) {
      return t ? esc(t) + ' <a class="ped-wa" href="https://wa.me/' + esc(telWa(t)) + '" target="_blank" rel="noopener">WhatsApp</a>' : "";
    }
    var lugar = [c.barrio, c.direccion].filter(Boolean).map(esc).join(" · ");
    var mapa = ubicacionValida(c.ubicacion)
      ? '<a class="btn-copy btn-sm" href="https://maps.google.com/?q=' + c.ubicacion.lat + "," + c.ubicacion.lng + '" target="_blank" rel="noopener">🗺️ Ver en el mapa' +
        (c.ubicacion.precision ? " (±" + esc(Math.round(c.ubicacion.precision)) + " m)" : "") + "</a>" : "";

    var entrega = regalo
      ? '<div class="ped-bloque ped-bloque--regalo"><h4>🎁 Entregar a</h4>' +
          fila("👤", esc(c.destinatario.nombre || "")) +
          fila("📞", tel(c.destinatario.telefono)) +
          fila("📍", esc(c.destinatario.referencia || "") || '<em class="muted">Confirmar dirección con quien recibe</em>') +
          (c.notas ? fila("📝", esc(c.notas)) : "") +
          (c.destinatario.mensaje ? fila("💌", "“" + esc(c.destinatario.mensaje) + "”") : "") +
        "</div>"
      : "";
    var cliente = '<div class="ped-bloque"><h4>' + (regalo ? "🙋 Quien compra" : "🙋 Cliente") + "</h4>" +
        fila("👤", esc(c.nombre || "—")) +
        fila("📞", tel(c.telefono)) +
        (regalo ? "" : fila("📍", lugar || '<em class="muted">Sin dirección: confirmar por WhatsApp</em>')) +
        (mapa && !regalo ? '<div class="ped-fila ped-fila--btn">' + mapa + "</div>" : "") +
        fila("💳", esc(c.pago || "—") + ' <small class="muted">· Método solicitado; pago no verificado automáticamente</small>') +
        (!regalo && c.notas ? fila("📝", esc(c.notas)) : "") +
      "</div>";

    // Progreso y acciones
    var idx = ESTADOS.indexOf(p.estado);
    var progreso = p.estado === "cancelado" ? "" : '<ol class="ped-prog">' + ESTADOS.map(function (e, i) {
      return '<li class="' + (i < idx ? "hecho" : i === idx ? "actual" : "") + '">' + esc(ESTADO_LABEL[e]) + "</li>";
    }).join("") + "</ol>";
    var acciones = "";
    if (p.estado !== "entregado" && p.estado !== "cancelado") {
      if (idx !== -1 && idx < ESTADOS.length - 1) {
        var sig = ESTADOS[idx + 1];
        acciones += '<button type="button" class="btn-primary" data-avanzar="' + esc(p.id) + '" data-estado="' + esc(sig) + '">Marcar: ' + esc(ESTADO_LABEL[sig]) + " →</button>";
      }
      if (idx < ESTADOS.length - 2) acciones += '<button type="button" class="btn-copy" data-avanzar="' + esc(p.id) + '" data-estado="entregado">Ya se entregó</button>';
      acciones += '<button type="button" class="btn-danger btn-sm ped-cancelar" data-cancelar="' + esc(p.id) + '">Cancelar</button>';
    }
    if (puedeBorrarPedido(p)) acciones += '<button type="button" class="btn-link btn-sm ped-borrar' + (acciones ? "" : " ped-cancelar") + '" data-ped-borrar="' + esc(p.id) + '" title="' + (esAliado() ? "Borrar este pedido cancelado" : "Borrar para siempre (pedidos de prueba)") + '">🗑 Borrar</button>';
    var hace = haceCuanto(p.creado_en);

    return (
      '<article class="pedido estado-' + esc(p.estado) + (pedSel[p.id] ? " pedido--sel" : "") + '">' +
        '<header class="ped-head">' +
          (puedeBorrarPedido(p) ? '<label class="ped-check" title="Seleccionar para borrar"><input type="checkbox" data-ped-sel="' + esc(p.id) + '"' + (pedSel[p.id] ? " checked" : "") + " /></label>" : "") +
          '<span class="pedido__codigo">' + esc(p.codigo || p.id.slice(0, 6)) + "</span>" +
          '<span class="estado-badge estado-badge--' + esc(p.estado) + '">' + esc(ESTADO_LABEL[p.estado] || p.estado) + "</span>" +
          (regalo ? '<span class="ped-tag ped-tag--regalo">🎁 Regalo</span>' : "") +
          '<span class="pedido__fecha">' + (hace ? "<strong>" + esc(hace) + "</strong> · " : "") + esc(fechaCorta(p.creado_en)) + "</span>" +
        "</header>" +
        progreso +
        '<div class="ped-map-slot" data-map-slot="' + esc(p.id) + '"></div>' +
        (p.incidencia ? '<p class="ped-incidencia">⚠️ ' + esc(p.incidencia) + "</p>" : "") +
        '<div class="ped-cuerpo">' +
          '<section class="ped-col"><h4>🛍️ Productos</h4><ul class="ped-items">' + lineas + "</ul>" + totales + "</section>" +
          '<section class="ped-col">' + entrega + cliente + "</section>" +
        "</div>" +
        (acciones ? '<footer class="ped-acciones">' + acciones + "</footer>" : "") +
      "</article>"
    );
  }

  // Pone en pantalla el pedido ya guardado, sin volver a bajar todos los demás.
  function aplicarPedido(fila, id) {
    if (!fila) throw new Error("no tienes permiso o el pedido ya no existe");
    pedidos = pedidos.map(function (p) { return p.id === id ? fila : p; });
    pintarPedidos();
  }
  async function avanzarPedido(id, estado) {
    try {
      aplicarPedido(await window.Store.actualizarEstadoPedido(id, estado), id);
      toast("Pedido → " + (ESTADO_LABEL[estado] || estado));
    } catch (ex) {
      toast("No se pudo actualizar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }

  async function cancelarPedido(id) {
    var motivo = prompt("Motivo de la cancelación (opcional). El cliente lo verá al seguir su pedido:", "");
    if (motivo === null) return; // canceló el prompt
    try {
      aplicarPedido(await window.Store.actualizarEstadoPedido(id, "cancelado", motivo || ""), id);
      toast("Pedido cancelado");
    } catch (ex) {
      toast("No se pudo cancelar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }

  /* ------------------------- Utilidades --------------------------- */
  // Teléfono → número de WhatsApp (Colombia por defecto).
  function telWa(tel) {
    var d = String(tel || "").replace(/\D/g, "");
    if (d.length === 10 && d[0] === "3") d = "57" + d;
    return d;
  }
  function pct(n, total) { return total ? Math.round((n / total) * 100) : 0; }
  function idBase(platoId) { return String(platoId || "").split("--")[0]; }

