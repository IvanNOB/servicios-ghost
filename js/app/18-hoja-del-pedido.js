  function renderSheet(perfil) {
    if(enviandoPedido)return;
    var groups = groupedCart();
    var atemporal = esPedidoAtemporal(groups);
    var eraAtemporal = elSheet.hasAttribute("data-atemporal");
    elSheet.toggleAttribute("data-atemporal", atemporal);

    if (groups.length === 0) {
      $("#sheetTitle").textContent = "Tu pedido";
      elSheetBody.innerHTML = '<div class="cart-empty"><p>Tu pedido está vacío.</p><button type="button" class="btn-primary-sm" data-destino="restaurantes">Ver locales</button></div>' + repetirHTML();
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
              '<div class="cart-line__info"><div class="cart-line__name">' + esc(nombrePlato(g.rest.id, item)) + "</div>" +
              '<div class="cart-line__price">'  + esc(item.p > 0 ? money(item.p) + " c/u" : precioTxt(0)) + "</div>" +
            "</div>" +
            '<div class="cart-line__right"><button type="button" class="cart-line__quitar" data-quitar-linea="' + esc(kNota) + '" aria-label="Quitar ' + esc(item.n) + '">×</button>' +
              stepperHTML(g.rest.id, item, qty) +
              '<span class="cart-line__sub" data-pack-line-total="'+esc(kNota)+'">' + esc(item.p > 0 ? money((item.p+(g.items[i].empaque?.precio||0)) * qty) : "—") + "</span>" +
            "</div>" +
            '<div data-editor-origen class="cart-nota"><details class="personalizar cart-nota" data-editor-key="' + esc(kNota) + '"' + (abierto ? ' open' : '') + '>' +
              '<summary><strong data-editor-producto hidden>' + esc(item.n) + ' · </strong><span data-editor-resumen>' + esc(resumen) + '</span> <b data-editor-accion>' + (atemporal ? "Personalizar" : resumen ? "Editar" : maxDed ? "Agregar nota o mensaje" : "Agregar nota") + '</b></summary>' +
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
        esc(g.rest.nombre) + (directo ? ' <span class="cart-group__directo">Le llega directo al restaurante</span>' : "") +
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
    var opcionesEntrega = '<fieldset class="pedido-entrega"><legend class="sr-only">Forma de entrega</legend><div class="pay">' +
      '<label class="pay__option"><input type="radio" name="entrega" value="domicilio"' + (vRecoger ? '' : ' checked') + '>' + iconoInicio("envio") + 'Domicilio</label>' +
      '<label class="pay__option"><input type="radio" name="entrega" value="recoger"' + (vRecoger ? ' checked' : '') + '>' + iconoInicio("local") + 'Para recoger</label>' +
      '</div></fieldset>';
    var ubicacionAbierta = atemporal && formPrevio?.querySelector(".atemporal-ubicacion")?.open;

    $("#sheetTitle").textContent = "Tu pedido";
    // Tres pasos, como la vitrina: 1 Carrito, 2 Entrega, 3 Resumen y enviar.
    // Todo vive en la misma hoja; solo se muestra el paso actual (pedidoPasos).
    elSheetBody.dataset.paso = pasoPedido;
    elSheetBody.innerHTML = pestanasPedidoHTML() +
      '<section data-bolsa data-paso-de="1"><div class="pedido-arriba"><button type="button" class="btn-link cart-vaciar" data-vaciar-pedido>Vaciar pedido</button>' +
      '<div class="pedido-cantidad">' + iconoInicio("pedido") + totalProductos() + (totalProductos() === 1 ? " producto" : " productos") + '</div></div>' + gruposHTML +
      avisosCerrados(groups) + empaquesCheckoutHTML(groups) +
      (hayPorConfirmar()
        ? '<p class="cart-note">Algunos productos tienen precio a confirmar: te lo decimos por WhatsApp.</p>' : "") +
      '<div class="pedido-paso-total"><span>Productos</span><b>' + esc(money(totalPesos())) + '</b></div>' +
      '<button type="button" class="pedido-seguir" data-paso-ir="2">Continuar</button>' +
      '<button type="button" class="pedido-otros" data-destino="restaurantes">Ver otros locales</button>' +
      '</section>' +
      '<form class="form" id="pedidoForm" novalidate' + (atemporal ? ' data-atemporal' : '') + '>' +
        '<div class="pedido-paso" data-paso-de="2">' +
        opcionesEntrega +
        '<h3 class="form__heading" data-modo-titulo>' + (modoEntrega === "regalo" ? "Tus datos (quien compra)" : "Datos de entrega") + "</h3>" +
        // Consumo personal: entrega al mismo cliente
        '<div class="modo-sec" data-modo-sec="personal"' + (modoEntrega === "regalo" ? " hidden" : "") + ">" +
          (atemporal ? '' : campoBarrioHTML(vBarrio)) +
          '<div class="field">' +
            '<label class="field__label" for="fDireccion">' + (atemporal ? 'Dirección o punto de referencia' : 'Dirección o punto de referencia') + '</label>' +
            '<input class="field__input" id="fDireccion" name="direccion" type="text" placeholder="' +
              (atemporal ? 'Ej: Hospital, entrada principal, Yamaha…' : 'Calle, número y referencias') + '" autocomplete="street-address" maxlength="160" value="' + esc(vDir) + '" />' +
            (atemporal ? '' : ubicacionHTML()) +
          "</div>" +
          (atemporal ? '<details class="atemporal-ubicacion"' + (ubicacionAbierta ? ' open' : '') + '><summary>Barrio o ubicación</summary>' +
            campoBarrioHTML(vBarrio, true) + ubicacionHTML() + '</details>' : '') +
        "</div>" +
        '<div class="pedido-comprador">' +
        '<div class="field">' +
          '<label class="field__label" for="fNombre" data-modo-lbl-nombre>' + (modoEntrega === "regalo" ? "Tu nombre *" : "Nombre *") + "</label>" +
          '<input class="field__input" id="fNombre" name="nombre" type="text" placeholder="Tu nombre" autocomplete="name" maxlength="80" required value="' + esc(vNombre) + '" />' +
        "</div>" +
        '<div class="field">' +
          '<label class="field__label" for="fTelefono" data-modo-lbl-tel>' + (modoEntrega === "regalo" ? "Tu WhatsApp *" : "WhatsApp *") + "</label>" +
          '<input class="field__input" id="fTelefono" name="telefono" type="tel" inputmode="numeric" placeholder="300 123 4567" autocomplete="tel" maxlength="20" required value="' + esc(vTel) + '" />' +
          '<small class="muted" data-tel-hint="telefono" hidden></small>' +
        "</div>" +
        '</div>' +
        '<input type="hidden" name="modo" value="' + modoEntrega + '">' +
        '<label class="pedido-regalo"><input type="checkbox" data-es-regalo' + (modoEntrega === "regalo" ? " checked" : "") + '> Es un regalo para otra persona</label>' +
        // Regalo: datos de quien recibe
        '<div class="modo-sec regalo-box" data-modo-sec="regalo"' + (modoEntrega === "regalo" ? "" : " hidden") + ">" +
          '<h3 class="form__heading">' + (atemporal ? iconoInicio("promos") + '¿Quién recibe el regalo?' : '¿Quién recibe el regalo?') + '</h3>' +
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
            '<p class="form__hint">Le escribiremos por WhatsApp a quien recibe para confirmar. El pago y las dudas del pedido se hablan contigo.</p>') +
        "</div>" +
        '<div class="field">' +
          '<span class="field__label">Forma de pago</span>' +
          '<div class="pay">' +
            '<label class="pay__option"><input type="radio" name="pago" value="Efectivo"' + (vPago !== "Transferencia" ? " checked" : "") + ' /> Efectivo</label>' +
            '<label class="pay__option"><input type="radio" name="pago" value="Transferencia"' + (vPago === "Transferencia" ? " checked" : "") + ' /> Transferencia</label>' +
          "</div>" +
          (atemporal ? '' : '<div class="cart-note cart-note--transferencia" id="datosTransferencia" hidden></div>') +
        "</div>" +
        (atemporal ? '' : '<div class="field" data-nota-entrega>' +
          '<label class="field__label" for="fNotas">Indicaciones para la entrega (opcional)</label>' +
          '<input class="field__input" id="fNotas" form="pedidoForm" name="notas" type="text" maxlength="200" placeholder="Ej: casa azul, llamar al llegar" value="' + esc(vNotas) + '" />' +
        "</div>") +
        (groups.length === 1 && groups[0].rest.tiempo && !/confirmar/i.test(groups[0].rest.tiempo) ? '<p class="pedido-tiempo">' + iconoInicio("reloj") + '<span>Tiempo estimado <b>' + esc(groups[0].rest.tiempo) + '</b></span></p>' : '') +
        (atemporal ? '<div class="cart-note cart-note--transferencia" id="datosTransferencia" hidden></div>' : '') +
        '<button type="button" class="pedido-seguir" data-paso-ir="3">Continuar</button>' +
        '</div><div class="pedido-paso" data-paso-de="3">' +
        '<div id="resumenTotales">' + resumenTotalesHTML(datosPrevios, atemporal) + "</div>" +
        (pedidoConLicor() ? '<div class="pedido-licor">' + AVISO_LICOR + '<label class="pedido-regalo"><input type="checkbox" name="mayor" value="si"' + (previo?.mayor ? " checked" : "") + '> Confirmo que soy mayor de 18 años</label></div>' : "") +
        quienRespondeHTML(groups) +
        '<p class="pedido-datos">Usamos tus datos para preparar y llevar este pedido. Los ven Servicios Ghost y el negocio al que le pides.</p>' +
        '<div class="pedido-enviar"><p class="pedido-enviar__total" data-total-enviar></p>' +
          '<p class="copy-msg copy-msg--falta" id="faltaInfo" role="status" aria-live="polite" hidden></p>' +
          '<button type="submit" class="btn-whatsapp" id="btnWhatsapp" disabled>Enviar pedido por WhatsApp</button></div>' +
        // Salida de emergencia: solo aparece si el pedido no se pudo enviar.
        '<div class="actions" data-copia-pedido hidden>' +
          '<button type="button" class="btn-copy" data-copy>Copiar el pedido</button>' +
          '<p class="copy-msg" id="copyMsg" role="status" aria-live="polite"></p>' +
        "</div>" +
      "</div></form>";

    enlazarFormulario();
  }

