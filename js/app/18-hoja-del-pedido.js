  function renderSheet(perfil) {
    if(enviandoPedido)return;
    var groups = groupedCart();
    var atemporal = esPedidoAtemporal(groups);
    var eraAtemporal = elSheet.hasAttribute("data-atemporal");
    elSheet.toggleAttribute("data-atemporal", atemporal);

    if (groups.length === 0) {
      $("#sheetTitle").textContent = "Mi pedido";
      elSheetBody.innerHTML = '<p class="cart-empty">Tu pedido está vacío.</p>' + repetirHTML();
      return;
    }

    var gruposHTML = "";
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      var lineas = "";
      for (var i = 0; i < g.items.length; i++) {
        var item = g.items[i].item;
        var qty = g.items[i].qty;
        var kNota = cartKey(g.rest.id, item.id), nota = notaDe(kNota, atemporal);
        var maxDed = atemporal ? 0 : dedMax(g.rest.id, item);
        var resumen = resumenPersonalizacion(kNota, atemporal);
        var editorAnterior = atemporal && elSheetBody.querySelector('[data-editor-key="' + cssId(kNota) + '"]');
        var abierto = atemporal && (editorAnterior ? editorAnterior.open : g.items.length === 1);
        var tarj = maxDed && Array.isArray(tarjetasCart[kNota]) && tarjetasCart[kNota].some(tieneTexto) ? tarjetasCart[kNota] : null;
        lineas +=
          '<div class="cart-line">' +
            (item.foto ? '<img class="sg-mini-pedido" alt="" src="' + esc(fotoMiniatura(item.foto)) + '">' : '') +
              '<div class="cart-line__info"><div class="cart-line__name">' + esc(item.n) + "</div>" +
              (item.d ? '<p class="cart-line__desc">' + esc(item.d) + '</p>' : '') +
              '<div class="cart-line__price">'  + esc(item.p > 0 ? money(item.p) + " c/u" : precioTxt(0)) + "</div>" +
            "</div>" +
            '<div class="cart-line__right"><button type="button" class="cart-line__quitar" data-quitar-linea="' + esc(kNota) + '" aria-label="Quitar ' + esc(item.n) + '">×</button>' +
              stepperHTML(g.rest.id, item, qty) +
              '<span class="cart-line__sub" data-pack-line-total="'+esc(kNota)+'">' + esc(item.p > 0 ? money((item.p+(g.items[i].empaque?.precio||0)) * qty) : "—") + "</span>" +
            "</div>" +
            '<div data-editor-origen class="cart-nota"><details class="personalizar cart-nota" data-editor-key="' + esc(kNota) + '"' + (abierto ? ' open' : '') + '>' +
              '<summary><strong data-editor-producto hidden>' + esc(item.n) + ' · </strong><span data-editor-resumen>' + esc(resumen) + '</span> <b data-editor-accion>' + (!atemporal && resumen ? "Editar" : "Personalizar") + '</b></summary>' +
              (atemporal
                ? '<label class="cart-nota__campo"><span>Indicación para tu pedido (opcional)</span><input class="field__input" data-nota="' +
                  esc(kNota) + '" maxlength="' + ATEMPORAL_TEXTO_MAX + '" value="' + esc(nota) + '" placeholder="Ej: Sin cebolla, extra queso, etc."></label>' +
                  '<small class="atemporal-contador" data-contador-atemporal>' + nota.length + '/' + ATEMPORAL_TEXTO_MAX + '</small>'
                : '<label class="cart-nota__campo"><span>Nota para el restaurante</span><input class="field__input" data-nota="' + esc(kNota) + '" maxlength="120" value="' + esc(nota) + '" placeholder="Escribe una indicación opcional"></label>') +
              (maxDed ? tarjetasHTML(kNota, qty, maxDed, tarj || [], modoEntrega === "regalo") : "") +
              '<button type="button" class="btn-link" data-editor-guardar>Guardar</button></details></div>' +
          "</div>";
      }
      var directo = window.Store && Store.normalizarWhatsapp && Store.normalizarWhatsapp(g.rest.whatsapp);
      gruposHTML +=
        '<div class="cart-group"><div class="cart-group__name">' +
        esc(g.rest.nombre) + (directo ? ' <span class="cart-group__directo">📲 Le llega directo al restaurante</span>' : "") +
        "</div>" + lineas + "</div>";
    }

    var c = leerLS(LS_CLIENTE, {});
    // Si la hoja ya estaba abierta, conservamos lo escrito antes de repintar.
    var formPrevio = document.getElementById("pedidoForm");
    var previo = null;
    try { if (formPrevio) previo = leerFormulario(formPrevio); } catch (e) { previo = null; }
    if (previo && (atemporal || eraAtemporal)) {
      // El formulario de envío omite campos ocultos por el modo. El borrador los conserva.
      var valores = new FormData(formPrevio);
      previo.direccion = valores.get("direccion") || "";
      previo.barrio = valores.get("barrio") === BARRIO_OTRO ? valores.get("barrio_otro") : valores.get("barrio");
    }
    if (previo && perfil) Object.assign(previo, perfil);
    var destPrevio = formPrevio ? leerDestinatario(formPrevio) : null;
    if (previo) modoEntrega = previo.modo;
    var vNombre = previo ? previo.nombre : (c.nombre || "");
    var vTel = previo ? previo.telefono : (c.telefono || "");
    var vDir = previo && (atemporal || previo.direccion) ? previo.direccion : (c.direccion || "");
    var vBarrio = previo && (atemporal || previo.barrio) ? previo.barrio : (c.barrio || "");
    var vNotas = previo ? previo.notas : "";
    var vPago = previo ? previo.pago : (c.pago || "Efectivo");
    var datosPrevios = previo || { barrio: vBarrio, domicilio: tarifaDomicilio(vBarrio) };
    var vRecoger = !!previo?.recoger;
    var opcionesEntrega = atemporal ? '<fieldset class="atemporal-entrega"><legend class="sr-only">Forma de entrega</legend><div class="pay">' +
      '<label class="pay__option"><input type="radio" name="entrega" value="domicilio"' + (vRecoger ? '' : ' checked') + '>' + iconoInicio("envio") + 'Domicilio</label>' +
      '<label class="pay__option"><input type="radio" name="entrega" value="recoger"' + (vRecoger ? ' checked' : '') + '>' + iconoInicio("local") + 'Para recoger</label>' +
      '</div></fieldset>' : '';
    var ubicacionAbierta = atemporal && formPrevio?.querySelector(".atemporal-ubicacion")?.open;

    elSheetBody.innerHTML =
      '<section data-bolsa><div class="pedido-cantidad">' + iconoInicio("pedido") + totalProductos() + (totalProductos() === 1 ? " producto" : " productos") + '</div>' + gruposHTML +
      avisosCerrados(groups) + empaquesCheckoutHTML(groups) +
      '<div id="resumenTotales">' + resumenTotalesHTML(datosPrevios, atemporal) + "</div>" +
      (hayPorConfirmar()
        ? '<p class="cart-note">Algunos productos tienen precio a confirmar: te lo decimos por WhatsApp.</p>' : "") +
      '<button type="button" class="btn-link cart-vaciar" data-vaciar-pedido>🗑️ Vaciar todo el pedido</button>' +
      '<button class="btn btn--primary" type="button" data-bolsa-paso>Finalizar pedido →</button></section>' +
      '<form class="form" id="pedidoForm" novalidate' + (atemporal ? ' data-atemporal' : '') + '>' +
      (atemporal ? selectorAtemporalHTML() : '<div data-selector-entrega>' +
        '<p class="entrega-subtitulo">Elige cómo quieres recibir tu pedido</p><fieldset class="entrega-opciones"><legend class="sr-only">Entrega</legend>' +
          '<label><input type="radio" name="entrega" value="domicilio"' + (previo?.recoger ? "" : " checked") + '><img class="entrega-foto" src="assets/inicio/entrega-domicilio.webp" alt="" loading="lazy">' + iconoInicio("envio") + '<b>Domicilio</b><span>Te lo llevamos a tu dirección</span></label>' +
          '<label><input type="radio" name="entrega" value="recoger"' + (previo?.recoger ? " checked" : "") + '><img class="entrega-foto" src="assets/inicio/entrega-recoger.webp" alt="" loading="lazy">' + iconoInicio("local") + '<b>Para recoger</b><span>Recoge en el establecimiento</span></label></fieldset>' +
        // ¿Para quién es? (antes de los datos de entrega)
        '<div class="field">' +
          '<span class="field__label">Tipo de pedido</span>' +
          '<div class="pay modo">' +
            '<label class="pay__option"><input type="radio" name="modo" value="personal"' + (modoEntrega === "regalo" ? "" : " checked") + " /> Personal</label>" +
            '<label class="pay__option"><input type="radio" name="modo" value="regalo"' + (modoEntrega === "regalo" ? " checked" : "") + " /> Regalo</label>" +
          "</div>" +
        "</div>" +
        '<div class="entrega-direccion"><strong data-direccion-titulo>Dirección de entrega</strong><button type="button" data-paso-datos data-editar-direccion><span data-direccion-resumen></span><b>Editar</b></button></div>' +
        '<div class="entrega-cifras">' + (groups.length === 1 && groups[0].rest.tiempo ? '<div>' + iconoInicio("reloj") + '<span>Tiempo estimado<strong>' + esc(groups[0].rest.tiempo) + '</strong></span></div>' : '') +
        '<div>' + iconoInicio("envio") + '<span>Domicilio<strong data-costo-entrega></strong></span></div></div>' +
        '<button type="button" class="btn" data-paso-datos>Continuar con el pedido →</button></div>') +
        '<div data-datos-entrega hidden>' +
        '<h3 class="form__heading" data-modo-titulo>' + (modoEntrega === "regalo" ? "Tus datos (quien compra)" : "Datos de entrega") + "</h3>" +
        (!atemporal && c.nombre ? '<p class="form__hint form__hint--ok">✓ Revisa tus datos de entrega guardados.</p>' : "") +
        (atemporal ? '<div class="atemporal-comprador">' : '') +
        '<div class="field">' +
          '<label class="field__label" for="fNombre" data-modo-lbl-nombre>' + (modoEntrega === "regalo" ? "Tu nombre *" : "Nombre *") + "</label>" +
          '<input class="field__input" id="fNombre" name="nombre" type="text" placeholder="¿A nombre de quién?" autocomplete="name" maxlength="80" required value="' + esc(vNombre) + '" />' +
        "</div>" +
        '<div class="field">' +
          '<label class="field__label" for="fTelefono" data-modo-lbl-tel>' + (modoEntrega === "regalo" ? "Tu teléfono (WhatsApp) *" : "Teléfono (WhatsApp) *") + "</label>" +
          '<input class="field__input" id="fTelefono" name="telefono" type="tel" inputmode="numeric" placeholder="Ej: 300 123 4567" autocomplete="tel" maxlength="20" required value="' + esc(vTel) + '" />' +
          '<small class="muted" data-tel-hint="telefono" hidden></small>' +
        "</div>" +
        (atemporal ? '</div>' : '') +
        // Consumo personal: entrega al mismo cliente
        '<div class="modo-sec" data-modo-sec="personal"' + (modoEntrega === "regalo" ? " hidden" : "") + ">" +
          (atemporal ? '' : campoBarrioHTML(vBarrio)) +
          '<div class="field">' +
            '<label class="field__label" for="fDireccion">' + (atemporal ? 'Dirección o referencia del lugar de entrega (opcional)' : 'Dirección de entrega (opcional)') + '</label>' +
            '<input class="field__input" id="fDireccion" name="direccion" type="text" placeholder="' +
              (atemporal ? 'Ej: Hospital, entrada principal, Yamaha…' : 'Calle, número y referencias') + '" autocomplete="street-address" maxlength="160" value="' + esc(vDir) + '" />' +
            (atemporal ? '' : ubicacionHTML()) +
          "</div>" +
          (atemporal ? '<details class="atemporal-ubicacion"' + (ubicacionAbierta ? ' open' : '') + '><summary>Barrio o ubicación</summary>' +
            campoBarrioHTML(vBarrio, true) + ubicacionHTML() + '</details>' : '') +
        "</div>" +
        // Regalo: datos de quien recibe
        '<div class="modo-sec regalo-box" data-modo-sec="regalo"' + (modoEntrega === "regalo" ? "" : " hidden") + ">" +
          '<h3 class="form__heading">' + (atemporal ? iconoInicio("promos") + 'Si es regalo' : '¿Quién recibe el regalo?') + '</h3>' +
          '<div class="field">' +
            '<label class="field__label" for="fRNombre">Nombre de quien recibe *</label>' +
            '<input class="field__input" id="fRNombre" name="r_nombre" type="text" maxlength="80" placeholder="Ej: María Gómez" autocomplete="off" value="' + esc(destPrevio ? destPrevio.nombre : "") + '" />' +
          "</div>" +
          '<div class="field">' +
            '<label class="field__label" for="fRTelefono">Teléfono de quien recibe *</label>' +
            '<input class="field__input" id="fRTelefono" name="r_telefono" type="tel" inputmode="numeric" maxlength="20" placeholder="Ej: 310 987 6543" autocomplete="off" value="' + esc(destPrevio ? destPrevio.telefono : "") + '" />' +
            '<small class="muted" data-tel-hint="r_telefono" hidden></small>' +
          "</div>" +
          '<div class="field" data-referencia-regalo>' +
            '<label class="field__label" for="fRReferencia">Dirección o referencia' + (atemporal ? '' : ' del lugar de entrega') +
              ' <span class="muted">(opcional)</span></label>' +
            '<input class="field__input" id="fRReferencia" name="r_referencia" type="text" maxlength="160" placeholder="Ej: Hospital, entrada principal · Yamaha · Supergiros de la calle principal" autocomplete="off" value="' + esc(destPrevio ? destPrevio.referencia : "") + '" />' +
            (atemporal ? '' : '<small class="muted">Lo mínimo para que el domiciliario encuentre el lugar. Si no la sabes, escribe un punto de referencia.</small>') +
          "</div>" +
          (atemporal ? mensajeAtemporalHTML(groups[0]) :
            '<div data-editor-regalo></div>' +
            '<p class="form__hint">📲 Si no sabes la dirección exacta, escribe un punto de referencia (un negocio, una esquina). Le escribiremos por WhatsApp a quien recibe para confirmar. El pago y las dudas del pedido se hablan contigo.</p>') +
        "</div>" +
        opcionesEntrega +
        (atemporal ? '' : '<div class="field" data-nota-entrega>' +
          '<label class="field__label" for="fNotas">Notas del pedido (opcional)</label>' +
          '<input class="field__input" id="fNotas" form="pedidoForm" name="notas" type="text" maxlength="200" placeholder="Ej: escribir a quien recibe para confirmar la dirección" value="' + esc(vNotas) + '" />' +
        "</div>") +
        '<div class="field">' +
          '<span class="field__label">Forma de pago</span>' +
          '<div class="pay">' +
            '<label class="pay__option"><input type="radio" name="pago" value="Efectivo"' + (vPago !== "Transferencia" ? " checked" : "") + ' /> 💵 Efectivo</label>' +
            '<label class="pay__option"><input type="radio" name="pago" value="Transferencia"' + (vPago === "Transferencia" ? " checked" : "") + ' /> 📲 Transferencia</label>' +
          "</div>" +
          (atemporal ? '' : '<div class="cart-note cart-note--transferencia" id="datosTransferencia" hidden></div>') +
        "</div>" +
        (groups.length === 1 && groups[0].rest.tiempo ? '<p class="pedido-tiempo">' + iconoInicio("reloj") + '<span>Tiempo estimado <b>' + esc(groups[0].rest.tiempo) + '</b></span></p>' : '') +
        (atemporal ? '<div class="cart-note cart-note--transferencia" id="datosTransferencia" hidden></div>' : '') +
        quienRespondeHTML(groups) +
        '<div class="actions">' +
          '<button type="submit" class="btn-whatsapp" id="btnWhatsapp" disabled><span aria-hidden="true">🟢</span> Enviar pedido por WhatsApp</button>' +
          '<button type="button" class="btn-copy" data-copy>Copiar el pedido</button>' +
          '<p class="copy-msg copy-msg--falta" id="faltaInfo" role="status" aria-live="polite" hidden></p>' +
          '<p class="copy-msg" id="copyMsg" role="status" aria-live="polite"></p>' +
        "</div>" +
      "</div></form>";

    enlazarFormulario();
  }

