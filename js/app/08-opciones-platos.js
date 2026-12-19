  // ¿El plato ofrece opciones a elegir (grupos tipo salsa)?
  function tieneOpciones(it) {
    return Array.isArray(it.opciones) && it.opciones.length > 0;
  }

  // Adiciones de la sección donde está el plato (queso extra, tocineta…).
  function empaquesDe(r,it) {
    var c = r?.promo?.empaques;
    if (r.id === "atemporal" || !c?.activo || c.ids.includes(it.id)) return [];
    var propia = Object.prototype.hasOwnProperty.call(c.porProducto || {},it.id);
    if(!propia && Array.isArray(c.productos) && !c.productos.includes(it.id)) return [];
    var permitidos = propia ? c.porProducto[it.id] : c.ids;
    return (r.carta || []).flatMap(s=>s.items || []).filter(p=>c.ids.includes(p.id) && permitidos.includes(p.id) && !p.agotado && Number(p.p)>=0).map(p=>({n:"Empaque: "+p.n,precio:Number(p.p),foto:p.foto,id:p.id,d:p.d}));
  }
  function adicionesDe(r, it, conAgotadas) {
    var carta = (r && r.carta) || [];
    for (var s = 0; s < carta.length; s++) {
      var items = carta[s].items || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === it.id) {
          return (carta[s].adiciones || []).filter(function (a) { return a && a.n && (conAgotadas || !a.agotado); }).concat(empaquesDe(r,it));
        }
      }
    }
    return [];
  }
  // ¿Alguna opción de este grupo cambia el precio del plato?
  function grupoTienePrecios(g) {
    return (g.opciones || []).some(function (op) { return Number(op.precio) > 0; });
  }

  // Selector de opciones + botón "Agregar" para un plato (ej. salsa o tamaño).
  var detalleProducto = $("#productoDetalle");
  function abrirProducto(restId, itemId) {
    var r = findRest(restId), it = r && findItem(restId, itemId);
    if (!it || it.agotado || !abiertoAhora(r)) return;
    detalleProducto.innerHTML = '<div class="sg-dialog-head"><button type="button" class="sg-iconbtn" data-producto-cerrar aria-label="Volver">' +
      iconoInicio("atras") + '</button><img src="assets/inicio/ghost.webp" alt="" width="43" height="36"><span>Servicios <b>Ghost</b></span></div>' +
      (it.foto ? '<img class="detalle-foto" src="' + esc(it.foto) + '" alt="" decoding="async">' : '') +
      '<h2 id="productoDetalleTitulo">' + esc(it.n) + '</h2>' +
      (it.d ? '<p class="detalle-desc">' + esc(it.d) + '</p>' : '') +
      '<div class="detalle-precio"><strong>' + esc(precioTxt(it.p)) + '</strong><div class="detalle-cantidad"><span class="sr-only">Cantidad</span><span class="detalle-stepper"><button type="button" data-detalle-qty="-1" aria-label="Quitar uno">−</button><input data-producto-cantidad type="number" min="1" max="99" value="1" inputmode="numeric" aria-label="Cantidad"><button type="button" data-detalle-qty="1" aria-label="Agregar uno">+</button></span></div></div>' +
      opcionesPlatoHTML(r, it, true, true, true);
    detalleProducto.showModal();
    actualizarTotalPlato(detalleProducto.querySelector(".dish-opc"));
  }

  function opcionesPlatoHTML(r, it, selectorTarjetas, sePuedePedir, detalle) {
    var html = '<div class="dish-opc' + (selectorTarjetas ? " opciones-tarjetas" : "") + '" data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '">';
    var gruposOpc = it.opciones || [];
    var montoInicial = it.p + ((selectorTarjetas || r.id === "atemporal") ? gruposOpc.reduce(function (total, grupo) {
      var primera = (grupo.opciones || []).find(function (op) { return !op.agotado; });
      return total + (Number(primera?.precio) || 0);
    },0) : 0);
    var faltanOpciones = false;
    for (var gi = 0; gi < gruposOpc.length; gi++) {
      var g = gruposOpc[gi];
      var ops = Array.isArray(g.opciones) ? g.opciones : [];
      if (r.id === "atemporal" && /\bpaninis?\b/.test(norm(it.n)) && norm(g.nombre).trim() === "tamano" && ops.length >= 2) {
        var primerTamano = ops.findIndex(function(op){return !op.agotado;});
        faltanOpciones = faltanOpciones || primerTamano < 0;
        html += '<fieldset class="at-chantilly at-ginger at-panini"' + (sePuedePedir?"":" disabled") + '><legend>'+esc(g.nombre)+'</legend><div class="at-chantilly-grid">' +
          ops.map(function(op,oi){
            var extra=Number(op.precio)||0;
            return '<label><input type="radio" data-opc="'+gi+'" name="at-panini-'+esc(it.id)+'-'+gi+'" value="'+esc(op.n)+'"'+(oi===primerTamano?' checked':'')+(op.agotado?' disabled':'')+'><span><b>'+esc(op.n)+'</b><small>'+esc(op.agotado?"Agotado":precioTxt(it.p+extra))+'</small></span></label>';
          }).join("")+'</div></fieldset>';
        continue;
      }
      if (r.id === "atemporal" && ops.length === 2 && ops.some(function(op){return /^gingers?$/.test(norm(op.n).trim());}) && ops.some(function(op){return /^bretana$/.test(norm(op.n).trim());})) {
        var primeraBebida = ops.findIndex(function(op){return !op.agotado;});
        faltanOpciones = faltanOpciones || primeraBebida < 0;
        var precioBebida = grupoTienePrecios(g);
        html += '<fieldset class="at-chantilly at-ginger"' + (sePuedePedir?"":" disabled") + '><legend>¿Ginger o Bretaña?</legend><div class="at-chantilly-grid">' +
          ops.map(function(op,oi){
            var extra=Number(op.precio)||0;
            return '<label><input type="radio" data-opc="'+gi+'" name="at-ginger-'+esc(it.id)+'-'+gi+'" value="'+esc(op.n)+'"'+(oi===primeraBebida?' checked':'')+(op.agotado?' disabled':'')+'><span><b>'+esc(op.n)+'</b>'+(op.agotado?'<small>Agotado</small>':precioBebida?'<small>'+esc(money(it.p+extra))+'</small>':'')+'</span></label>';
          }).join("")+'</div></fieldset>';
        continue;
      }
      if (r.id === "atemporal" && norm(g.nombre) === "chantilly" && ops.length === 2 && ops.some(function(op){return /^sin\s+chantilly/i.test(op.n);}) && ops.some(function(op){return /^con\s+chantilly/i.test(op.n);})) {
        var primeraChantilly = ops.findIndex(function(op){return !op.agotado;});
        faltanOpciones = faltanOpciones || primeraChantilly < 0;
        html += '<fieldset class="at-chantilly"><legend><span aria-hidden="true">♧</span> Chantilly <small>(opcional)</small></legend><div class="at-chantilly-grid">' +
          ops.map(function(op,oi){
            var sin = /^sin\s+chantilly/i.test(op.n), extra = Number(op.precio)||0;
            var icono = sin ? '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><path d="M7.5 24.5l17-17"/></svg>' : '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3c-1 4 7 6 5 10 5 1 5 6 2 8 6 2 6 8 0 8H9c-7 0-7-6-1-8-3-3-1-7 4-8-3-3 4-7 4-10Z" fill="#fff0d5" stroke="#d4ab65"/><path d="M12 13c3 2 6 2 9 0M8 21c5 2 10 2 15 0" stroke="#b9915b"/></svg>';
            return '<label><input type="radio" data-opc="'+gi+'" name="at-chantilly-'+esc(it.id)+'-'+gi+'" value="'+esc(op.n)+'"'+(oi===primeraChantilly?' checked':'')+(op.agotado?' disabled':'')+'>'+icono+'<span><b>'+esc(op.n)+'</b><small>'+esc(op.agotado?"Agotado":extra?money(it.p+extra):"Sin costo adicional")+'</small></span></label>';
          }).join("")+'</div></fieldset>';
        continue;
      }
      if (selectorTarjetas) {
        var esTamano = norm(g.nombre) === "tamano";
        var primeraDisponible = ops.findIndex(function (op) { return !op.agotado; });
        faltanOpciones = faltanOpciones || primeraDisponible < 0;
        html += '<fieldset class="opciones-tarjetas__grupo"' + (sePuedePedir ? "" : " disabled") + '><legend>' +
          esc(g.nombre || "Opción") + '</legend><div class="opciones-tarjetas__opciones">' +
          ops.map(function (op, oi) {
            var extra = Number(op.precio) || 0;
            var precio = esTamano ? '<strong data-precio-tamano>' + esc(precioTxt(montoInicial - (Number(ops[primeraDisponible]?.precio) || 0) + extra)) + '</strong>'
              : extra ? '<strong>' + esc((extra > 0 ? "+" : "") + money(extra)) + '</strong>' : '';
            return '<label><input type="radio" name="opciones-tarjetas-' + esc(it.id) + '-' + gi + '" data-opc="' + gi + '" value="' + esc(op.n) + '"' +
              (oi === primeraDisponible ? " checked" : "") + (op.agotado ? " disabled" : "") + '><span>' + esc(op.n) + precio +
              (op.agotado ? '<small>Agotado</small>' : '') + '</span></label>';
          }).join("") + '</div></fieldset>';
        continue;
      }
      // Si el grupo cambia el precio, mostramos el PRECIO TOTAL de cada opción
      // (base + extra); si no, solo el nombre (ej. salsa, proteína).
      var conPrecio = grupoTienePrecios(g);
      html += '<label class="dish-opc__label">' + esc(g.nombre || "Opción") + "</label>" +
              '<select class="dish-opc__select" data-opc="' + gi + '">';
      for (var oi = 0; oi < ops.length; oi++) {
        var op = ops[oi];
        if (op.agotado) continue;
        var etq = conPrecio ? " — " + money(it.p + (Number(op.precio) || 0)) : "";
        html += '<option value="' + esc(op.n) + '">' + esc(op.n) + etq + "</option>";
      }
      html += "</select>";
    }
    // Adiciones (opcionales, se pueden marcar varias): cada una suma su precio.
    var adic = selectorTarjetas && !sePuedePedir ? [] : adicionesDe(r, it);
    var empaques = empaquesDe(r,it);
    adic = adic.filter(function(a){return !empaques.some(function(p){return p.n===a.n;});});
    if (adic.length) {
      html += '<details class="dish-adic" data-adic-box>' +
        '<summary>➕ Agregar adiciones <span class="dish-adic__n" data-adic-n></span></summary>' +
        '<div class="dish-adic__lista">' +
        adic.map(function (a) {
          return '<label class="dish-adic__op"><input type="checkbox" data-adic value="' + esc(a.n) + '" data-precio="' + (Number(a.precio) || 0) + '" />' +
            "<span>" + esc(a.n) + "</span>" +
            '<span class="dish-adic__precio">' + (a.precio > 0 ? "+ " + esc(money(a.precio)) : "Gratis") + "</span></label>";
        }).join("") +
        "</div></details>";
    }
    if (detalle) {
      var packs = r.id === "granizados-dbarrio" ? [] : empaquesCheckout(r, it);
      if (packs.length) html += '<fieldset class="detalle-empaque"><legend>Empaque</legend><div class="checkout-pack-options">' +
        [{id:"",n:"Sin empaque adicional",precio:0}].concat(packs).map(function (pack) {
          return '<label><input type="radio" name="detalle-empaque" value="' + esc(pack.id) + '"' + (pack.id ? "" : " checked") + '>' +
            (pack.foto ? '<img src="' + esc(fotoMiniatura(pack.foto)) + '" alt="" loading="lazy">' : iconoInicio("bolsa")) +
            '<span><b>' + esc(pack.n.replace(/^Empaque: /, "")) + '</b><small>' + esc(pack.precio ? "+ " + money(pack.precio) : "Sin costo") + '</small></span></label>';
        }).join("") + '</div></fieldset>';
      if (r.id !== "atemporal" || groupedCart().some(function (g) { return g.rest.id !== "atemporal"; })) html += '<label class="detalle-nota">Notas del pedido <small>(opcional)</small><input class="field__input" data-producto-nota maxlength="120" placeholder="Ej. Sin cebolla, salsa aparte…"></label>';
    }
    html += '<button type="button" class="add-btn dish-opc__add" data-opc-add ' +
      'data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '"' +
      ((selectorTarjetas || r.id === "atemporal") && (!sePuedePedir || faltanOpciones) ? ' disabled' : '') + '>' +
      ((selectorTarjetas || (r.id === "atemporal" && (empaques.length || /at-chantilly/.test(html)))) ? !sePuedePedir || faltanOpciones ? 'Producto no disponible' : 'Agregar · ' + esc(precioTxt(montoInicial)) : 'Agregar') + '</button>';
    return html + "</div>";
  }

  // Construye la línea "plato + opciones elegidas" con el precio ACTUAL.
  // elecciones = valor elegido por cada grupo (en orden). Devuelve null si
  // alguna opción ya no existe o está agotada (ej. al repetir un pedido viejo).
  function armarCombo(r, it, elecciones, adiciones, surtido) {
    var extra = 0, valores = [], grupos = it.opciones || [];
    for (var gi = 0; gi < grupos.length; gi++) {
      var g = grupos[gi] || {}, val = elecciones[gi];
      if (!val && r.id === "granizados-dbarrio" && g.nombre === "Sabor") continue;
      var op = (g.opciones || []).filter(function (o) { return o.n === val && !o.agotado; })[0];
      if (!op) return null;
      extra += Number(op.precio) || 0;
      valores.push(val);
    }
    // Adiciones elegidas (con el precio de HOY; si alguna ya no está, no se arma).
    var disponibles = adicionesDe(r, it), elegidas = [];
    var pedidas = Array.isArray(adiciones) ? adiciones : [];
    if (r.id === "atemporal") pedidas = pedidas.filter(n => !/^Empaque: /i.test(n));
    for (var ai = 0; ai < pedidas.length; ai++) {
      var ad = disponibles.filter(function (a) { return a.n === pedidas[ai]; })[0];
      if (!ad) return null;
      extra += Number(ad.precio) || 0;
      elegidas.push(ad.n);
    }
    var sufijo = valores.join(", ");
    var conAdic = elegidas.length ? " + " + elegidas.join(" + ") : "";
    var mezcla = r.id === "granizados-dbarrio" && Array.isArray(surtido)
      ? GOMITAS_DBARRIO.filter(function (g) { return surtido.includes(g); }) : [];
    if (mezcla.length) {
      var porcion = findItem(r.id, "gd-gomas");
      if (!porcion || porcion.agotado) return null;
      extra += porcion.p;
      conAdic += " + porción de gomitas (" + mezcla.join(", ") + ", según disponibilidad)";
    }
    // id único por combinación: así "4 alitas BBQ" y "4 alitas Maracuyá" no se mezclan.
    return {
      id: it.id + "--" + slug(sufijo + (elegidas.length ? " mas " + elegidas.join(" ") : "") + (mezcla.length ? " gomitas " + mezcla.join(" ") : "")),
      n: it.n + (sufijo ? " (" + sufijo + ")" : "") + conAdic,
      d: it.d || "",
      p: it.p + extra,
      _combo: true,
      foto: grupos[0]?.opciones?.find(o => o.n === valores[0])?.foto || it.foto || "",
      _base: it.id,
      _surtido: mezcla,
      _elec: valores,
      _adic: elegidas,
    };
  }

  elVistaCarta.addEventListener("change", function (e) {
    if (e.target.matches("[data-vaso-tamano], [data-vaso-gomas], [data-vaso-empaque]")) {
      actualizarVasoDbarrio(e.target.closest("[data-vaso-dbarrio]"));
    }
  });

