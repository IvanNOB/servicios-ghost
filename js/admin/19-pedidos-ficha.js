  /* ---- ¿Llegó a map? (si está conectada la integración) ---- */
  var _mapActivo = true;
  var MAP_TXT = { ok: "En map", error: "No llegó a map", enviando: "Enviando a map…" };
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
          ? '<button type="button" class="btn-copy btn-sm" data-map-enviar="' + esc(p.id) + '">' + (tipo ? "Reenviar a map" : "Enviar a map") + "</button>" : "");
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

  // Etiqueta de la dedicatoria según el tipo de producto.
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
          '<span class="ped-prod__n">' + qty + " × " + esc(it.plato) +
            (mostrarRest ? '<small class="muted">' + esc(it.restaurante || "") + "</small>" : "") +
          "</span>" +
        "</div>" +
        '<div class="ped-prod__val">Valor: <strong>' + (it.precio_por_confirmar ? esc(money(sub))+" + precio por confirmar" : unit > 0 ? esc(money(sub)) : "por confirmar") + "</strong>" +
          (qty > 1 ? ' <span class="muted">(' + qty + " × " + esc(money(unit)) + ")</span>" : "") +
        "</div>" +
        (it.nota ? '<div class="pedido-nota">' + esc(it.nota) + "</div>" : "") +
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
    function fila(rotulo, html) { return html ? '<div class="ped-fila"><span>' + rotulo + "</span><span>" + html + "</span></div>" : ""; }
    // Cada persona con sus propios botones: en un regalo, quien compra y quien recibe son distintos.
    function contacto(t) {
      return t ? '<div class="ped-enlaces">' + enlaceTarjeta("https://wa.me/" + telWa(t), "chat", "WhatsApp") +
        enlaceTarjeta("tel:+" + telWa(t), "phone", "Llamar") + "</div>" : "";
    }
    var lugar = [c.barrio, c.direccion].filter(Boolean).map(esc).join(" · ");
    var mapa = !regalo && ubicacionValida(c.ubicacion) ? '<div class="ped-enlaces">' + enlaceTarjeta(urlMapa(c.ubicacion), "mapa",
      "Ver en el mapa" + (c.ubicacion.precision ? " (±" + Math.round(c.ubicacion.precision) + " m)" : "")) + "</div>" : "";
    var pago = fila("Pago", esc(c.pago || "—") + (c.pago && !/efectivo/i.test(c.pago) ? ' <small class="muted">· revisa que haya llegado</small>' : ""));
    var entrega = regalo
      ? '<section class="ped-bloque"><h4>Entregar a</h4>' +
          fila("Nombre", esc(c.destinatario.nombre || "—")) +
          fila("Teléfono", esc(c.destinatario.telefono || "")) +
          fila("Dirección", esc(c.destinatario.referencia || "") || '<em class="muted">Confirmar con quien recibe</em>') +
          fila("Notas", esc(c.notas || "")) +
          fila("Mensaje", c.destinatario.mensaje ? "“" + esc(c.destinatario.mensaje) + "”" : "") +
          contacto(c.destinatario.telefono) +
        "</section>"
      : "";
    var cliente = '<section class="ped-bloque"><h4>' + (regalo ? "Quien compra" : "Cliente") + "</h4>" +
        fila("Nombre", esc(c.nombre || "—")) +
        fila("Teléfono", esc(c.telefono || "")) +
        (regalo ? "" : fila("Dirección", lugar || '<em class="muted">Sin dirección: confirmar por WhatsApp</em>')) +
        pago +
        (regalo ? "" : fila("Notas", esc(c.notas || ""))) +
        contacto(c.telefono) + mapa +
      "</section>";

    // Progreso y acciones
    var idx = ESTADOS.indexOf(p.estado);
    var progreso = p.estado === "cancelado" ? "" : '<ol class="ped-prog">' + ESTADOS.map(function (e, i) {
      return '<li class="' + (i < idx ? "hecho" : i === idx ? "actual" : "") + '">' + esc(ESTADO_LABEL[e]) + "</li>";
    }).join("") + "</ol>";
    var acciones = '<label class="ped-corregir">Cambiar estado <select class="field__select" data-ped-corregir="' + esc(p.id) + '">' +
      ESTADOS.concat(p.estado === "cancelado" ? ["cancelado"] : []).map(function (e) {
        return '<option value="' + e + '"' + (e === p.estado ? " selected" : "") + ">" + esc(ESTADO_LABEL[e]) + "</option>";
      }).join("") + "</select></label>";
    if (p.estado !== "entregado" && p.estado !== "cancelado") acciones += '<button type="button" class="btn-danger" data-cancelar="' + esc(p.id) + '">Cancelar pedido</button>';
    if (puedeBorrarPedido(p)) acciones += '<button type="button" class="btn-link ped-borrar" data-ped-borrar="' + esc(p.id) + '" title="' + (esAliado() ? "Borrar este pedido cancelado" : "Borrar para siempre (pedidos de prueba)") + '">Borrar</button>';

    return (
      '<div class="pedido">' +
        progreso +
        (p.incidencia ? '<p class="ped-incidencia">' + esc(p.incidencia) + "</p>" : "") +
        '<div class="ped-cuerpo">' +
          '<section class="ped-bloque"><h4>Productos</h4><ul class="ped-items">' + lineas + "</ul>" + totales + "</section>" +
          entrega + cliente +
        "</div>" +
        '<footer class="ped-acciones">' + acciones + '<div class="ped-map-slot" data-map-slot="' + esc(p.id) + '"></div></footer>' +
      "</div>"
    );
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

