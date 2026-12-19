  /* ----------------------- Repetir último pedido ------------------ */
  function ultimoPedido() {
    var u = leerLS(LS_ULTIMO, null);
    return u && Array.isArray(u.lineas) && u.lineas.length ? u : null;
  }
  function fechaRelativa(iso) {
    var d = new Date(iso), dias = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (dias <= 0) return "hoy";
    if (dias === 1) return "ayer";
    if (dias < 7) return "hace " + dias + " días";
    try { return "el " + d.toLocaleDateString("es-CO", { day: "numeric", month: "short" }); } catch (e) { return ""; }
  }
  function repetirHTML() {
    var u = ultimoPedido();
    if (!u) return "";
    var n = u.lineas.reduce(function (s, l) { return s + (l.qty || 0); }, 0);
    return '<div class="repetir">' +
        '<div class="repetir__txt"><strong>¿Lo mismo de la última vez?</strong>' +
          "<span>" + n + (n === 1 ? " producto" : " productos") + " · " + esc(fechaRelativa(u.fecha)) + "</span></div>" +
        '<button type="button" class="btn-copy" data-repetir>🔁 Repetir pedido</button>' +
      "</div>";
  }
  // El aviso "¿Lo mismo de la última vez?" ya no sale en el inicio (se veía de más).
  // Sigue disponible dentro de "Tu pedido" cuando el carrito está vacío.
  function renderRepetir() {
    var box = document.getElementById("repetirBox");
    if (!box) return;
    box.innerHTML = "";
    box.hidden = true;
  }

  // Vuelve a poner en el carrito lo del último pedido, con los precios DE HOY.
  function repetirPedido() {
    var u = ultimoPedido();
    if (!u) return;
    var agregados = 0, faltan = 0, cerrados = {}, empaquesOmitidos=0;
    function recuperarEmpaque(r,it,l){if(r.id === "atemporal" || !l.empaque)return;var key=cartKey(r.id,it.id);if(getQty(r.id,it.id)>0&&empaquesCart[key]!==l.empaque){empaquesOmitidos++;return;}if(empaquesCheckout(r,it).some(p=>p.id===l.empaque))empaquesCart[key]=l.empaque;else empaquesOmitidos++;}
    u.lineas.forEach(function (l) {
      var r = findRest(l.restId);
      if (!r) { faltan++; return; }
      if (!abiertoAhora(r)) { cerrados[r.nombre] = true; return; }
      if (l.armado) {
        var base = l.armado._base ? findItem(r.id, l.armado._base) : null;
        var combo = base && !base.agotado ? armarCombo(r, base, l.armado._elec || [], l.armado._adic || [], l.armado._surtido) : null;
        if (!combo) { faltan++; return; }
        almuerzosArmados[combo.id] = { restId: r.id, item: combo };
        recuperarEmpaque(r,combo,l);
        setQty(r.id, combo.id, getQty(r.id, combo.id) + l.qty);
        agregados += l.qty;
        return;
      }
      var it = findItem(r.id, l.itemId);
      if (!it || it.agotado || tieneOpciones(it)) { faltan++; return; }
      recuperarEmpaque(r,it,l);
      setQty(r.id, it.id, getQty(r.id, it.id) + l.qty);
      agregados += l.qty;
    });
    refreshCart();
    if (vistaActual) { var y = window.scrollY; abrirCarta(vistaActual); window.scrollTo(0, y); }
    var nombresCerrados = Object.keys(cerrados);
    var txtCerrados = nombresCerrados.length ? nombresCerrados.join(", ") + (nombresCerrados.length === 1 ? " está cerrado" : " están cerrados") + " ahora" : "";
    if (!agregados) { toast(txtCerrados ? txtCerrados + ". Intenta más tarde ⏰" : "Esos productos ya no están disponibles 😕", 4500); return; }
    toast("Agregamos " + agregados + (agregados === 1 ? " producto" : " productos") +
      (faltan ? " (" + faltan + " ya no está disponible)" : "") + (empaquesOmitidos?" · Revisa empaques":"") + " ✓" + (txtCerrados ? " · " + txtCerrados : ""), txtCerrados ? 4500 : 2800);
    openSheet();
  }

