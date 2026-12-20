  function pintarExplorador() {
    var paso = recorrido[recorrido.length - 1];
    if (!paso) return;
    var titulo, html;
    switch (paso.vista) {
      case "menus":
        titulo = "Desayunos y almuerzos";
        html = '<div class="sg-categorias">' + Object.entries(categoriasDia).map(function (entry) {
          var k = entry[0], cat = entry[1];
          return '<button type="button" data-categoria-dia="' + k + '">' + imagenInicio('assets/inicio/' + cat[2] + '.webp') +
            '<strong>' + cat[0] + '</strong><small>' + cat[1] + '</small></button>';
        }).join("") + '</div>';
        break;
      case "locales":
        titulo = "Establecimientos";
        html = DATA.map(function (r) { return filaLocal(r); }).join("");
        break;
      case "lista":
        var k = paso.categoria;
        titulo = categoriasDia[k]?.[0] || franjas[k].titulo;
        var locales = restaurantesDia(k);
        var filtro = paso.filtro || "todos";
        var lista = locales.filter(function (r) { return filtro === "todos" || abiertoAhora(r) === (filtro === "abiertos"); });
        var tipo = k === "especial" ? "almuerzo" : MENUS[k] ? k : null;
        html = '<div class="sg-filtros" role="group" aria-label="Disponibilidad">' +
          [['todos','Todos'],['abiertos','Abiertos'],['cerrados','Cerrados']].map(function (f) {
            return '<button type="button" data-lista-filtro="' + f[0] + '" aria-pressed="' + (f[0] === filtro) + '">' + f[1] + '</button>';
          }).join("") + '</div>' + (lista.map(function (r) { return filaLocal(r,tipo); }).join("") ||
          '<p class="sg-vacio">Por ahora no hay ' + (tipo ? 'menús publicados' : 'locales') + ' para esta selección.</p>');
        break;
      case "detalle":
        var r = findRest(paso.id);
        var m = r && menuVigente(r, paso.tipo) && r[paso.tipo];
        titulo = r?.nombre || "Menú del día";
        if (!m) { html = '<p class="sg-vacio">Este menú ya no está disponible.</p>'; break; }
        html = '<div class="sg-detalle"><div class="sg-detalle__meta">' + estadoHTML(r) + botonFavorito(r) + '</div>' +
          (r.carta.some(function (seccion) { return seccion.items.length; })
            ? '<div class="sg-filtros"><span class="sg-tab-actual">Menú del día</span><button type="button" data-solo-platos data-explorar-carta="' +
              esc(r.id) + '">Platos a la carta</button></div>' : '') + (m.foto ? '<div class="sg-detalle__foto">' + imagenInicio(m.foto) + '</div>' : '') +
          '<h3>' + esc(m.titulo || MENUS[paso.tipo].titulo) + '</h3>' +
          (m.desc ? '<p>' + esc(m.desc) + '</p>' : '') + '<b class="sg-precio">' + esc(precioTxt(m.precio)) + '</b>' +
          (m.grupos || []).map(function (g) {
            var opciones = (g.opciones || []).filter(function (o) { return !o.agotado; });
            return '<details><summary>' + esc(g.nombre) + ' <small>(' + opciones.length + ')</small></summary><p>' +
              (opciones.map(function (o) { return esc(o.n); }).join(' · ') || "Agotado") + '</p></details>';
          }).join("") + '<button type="button" class="sg-primario" data-preparar-menu' +
          (abiertoAhora(r) ? '>' + (paso.tipo === "almuerzo" ? "Armar mi corrientazo" : "Armar mi desayuno") : ' disabled>Cerrado') + '</button></div>';
        break;
      case "favoritos":
        titulo = "Mis favoritos";
        html = DATA.filter(function (r) { return favoritosLocales.includes(r.id); }).map(function (r) { return filaLocal(r); }).join("") ||
          '<p class="sg-vacio">Toca el corazón en la carta de un local para guardarlo aquí.</p>';
        break;
      case "promos":
        titulo = "Promociones";
        var anuncios = listaPromos().filter(function (p) { return !p.rest || DATA.some(function (r) { return r.id === p.rest; }); });
        html = anuncios.map(function (p) {
          var local = findRest(p.rest);
          return '<article class="sg-anuncio"><strong>' + esc(p.titulo || "Promoción") + '</strong><p>' + esc(p.texto || "") + '</p>' +
            (local ? '<button class="sg-enlace" data-explorar-carta="' + esc(local.id) + '">Ver ' + esc(local.nombre) + '</button>' : '') + '</article>';
        }).join("") || '<p class="sg-vacio">Por ahora no hay promociones publicadas.</p>';
        break;
      case "ofertas":
        titulo = "Ofertas de los locales";
        html = DATA.filter(promoVigente).map(function (r) {
          return '<article class="sg-anuncio"><strong>' + esc(r.promo.texto) + '</strong>' + filaLocal(r) + '</article>';
        }).join("") || '<p class="sg-vacio">Los locales aún no han publicado ofertas vigentes.</p>';
        break;
      case "cuenta":
        var cliente = leerLS(LS_CLIENTE, {});
        titulo = "Mi cuenta";
        html = '<p class="sg-vacio">Datos de entrega guardados en este dispositivo.</p><form id="sgPerfil">' +
          [['nombre','Nombre','name'],['telefono','WhatsApp','tel'],['barrio','Barrio','address-level3'],['direccion','Dirección','street-address']].map(function (f) {
            return '<label>' + f[1] + '<input class="field__input" name="' + f[0] + '" autocomplete="' + f[2] + '" maxlength="160" ' +
              (f[0] === "telefono" ? 'type="tel" ' : '') + 'value="' + esc(cliente[f[0]] || "") + '"></label>';
          }).join("") + '<button type="submit" class="sg-primario">Guardar datos</button></form><div class="sg-acciones"><button type="button" class="sg-secundario" data-abrir-seguimiento>Mis pedidos y seguimiento</button>' +
          '<button type="button" class="sg-secundario" data-destino="favoritos">Mis favoritos</button>' +
          '<button type="button" class="sg-secundario" data-destino="menus">Desayunos y almuerzos</button>' +
          '<button type="button" class="sg-secundario" data-destino="ofertas">Ofertas de los locales</button>' +
          '<button type="button" class="sg-secundario" data-mas-acciones>Más acciones</button></div>' +
          '<div class="sg-anuncio sg-negocio"><strong>¿Tienes un negocio?</strong><p>Atiende tus pedidos y cambia tu carta, precios y horario.</p>' +
          '<a class="sg-secundario" href="admin.html">Entrar a mi negocio</a><a class="sg-enlace" href="negocios/">Quiero aparecer</a></div>';
        break;
      case "mas":
        titulo = "Servicios Ghost";
        html = '<div class="sg-mas">' + [['buscar','Buscar un plato'],['restaurantes','Restaurantes'],['favoritos','Mis favoritos'],['cuenta','Mi cuenta']].map(function (f) {
          return '<button data-destino="' + f[0] + '">' + iconoInicio(f[0]) + f[1] + '</button>';
        }).join("") + '<button data-abrir-seguimiento>' + iconoInicio('pedido') + 'Seguir mi pedido</button>' +
          '<button data-mas-acciones>' + iconoInicio('mas') + 'Más acciones</button></div>';
        break;
    }
    $("#explorarTitulo").textContent = titulo;
    var cargando = document.documentElement.classList.contains("esperando-nube");
    var contenido = $("#explorarContenido");
    var siguiente = cargando && ["lista","detalle","ofertas","promos","favoritos"].includes(paso.vista)
      ? '<p class="sg-vacio" role="status">Cargando locales…</p>' : html;
    if (paso.vista === "cuenta" || contenido.dataset.marca !== siguiente) {
      contenido.innerHTML = siguiente;
      contenido.dataset.marca = siguiente;
    }
    dialogoExplorar.querySelector("[data-explorar-volver]").hidden = recorrido.length < 2;
  }
  function explorar(paso) {
    if (!dialogoExplorar.open) recorrido = [];
    recorrido.push(paso);
    marcarDestino(["lista","detalle"].includes(paso.vista) ? "menus" : paso.vista);
    pintarExplorador();
    if (!dialogoExplorar.open) dialogoExplorar.showModal();
    dialogoExplorar.scrollTop = 0;
    $("#explorarTitulo").focus({preventScroll:true});
  }
  function irADestino(destino) {
    if (!elSheet.hidden) {
      if (enviandoPedido || destino === "pedido") return;
      closeSheet();
    }
    if (dialogoExplorar.open) dialogoExplorar.close();
    if (destino === "pedido") { openSheet(); return; }
    if (destino === "todosDia") { explorar({vista:"lista", categoria:franjaActual()}); return; }
    if (["inicio","restaurantes","buscar","categorias"].includes(destino)) {
      irAInicio();
      limpiarFiltros();
      marcarDestino(destino);
      if (destino === "restaurantes") explorar({vista:"locales"});
      if (destino === "buscar") elBuscador.focus();
      if (destino === "categorias") irASeccionInicio("categoriasInicio");
    } else explorar({vista:destino});
  }
  dialogoExplorar.addEventListener("close", function () {
    if (!dialogoExplorar.open && elSheet.hidden) marcarDestino(vistaActual ? "restaurantes" : "inicio");
  });
  dialogoExplorar.addEventListener("click", function (e) {
    if (e.target === dialogoExplorar && !e.target.closest("#explorarContenido")) {
      var rect = dialogoExplorar.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialogoExplorar.close();
    }
  });
  dialogoExplorar.addEventListener("submit", function (e) {
    if (e.target.id !== "sgPerfil") return;
    e.preventDefault();
    var form = e.target, datos = Object.fromEntries(new FormData(form));
    if (datos.telefono && !telCol(datos.telefono)) { toast("Revisa el número de WhatsApp."); form.telefono.focus(); return; }
    escribirLS(LS_CLIENTE, Object.assign({}, leerLS(LS_CLIENTE, {}), datos));
    if ($("#pedidoForm")) renderSheet(datos);
    dialogoExplorar.close(); toast("Datos de entrega guardados.");
  });
  function accionInicio(t) {
    var b = t.closest("[data-destino],[data-franja],[data-categoria-dia],[data-lista-filtro],[data-menu-detalle],[data-preparar-menu],[data-explorar-carta],[data-favorito],[data-explorar-cerrar],[data-explorar-volver],[data-abrir-seguimiento],[data-mas-acciones],[data-novedades]");
    if (!b) return false;
    var d = b.dataset;
    if (d.destino) irADestino(d.destino);
    else if (d.franja) { franjaElegida = d.franja; renderMenuDia(); }
    else if (d.categoriaDia) explorar({vista:"lista", categoria:d.categoriaDia});
    else if (d.listaFiltro) {
      recorrido[recorrido.length-1].filtro = d.listaFiltro;
      pintarExplorador();
      dialogoExplorar.querySelector('[data-lista-filtro="' + d.listaFiltro + '"]').focus();
    }
    else if (d.menuDetalle) explorar({vista:"detalle", id:d.menuDetalle, tipo:d.tipo});
    else if (b.hasAttribute("data-preparar-menu")) {
      var paso = recorrido[recorrido.length-1];
      dialogoExplorar.close(); abrirMenuVentana(paso.id, paso.tipo);
    }
    else if (d.explorarCarta) {
      if (dialogoExplorar.open) dialogoExplorar.close();
      abrirCarta(d.explorarCarta);
      if (b.hasAttribute("data-solo-platos")) $("#cartaNav")?.scrollIntoView({block:"start"});
    }
    else if (d.favorito) alternarFavorito(d.favorito);
    else if (b.hasAttribute("data-explorar-volver")) { recorrido.pop(); pintarExplorador(); $("#explorarTitulo").focus(); }
    else if (b.hasAttribute("data-abrir-seguimiento")) { dialogoExplorar.close(); abrirSeguimiento(""); }
    else if (b.hasAttribute("data-mas-acciones")) { dialogoExplorar.close(); abrirFab(); }
    else if (b.hasAttribute("data-novedades")) mostrarEstado(0);
    else dialogoExplorar.close();
    return true;
  }

