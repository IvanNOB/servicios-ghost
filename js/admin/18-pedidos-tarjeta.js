  /* ---- La tarjeta de un pedido: todo lo necesario para atenderlo, sin abrirlo ---- */
  var EN_PROCESO = ["preparando", "listo", "en-camino"];
  // Lo normal que sigue. Ghost pasa directo a "En camino"; el negocio avisa cuando está listo.
  function siguientePaso(p) {
    if (p.estado === "recibido") return ["preparando", "Aceptar"];
    if (p.estado === "preparando") return esAliado() ? ["listo", "Ya está listo"] : ["en-camino", "Va en camino"];
    if (p.estado === "listo") return ["en-camino", "Va en camino"];
    return null;
  }
  function botonEstado(p, estado, texto, clase) {
    return '<button type="button" class="' + clase + '" data-avanzar="' + esc(p.id) + '" data-estado="' + estado + '">' + texto + "</button>";
  }
  function enlaceTarjeta(href, icono, texto) {
    return '<a class="ped-enlace" href="' + esc(href) + '"' + (/^tel:/.test(href) ? "" : ' target="_blank" rel="noopener"') + ">" +
      gaIcon(icono) + esc(texto) + "</a>";
  }
  function urlMapa(u) { return "https://maps.google.com/?q=" + u.lat + "," + u.lng; }

  // Renglón "rótulo | dato": todas las tarjetas leen igual, en el mismo orden.
  function datoTarjeta(rotulo, valor) {
    return valor ? '<div class="ped-fila"><span>' + rotulo + "</span><span>" + valor + "</span></div>" : "";
  }
  function tarjetaPedidoHTML(p, abierto) {
    var c = p.cliente || {}, regalo = c.modo === "regalo" && c.destinatario;
    var items = (p.items || []).filter(function (it) { return !pedRest || restDeItem(it) === pedRest; });
    var locales = Array.from(new Set(items.map(function (it) { return it.restaurante || restDeItem(it); })));
    var lugar = (regalo ? ["Para " + (c.destinatario.nombre || "quien recibe"), c.destinatario.referencia] : [c.barrio, c.direccion]).filter(Boolean).join(" · ");
    var total = money((Number(p.total) || 0) + (Number(c.domicilio) || 0)) + (c.domicilio == null ? " + dom." : "");
    var terminado = p.estado === "entregado" || p.estado === "cancelado", paso = siguientePaso(p);
    var enlaces = (c.telefono ? enlaceTarjeta("https://wa.me/" + telWa(c.telefono), "chat", "WhatsApp") +
        enlaceTarjeta("tel:+" + telWa(c.telefono), "phone", "Llamar") : "");
    var negocio = !esAliado() && pedidoSinRespuesta(p) && restPorId(restDeItem(items[0] || {}));
    var waNegocio = negocio && window.Store.normalizarWhatsapp(negocio.whatsapp);
    function enLinea(href, texto) { return ' <a class="ped-enlinea" target="_blank" rel="noopener" href="' + esc(href) + '">' + texto + "</a>"; }
    var mapa = ubicacionValida(c.ubicacion) && !regalo ? enLinea(urlMapa(c.ubicacion), "Ver mapa") : "";
    var avisar = waNegocio ? enLinea("https://wa.me/" + waNegocio + "?text=" + encodeURIComponent("Hola, ¿vieron el pedido " + p.codigo + "?"), "Escribirle") : "";
    var hace = haceCuanto(p.creado_en) || fechaCorta(p.creado_en);
    return '<article class="ped-tarjeta estado-' + esc(p.estado) + (pedSel[p.id] ? " pedido--sel" : "") + '" data-ped="' + esc(p.id) + '">' +
        (pedEligiendo ? '<label class="ped-check"><input type="checkbox" data-ped-sel="' + esc(p.id) + '"' + (pedSel[p.id] ? " checked" : "") + " /> Seleccionar</label>" : "") +
        '<header><strong>' + esc(c.nombre || "Sin nombre") + (regalo ? ' <span class="ped-tag ped-tag--regalo">Regalo</span>' : "") + "</strong><b>" + esc(total) + "</b></header>" +
        '<p class="ped-tarjeta__estado"><span class="estado-badge estado-badge--' + esc(p.estado) + '">' + esc(ESTADO_LABEL[p.estado] || p.estado) + "</span>" +
          (pedidoSinRespuesta(p) ? '<b class="op-alerta">' + esc(hace) + " sin responder</b>" : "<span>" + esc(hace) + "</span>") +
          "<span>" + esc(p.codigo || p.id.slice(0, 6)) + "</span></p>" +
        '<div class="ped-tarjeta__datos">' +
          datoTarjeta("Pedido", '<span class="ped-tarjeta__items">' + items.map(function (it) {
            return "<span>" + (Number(it.cantidad) || 1) + " × " + esc(it.plato) + (it.nota ? " <em>(" + esc(it.nota) + ")</em>" : "") + "</span>";
          }).join("") + "</span>") +
          (esAliado() ? "" : datoTarjeta("Negocio", esc(locales.join(", ")) + avisar)) +
          datoTarjeta("Entrega", (esc(lugar) || "Sin dirección: confirmar por WhatsApp") + mapa) +
          datoTarjeta("Pago", esc(c.pago || "")) +
        "</div>" +
        '<div class="ped-tarjeta__pie">' +
          (terminado ? "" : '<div class="ped-pasos">' + (paso ? botonEstado(p, paso[0], paso[1], "btn-primary") : "") +
            botonEstado(p, "entregado", "Entregado", paso ? "btn-copy" : "btn-primary") + "</div>") +
          '<div class="ped-enlaces">' + enlaces + '<button type="button" class="ped-enlace" data-ped-detalle-ver aria-expanded="' + !!abierto + '">' + (abierto ? "Ocultar" : "Detalle") + "</button></div>" +
        "</div>" +
        '<details data-pedido-detalle="' + esc(p.id) + '"' + (abierto ? " open" : "") + "><summary hidden></summary>" + pedidoHTML(p, pedRest) + "</details>" +
      "</article>";
  }
  // "Detalle" abre y cierra el pedido completo dentro de su tarjeta.
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ped-detalle-ver]");
    if (!b) return;
    var d = b.closest(".ped-tarjeta").querySelector("details[data-pedido-detalle]");
    d.open = !d.open;
    b.textContent = d.open ? "Ocultar" : "Detalle";
    b.setAttribute("aria-expanded", String(d.open));
  });

  /* ---- Accesos de arriba: Activos, Nuevos, En proceso, Terminados ---- */
  var ACCESOS_PED = [["activos", "Activos"], ["nuevos", "Nuevos"], ["proceso", "En proceso"], ["terminados", "Terminados"]];
  function accesoActual() {
    var grupo = $("#pedGrupo").value;
    if (grupo === "historial") return pedEstado === "todos" ? "terminados" : "";
    if (grupo !== "activos") return "";
    return { todos: "activos", recibido: "nuevos", proceso: "proceso" }[pedEstado] || "";
  }
  function pintarAccesosPedidos() {
    var cont = $("#pedAccesos");
    if (!cont) return;
    var c = contarPorEstado(filtrarPorFecha(pedidos.filter(function (p) {
      return !pedRest || (p.items || []).some(function (it) { return restDeItem(it) === pedRest; });
    })));
    var n = { nuevos: c.recibido, proceso: c.proceso, activos: c.recibido + c.proceso, terminados: c.entregado + c.cancelado }, actual = accesoActual();
    cont.innerHTML = ACCESOS_PED.map(function (a) {
      return '<button type="button" data-ped-acceso="' + a[0] + '" aria-pressed="' + (a[0] === actual) + '">' + a[1] + " <b>" + n[a[0]] + "</b></button>";
    }).join("");
    var fecha = $("#filtroFecha"), resumen = $("#pedFiltrosResumen");
    if (fecha && resumen) resumen.textContent = fecha.options[fecha.selectedIndex] ? fecha.options[fecha.selectedIndex].text.replace(/ \(\d+\)$/, "") : "";
  }

  /* ---- Buscar por nombre, teléfono, código, dirección o plato (en todas las fechas) ---- */
  var pedBusca = "", pedEligiendo = false;
  function coincidePedido(p) {
    var c = p.cliente || {}, d = c.destinatario || {};
    var texto = textoBusquedaAdmin([p.codigo, c.nombre, c.telefono, c.barrio, c.direccion, d.nombre, d.telefono, d.referencia]
      .concat((p.items || []).map(function (it) { return it.plato + " " + it.restaurante; })).join(" "));
    return pedBusca.split(" ").every(function (x) { return texto.indexOf(x) !== -1; });
  }
  document.addEventListener("input", function (e) {
    if (e.target.id !== "pedBuscar") return;
    pedBusca = textoBusquedaAdmin(e.target.value);
    pintarPedidos();
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-ped-acceso],#pedElegir,[data-ped-deshacer]");
    if (!t) return;
    if (t.id === "pedElegir") {
      pedEligiendo = !pedEligiendo;
      if (!pedEligiendo) pedSel = {};
    } else if (t.hasAttribute("data-ped-deshacer")) {
      t.parentNode.remove();
      var cual = t.getAttribute("data-ped-deshacer"), era = pedidos.find(function (p) { return p.id === cual; });
      cambiarEstadoPedido(cual, t.getAttribute("data-estado"), false, era && era.estado === "cancelado" ? "" : undefined);
      return;
    } else {
      var a = t.getAttribute("data-ped-acceso");
      $("#pedGrupo").value = a === "terminados" ? "historial" : "activos";
      pedEstado = a === "nuevos" ? "recibido" : a === "proceso" ? "proceso" : "todos";
      pedSel = {};
    }
    pintarPedidos();
  });

  /* ---- Cambiar de estado, con opción de deshacer ---- */
  // Pone en pantalla el pedido ya guardado, sin volver a bajar todos los demás.
  function aplicarPedido(fila, id) {
    if (!fila) throw new Error("no tienes permiso o el pedido ya no existe");
    pedidos = pedidos.map(function (p) { return p.id === id ? fila : p; });
    pintarPedidos();
  }
  async function cambiarEstadoPedido(id, estado, conDeshacer, motivo) {
    var antes = (pedidos.find(function (p) { return p.id === id; }) || {}).estado;
    var botones = document.querySelectorAll('[data-ped="' + cssEsc(id) + '"] button');
    botones.forEach(function (b) { b.disabled = true; });
    try {
      aplicarPedido(await window.Store.actualizarEstadoPedido(id, estado, motivo), id);
      var aviso = toast("Pedido: " + (ESTADO_LABEL[estado] || estado).toLowerCase(), false, conDeshacer && antes ? 6000 : 0);
      if (conDeshacer && antes) aviso.insertAdjacentHTML("beforeend", ' <button type="button" data-ped-deshacer="' + esc(id) + '" data-estado="' + esc(antes) + '">Deshacer</button>');
    } catch (ex) {
      botones.forEach(function (b) { b.disabled = false; });
      toast("No se pudo actualizar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }
  async function avanzarPedido(id, estado) { return cambiarEstadoPedido(id, estado, true); }
  async function cancelarPedido(id) {
    var motivo = prompt("Motivo de la cancelación (opcional). El cliente lo verá al seguir su pedido:", "");
    if (motivo !== null) return cambiarEstadoPedido(id, "cancelado", true, motivo || "");
  }
