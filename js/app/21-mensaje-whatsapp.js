  // ¿Algún producto de estos grupos lleva mensaje en vaso o tarjeta?
  function hayTarjetas(groups) {
    return (groups || []).some(function (g) {
      return g.items.some(function (x) { return tarjetasDe(cartKey(g.rest.id, x.item.id)).length > 0; });
    });
  }

  // Emoji del negocio para el encabezado del mensaje.
  function emojiComercio(txt) {
    var t = String(txt || "").toLowerCase();
    if (/caf|coffee|bebida|frapp|smoothie|jugo|granizado/.test(t)) return "☕";
    if (/chino|arroz|wok/.test(t)) return "🥡";
    if (/wings|alitas|chicken|pollo/.test(t)) return "🍗";
    if (/hamburg|burger|pizza|panini|comida|restaurante|asadero/.test(t)) return "🍔";
    if (/postre|torta|helado|reposter|dulce/.test(t)) return "🍰";
    return "👻";
  }

  // Mensaje para WhatsApp con el formato acordado:
  // entrega, tipo, productos, resumen de pago y ubicación.
  function construirMensaje(datos, codigo, soloGrupos) {
    var todos = groupedCart();
    var groups = soloGrupos || todos;
    var atemporal = esPedidoAtemporal(groups);
    var parcial = soloGrupos && soloGrupos.length < todos.length;
    var regalo = datos.modo === "regalo" && datos.destinatario ? true : false;
    var d = regalo ? datos.destinatario : null;
    var porConfirmar = groups.some(function (g) {
      return g.items.some(function (x) { return !(x.item.p > 0); });
    });
    var productos = parcial ? groups.reduce(function (n, g) { return n + g.subtotal; }, 0) : totalPesos();
    var nombres = [];
    groups.forEach(function (g) { if (nombres.indexOf(g.rest.nombre) === -1) nombres.push(g.rest.nombre); });
    var linea = "━━━━━━━━━━━━━━━━━━━";
    var nombre = regalo ? d.nombre : datos.nombre;
    var telefono = regalo ? d.telefono : datos.telefono;
    // En un regalo, el local también debe saber quién lo encarga (y a quién cobrar).
    var quienPide = regalo ? [datos.nombre, datos.telefono].filter(Boolean).join(" · ") : "";
    var lugar = regalo
      ? (d.referencia || "")
      : [datos.direccion, datos.barrio].filter(Boolean).join(" · ");
    if (!atemporal && !lugar && !regalo && datos.ubicacion) lugar = enlaceMapa(datos.ubicacion);

    var lines = [];
    if (atemporal) {
      lines.push("☕ *" + nombres[0] + "*", "Código: " + codigo,
        "Tipo: " + (regalo ? "Regalo" : "Consumo personal"), "", "*Productos*");
    } else {
      lines.push(emojiComercio(nombres.join(" ")) + " *" + nombres.join(" · ").toUpperCase() + "*");
      lines.push(linea);
      lines.push("Código: "+codigo);
      lines.push("");
    }

    groups.forEach(function (g) {
      if (groups.length > 1) lines.push("*" + g.rest.nombre.toUpperCase() + "*");
      g.items.forEach(function (x) {
        var item = x.item, qty = x.qty;
        lines.push(atemporal ? "• " + qty + " × " + item.n : "*" + String(nombrePlato(g.rest.id, item) || "").toUpperCase() + "* ×" + qty);
        if(x.empaque)lines.push("Empaque: "+x.empaque.n.replace(/^Empaque: /,"")+" ×"+qty+" · "+money(x.empaque.precio*qty));
        var key = cartKey(g.rest.id, item.id);
        var notaLinea = notaDe(key, atemporal);
        if (notaLinea) lines.push((atemporal ? "_Indicación: " : "_Nota: ") + notaLinea + "_");
        (atemporal ? [] : tarjetasDe(key)).forEach(function (t) {
          if (regalo) {
            var quien = [];
            if (t.para) quien.push("Para: " + t.para);
            if (t.de) quien.push("De: " + t.de);
            if (quien.length) lines.push("_" + quien.join(" · ") + "_");
          }
          if (t.msg) lines.push("“" + t.msg + "”");
        });
      });
      if (groups.length > 1) lines.push("*Subtotal " + g.rest.nombre + ": " + money(g.subtotal) + "*");
    });

    if (atemporal) {
      if (regalo && d?.mensaje) lines.push("", "💌 *Mensaje en vaso o tarjeta*", "“" + d.mensaje + "”");
      lines.push("", datos.recoger ? "*Recogida en el local*" : regalo ? "*Entrega del regalo*" : "*Entrega*");
      lines.push((regalo ? "Quien recibe: " : "Nombre: ") + (nombre || "—"));
      lines.push("Teléfono: " + (telefono || ""));
      if (regalo && quienPide) lines.push("Quien pide: " + quienPide);
      if (!datos.recoger && (lugar || !datos.ubicacion)) lines.push("Dirección o referencia: " + (lugar || (regalo ? "Por confirmar con quien recibe" : "Por confirmar")));
      if (!datos.recoger && datos.ubicacion) lines.push("Mapa: " + enlaceMapa(datos.ubicacion));
      lines.push("", "*Pago*");
    }
    else lines.push(linea, "💰 *RESUMEN DE PAGO:*");
    var dom = parcial && !datos.recoger ? null : datos.domicilio;
    var totalPendiente = atemporal && (porConfirmar || (!datos.recoger && dom == null));
    var importeEmpaques=groups.reduce(function(total,g){return total+g.items.reduce(function(n,x){return n+(x.empaque?.precio||0)*x.qty;},0);},0);
    if (atemporal || dom != null || importeEmpaques) {
      lines.push((atemporal ? "Productos: " : "Total Productos: ") + money(productos-importeEmpaques) +
        (porConfirmar ? " (+ precios por confirmar)" : ""));
      if(importeEmpaques)lines.push("Empaques: "+money(importeEmpaques));
      if (!datos.recoger && (atemporal || dom != null)) {
        lines.push((datos.estimadoGPS && dom != null ? "Domicilio estimado: " : "Domicilio: ") + (dom == null ? "Por confirmar" : dom > 0 ? money(dom) : "Gratis"));
      }
    }
    var totalPagar = productos + (dom != null ? dom : 0);
    if (atemporal) {
      lines.push((totalPendiente ? "*Subtotal conocido:* " : datos.estimadoGPS ? "*Total estimado:* " : "*Total a pagar:* ") + money(totalPagar));
    } else {
      lines.push((porConfirmar?"SUBTOTAL CONOCIDO (faltan precios por confirmar): ":datos.estimadoGPS?"TOTAL ESTIMADO: ":"TOTAL A PAGAR: ") + money(totalPagar) +
        (datos.recoger ? "" : parcial ? " (domicilio por coordinar)" : dom == null ? " (más domicilio)" : ""));
    }
    if (datos.estimadoGPS || (datos.ubicacion && dom == null)) lines.push("Confirmar cobertura y domicilio antes de pagar.");
    lines.push((atemporal ? "Método de pago: " : "Método de Pago: ") + (datos.pago || "Efectivo"));
    if (datos.pago === "Transferencia" && totalPendiente) lines.push("Confirma el valor final con el local antes de transferir.");
    else if (datos.pago === "Transferencia" && porConfirmar) lines.push("No transferir hasta confirmar todos los precios.");
    if (datos.pago === "Transferencia" && !porConfirmar && !totalPendiente && !datos.estimadoGPS && !(datos.ubicacion && dom == null)) {
      var transf = datosTransferencia(groups);
      if (transf.length) {
        lines.push("🏦 *DATOS PARA TRANSFERENCIA:*");
        transf.forEach(function (t) {
          var tel = telCol(t.texto);
          var nequi = tel ? "\n*Pagar con Nequi:* https://pay.nequi.com/co/pagar/" + tel : "";
          lines.push(t.nombre + ": " + t.texto + nequi);
        });
      }
    }
    if (atemporal) return lines.join("\n");
    lines.push("");
    lines.push((regalo ? "🎁 " : "🙋 ") + "*TIPO DE PEDIDO:* " + (regalo ? "REGALO" : "CONSUMO PERSONAL"));
    lines.push(datos.recoger ? "📍 *PARA RECOGER EN EL ESTABLECIMIENTO*" : "📍 *ENTREGAR A:*");
    lines.push("Nombre: " + (nombre || "—"), "Teléfono: " + (telefono || ""));
    if (regalo && quienPide) lines.push("🙋 *QUIEN PIDE:* " + quienPide);
    if (!datos.recoger) lines.push("📌 *UBICACIÓN:* " + (lugar || (regalo ? "Por confirmar con quien recibe" : "Por confirmar")));
    if (datos.notas) lines.push("📝 *OBSERVACIONES:* " + datos.notas);
    return lines.join("\n");
  }

  // ¿A qué WhatsApp va cada parte del pedido? Al del restaurante si lo puso;
  // si no, al de Servicios Ghost (todo lo que no tenga número, en un solo mensaje).
  function destinosDelPedido(datos, codigo) {
    var porNumero = {}, orden = [];
    groupedCart().forEach(function (g) {
      // Atemporal nunca debe heredar un número de otro comercio ni el de Ghost.
      var num = g.rest.id === "atemporal" ? "573232277727" :
        ((window.Store && Store.normalizarWhatsapp ? Store.normalizarWhatsapp(g.rest.whatsapp) : "") || WHATSAPP);
      if (!porNumero[num]) { porNumero[num] = { numero: num, grupos: [], esGhost: num === WHATSAPP }; orden.push(num); }
      porNumero[num].grupos.push(g);
    });
    // Si hay varios comercios, cada uno conserva su propio mensaje y Atemporal va primero.
    if (orden.includes("573232277727")) {
      orden = ["573232277727"].concat(orden.filter(function (num) { return num !== "573232277727"; }));
    }
    return orden.map(function (num) {
      var d = porNumero[num];
      d.nombre = d.esGhost ? NOMBRE_NEGOCIO : d.grupos.map(function (g) { return g.rest.nombre; }).join(", ");
      d.url = "https://wa.me/" + num + "?text=" + encodeURIComponent(construirMensaje(datos, codigo, d.grupos));
      return d;
    });
  }

  async function copiarPedido() {
    var form = $("#pedidoForm");
    var copyMsg = $("#copyMsg");
    if (!form) return;
    var datos = leerFormulario(form);
    var texto = construirMensaje(datos, codigoPedido());
    var faltan = faltantesEntrega(datos);
    try {
      await navigator.clipboard.writeText(texto);
      if (copyMsg) {
        copyMsg.textContent = faltan.length
          ? "Copiado 📋 Ojo: todavía falta " + faltan.join(", ") + "."
          : "¡Pedido copiado! 📋";
        copyMsg.classList.toggle("copy-msg--error", faltan.length > 0);
      }
    } catch (err) {
      if (copyMsg) {
        copyMsg.textContent = "No se pudo copiar. Selecciona el texto y cópialo manualmente.";
        copyMsg.classList.add("copy-msg--error");
      }
    }
  }

  /* ==================================================================
     DELEGACIÓN DE EVENTOS
     Un único manejador de clic en todo el documento. Mira qué se tocó
     (vía closest + data-*) y actúa. Esto es lo que hace la página
     robusta en móvil: los botones nunca quedan "muertos" tras repintar.
     ================================================================== */

