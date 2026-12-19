  /* --------------------------- Barra carrito ---------------------- */

  function refreshCart(sinRepintar) {
    if(enviandoPedido)return;
    var n = totalProductos();
    var insignia = $("#cartaCount");
    if (insignia) { insignia.textContent = n; insignia.hidden = n === 0; }
    var cantidad = n === 1 ? "1 producto" : n + " productos";
    var importe = n > 0 ? money(totalPesos()) : "";
    $("#pedidoInicioTotal").textContent = importe || money(0);
    var dockPedido = document.querySelector('.sg-dock [data-destino="pedido"]');
    dockPedido.dataset.cantidad = n ? String(n) : "";
    dockPedido.setAttribute("aria-label", "Mi pedido, " + cantidad);
    $("#cartBtnTop").setAttribute("aria-label", n > 0 ? "Ver mi pedido, " + cantidad + ", " + importe : "Ver mi pedido");
    if (n <= 0) {
      elCartBar.hidden = true;
    } else {
      elCartBar.hidden = false;
      elCartBarCount.textContent = String(n);
      elCartBarProductos.textContent = cantidad;
      elCartBarTotal.textContent = importe;
    }
    actualizarFab();
    // No repintar si la hoja está mostrando la confirmación de envío.
    if (!sinRepintar && !elSheet.hidden && !_mostrandoConfirmacion) renderSheet();
  }

  // Tras cambiar una cantidad, repinta SOLO el control del plato afectado,
  // tanto en la carta como en la lista del carrito. Como usamos delegación,
  // no hay que re-enganchar eventos: basta con cambiar el HTML.
  function repintarPlato(restId, itemId) {
    var r = findRest(restId);
    var it = findItem(restId, itemId);
    if (!r || !it) return;
    var qty = getQty(restId, itemId);

    // En la carta
    var nodo = elVistaCarta.querySelector('[data-dish][data-item="' + cssId(itemId) + '"]');
    if (nodo) {
      var slot = nodo.querySelector(".dish__action");
      if (slot && !slot.querySelector("[data-producto-detalle]")) slot.innerHTML = controlHTML(r, it, qty);
      // Platos con opciones no tienen stepper propio; su selector no se toca.
    }
  }

  // Escapa un id para usarlo dentro de un selector CSS (sin depender de CSS.escape).
  function cssId(id) {
    return String(id).replace(/["\\]/g, "\\$&");
  }

  /* ----------------------- Hoja inferior (sheet) ------------------ */

  var navegacion = $(".sg-dock");
  function openSheet() {
    $("#sheet .sheet__panel").append(navegacion);
    try { renderSheet(); } catch (e) {
      elSheetBody.innerHTML =
        '<p class="cart-empty">Hubo un problema al mostrar el pedido. Toca la X para cerrar.</p>';
    }
    elSheet.hidden = false;
    marcarDestino("pedido");
    document.body.classList.add("no-scroll");
  }

  function closeSheet() {
    if(enviandoPedido)return;
    pasoEntrega = false;
    datosAbiertos = false;
    $("#explorador").before(navegacion);
    elSheet.hidden = true;
    marcarDestino(vistaActual ? "restaurantes" : "inicio");
    document.body.classList.remove("no-scroll");
    _mostrandoConfirmacion = false;
  }

  /* ---------------------- Datos guardados del cliente ------------------- */
  var LS_CLIENTE = "ghost_cliente_v1";     // nombre, teléfono, dirección, barrio
  var LS_ULTIMO = "ghost_ultimo_v1";       // último pedido (para "repetir")
  var LS_MIS_PEDIDOS = "ghost_mis_pedidos_v1"; // códigos recientes (seguimiento)

  function leerLS(clave, defecto) {
    try { var v = JSON.parse(localStorage.getItem(clave)); return v == null ? defecto : v; }
    catch (e) { return defecto; }
  }
  function escribirLS(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin espacio */ }
  }

