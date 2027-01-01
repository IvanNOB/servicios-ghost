  /* ---------------------- Seguimiento del pedido ------------------- */
  var elTrack = document.getElementById("trackSheet");
  var elTrackBody = document.getElementById("trackBody");
  var _trackTimer = null, _trackCodigo = "";
  var PASOS = [
    { e: "recibido", t: "Recibido", d: "Tenemos tu pedido." },
    { e: "preparando", t: "Preparando", d: "El restaurante lo está preparando." },
    { e: "listo", t: "Listo", d: "Listo para salir." },
    { e: "en-camino", t: "En camino", d: "El domiciliario va hacia ti." },
    { e: "entregado", t: "Entregado", d: "¡Buen provecho!" },
  ];

  function abrirSeguimiento(codigo) {
    if (!elTrack) return;
    elTrack.hidden = false;
    document.body.classList.add("no-scroll");
    var mis = leerLS(LS_MIS_PEDIDOS, []);
    if (!codigo && mis.length) codigo = mis[0].codigo;
    pintarFormSeguimiento(codigo);
    if (codigo) consultarSeguimiento(codigo);
  }
  function cerrarSeguimiento(conservarRuta) {
    if (!elTrack) return;
    elTrack.hidden = true;
    document.body.classList.remove("no-scroll");
    marcarDestino(vistaActual ? "restaurantes" : "inicio");
    if (_trackTimer) { clearInterval(_trackTimer); _trackTimer = null; }
    if (!conservarRuta && /^#pedido=/.test(location.hash)) reemplazarRutaGhost("");
  }
  function pintarFormSeguimiento(codigo) {
    var mis = leerLS(LS_MIS_PEDIDOS, []);
    elTrackBody.innerHTML =
      '<form class="track-form" id="trackForm">' +
        '<label class="field__label" for="trackCodigo">Código de tu pedido</label>' +
        '<div class="track-form__row">' +
          '<input class="field__input" id="trackCodigo" placeholder="GH-XXXXXX" autocomplete="off" autocapitalize="characters" value="' + esc(codigo || "") + '" />' +
          '<button type="submit" class="btn-primary-sm">Buscar</button>' +
        "</div>" +
        (mis.length ? '<div class="track-mis"><span class="muted">Tus pedidos recientes:</span>' +
          mis.map(function (m) {
            return '<button type="button" class="chip chip--sm" data-track-codigo="' + esc(m.codigo) + '" aria-label="Pedido ' + esc(m.codigo) + '">' +
              esc([horaCorta(m.fecha), m.total > 0 ? money(m.total) : ""].filter(Boolean).join(" · ") || m.codigo) + "</button>";
          }).join("") + "</div>" : '<p class="muted">Los pedidos que hagas desde este celular aparecerán aquí, sin escribir el código.</p>') +
      "</form>" +
      '<div id="trackResultado" aria-live="polite"></div>';
    var f = document.getElementById("trackForm");
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      consultarSeguimiento(document.getElementById("trackCodigo").value);
    });
  }

  async function consultarSeguimiento(codigo) {
    codigo = String(codigo || "").trim().toUpperCase();
    var out = document.getElementById("trackResultado");
    var inp = document.getElementById("trackCodigo");
    if (inp) inp.value = codigo;
    if (!out) return;
    if (!/^GH-[A-Z0-9]{5,}$/.test(codigo)) {
      out.innerHTML = '<p class="track-msg">Escribe el código tal como te llegó, por ejemplo <strong>GH-7K3QPA</strong>.</p>';
      return;
    }
    _trackCodigo = codigo;
    if (!out.innerHTML) out.innerHTML = '<p class="track-msg muted">Buscando tu pedido…</p>';
    var waAyuda = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Hola, ¿cómo va mi pedido " + codigo + "?");
    try {
      var p = await window.Store.estadoPedido(codigo);
      if (codigo !== _trackCodigo) return; // llegó la respuesta de una búsqueda anterior
      if (!p) {
        out.innerHTML = '<p class="track-msg">No encontramos el pedido <strong>' + esc(codigo) + "</strong>. " +
          "Si lo acabas de enviar, espera unos segundos e intenta de nuevo.</p>" +
          '<a class="btn-whatsapp" href="' + esc(waAyuda) + '" target="_blank" rel="noopener">Preguntar por WhatsApp</a>';
        return;
      }
      out.innerHTML = lineaDeTiempo(p) + (p.estado === "recibido" && !sinNovedades(p) ? ayudaSinRespuestaHTML(codigo) : "") +
        '<a class="btn-copy track-wa" href="' + esc(waAyuda) + '" target="_blank" rel="noopener">Escribirnos por este pedido</a>';
      // Actualiza solo mientras el pedido sigue en curso.
      if (_trackTimer) clearInterval(_trackTimer);
      if (p.estado !== "entregado" && p.estado !== "cancelado") {
        _trackTimer = setInterval(function () {
          if (elTrack.hidden) { clearInterval(_trackTimer); _trackTimer = null; return; }
          consultarSeguimiento(_trackCodigo);
        }, 30000);
      }
    } catch (e) {
      out.innerHTML = '<p class="track-msg">' + (e && e.code === "SIN_SQL"
        ? "El seguimiento en línea se está activando. Mientras tanto, pregúntanos por WhatsApp."
        : "No pudimos consultar ahora mismo. Revisa tu conexión e intenta de nuevo.") + "</p>" +
        '<a class="btn-whatsapp" href="' + esc(waAyuda) + '" target="_blank" rel="noopener">Preguntar por WhatsApp</a>';
    }
  }

  function horaCorta(iso) {
    try { return new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit", day: "numeric", month: "short" }); }
    catch (e) { return ""; }
  }

  function pasosPedidoHTML(estado) {
    var idx = PASOS.findIndex(function (paso) { return paso.e === estado; });
    var iconos = ["bolsa", "menus", "local", "envio", "inicio"];
    return PASOS.map(function (paso, i) {
      var clase = i < idx ? "tpaso--hecho" : i === idx ? "tpaso--actual" : "tpaso--off";
      return '<li class="tpaso ' + clase + '"><span class="tpaso__punto" aria-hidden="true">' + iconoInicio(iconos[i]) +
        '</span><div><strong>' + esc(paso.t) + '</strong></div></li>';
    }).join("");
  }

  // Si nadie movió el pedido en 3 horas, la página no sabe en qué va: se dice así, sin inventar un paso.
  var HORAS_SIN_NOVEDAD = 3;
  function sinNovedades(p) {
    return !["entregado", "cancelado"].includes(p.estado) &&
      Date.now() - Date.parse(p.actualizado || p.creado_en) > HORAS_SIN_NOVEDAD * 3600000;
  }

  function lineaDeTiempo(p) {
    var viejo = sinNovedades(p);
    var cancelado = p.estado === "cancelado";
    var idx = PASOS.findIndex(function (paso) { return paso.e === p.estado; });
    var items = Array.isArray(p.items) ? p.items : [];
    var pasos = pasosPedidoHTML(p.estado);
    var entregado = p.estado === "entregado";
    var calificar = entregado ? '<div class="sg-entregado"><img class="sg-mascota" src="assets/inicio/entregado.webp" alt="">' +
      '<h3>¡Pedido entregado!</h3><p>¿Cómo estuvo el servicio?</p><div class="sg-estrellas" aria-label="Calificar servicio por WhatsApp">' +
      [1,2,3,4,5].map(function (n) {
        var msg = "Mi calificación para el pedido " + p.codigo + " es " + n + " de 5 estrellas.";
        return '<a href="https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener" aria-label="Calificar con ' + n + ' de 5 por WhatsApp">★</a>';
      }).join("") + '</div><small>Envía tu calificación por WhatsApp.</small></div>' : "";
    return '<div class="track-card">' + calificar +
        '<div class="track-card__head"><span class="track-card__codigo">' + esc(p.codigo) + "</span>" +
          '<span class="estado-pill estado-pill--' + esc(p.estado) + '">' +
            esc(viejo ? "Sin novedades" : cancelado ? "Cancelado" : (PASOS[idx] || { t: p.estado }).t) + "</span></div>" +
        '<p class="muted track-card__fecha">Pedido ' + esc(horaCorta(p.creado_en)) +
          (p.actualizado && p.actualizado !== p.creado_en ? " · actualizado " + esc(horaCorta(p.actualizado)) : "") + "</p>" +
        (cancelado
          ? '<p class="track-cancel">Este pedido fue cancelado' + (p.incidencia ? ": " + esc(p.incidencia) : ".") + "</p>"
          : viejo ? '<p class="track-msg">El negocio no ha actualizado este pedido en la página. Si todavía no te llega, escríbenos y lo resolvemos.</p>'
          : '<ol class="tpasos">' + pasos + "</ol>") +
        (items.length ? '<details class="track-items"><summary>Ver productos (' + items.length + ")</summary><ul>" +
          items.map(function (x) {
            return "<li>" + esc(x.cantidad) + " × " + esc(x.plato) + ' <span class="muted">· ' + esc(x.restaurante) + "</span>" +
              (x.nota ? '<br><span class="muted">Nota: ' + esc(x.nota) + "</span>" : "") +
              (Array.isArray(x.tarjeta) ? x.tarjeta : x.tarjeta ? [x.tarjeta] : []).map(function (t) {
                return t && t.msg ? '<br><span class="muted">Mensaje' + (t.u ? " #" + esc(t.u) : "") + (t.para ? " para " + esc(t.para) : "") + ": “" + esc(t.msg) + "”</span>" : "";
              }).join("") + "</li>";
          }).join("") + "</ul>" +
          (p.total ? '<p class="track-total">Productos: <strong>' + esc(money(p.total)) + "</strong></p>" : "") +
          "</details>" : "") +
      "</div>";
  }

