  /* ----------------------- Carta del restaurante ------------------ */

  var barraLista;
  function abrirCarta(restId) {
    var r = findRest(restId);
    if (!r) return;
    if (vistaActual !== restId && !MODO_PANEL && !PREVIA && !/^#pedido=/.test(location.hash) && location.hash !== "#r=" + restId) {
      registrarRutaGhost("#r=" + encodeURIComponent(restId));
    }

    vistaActual = restId;
    marcarDestino("restaurantes");

    // Desayuno y almuerzo del día (si el restaurante los publicó hoy)
    var almuerzoBloque = menuHTML(r, "desayuno") + menuHTML(r, "almuerzo");

    var abiertos = _buscaCarta.rest === restId && !_buscaCarta.q && elVistaCarta.querySelector(".carta-grupo")
      ? Array.from(elVistaCarta.querySelectorAll(".carta-grupo[open]"), function (grupo) { return grupo.id; })
      : null;
    if (_buscaCarta.rest !== r.id) _buscaCarta = {rest:r.id, q:"", abiertos:null, categoria:"todas"};
    var categorias = [{id:"todas", nombre:"Todas"}].concat(r.carta.map(function (sec, i) {
      return {id:String(i), nombre:sec.sec};
    }));
    var filtrosCarta = r.id === "granizados-dbarrio" ? "" : '<h2 class="carta-categorias">Categorías</h2><p class="carta-ayuda">Explora nuestro menú</p>' +
      '<nav class="carta-chips" aria-label="Categorías de la carta">' + categorias.map(function (cat) {
        return '<button type="button" class="chip" data-categoria-carta="' + cat.id + '" aria-pressed="' +
          (cat.id === _buscaCarta.categoria) + '">' + iconoCategoriaCarta(cat.nombre) + esc(cat.nombre) + '</button>';
      }).join("") + '</nav>';
    var secciones = "";
    for (var s = 0; s < r.carta.length; s++) {
      var sec = r.carta[s];
      var abierto = abiertos ? abiertos.includes("sec-" + s) : true;
      var platos = "";
      var itemsSeccion = ordenarConFotoPrimero(r, sec.items);
      for (var i = 0; i < itemsSeccion.length; i++) {
        platos += dishHTML(r, itemsSeccion[i], sec.sec, s === 0 && i < 2 ? "eager" : "lazy");
      }
      secciones +=
        '<details class="section carta-grupo" id="sec-' + s + '" data-sec="' + s + '"' + (abierto ? " open" : "") + '>' +
          '<summary class="section__title carta-grupo__titulo">' +
            iconoCategoriaCarta(sec.sec) + '<span class="carta-grupo__nombre">' + esc(sec.sec) + '</span>' +
          '</summary><div class="dishes">' + platos + '</div>' +
        '</details>';
    }

    var buscaCartaHTML = r.id === "granizados-dbarrio" ? "" : '<div class="carta-nav" id="cartaNav"><div class="carta-nav__buscar">' +
      iconoInicio("buscar") + '<input type="search" id="buscaCarta" placeholder="Buscar en ' + esc(r.nombre) +
      '…" aria-label="Buscar en toda la carta" autocomplete="off" enterkeyhint="search" value="' + esc(_buscaCarta.q) + '"></div></div>';
    if (secciones) secciones =
      secciones +
      '<p class="empty" id="cartaVacia" role="status" hidden>No encontramos ese producto. <button type="button" class="btn-link" data-limpiar-carta>Ver toda la carta</button></p>';

    elVistaCarta.innerHTML =
      (r.visible === false && !MODO_PANEL
        ? '<div class="previa-aviso">👁️ <strong>Vista previa.</strong> Este negocio aún no está publicado: los clientes no lo ven en la tienda. Se publica desde el panel.</div>'
        : "") +
      (MODO_PANEL
        ? '<div class="panel-aviso"><span>👁️ <strong>Vista previa de tu negocio.</strong> ' +
            (r.visible === false ? "Aún no está publicado: tus clientes todavía no lo ven. Se publica desde tu panel." : "Así lo ven tus clientes.") + "</span>" +
            '<button type="button" class="btn-primary-sm" data-volver-panel>← Volver a mi panel</button></div>'
        : "") +
      (secciones ? buscaCartaHTML : '') + '<div class="rest-head carta-rest-head">' +
        (r.logo ? '<img class="carta-rest-logo" src="' + esc(r.logo) + '" alt="" width="128" height="96" decoding="async" />' : "") +
        "<div>" +
          '<h1 class="rest-head__name">' + esc(r.nombre) + "</h1>" + botonFavorito(r) +
          (r.cat || r.desc ? '<p class="rest-head__desc">' + esc(r.cat || r.desc) + "</p>" : "") +
          '<div class="rest-head__meta"><span>⏱ ' + esc(r.tiempo) + "</span>" +
            (domicilioVisible() ? '<span class="rest-head__domicilio">🛵 ' + esc(domicilioVisible()) + "</span>" : "") +
            estadoHTML(r) +
            (r.visible === false ? "" : '<button type="button" class="btn-link" data-compartir="' + esc(r.id) + '">Compartir</button>') +
          "</div>" +
        "</div>" +
      "</div>" +
      (promoVigente(r) ? '<div class="promo-carta">🔥 <strong>' + esc(r.promo.texto) + "</strong>" + (r.promo.hasta ? ' <span class="muted">· hasta el ' + esc(r.promo.hasta.slice(8, 10) + "/" + r.promo.hasta.slice(5, 7)) + "</span>" : "") + "</div>" : "") +
      (r.id === "granizados-dbarrio" ? '<figure class="gd-anuncio"><img src="assets/granizados-dbarrio/afiche-960.webp" srcset="assets/granizados-dbarrio/afiche-900.webp 900w, assets/granizados-dbarrio/afiche-960.webp 960w" sizes="(max-width: 1240px) 100vw, 960px" width="960" height="1051" alt="Afiche de Granizados D’Barrio: 8 oz $10.000, 12 oz $13.000 y 16 oz $17.000. Con licor: Ahy Mango (tequila), Terros de Barrio (vodka), Beso Negro, Frutos Rojos (tequila), Smirnoff de Lulo, Cremoso (ron viejo de Caldas) y Flow de Barrio (aguardiente amarillo). Sin licor: Fresa Maracuyá, Mango Biche y Mora Azul." loading="eager" decoding="async"></figure>' : "") +
      (r.id === "granizados-dbarrio" ? "" : especialAtemporalCarta(r)) +
      (r.id === "granizados-dbarrio" ? "" : almuerzoBloque) + (secciones ? filtrosCarta : "") +
      secciones;

    $("#estadoVideo")?.pause();
    elVistaInicio.hidden = true;
    elVistaCarta.hidden = false;
    window.scrollTo(0, 0);
    if (_buscaCarta.q || _buscaCarta.categoria !== "todas") filtrarCarta();
  }

  /* ---------------- Carta: buscador e índice de secciones ---------------- */
  var _buscaCarta = { rest: null, q: "", abiertos: null };

  function iconoCategoriaCarta(nombre) {
    var categoria = norm(nombre);
    var trazos = /helad|postre|maltead/.test(categoria)
      ? '<path d="m7 13 5 9 5-9M7 14a3 3 0 0 1-2-5 6 6 0 0 1 12 0 3 3 0 0 1 0 5c-1 1-3 1-5 0-2 1-4 1-5 0Z"/>'
      : /bebida|limonada|graniz|jugo/.test(categoria)
      ? '<path d="M5 7h14l-2 14H7L5 7Zm8 0 2-5h4M4 7h16"/>'
      : /oblea|waffle/.test(categoria)
      ? '<ellipse cx="12" cy="12" rx="9" ry="6"/><path d="m8 9 7 6m-3-7 6 5M7 13l6-5m-1 8 6-5"/>'
      : '<path d="M3 15a9 9 0 0 1 18 0M2 15h20l-2 4H4l-2-4Z"/><path d="M12 6V4"/>';
    return '<svg class="carta-grupo__icono" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + trazos + '</svg>';
  }

  // "granizado" también encuentra "granizada" y "granizados".
  function raices(t) {
    return t.split(/\s+/).filter(Boolean).map(function (w) {
      if (w.length < 5) return w;
      return w.replace(/(es|s)$/, "").replace(/[aeo]$/, "");
    });
  }
  function coincide(texto, rs) {
    for (var i = 0; i < rs.length; i++) if (texto.indexOf(rs[i]) === -1) return false;
    return true;
  }

  function filtrarCarta(q) {
    if (typeof q === "string") _buscaCarta.q = q;
    var t = norm(String(_buscaCarta.q || "").trim()), rs = raices(t), visibles = 0;
    var grupos = Array.from(elVistaCarta.querySelectorAll(".carta-grupo"));
    if (t && !_buscaCarta.abiertos) {
      _buscaCarta.abiertos = grupos.filter(function (grupo) { return grupo.open; })
        .map(function (grupo) { return grupo.id; });
    }
    grupos.forEach(function (grupo) {
      var n = 0;
      var todaSec = t && coincide(norm(grupo.querySelector(".carta-grupo__nombre").textContent), rs);
      grupo.querySelectorAll("[data-dish]").forEach(function (d) {
        var nom = d.querySelector(".dish__name"), des = d.querySelector(".dish__desc");
        var texto = (nom ? nom.textContent : "") + " " + (des ? des.textContent : "") + " " +
          (d.getAttribute("data-busqueda") || "");
        var ok = !t || todaSec || coincide(norm(texto), rs);
        d.hidden = !ok;
        if (ok) n++;
      });
      grupo.hidden = t ? n === 0 : _buscaCarta.categoria !== "todas" && grupo.dataset.sec !== _buscaCarta.categoria;
      if (t) grupo.open = n > 0;
      else if (_buscaCarta.abiertos) grupo.open = _buscaCarta.abiertos.includes(grupo.id);
      visibles += n;
    });
    if (!t) _buscaCarta.abiertos = null;
    var vacia = document.getElementById("cartaVacia");
    if (vacia) vacia.hidden = visibles > 0;
  }

