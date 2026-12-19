  function onClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;

    if (accionInicio(t)) { e.preventDefault(); return; }

    // --- Cerrar la hoja (X o fondo oscuro) ---
    // --- Seguimiento de pedido ---
    var copiarCodigo = t.closest("[data-copiar-codigo]");
    if (copiarCodigo && navigator.clipboard) { navigator.clipboard.writeText(copiarCodigo.dataset.copiarCodigo).then(function () { toast("Código copiado"); }).catch(function () { toast("Selecciona el código para copiarlo."); }); return; }
    var compartirPedido = t.closest("[data-compartir-pedido]");
    if (compartirPedido) {
      var url = urlSeguimiento(compartirPedido.dataset.compartirPedido);
      if (navigator.share) navigator.share({title:"Seguimiento de mi pedido",url:url}).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast("Enlace copiado"); }).catch(function () { prompt("Enlace del pedido",url); });
      else prompt("Enlace del pedido",url);
      return;
    }

    if (t.closest("[data-confirm-inicio]")) { closeSheet(); irAInicio(); return; }
    var trOpen = t.closest("[data-track-open]");
    if (trOpen) { e.preventDefault(); if (!elSheet.hidden) closeSheet(); abrirSeguimiento(trOpen.getAttribute("data-track-open") || ""); return; }
    if (t.closest("[data-track-close]")) { e.preventDefault(); cerrarSeguimiento(); return; }
    var trCod = t.closest("[data-track-codigo]");
    if (trCod) { consultarSeguimiento(trCod.getAttribute("data-track-codigo")); return; }

    // --- Repetir último pedido ---
    if (t.closest("[data-repetir]")) { repetirPedido(); return; }

    // --- Instalar la app ---
    if (t.closest("#btnInstalar")) { instalarApp(); return; }

    // --- Lo más pedido / promoción: abre la carta (y resalta el plato) ---
    var pop = t.closest("[data-ir-rest]");
    if (pop) { irAPlato(pop.getAttribute("data-ir-rest"), pop.getAttribute("data-ir-item")); return; }

    if (t.closest("[data-sheet-close]")) {
      e.preventDefault();
      retrocederPedidoGhost();
      return;
    }
    if (t.hasAttribute && t.hasAttribute("data-sheet-backdrop")) { e.preventDefault(); closeSheet(); return; }

    // --- Abrir la hoja ---
    if (t.closest("#cartBar")) { openSheet(); return; }
    if (t.closest("#cartBtnTop")) { openSheet(); return; }

    // --- Logo: volver al inicio ---
    if (t.closest("[data-volver-panel]") || (MODO_PANEL && t.closest("#logoHome"))) { e.preventDefault(); volverAlPanel(); return; }
    if (t.closest("#logoHome")) { e.preventDefault(); if (!elSheet.hidden) closeSheet(); irADestino("inicio"); return; }

    // --- Chips de categoría ---
    if (t.closest("[data-quitar-categoria]")) {
      aplicarFiltro("todos");
      elChips.querySelector("[aria-pressed=\"true\"]")?.focus({preventScroll:true});
      return;
    }
    if (t.closest("[data-limpiar-filtros]")) { limpiarFiltros(); elBuscador.focus(); return; }
    var chip = t.closest("[data-chip]");
    if (chip) {
      aplicarFiltro(chip.getAttribute("data-chip"));
      elChips.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }

    // --- Volver desde la carta ---
    if (t.closest("[data-back]")) { if (MODO_PANEL) volverAlPanel(); else irAInicio(); return; }
    var comp = t.closest("[data-compartir]");
    if (comp) { compartirNegocio(comp.getAttribute("data-compartir")); return; }

    // --- Copiar pedido ---
    if (t.closest("[data-copy]")) { copiarPedido(); return; }
    if (t.closest("[data-vaciar-pedido]")) {
      if (!confirm("¿Quitar todos los productos de tu pedido?")) return;
      vaciarCarrito(elSheet.hasAttribute("data-atemporal"));
      refreshCart();
      renderSheet();
      if (vistaActual) { var yV = window.scrollY; abrirCarta(vistaActual); window.scrollTo(0, yV); }
      return;
    }

    // --- Agregar / sumar / restar ---
    var quitarLinea = t.closest("[data-quitar-linea]");
    if (quitarLinea) {
      var linea = parseKey(quitarLinea.dataset.quitarLinea);
      setQty(linea.restId, linea.itemId, 0);
      refreshCart();
      return;
    }
    var btn = t.closest("[data-add],[data-inc],[data-dec]");
    if (btn) {
      var restId = btn.getAttribute("data-rest");
      var itemId = btn.getAttribute("data-item");
      if (!restId || !itemId) return;
      var actual = getQty(restId, itemId);
      if (btn.hasAttribute("data-add")) setQty(restId, itemId, 1);
      else if (btn.hasAttribute("data-inc")) setQty(restId, itemId, actual + 1);
      else if (btn.hasAttribute("data-dec")) setQty(restId, itemId, actual - 1);
      repintarPlato(restId, itemId);
      refreshCart();
      return;
    }

    // --- Agregar plato con opciones (ej. alitas + salsa) ---
    var vistaVaso = t.closest("[data-vaso-ver]");
    if (vistaVaso) {
      cambiarVistaVasoDbarrio(vistaVaso.closest("[data-vaso-dbarrio]"), vistaVaso.dataset.vasoVer);
      return;
    }
    var saborVaso = t.closest("[data-vaso-sabor]");
    if (saborVaso) {
      var cajaVaso = saborVaso.closest("[data-vaso-dbarrio]");
      var volverALlenar = cajaVaso.classList.contains("vaso-dbarrio--lleno") &&
        saborVaso.getAttribute("aria-pressed") !== "true";
      cajaVaso.querySelectorAll("[data-vaso-sabor]").forEach(function (boton) {
        boton.setAttribute("aria-pressed", String(boton === saborVaso));
      });
      actualizarVasoDbarrio(cajaVaso);
      var liquido = cajaVaso.querySelector(".vaso-dbarrio__liquido");
      if (volverALlenar && liquido.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        liquido.getAnimations().forEach(function (animacion) { animacion.cancel(); });
        liquido.animate([{ transform: "translateY(106%)" }, { transform: "none" }],
          { duration: 660, easing: "cubic-bezier(.22,.72,.15,1)" });
      }
      return;
    }
    var accionVaso = t.closest("[data-vaso-otro],[data-vaso-ver-pedido],[data-vaso-igual]");
    if (accionVaso) {
      var cajaVaso = accionVaso.closest("[data-vaso-dbarrio]");
      if (accionVaso.hasAttribute("data-vaso-otro")) prepararOtroVaso(cajaVaso);
      else if (accionVaso.hasAttribute("data-vaso-igual")) terminarVasoDbarrio(cajaVaso);
      else openSheet();
      return;
    }
    var listoVaso = t.closest("[data-vaso-listo]");
    if (listoVaso) {
      terminarVasoDbarrio(listoVaso.closest("[data-vaso-dbarrio]"));
      return;
    }
    var producto = t.closest("[data-producto-detalle]");
    if (producto) { abrirProducto(producto.dataset.rest, producto.dataset.item); return; }
    var cantidadDetalle = t.closest("[data-detalle-qty]");
    if (cantidadDetalle) {
      var cantidad = detalleProducto.querySelector("[data-producto-cantidad]");
      cantidad.value = Math.max(1, Math.min(99, (Number(cantidad.value) || 1) + Number(cantidadDetalle.dataset.detalleQty)));
      actualizarTotalPlato(detalleProducto.querySelector(".dish-opc"));
      return;
    }
    if (t.closest("[data-producto-cerrar]") || t === detalleProducto) { detalleProducto.close(); return; }
    var categoriaCarta = t.closest("[data-categoria-carta]");
    if (categoriaCarta) {
      if (_buscaCarta.q) { $("#buscaCarta").value = ""; filtrarCarta(""); }
      _buscaCarta.categoria = categoriaCarta.dataset.categoriaCarta;
      var todas = _buscaCarta.categoria === "todas";
      elVistaCarta.querySelectorAll("[data-categoria-carta]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === categoriaCarta)); });
      elVistaCarta.querySelectorAll(".carta-grupo").forEach(function (g) { g.hidden = !todas && g.dataset.sec !== _buscaCarta.categoria; g.open = !g.hidden; });
      return;
    }
    if (t.closest("[data-ver-estados]")) {
      if (estadosVisibles.length) mostrarEstado(0);
      else $("#estadosLista").scrollBy({left:$("#estadosLista").clientWidth,behavior:"smooth"});
      return;
    }
    var opcAdd = t.closest("[data-opc-add]");
    if (opcAdd) {
      agregarPlatoConOpciones(opcAdd.getAttribute("data-rest"), opcAdd.getAttribute("data-item"));
      return;
    }

    // --- Agregar desayuno / almuerzo armado ---
    var menuAdd = t.closest("[data-menu-add]");
    if (menuAdd) {
      var caja = menuAdd.closest("[data-menu-box]");
      var ok = agregarMenu(caja);
      // Desde la ventana del inicio: cerramos y avisamos.
      if (ok && caja.closest("#menuSheet")) {
        cerrarMenuVentana();
        toast(MENUS[caja.getAttribute("data-tipo")].emoji + " Agregado a tu pedido ✓");
      }
      return;
    }

    // --- Menú del día del inicio: pestañas y "Armar" ---
    var menuIr = t.closest("[data-menu-ir]");
    if (menuIr) { e.preventDefault(); explorar({vista:"lista", categoria:menuIr.dataset.menuIr}); return; }
    var menuAbrir = t.closest("[data-menu-abrir]");
    if (menuAbrir) { abrirMenuVentana(menuAbrir.getAttribute("data-menu-abrir"), menuAbrir.getAttribute("data-tipo")); return; }
    if (t.closest("[data-menu-close]")) { cerrarMenuVentana(); return; }
    var menuCarta = t.closest("[data-menu-carta]");
    if (menuCarta) {
      cerrarMenuVentana();
      var idMc = menuCarta.getAttribute("data-menu-carta");
      abrirCarta(idMc);
      return;
    }

    // --- Carta: índice de secciones y buscador ---
    if (t.closest("[data-limpiar-carta]")) {
      var bc = document.getElementById("buscaCarta");
      if (bc) { bc.value = ""; bc.focus(); }
      filtrarCarta("");
      return;
    }

    // --- Fotos ampliadas ---
    var fotoVer = t.closest("[data-foto-ver]");
    if (fotoVer) { verFoto(fotoVer.getAttribute("data-foto-ver") || fotoVer.getAttribute("src"), fotoVer.getAttribute("data-foto-titulo") || fotoVer.getAttribute("alt") || ""); return; }
    if (t.closest("[data-visor-close]")) { cerrarFoto(); return; }


    // --- Abrir carta tocando una tarjeta ---
    var card = t.closest("[data-rest]");
    if (card && card.classList.contains("card")) {
      var idCard = card.getAttribute("data-rest");
      abrirCarta(idCard);
      return;
    }
  }

  // Un solo listener para toda la app (incluye lo que se repinta).
  document.addEventListener("click", onClick);

  // Marca como enviado el WhatsApp que el cliente ya abrió.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-wa-destino]");
    if (!a) return;
    a.classList.add("btn-whatsapp--enviado");
    var ok = a.querySelector(".btn-whatsapp__ok");
    if (ok) ok.textContent = " ✓";
  });

  document.addEventListener("click", function (e) {
    var avanzar = e.target.closest("[data-paso-datos]");
    if (avanzar) {
      datosAbiertos = true;
      if (avanzar.dataset.tipoAtemporal) {
        var modo = $("#pedidoForm").elements.modo;
        modo.value = avanzar.dataset.tipoAtemporal;
        modo.dispatchEvent(new Event("change", { bubbles: true }));
      } else distribuirBolsa();
      elSheetBody.scrollTop = 0;
      var foco = avanzar.hasAttribute("data-editar-direccion") ? (modoEntrega === "regalo" ? "#fRReferencia" : "#fDireccion") : "#fNombre";
      elSheetBody.querySelector(foco)?.focus({preventScroll:true});
      return;
    }
    if (e.target.closest("[data-bolsa-paso]")) {
      datosAbiertos = false;
      pasoEntrega = !pasoEntrega;
      distribuirBolsa();
      elSheetBody.scrollTop = 0;
      $("#sheetTitle").focus({preventScroll:true});
    }
    var quitar = e.target.closest("[data-tarj-quitar]");
    if (quitar) {
      var tarjeta = quitar.closest(".cart-tarj");
      delete tarjetasCart[quitar.dataset.tarjQuitar];
      guardarTarjetas();
      tarjeta.querySelectorAll("input,textarea").forEach(function (campo) { campo.value = ""; });
      tarjeta.querySelectorAll("[data-max]").forEach(function (n) { n.textContent = "0/" + n.dataset.max; });
      actualizarResumenEditor(tarjeta);
    }
    var guardar = e.target.closest("[data-editor-guardar]");
    if (guardar) {
      var editor = guardar.closest("details");
      editor.open = false;
      editor.querySelector("summary").focus();
    }
  });

