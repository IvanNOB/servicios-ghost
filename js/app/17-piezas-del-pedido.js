  // Casillas de "Mensaje en vaso o tarjeta": una por unidad, con el máximo de
  // letras que puso el negocio para ese producto. "Para" y "De" solo se piden
  // cuando el pedido es un regalo; en consumo personal queda solo la nota.
  function tarjetasHTML(key, qty, max, lista, regalo) {
    var html = '<div class="cart-tarj"' + (lista ? "" : " hidden") + ">" +
      '<span class="cart-tarj__tit">💌 Mensaje en vaso o tarjeta <button type="button" class="btn-link cart-tarj__quitar" data-tarj-quitar="' + esc(key) + '">Quitar</button></span>' +
      (qty > 1 ? '<small class="muted">Puedes poner un mensaje distinto en cada uno. Deja vacío el que no lleve.</small>' : "");
    for (var i = 0; i < qty; i++) {
      var t = (lista && lista[i]) || {}, msg = String(t.msg || "").slice(0, max);
      var attrs = ' data-tarj="' + esc(key) + '" data-tarj-i="' + i + '"';
      html += '<div class="cart-tarj__u">' +
        (qty > 1 ? '<span class="cart-tarj__num">#' + (i + 1) + " de " + qty + "</span>" : "") +
        '<div class="cart-tarj__fila" data-solo-regalo' + (regalo ? "" : " hidden") + ">" +
          '<input class="field__input"' + attrs + ' data-campo-t="para" maxlength="40" value="' + esc(t.para || "") + '" placeholder="Para (ej. Mamá)" />' +
          '<input class="field__input"' + attrs + ' data-campo-t="de" maxlength="40" value="' + esc(t.de || "") + '" placeholder="De (ej. Juan)" />' +
        "</div>" +
        '<textarea class="field__textarea"' + attrs + ' data-campo-t="msg" maxlength="' + max + '" rows="' + (max > 80 ? 3 : 2) + '" placeholder="Escribe el mensaje ❤ (máx. ' + max + ' letras)">' + esc(msg) + "</textarea>" +
        '<small class="muted cart-tarj__n" data-max="' + max + '">' + msg.length + "/" + max + "</small>" +
      "</div>";
    }
    return html + "</div>";
  }

  // Antes de enviar: quién contesta, a quién se le paga y a quién se le reclama.
  function quienRespondeHTML(groups) {
    var directos = groups.filter(function (g) { return window.Store?.normalizarWhatsapp?.(g.rest.whatsapp); })
      .map(function (g) { return g.rest.nombre; });
    var ghost = directos.length < groups.length;
    var responde = directos.concat(ghost ? [NOMBRE_NEGOCIO] : []).join(" y ");
    return '<details class="quien-responde"><summary>¿Quién me responde y cómo pago?</summary><ul>' +
      "<li><b>Te responde:</b> " + esc(responde) + ", por WhatsApp.</li>" +
      "<li><b>Pago:</b> confirma primero el total y a quién le pagas. No transfieras antes de que te respondan.</li>" +
      "<li><b>Reclamos:</b> escríbele a " + esc(NOMBRE_NEGOCIO) + " con el código de tu pedido.</li></ul></details>" +
      '<p class="form__hint">Al enviar aceptas la <a href="privacidad.html" target="_blank" rel="noopener">política de datos</a> y los <a href="terminos.html" target="_blank" rel="noopener">términos</a>.</p>';
  }

  // Lo que el cliente ya escribió (aunque no haya enviado) para no borrarlo
  // cuando el carrito se repinta al cambiar cantidades o de tipo de pedido.
  function leerDestinatario(form) {
    function q(n) {
      var el = form && form.querySelector('[name="' + n + '"]');
      return el ? String(el.value || "").trim() : "";
    }
    return { nombre: q("r_nombre"), telefono: q("r_telefono"), referencia: q("r_referencia") };
  }

  var pasoEntrega = false, datosAbiertos = false;
  // Se conserva al cambiar de tipo de pedido o mientras el carrito pasa por un estado mixto.
  var mensajeAtemporal = null;

  function selectorAtemporalHTML() {
    var iconoRuta = '<svg class="sg-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 8v4m0 0-5.5 5.5M12 12l5.5 5.5"/></svg>';
    return '<div data-selector-entrega class="atemporal-tipo">' +
      '<input type="hidden" name="modo" value="' + modoEntrega + '">' +
      '<p>¿Para quién es este pedido?</p>' +
      [
        ["personal", "cuenta", "Consumo personal", "Para ti, en tu casa, oficina u otro lugar."],
        ["regalo", "promos", "Regalo", "Para sorprender a alguien especial."],
      ].map(function (opcion) {
        return '<button type="button" class="atemporal-tipo__opcion" data-tipo-atemporal="' + opcion[0] +
          '" data-paso-datos aria-pressed="' + (modoEntrega === opcion[0]) + '">' + iconoInicio(opcion[1]) +
          '<span><strong>' + opcion[2] + '</strong><small>' + opcion[3] + '</small></span>' +
          '<span class="atemporal-tipo__flecha" aria-hidden="true">›</span></button>';
      }).join("") +
      '<p class="atemporal-tipo__ayuda">' + iconoRuta + 'Puedes volver para cambiar el tipo de pedido.</p></div>';
  }

  function mensajeAtemporalHTML(grupo) {
    // Recupera un mensaje antiguo solo si hay un texto inequívoco para el regalo.
    var anteriores = new Set(grupo.items.flatMap(function (x) {
      return tarjetasDe(cartKey(grupo.rest.id, x.item.id)).map(function (t) { return textoAtemporal(t.msg); });
    }));
    var msg = mensajeAtemporal ?? (anteriores.size === 1 ? anteriores.values().next().value : "");
    return '<div class="field">' +
      '<label class="field__label" for="fMensajeAtemporal">Mensaje en vaso o tarjeta (máx. ' + ATEMPORAL_TEXTO_MAX + ' caracteres)</label>' +
      '<textarea class="field__textarea" id="fMensajeAtemporal" name="r_mensaje" maxlength="' + ATEMPORAL_TEXTO_MAX +
      '" aria-describedby="fMensajeAtemporalContador" rows="2" placeholder="Ej: ¡Que tengas un gran día! ♡">' + esc(msg) + '</textarea>' +
      '<small id="fMensajeAtemporalContador" class="atemporal-contador" data-contador-atemporal>' + msg.length + '/' + ATEMPORAL_TEXTO_MAX + '</small></div>';
  }

  function resumenPersonalizacion(key, atemporal) {
    if (atemporal) return notaDe(key, true);
    var nota = notaDe(key);
    var mensajes = (tarjetasCart[key] || []).filter(tieneTexto);
    return [nota && "Nota: " + nota, mensajes.length && ("Mensaje: " + (mensajes[0].msg || "Tarjeta personalizada") + (mensajes.length > 1 ? " (+" + (mensajes.length - 1) + ")" : ""))].filter(Boolean).join(" · ");
  }

  function distribuirBolsa() {
    var bolsa = elSheetBody.querySelector("[data-bolsa]");
    if (!bolsa) return;
    var form = elSheetBody.querySelector("#pedidoForm");
    var atemporal = form.hasAttribute("data-atemporal");
    $("#sheetTitle").textContent = pasoEntrega ? (datosAbiertos ? "Datos y pago" : atemporal ? "Tipo de pedido" : "Selecciona tu pedido") : "Tu pedido";
    if (atemporal) {
      form.querySelectorAll("[data-tipo-atemporal]").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.tipoAtemporal === modoEntrega));
      });
    }
    form.querySelector("[data-selector-entrega]").hidden = datosAbiertos;
    form.querySelector("[data-datos-entrega]").hidden = !datosAbiertos;
    bolsa.hidden = pasoEntrega;
    form.hidden = !pasoEntrega;
    var nota = elSheetBody.querySelector("[data-nota-entrega]");
    if (nota) (pasoEntrega ? form.querySelector(".actions") : bolsa.querySelector("#resumenTotales") || bolsa.querySelector("[data-vaciar-pedido]")).before(nota);
    var totales = document.getElementById("resumenTotales");
    if (totales) {
      totales.hidden = atemporal && !pasoEntrega;
      if (pasoEntrega) form.querySelector(atemporal ? "#datosTransferencia" : ".actions").before(totales);
      else bolsa.insertBefore(totales, bolsa.querySelector("[data-vaciar-pedido]"));
    }
    bolsa.querySelectorAll("[data-editor-origen]").forEach(function (origen) {
      var editor = origen._editor || (origen._editor = origen.querySelector("details"));
      if (!editor) return;
      var destino = !atemporal && pasoEntrega && modoEntrega === "regalo" && editor.querySelector(".cart-tarj")
        ? form.querySelector("[data-editor-regalo]") : origen;
      if (editor.parentNode !== destino) { editor.open = false; destino.appendChild(editor); }
      editor.querySelector("[data-editor-producto]").hidden = destino === origen;
    });
  }

  function empaquesCheckoutHTML(groups) {
    var html="";
    groups.forEach(function(g){
      var filas="";
      g.items.forEach(function(x){
        var ops=empaquesCheckout(g.rest,x.item);if(!ops.length)return;
        var key=cartKey(g.rest.id,x.item.id), pack=x.empaque;
        filas+='<details class="checkout-pack-line"><summary><span><b>'+esc(x.item.n)+'</b><small>'+x.qty+' '+(x.qty===1?"unidad":"unidades")+' · <span data-checkout-pack-resumen="'+esc(key)+'">'+esc(pack?pack.n.replace(/^Empaque: /,"")+" · "+money(pack.precio*x.qty):"Sin empaque adicional")+'</span></small></span><span class="checkout-pack-chevron">⌄</span></summary><div class="checkout-pack-options"><label><input type="radio" name="checkout-pack-'+esc(key)+'" data-checkout-pack="'+esc(key)+'" value=""'+(!pack?" checked":"")+'><span class="checkout-pack-icon">⊘</span><span><b>Sin empaque adicional</b><small>Sin costo</small></span></label>'+
          ops.map(function(p){return '<label><input type="radio" name="checkout-pack-'+esc(key)+'" data-checkout-pack="'+esc(key)+'" value="'+esc(p.id)+'"'+(pack&&pack.id===p.id?" checked":"")+'>'+(p.foto?'<img src="'+esc(p.foto)+'" alt="" loading="lazy">':'<span class="checkout-pack-icon">▣</span>')+'<span><b>'+esc(p.n.replace(/^Empaque: /,""))+'</b><small>'+esc(p.precio?"+ "+money(p.precio)+" c/u":"Sin costo")+'</small></span></label>';}).join("")+'</div></details>';
      });
      if(filas)html+='<div class="checkout-pack-group"><h4>'+esc(g.rest.nombre)+'</h4>'+filas+'<p>'+esc(g.rest.promo?.empaques?.mensaje||"El empaque se cobra por separado según la presentación seleccionada.")+'</p></div>';
    });
    return html?'<section class="checkout-packs"><h3>▣ Elige tus empaques</h3><p>Opcional. Selecciona la presentación de cada producto. La opción elegida se aplica a todas las unidades de esa línea.</p>'+html+'</section>':"";
  }
  document.addEventListener("change",function(e){
    var t=e.target;if(!t.matches?.("[data-checkout-pack]"))return;
    var key=t.dataset.checkoutPack, p=parseKey(key),r=findRest(p.restId),it=findItem(p.restId,p.itemId);
    if(!cart[key]||!r||!it)return;
    var pack=empaquesCheckout(r,it).find(function(x){return x.id===t.value;});
    if(pack)empaquesCart[key]=pack.id;else delete empaquesCart[key];
    saveCart();
    var resumen=t.closest(".checkout-pack-line").querySelector("[data-checkout-pack-resumen]");
    if(resumen)resumen.textContent=pack?pack.n.replace(/^Empaque: /,"")+" · "+money(pack.precio*cart[key]):"Sin empaque adicional";
    var form=document.getElementById("pedidoForm"), totales=document.getElementById("resumenTotales");
    if(form&&totales)totales.innerHTML=resumenTotalesHTML(leerFormulario(form));
    document.querySelectorAll("[data-pack-line-total]").forEach(function(el){if(el.dataset.packLineTotal===key)el.textContent=it.p>0?money((it.p+(pack?.precio||0))*cart[key]):"—";});
    refreshCart(true);
  });
