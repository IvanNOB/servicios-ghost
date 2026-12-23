  // Qué datos imprescindibles faltan para poder enviar (se avisa antes de WhatsApp).
  function faltantesEntrega(datos) {
    var f = [];
    if (!datos.nombre) f.push("tu nombre");
    if (!datos.telefono) f.push("tu teléfono");
    else if (!telCol(datos.telefono)) f.push("un celular colombiano válido (10 dígitos y empieza por 3)");
    if (datos.modo === "regalo") {
      var d = datos.destinatario || {};
      if (!d.nombre) f.push("el nombre de quien recibe");
      if (!d.telefono) f.push("el teléfono de quien recibe");
      else if (!telCol(d.telefono)) f.push("un celular colombiano válido de quien recibe (10 dígitos y empieza por 3)");
    } else if (!datos.recoger && !datos.barrio && !datos.direccion && !datos.ubicacion) {
      f.push("tu barrio o la dirección de entrega");
    }
    if (pedidoConLicor() && !datos.mayor) f.push("confirmar que eres mayor de 18 años");
    return f;
  }

  // Lee el formulario en un objeto (lo usan el envío, el copiado y la nube).
  function leerFormulario(form) {
    var data = new FormData(form);
    function v(k) { return (data.get(k) || "").toString().trim(); }
    var barrio = v("barrio");
    if (barrio === BARRIO_OTRO) barrio = v("barrio_otro");
    var regalo = v("modo") === "regalo";
    var recoger = v("entrega") === "recoger";
    if (regalo || recoger) barrio = "";  // a quien recibe no se le pide barrio: el domicilio se confirma
    var u = regalo || recoger ? null : ubicacionVigente();
    // Respetar el barrio escrito y calcular con el sector solo si hace falta.
    // No guardar la inferencia GPS en los datos recordados del comprador.
    var barrioEntrega = barrio || u?.zona.sector || "";
    var tarifa = tarifaDomicilio(barrioEntrega);
    var mensaje = textoAtemporal(v("r_mensaje"));
    return {
      modo: regalo ? "regalo" : "personal",
      nombre: v("nombre"), telefono: telCol(v("telefono")) || v("telefono"),
      mayor: v("mayor") === "si",
      recoger: recoger, direccion: regalo || recoger ? "" : v("direccion"), barrio: barrio,
      pago: v("pago") || "Efectivo", notas: v("notas"),
      domicilio: recoger ? 0 : tarifa, // número, o null si se confirma por WhatsApp
      ubicacion: u, barrioEntrega: barrioEntrega,
      estimadoGPS: !!u && (!u.zona.sector || groupedCart().length > 1),
      destinatario: regalo ? {
        nombre: v("r_nombre"), telefono: telCol(v("r_telefono")) || v("r_telefono"),
        referencia: recoger ? "" : v("r_referencia"),
        mensaje: mensaje || undefined,
      } : null,
    };
  }

  // Datos para transferir de los negocios del pedido (Nequi, banco, cuenta…).
  function datosTransferencia(grupos) {
    var vistos = {}, out = [];
    (grupos || groupedCart()).forEach(function (g) {
      var r = g.rest || {};
      var t = String(r.transferencia || "").trim();
      if (!t || vistos[r.id]) return;
      vistos[r.id] = true;
      out.push({ nombre: r.nombre, texto: t });
    });
    return out;
  }

  // Muestra los datos de transferencia cuando el cliente elige esa forma de pago.
  function pintarTransferencia() {
    var el = document.getElementById("datosTransferencia");
    if (!el) return;
    var sel = el.closest("form")?.querySelector('input[name="pago"]:checked');
    if (!sel || sel.value !== "Transferencia") { el.hidden = true; el.textContent = ""; return; }
    var entrega = leerFormulario(el.closest("form"));
    if (entrega.ubicacion && (entrega.estimadoGPS || entrega.domicilio == null)) {
      el.textContent = "Confirma la cobertura y el valor del domicilio antes de transferir.";
      return;
    }
    var lista = datosTransferencia();
    el.hidden = false;
    if(hayPorConfirmar()){el.textContent="Hay productos con precio por confirmar. No transfieras hasta que el restaurante confirme el valor completo.";return;}
    el.innerHTML = lista.length
      ? "<strong>Transfiere a:</strong><br>" + lista.map(function (x) {
          var tel = telCol(x.texto);
          var nequi = tel ? '<br><a href="https://pay.nequi.com/co/pagar/' + tel + '" class="btn-nequi" target="_blank" rel="noopener">Pagar en Nequi</a>' : "";
          return "• " + esc(x.nombre) + ": " + esc(x.texto).replace(/\n/g, "<br>") + nequi;
        }).join("<br>")
      : "El negocio te confirma por WhatsApp los datos para transferir.";
  }

  function resumenTotalesHTML(datos, atemporal) {
    var productos = totalPesos(), empaques=totalEmpaques();
    var html = '<h3>Resumen del pedido</h3>' + (hayPorConfirmar()?'<p class="cart-note">Algunos precios están pendientes de confirmar. El total mostrado es parcial.</p>':"") + '<div class="cart-total"><span>Productos</span><span>' + esc(money(productos-empaques)) + "</span></div>" + (empaques?'<div class="cart-total cart-total--sub"><span>Empaques</span><span>'+esc(money(empaques))+"</span></div>":"");
    if (datos?.recoger) return html + '<div class="cart-total"><span>Para recoger</span><span>Sin domicilio</span></div><div class="cart-total cart-total--grande"><span>Total a pagar</span><span>' + esc(money(productos)) + '</span></div>';
    if (atemporal && datos?.domicilio == null) {
      return html + '<div class="cart-total"><span>Domicilio</span><span>Por confirmar</span></div>' +
        '<div class="cart-total cart-total--grande"><span>Subtotal sin domicilio</span><span>' +
        esc(money(productos)) + '</span></div><p class="cart-note">El costo de entrega se confirma por WhatsApp.</p>';
    }
    if (!barriosDomicilio().length && !horariosDomicilio().length) {
      return html + (empaques?'<div class="cart-total cart-total--grande"><span>Subtotal sin domicilio</span><span>'+esc(money(productos))+"</span></div>":"") + '<p class="cart-note">Domicilio: se confirma por WhatsApp.</p>';
    }
    if (datos && datos.domicilio != null) {
      var etiqueta = datos.ubicacion
        ? (datos.estimadoGPS ? "Domicilio estimado" : "Domicilio · " + esc(datos.ubicacion.zona.sector))
        : datos.barrio && (!atemporal || tarifaHorario() == null)
          ? "Domicilio (" + esc(datos.barrio) + ")" : "Domicilio (horario actual)";
      html += '<div class="cart-total cart-total--sub"><span>' + etiqueta + "</span><span>" +
        esc(datos.domicilio > 0 ? money(datos.domicilio) : "Gratis") + "</span></div>" +
        '<div class="cart-total cart-total--grande"><span>' + (datos.estimadoGPS ? "Total estimado" : "Total a pagar") + '</span><span>' +
        esc(money(productos + datos.domicilio) + (hayPorConfirmar() ? " + por confirmar" : "")) + "</span></div>";
      if (groupedCart().length > 1) html += '<p class="cart-note">Pides de varios restaurantes: el domicilio puede variar, te confirmamos por WhatsApp.</p>';
    } else {
      if(empaques)html+='<div class="cart-total cart-total--grande"><span>Subtotal sin domicilio</span><span>'+esc(money(productos))+"</span></div>";
      html += '<p class="cart-note">' + (datos && datos.barrio
        ? "Domicilio a " + esc(datos.barrio) + ": se confirma por WhatsApp."
        : "Domicilio: se confirma por WhatsApp.") + "</p>";
    }
    return html;
  }

