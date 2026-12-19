  // Finalización independiente de los repintados. Solo después de un registro confirmado.
  function completarEnvioRegistrado(destinos, acciones) {
  function seguro(fn) { try { fn(); return true; } catch (err) { return false; } }
  seguro(acciones.recordar);
  if (!seguro(acciones.confirmar)) seguro(acciones.recuperar);
  const limpio = seguro(acciones.limpiar);
  if (limpio) seguro(acciones.liberarIntento);
  seguro(acciones.desbloquear);
  if (destinos.length === 1) {
    // UI failures must never prevent a confirmed order from opening its chat.
    if (!seguro(function () { acciones.navegar(destinos[0].url); })) seguro(acciones.recuperar);
  }
  seguro(acciones.repintar);
}

  function recuperarConfirmacionWhatsApp(destinos,codigo) {
    _mostrandoConfirmacion = true;
    elSheet.removeAttribute("data-atemporal");
    $("#sheetTitle").textContent = "Pedido registrado";
    elSheetBody.innerHTML = '<div class="confirm"><h3>Pedido registrado</h3><p>Código: ' + esc(codigo) +
      '</p><p>Si no se abrió WhatsApp, usa el enlace correspondiente. No crees otro pedido.</p>' +
      destinos.map(function(d){return '<p><a class="btn-whatsapp" href="' + esc(d.url) + '">' +
        'Abrir WhatsApp de ' + esc(d.nombre) + '</a></p>';}).join("") +
      '<button type="button" class="btn confirm-inicio" data-confirm-inicio>Volver al inicio</button></div>';
    elSheetBody.scrollTop = 0;
  }

  // Si el negocio no contesta, el cliente nunca queda solo: responde Ghost.
  var MINUTOS_SIN_RESPUESTA = 10;
  function ayudaSinRespuestaHTML(codigo) {
    var texto = "Hola, hice el pedido " + codigo + " y todavía no me responden. ¿Me ayudan?";
    return '<p class="sin-respuesta">¿No te responden en ' + MINUTOS_SIN_RESPUESTA + ' minutos? <a class="btn-link" href="https://wa.me/' +
      WHATSAPP + "?text=" + encodeURIComponent(texto) + '" target="_blank" rel="noopener">Escríbele a Servicios Ghost</a> y lo resolvemos.</p>';
  }

  // Pantalla de confirmación tras enviar el pedido (dentro de la hoja).
  function mostrarConfirmacion(destinos, codigo, datos) {
    _mostrandoConfirmacion = true;
    var atemporal = elSheet.hasAttribute("data-atemporal");
    elSheet.removeAttribute("data-atemporal");
    $("#sheetTitle").textContent = "Confirmación";
    if (typeof destinos === "string") destinos = [{ url: destinos, nombre: NOMBRE_NEGOCIO, esGhost: true }];
    var varios = destinos.length > 1;
    var nombreUno = destinos[0].esGhost ? "nosotros" : destinos[0].nombre;
    var botones = destinos.map(function (d, i) {
      return '<a class="btn-whatsapp' + "" + '" href="' + esc(d.url) + '" target="_blank" rel="noopener" data-wa-destino>' +
        (varios ? (i + 1) + ". " : "") + "Enviar a " + esc(d.esGhost ? NOMBRE_NEGOCIO : d.nombre) +
        '<span class="btn-whatsapp__ok" aria-hidden="true">' + "" + "</span></a>";
    }).join("") + ayudaSinRespuestaHTML(codigo);
    if (!varios) {
      // No hay un segundo paso obligatorio. Solo recuperación si la app no abrió.
      botones = ayudaSinRespuestaHTML(codigo) + '<details class="confirm__recuperacion"><summary>¿No se abrió WhatsApp?</summary>' +
        '<a class="btn-link" href="' + esc(destinos[0].url) + '">Abrir el mismo pedido en WhatsApp</a>' +
        '<p>Utiliza este enlace solo si aún no enviaste el mensaje.</p></details>';
    }
    var grupos = groupedCart();
    var compras = grupos.flatMap(function (grupo) {
      return grupo.items.map(function (x) {
        var foto = x.item.foto ? '<img alt="" src="' + esc(fotoMiniatura(x.item.foto)) + '">' : '';
        var importe = x.item.p > 0 ? money((x.item.p + (x.empaque?.precio || 0)) * x.qty) : "Por confirmar";
        return '<li>' + foto + '<span>' + esc(x.item.n) + '<br><small>' + esc(grupo.rest.nombre) + '</small></span><span>×' + x.qty +
          '</span><strong>' + esc(importe) + '</strong></li>';
      });
    }).join("");
    var local = grupos.length === 1 ? grupos[0].rest : null;
    var fotoLocal = local && grupos[0].items.find(function (x) { return x.item.foto; })?.item.foto;
    var logoLocal = local?.logo ? '<img class="confirm-local__logo" src="' + esc(local.logo) + '" alt="">' : '';
    var nombreLocal = local ? '<span><strong>' + esc(local.nombre) + '</strong><small>' + esc(local.cat || "") + '</small></span>' : '';
    var portadaLocal = local ? '<div class="confirm-local' + (atemporal ? ' confirm-local--atemporal' : '') + '">' +
      (atemporal ? '<div class="confirm-local__identidad">' + logoLocal + nombreLocal + '</div>' : logoLocal + nombreLocal) +
      (fotoLocal ? '<img class="confirm-local__foto" src="' + esc(fotoMiniatura(fotoLocal)) + '" alt="">' : '') + '</div>' : '';
    var ubicacionEntrega = datos.recoger ? "Para recoger" : datos.modo === "regalo"
      ? datos.destinatario.referencia || "Por coordinar con quien recibe" : [datos.direccion, datos.barrio].filter(Boolean).join(" · ") || "Ubicación compartida";
    elSheetBody.innerHTML =
      '<div class="confirm">' +
        '<div class="confirm__hero"><img class="sg-mascota" src="assets/inicio/confirmacion-ghost.webp" width="273" height="270" alt=""><div>' +
        '<h3 class="confirm__title">¡Pedido <strong>registrado!</strong></h3>' +
        '<p class="confirm__text">' + (varios
          ? 'Confirma el envío por WhatsApp con cada restaurante.'
          : atemporal ? 'Tu pedido está registrado. Pulsa Enviar en el chat de WhatsApp de Atemporal para completarlo.'
          : 'Confirma el pedido por WhatsApp con ' + esc(nombreUno) + '.') + '</p>' +
        '<div class="confirm__codigo"><span>Código de pedido</span> <strong>' + esc(codigo) + '</strong>' +
          '<button type="button" class="btn-link" data-copiar-codigo="' + esc(codigo) + '">Copiar</button></div></div></div>' +
        portadaLocal + '<section class="confirm-seguimiento"><h3>Seguimiento de tu pedido</h3><div id="confirmPasos"></div></section>' +
        '<section class="confirm-resumen"><h3>Resumen de compra</h3><ul>' + compras + '</ul><div id="resumenTotales">' + resumenTotalesHTML(datos, atemporal) + '</div></section>' +
        '<div class="confirm-datos"><div>' + iconoInicio("envio") + '<b>Entrega</b>' + esc(ubicacionEntrega) +
        '</div><div><b>Método de pago</b>' + esc(datos.pago) + '</div></div>' +
        (botones ? '<div class="confirm__wa">' + botones + '</div>' : '') +
        '<div class="confirm-acciones"><button type="button" class="btn-copy" data-compartir-pedido="' + esc(codigo) + '">Compartir pedido</button>' +
        '<button type="button" class="btn-copy" data-track-open="' + esc(codigo) + '">Seguir mi pedido →</button></div>' +
        '<button type="button" class="btn confirm-inicio" data-confirm-inicio>Volver al inicio</button>' +
      '</div>';
    elSheetBody.scrollTop = 0;
    var pasos = $("#confirmPasos");
    pintarPasosConfirmacion(pasos, "recibido");
    window.Store?.estadoPedido(codigo).then(function (pedido) {
      if (pasos.isConnected && pedido && pedido.estado !== "cancelado") pintarPasosConfirmacion(pasos, pedido.estado);
    }).catch(function () { /* el botón de seguimiento permite volver a consultar */ });
  }
  function pintarPasosConfirmacion(destino, estado) {
    if (!destino) return;
    destino.innerHTML = '<div class="track-card"><ol class="tpasos">' + pasosPedidoHTML(estado) + '</ol></div>';
  }

  function avisosCerrados(groups) {
    var cerrados = groups.filter(function (g) { return !abiertoAhora(g.rest); });
    var dudosos = groups.filter(function (g) { return estadoApertura(g.rest).porConfirmar; });
    var duda = dudosos.length ? '<p class="cart-note">🕒 ' + esc(dudosos.map(function (g) { return g.rest.nombre; }).join(", ")) +
      ": horario por confirmar. Te responden por WhatsApp si están atendiendo. No transfieras antes de esa respuesta.</p>" : "";
    if (!cerrados.length) return duda;
    return '<p class="cart-warn">⏰ ' + esc(cerrados.map(function (g) { return g.rest.nombre; }).join(", ")) +
      (cerrados.length === 1 ? " está cerrado" : " están cerrados") +
      " en este momento. Guardamos tu pedido aquí para que lo envíes cuando abra.</p>" + duda;
  }

  function campoBarrioHTML(guardado, sinPrecios) {
    var lista = barriosDomicilio();
    if (!lista.length) {
      return '<div class="field">' +
          '<label class="field__label" for="fBarrio">Barrio / zona (opcional)</label>' +
          '<input class="field__input" id="fBarrio" name="barrio" type="text" placeholder="Ej: Centro, El Progreso…" value="' + esc(guardado || "") + '" />' +
        "</div>";
    }
    var opciones = '<option value="">Elige tu barrio…</option>';
    var encontrado = false;
    lista.forEach(function (b) {
      var sel = b.n === guardado; if (sel) encontrado = true;
      opciones += '<option value="' + esc(b.n) + '"' + (sel ? " selected" : "") + ">" + esc(b.n) +
        (sinPrecios ? "" : " — " + esc(Number(b.p) > 0 ? money(Number(b.p)) : "gratis")) + "</option>";
    });
    var otro = guardado && !encontrado;
    opciones += '<option value="' + BARRIO_OTRO + '"' + (otro ? " selected" : "") + ">Otro barrio / vereda (se confirma)</option>";
    return '<div class="field">' +
        '<label class="field__label" for="fBarrio">Barrio</label>' +
        '<select class="field__input field__select" id="fBarrio" name="barrio">' + opciones + "</select>" +
        '<input class="field__input" id="fBarrioOtro" name="barrio_otro" type="text" placeholder="Escribe tu barrio o vereda"' +
          (otro ? ' value="' + esc(guardado) + '"' : " hidden") + " />" +
      "</div>";
  }

  // "personal" (el cliente recibe) o "regalo" (lo recibe otra persona).
  var modoEntrega = "personal";

