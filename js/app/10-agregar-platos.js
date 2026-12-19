  // Lee las opciones elegidas de un plato y lo agrega al carrito como línea única.
  function agregarPlatoConOpciones(restId, itemId) {
    var r = findRest(restId);
    var it = r ? findItem(restId, itemId) : null;
    if (!r || !it || it.agotado || !abiertoAhora(r)) return;
    var cont = detalleProducto?.open ? detalleProducto.querySelector('.dish-opc') : elVistaCarta.querySelector('.dish-opc[data-item="' + cssId(itemId) + '"]');
    if (!cont) return;

    var elecciones = [];
    cont.querySelectorAll("select[data-opc], input[data-opc]:checked").forEach(function (sel) {
      elecciones[Number(sel.getAttribute("data-opc"))] = sel.value;
    });
    var adic = [].map.call(cont.querySelectorAll("[data-adic]:checked"), function (c) { return c.value; });
    var combo = tieneOpciones(it) || adic.length ? armarCombo(r, it, elecciones, adic) : it;
    if (!combo) return;
    var detalle = cont.closest("#productoDetalle");
    var cantidad = detalle ? Math.max(1, Math.min(99, Math.trunc(Number(detalle.querySelector("[data-producto-cantidad]").value) || 1))) : 1;
    var clave = cartKey(r.id, combo.id);
    var nota = cont.querySelector("[data-producto-nota]")?.value.trim();
    var empaque = cont.querySelector('[name="detalle-empaque"]:checked');
    if (cart[clave] && ((nota && nota !== notaDe(clave)) || (empaque && empaque.value !== (empaquesCart[clave] || "")))) {
      toast("Ya tienes este producto en el carrito. Edita su nota o empaque desde Tu pedido.");
      return;
    }
    if (combo !== it) almuerzosArmados[combo.id] = { restId: r.id, item: combo };
    if (empaque?.value) empaquesCart[clave] = empaque.value;
    if (nota) notasCart[clave] = nota;
    setQty(r.id, combo.id, getQty(r.id, combo.id) + cantidad);
    guardarNotas();
    if (detalle) { detalle.close(); toast(it.n + " agregado al pedido", 2800, "toast-app--producto"); }
    refreshCart();
    repintarPlato(r.id, it.id);
    // Listo para el siguiente: sin adiciones marcadas.
    cont.querySelectorAll("[data-adic]:checked").forEach(function (c) { c.checked = false; });
    var sinPack = cont.querySelector("[data-pack-none]"); if(sinPack) sinPack.checked = true;
    var caja = cont.querySelector("[data-adic-box]");
    if (caja) caja.open = false;
    actualizarTotalPlato(cont);

    // Feedback breve en el botón.
    var btn = cont.querySelector("[data-opc-add]");
    if (btn) {
      var antes = btn.textContent;
      btn.textContent = "¡Agregado! ✓";
      btn.classList.add("add-btn--ok");
      setTimeout(function () { btn.textContent = antes; btn.classList.remove("add-btn--ok"); }, 1200);
    }
  }

  // Muestra en el botón el total con las adiciones marcadas ("Agregar · $14.000").
  function actualizarTotalPlato(cont) {
    if (!cont) return;
    var r = findRest(cont.getAttribute("data-rest"));
    var it = r ? findItem(r.id, cont.getAttribute("data-item")) : null;
    var btn = cont.querySelector("[data-opc-add]");
    if (!it || !btn) return;
    var marcadas = cont.querySelectorAll("[data-adic]:checked");
    var n = cont.querySelector("[data-adic-n]");
    if (n) n.textContent = marcadas.length ? "(" + marcadas.length + ")" : "";
    var selectorTarjetas = cont.classList.contains("opciones-tarjetas");
    if (btn.disabled) return;
    if (!marcadas.length && !selectorTarjetas && !cont.querySelector("[data-pack-total], .at-chantilly")) { btn.textContent = "Agregar"; return; }
    var total = it.p;
    cont.querySelectorAll("select[data-opc], input[data-opc]:checked").forEach(function (sel) {
      var g = (it.opciones || [])[Number(sel.getAttribute("data-opc"))] || {};
      var op = (g.opciones || []).filter(function (o) { return o.n === sel.value; })[0];
      if (op?.foto && r.id === "doble-capricho" && detalleProducto.contains(cont)) {
        var imagen = detalleProducto.querySelector(".detalle-foto");
        if (imagen) {
          imagen.src = op.foto;
          imagen.alt = it.n + " · " + op.n;
        }
      }
      total += op ? Number(op.precio) || 0 : 0;
    });
    if (selectorTarjetas && cont.querySelector("[data-precio-tamano]")) {
      var indice = it.opciones.findIndex(function (g) { return norm(g.nombre) === "tamano"; });
      var tamanos = it.opciones[indice].opciones;
      var control = cont.querySelector('[data-opc="' + indice + '"]:checked');
      var elegido = tamanos.find(function (op) { return op.n === control?.value; });
      var sinTamano = total - (Number(elegido?.precio) || 0);
      cont.querySelectorAll("[data-precio-tamano]").forEach(function (precio, i) {
        precio.textContent = precioTxt(sinTamano + (Number(tamanos[i].precio) || 0));
      });
    }
    marcadas.forEach(function (c) { total += Number(c.getAttribute("data-precio")) || 0; });
    var packTotal = cont.querySelector("[data-pack-total]"); if(packTotal) packTotal.textContent = "Total del pedido: "+money(total);
    if (cont.closest("#productoDetalle")) {
      var cantidad = Math.max(1, Math.min(99, Math.trunc(Number($("#productoDetalle [data-producto-cantidad]").value) || 1)));
      var empaque = cont.querySelector('[name="detalle-empaque"]:checked');
      if (empaque?.value) total += empaquesCheckout(r, it).find(function (p) { return p.id === empaque.value; })?.precio || 0;
      detalleProducto.querySelector(".detalle-precio strong").textContent = precioTxt(total);
      btn.textContent = "Agregar al pedido · " + precioTxt(total * cantidad) + " →";
    } else btn.textContent = "Agregar · " + (selectorTarjetas ? precioTxt(total) : money(total));
  }
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.matches("[data-adic],[data-opc],[data-pack-none],[name=detalle-empaque]")) actualizarTotalPlato(t.closest(".dish-opc"));
  });

  detalleProducto.addEventListener("input", function (e) {
    if (e.target.matches("[data-producto-cantidad]")) actualizarTotalPlato(detalleProducto.querySelector(".dish-opc"));
  });

  // slug sencillo para construir ids de combinación.
  // Los botones llevan data-* con el restaurante y el plato, para que la
  // delegación de eventos sepa a qué actuar sin necesidad de re-enganchar.
  function controlHTML(r, it, qty) {
    if (!abiertoAhora(r)) {
      return '<button type="button" class="add-btn" disabled>Agregar</button>';
    }
    if (it.agotado) {
      return '<button type="button" class="add-btn" disabled>Agotado</button>';
    }
    if (qty <= 0) {
      return '<button type="button" class="add-btn" data-add data-rest="' + esc(r.id) +
             '" data-item="' + esc(it.id) + '" aria-label="Agregar ' + esc(it.n) + '">+</button>';
    }
    return stepperHTML(r.id, it, qty);
  }

  function stepperHTML(restId, it, qty) {
    return (
      '<div class="stepper">' +
        '<button type="button" class="stepper__btn" data-dec data-rest="' + esc(restId) +
          '" data-item="' + esc(it.id) + '" aria-label="Quitar uno de ' + esc(it.n) + '">−</button>' +
        '<span class="stepper__qty">' + qty + "</span>" +
        '<button type="button" class="stepper__btn" data-inc data-rest="' + esc(restId) +
          '" data-item="' + esc(it.id) + '" aria-label="Agregar uno de ' + esc(it.n) + '">+</button>' +
      "</div>"
    );
  }

