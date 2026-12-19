  // El formulario necesita listeners propios (input/submit); se vuelven a
  // crear limpiamente en cada render de la hoja.
  function enlazarFormulario() {
    var form = $("#pedidoForm");
    var btnWa = $("#btnWhatsapp");
    var fNombre = $("#fNombre");
    var fTelefono = $("#fTelefono");
    var fBarrio = $("#fBarrio");
    var fOtro = $("#fBarrioOtro");
    if (!form || !btnWa || !fNombre || !fTelefono) return;
    var atemporal = form.hasAttribute("data-atemporal");

    function validar(mostrar) {
      var datos = leerFormulario(form);
      var faltan = faltantesEntrega(datos);
      btnWa.disabled = enviandoPedido || faltan.length > 0 || _ubiEstado === "buscando";
      // Pista junto a cada teléfono (solo celulares colombianos).
      form.querySelectorAll("[data-tel-hint]").forEach(function (h) {
        var campo = form.querySelector('[name="' + h.getAttribute("data-tel-hint") + '"]');
        var valor = campo ? String(campo.value || "").replace(/\D/g, "") : "";
        if (!valor) { h.hidden = true; h.textContent = ""; return; }
        var ok = !!telCol(valor);
        h.hidden = false;
        h.style.color = ok ? "" : "#f87171";
        h.textContent = ok ? "✅ Celular colombiano" : "Escribe un celular colombiano de 10 dígitos que empiece por 3.";
      });
      var av = $("#faltaInfo");
      if (av) {
        // No regañamos al abrir el carrito: el aviso sale al escribir o si ya hay datos.
        var ver = mostrar || !!(datos.nombre && datos.telefono);
        av.hidden = !faltan.length || !ver;
        av.textContent = faltan.length ? "Falta " + faltan.join(", ") + " para enviar el pedido." : "";
      }
    }
    function aplicarModo() {
      modoEntrega = form.elements.modo.value === "regalo" ? "regalo" : "personal";
      var regalo = modoEntrega === "regalo";
      var recoger = form.elements.entrega.value === "recoger";
      if ((regalo || recoger) && (ubicacion || _ubiEstado)) {
        borrarUbicacion();
        var box = form.querySelector("#ubiBox");
        if (box) box.outerHTML = ubicacionHTML();
      }
      form.querySelectorAll("[data-modo-sec]").forEach(function (el) {
        el.hidden = el.getAttribute("data-modo-sec") !== modoEntrega || (recoger && !regalo);
      });
      form.querySelector("[data-referencia-regalo]").hidden = recoger;
      var t = form.querySelector("[data-modo-titulo]");
      if (t) {
        if (atemporal) t.hidden = !regalo;
        t.textContent = regalo ? "Tus datos (quien compra)" : recoger ? "Datos para recoger" : "Dirección de entrega";
      }
      var ln = form.querySelector("[data-modo-lbl-nombre]");
      if (ln) ln.textContent = regalo ? "Tu nombre *" : "Nombre *";
      var lt = form.querySelector("[data-modo-lbl-tel]");
      if (lt) lt.textContent = regalo ? "Tu teléfono (WhatsApp) *" : "Teléfono (WhatsApp) *";
      distribuirBolsa();
      // "Para" y "De" del mensaje en vaso/tarjeta: solo cuando es regalo.
      document.querySelectorAll("[data-solo-regalo]").forEach(function (el) {
        el.hidden = !regalo;
      });
    }
    function actualizarTotales() {
      if (fOtro && fBarrio) {
        var esOtro = fBarrio.value === BARRIO_OTRO;
        fOtro.hidden = !esOtro;
        if (esOtro && document.activeElement === fBarrio) fOtro.focus();
      }
      var datos = leerFormulario(form);
      form._tarifaMostrada = datos.domicilio;
      pintarPrecioGPS(form, datos);
      var cont = $("#resumenTotales");
      if (cont) cont.innerHTML = resumenTotalesHTML(datos, atemporal);
      var direccion = form.querySelector(".entrega-direccion");
      if (!direccion) return;
      direccion.hidden = datos.recoger;
      direccion.querySelector("[data-direccion-titulo]").textContent = datos.modo === "regalo" ? "Entrega del regalo" : "Dirección de entrega";
      direccion.querySelector("[data-direccion-resumen]").textContent = datos.modo === "regalo"
        ? datos.destinatario.referencia || "Agregar referencia" : [datos.direccion,datos.barrio].filter(Boolean).join(" · ") || (datos.ubicacion ? "Ubicación compartida" : "Agregar dirección o ubicación");
      form.querySelector("[data-costo-entrega]").textContent = datos.recoger ? "Sin costo" : datos.domicilio == null ? "Por confirmar" : money(datos.domicilio);
    }
    form.addEventListener("input", function (e) {
      var t = e.target;
      // Los teléfonos solo aceptan dígitos (máx. 12 para permitir el 57).
      if (t && (t.name === "telefono" || t.name === "r_telefono")) {
        var limpio = String(t.value || "").replace(/\D/g, "").slice(0, 12);
        if (limpio !== t.value) t.value = limpio;
      }
      if (t.name === "r_mensaje") {
        mensajeAtemporal = textoAtemporal(t.value);
        t.value = mensajeAtemporal;
        t.nextElementSibling.textContent = mensajeAtemporal.length + "/" + ATEMPORAL_TEXTO_MAX;
      }
      validar(true);
      actualizarTotales();
    });
    form.addEventListener("actualizar-tarifa", function () {
      actualizarTotales();
      pintarTransferencia();
      validar(false);
    });
    form.addEventListener("change", function (e) {
      if (e.target && ["modo","entrega"].includes(e.target.name)) {
        aplicarModo();
        validar(true);
        if (datosAbiertos && modoEntrega === "regalo") { var rn = $("#fRNombre"); if (rn && !rn.value) rn.focus(); }
      }
      if (e.target && ["pago","modo","entrega","barrio"].includes(e.target.name)) pintarTransferencia();
      actualizarTotales();
    });
    aplicarModo();
    actualizarTotales();
    validar();
    pintarTransferencia();

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!pasoEntrega || !datosAbiertos || btnWa.disabled || enviandoPedido) return;
      if (!window.GhostMaintenance?.canOrder()) { toast("Tienda no disponible para pedidos reales."); return; }
      var datos=leerFormulario(form), grupos=groupedCart();
      if (datos.ubicacion && form._tarifaMostrada !== datos.domicilio) {
        actualizarTotales();
        pintarTransferencia();
        toast("Cambió la tarifa de domicilio. Revisa el total antes de enviar.");
        return;
      }
      if(faltantesEntrega(datos).length){validar(true);return;}
      if(!grupos.length||grupos.some(g=>!abiertoAhora(g.rest)||g.items.some(x=>x.item.agotado))){toast("Revisa la disponibilidad de los productos.");return;}
      var etiqueta=btnWa.textContent, codigo, destinos, payload, intento;
      enviandoPedido=true;btnWa.disabled=true;btnWa.textContent="Guardando pedido…";form.setAttribute("aria-busy","true");
      // Los pedidos con un único destinatario navegan directamente después de guardar.
      try{
        payload=datosPedidoEnNube(datos, atemporal);
        var bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(payload)));
        var huella=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("");
        intento=leerLS("ghost_intento_pedido_v1",null);
        if(intento&&intento.huella!==huella)throw Error("Existe un envío pendiente de verificar ("+intento.codigo+"). Restablece sus datos o consulta con Servicios Ghost antes de crear otro.");
        codigo=intento?.codigo||codigoPedido();
        escribirLS("ghost_intento_pedido_v1",{huella:huella,codigo:codigo});
        destinos=destinosDelPedido(datos,codigo);
        if(!destinos.length)throw Error("No hay destinatarios para este pedido.");
        await guardarPedidoEnNube(payload,codigo,huella,!!intento);
      }catch(err){
        if(err?.rechazado===true&&!intento){escribirLS("ghost_intento_pedido_v1",null);codigoActual=null;}
        enviandoPedido=false;form.removeAttribute("aria-busy");btnWa.textContent=etiqueta;validar();
        var mensaje = err?.rechazado === true ? (err.message || "Revisa los datos del pedido.") :
          "No pudimos confirmar el registro. Tu carrito sigue guardado. Pulsa Enviar otra vez sin cambiar los datos; se usará el mismo código.";
        toast(mensaje + (codigo ? " Código: " + codigo + "." : ""), 9000);
        return;
      }
      completarEnvioRegistrado(destinos,{
        recordar:function(){recordarPedido(datos,codigo,atemporal);},
        confirmar:function(){mostrarConfirmacion(destinos,codigo,datos);},
        recuperar:function(){recuperarConfirmacionWhatsApp(destinos,codigo);},
        limpiar:function(){vaciarCarrito(atemporal);},
        liberarIntento:function(){codigoActual=null;escribirLS("ghost_intento_pedido_v1",null);},
        desbloquear:function(){enviandoPedido=false;},
        navegar:function(url){window.location.assign(url);},
        repintar:function(){refreshCart();renderRepetir();}
      });

    });
  }

