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
      case "chats":
        titulo = "Ghost Chat";
        html = chatsHTML();
        if (DATA.some(function (r) { return chatDisponible[r.id] === undefined; }))
          revisarChats().then(function () { var u = recorrido[recorrido.length - 1]; if (dialogoExplorar.open && u && u.vista === "chats") pintarExplorador(); });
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
      case "favoritos":
        titulo = "Mis favoritos";
        html = DATA.filter(function (r) { return favoritosLocales.includes(r.id); }).map(function (r) { return filaLocal(r); }).join("") ||
          '<p class="sg-vacio">Toca el corazón en la carta de un local para guardarlo aquí.</p>';
        break;
      case "promos":
        titulo = "Promociones";
        var anuncios = listaPromos().filter(function (p) { return !p.rest || DATA.some(function (r) { return r.id === p.rest; }); });
        // Pestañas por local, como la vitrina: Todas y cada local con promoción.
        var localesPromo = DATA.filter(function (r) { return anuncios.some(function (p) { return p.rest === r.id; }); });
        var filtroPromo = paso.filtro || "todas";
        var vistos = anuncios.filter(function (p) { return filtroPromo === "todas" || p.rest === filtroPromo; });
        html = (localesPromo.length > 1 ? '<div class="sg-pestanas" role="group" aria-label="Filtrar por local">' +
          [["todas", "Todas"]].concat(localesPromo.map(function (r) { return [r.id, nombreCorto(r)]; })).map(function (f) {
            return '<button type="button" data-promo-filtro="' + esc(f[0]) + '" aria-pressed="' + (f[0] === filtroPromo) + '">' + esc(f[1]) + "</button>";
          }).join("") + "</div>" : "") +
          (vistos.map(function (p) {
            var local = findRest(p.rest), foto = local && fotoPortadaCarta(local);
            return '<article class="sg-anuncio">' +
              (foto ? '<div class="sg-anuncio__foto"><img src="' + esc(foto) + '"' + encuadreHTML(foto) + ' alt="" loading="lazy" decoding="async">' +
                '<span class="sg-anuncio__local">' + logoMini(local) + esc(local.nombre) + "</span></div>" : "") +
              "<strong>" + esc(p.titulo || "Promoción") + "</strong><p>" + esc(p.texto || "") + "</p>" +
              (local ? '<button class="sg-primario sg-anuncio__ir" data-explorar-carta="' + esc(local.id) + '">Ver en ' + esc(nombreCorto(local)) + "</button>" : "") + "</article>";
          }).join("") || '<p class="sg-vacio">Por ahora no hay promociones publicadas.</p>');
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
          '<a class="sg-secundario" href="https://wa.me/' + WHATSAPP + '" target="_blank" rel="noopener">Escribir por WhatsApp</a>' +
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
    var siguiente = cargando && ["lista","ofertas","promos","favoritos"].includes(paso.vista)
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
    marcarDestino(paso.vista === "lista" ? "menus" : paso.vista);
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
    if (destino === "seguimiento") { marcarDestino("seguimiento"); abrirSeguimiento(""); return; }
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
    var b = t.closest("[data-destino],[data-franja],[data-categoria-dia],[data-lista-filtro],[data-promo-filtro],[data-menu-detalle],[data-explorar-carta],[data-favorito],[data-explorar-cerrar],[data-explorar-volver],[data-abrir-seguimiento],[data-mas-acciones],[data-novedades]");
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
    else if (d.promoFiltro) {
      recorrido[recorrido.length-1].filtro = d.promoFiltro;
      pintarExplorador();
      dialogoExplorar.querySelector('[data-promo-filtro="' + d.promoFiltro + '"]').focus();
    }
    else if (d.menuDetalle) {
      if (dialogoExplorar.open) dialogoExplorar.close();
      abrirMenuVentana(d.menuDetalle, d.tipo);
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

