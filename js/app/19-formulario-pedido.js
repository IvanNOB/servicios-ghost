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
      // El botón nunca queda apagado por datos que faltan: si falta algo, dice
      // "Completar mis datos" y lleva al primer campo vacío (ver guiarAFaltante).
      btnWa.disabled = enviandoPedido || _ubiEstado === "buscando";
      btnWa.toggleAttribute("data-falta", faltan.length > 0);
      if (!enviandoPedido) btnWa.textContent = faltan.length ? "Completar mis datos" : "Enviar pedido por WhatsApp";
      marcarFaltantes(datos);
      // Pista junto a cada teléfono (solo celulares colombianos).
      form.querySelectorAll("[data-tel-hint]").forEach(function (h) {
        var campo = form.querySelector('[name="' + h.getAttribute("data-tel-hint") + '"]');
        var valor = campo ? String(campo.value || "").replace(/\D/g, "") : "";
        if (!valor) { h.hidden = true; h.textContent = ""; return; }
        var ok = !!telCol(valor);
        h.hidden = false;
        h.style.color = ok ? "" : "#f87171";
        h.textContent = ok ? "Celular colombiano" : "Escribe un celular colombiano de 10 dígitos que empiece por 3.";
      });
      var av = $("#faltaInfo");
      if (av) {
        // Siempre dice qué falta: un botón apagado sin explicación hace que la gente se vaya.
        av.hidden = !faltan.length;
        av.textContent = faltan.length ? "Para enviar falta " + listaFaltantes(faltan) + "." : "";
        av.classList.toggle("copy-msg--falta", !!mostrar);
      }
    }
    // Campos vacíos en el orden en que se ven en la pantalla.
    function camposFaltantes(datos) {
      var c = [];
      function si(cond, sel) { var el = cond && form.querySelector(sel); if (el && c.indexOf(el) < 0) c.push(el); }
      var sinLugar = datos.modo !== "regalo" && !datos.recoger && !datos.barrio && !datos.direccion && !datos.ubicacion;
      si(sinLugar && !atemporal, "#fBarrio");
      si(sinLugar && (atemporal || !form.querySelector("#fBarrio")), "#fDireccion");
      si(!datos.nombre, "#fNombre");
      si(!telCol(datos.telefono), "#fTelefono");
      if (datos.modo === "regalo") {
        var d = datos.destinatario || {};
        si(!d.nombre, "#fRNombre");
        si(!telCol(d.telefono), "#fRTelefono");
      }
      si(pedidoConLicor() && !datos.mayor, 'input[name="mayor"]');
      return c;
    }
    // Resalta lo que falta, pero solo después de que la persona tocó el botón.
    function marcarFaltantes(datos) {
      form.querySelectorAll(".field--falta").forEach(function (el) { el.classList.remove("field--falta"); });
      if (!form._guiado) return;
      camposFaltantes(datos).forEach(function (el) {
        (el.closest(".field, .pedido-regalo") || el).classList.add("field--falta");
      });
    }
    // Lleva a la persona al primer dato que falta y deja el teclado listo.
    function guiarAFaltante() {
      form._guiado = true;
      validar(true);
      var primero = camposFaltantes(leerFormulario(form))[0];
      if (!primero) return;
      var paso = primero.closest("[data-paso-de]");
      if (paso && typeof irAPasoPedido === "function") irAPasoPedido(paso.dataset.pasoDe);
      var plegado = primero.closest("details");
      if (plegado) plegado.open = true;
      primero.scrollIntoView({ block: "center", behavior: "smooth" });
      try { primero.focus({ preventScroll: true }); } catch (e) { primero.focus(); }
    }
    // "tu nombre, tu WhatsApp y tu barrio": más fácil de leer que solo comas.
    function listaFaltantes(f) {
      return f.length < 2 ? f.join("") : f.slice(0, -1).join(", ") + " y " + f[f.length - 1];
    }
    // Lo escrito se guarda en el celular: si la persona sale y vuelve, sigue ahí.
    function guardarBorrador() {
      var d = leerFormulario(form), previo = leerLS(LS_CLIENTE, {});
      var otro = d.recoger || d.modo === "regalo";
      escribirLS(LS_CLIENTE, Object.assign({}, previo, {
        nombre: d.nombre, telefono: d.telefono, pago: d.pago,
        direccion: otro ? previo.direccion || "" : d.direccion,
        barrio: otro ? previo.barrio || "" : d.barrio,
      }));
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
      if (t) t.textContent = regalo ? "Tus datos (quien compra)" : recoger ? "¿Quién lo recoge?" : "¿Dónde te lo llevamos?";
      var ln = form.querySelector("[data-modo-lbl-nombre]");
      if (ln) ln.textContent = regalo ? "Tu nombre *" : "Nombre *";
      var lt = form.querySelector("[data-modo-lbl-tel]");
      if (lt) lt.textContent = regalo ? "Tu WhatsApp *" : "WhatsApp *";
      ubicarMensajesRegalo();
      // "Para" y "De" del mensaje en vaso/tarjeta: solo cuando es regalo.
      document.querySelectorAll("[data-solo-regalo]").forEach(function (el) {
        el.hidden = !regalo;
      });
    }
    function ofrecerCopia() { form.querySelector("[data-copia-pedido]").hidden = false; }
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
      // El total va una sola vez, junto al botón de enviar. Arriba queda el detalle.
      var filas = Array.from(cont?.querySelectorAll(".cart-total") || []), total = filas.pop();
      form.querySelector("[data-total-enviar]").innerHTML = total ? total.innerHTML : "";
      if (total) total.hidden = true;
      var titulo = cont?.querySelector("h3");
      if (titulo) titulo.hidden = !filas.length;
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
      guardarBorrador();
    });
    form.addEventListener("actualizar-tarifa", function () {
      actualizarTotales();
      pintarTransferencia();
      validar(false);
    });
    form.addEventListener("change", function (e) {
      if (e.target && e.target.matches("[data-es-regalo]")) form.elements.modo.value = e.target.checked ? "regalo" : "personal";
      if (e.target && (e.target.name === "entrega" || e.target.matches("[data-es-regalo]"))) {
        aplicarModo();
        validar(true);
        if (e.target.name !== "entrega" && modoEntrega === "regalo") { var rn = $("#fRNombre"); if (rn && !rn.value) rn.focus(); }
      }
      if (e.target && (["pago","entrega","barrio"].includes(e.target.name) || e.target.matches("[data-es-regalo]"))) pintarTransferencia();
      actualizarTotales();
      validar(true);
      guardarBorrador();
    });
    aplicarModo();
    actualizarTotales();
    validar();
    pintarTransferencia();

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (btnWa.disabled || enviandoPedido) return;
      if (faltantesEntrega(leerFormulario(form)).length) { guiarAFaltante(); return; }
      if (!window.GhostMaintenance?.canOrder()) { ofrecerCopia(); toast("Tienda no disponible para pedidos reales."); return; }
      var datos=leerFormulario(form), grupos=groupedCart();
      if (datos.ubicacion && form._tarifaMostrada !== datos.domicilio) {
        actualizarTotales();
        pintarTransferencia();
        toast("Cambió la tarifa de domicilio. Revisa el total antes de enviar.");
        return;
      }
      if(faltantesEntrega(datos).length){guiarAFaltante();return;}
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
        ofrecerCopia();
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

