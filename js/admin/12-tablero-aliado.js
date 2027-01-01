  function enlaceTienda(id) { return location.href.replace(/admin\.html.*$/, "index.html") + "#r=" + encodeURIComponent(id); }
  function fechaBonita(iso) {
    try { return new Date(iso + "T12:00:00-05:00").toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" }); }
    catch (e) { return iso; }
  }
  function reemplazarEnMemoria(copia) {
    for (var i = 0; i < restaurantes.length; i++) {
      if (restaurantes[i].id === copia.id) { restaurantes[i] = JSON.parse(JSON.stringify(copia)); return; }
    }
  }

  function abrirAli(titulo, html) {
    $("#aliTitle").textContent = titulo;
    elAliBody.innerHTML = html;
    elAli.hidden = false;
    elAliBody.scrollTop = 0;
    document.body.classList.add("no-scroll");
  }
  async function cerrarAli() {
    if (!elAli || elAli.hidden) return;
    if (dispTimer) { clearTimeout(dispTimer); dispTimer = null; await guardarDisp(); }
    if (dispGuardando) await dispGuardando;
    elAli.hidden = true;
    liberarFotoEstado();
    elAliBody.innerHTML = "";
    dispCopia = null;
    document.body.classList.remove("no-scroll");
    pintarLista();
  }

  function horarioHoyTexto(r) {
    var h = r.horario;
    if (!h || !Object.keys(h).some(function (k) { return h[k]; })) return "Sin horario: en la tienda sale “Horario por confirmar”";
    var dia = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"][new Date(hoyISO() + "T12:00:00-05:00").getDay()];
    var x = h[dia];
    return x ? "Horario de hoy: " + x.abre + " a " + x.cierra : "Según tu horario, hoy no abres";
  }

  function tileWa(r) {
    var n = window.Store.normalizarWhatsapp(r.whatsapp);
    return '<button type="button" class="tile' + (n ? " tile--on" : "") + '" data-editar="' + esc(r.id) + '" data-ir-wa>' +
      '<span class="tile__ico">' + gaIcon("phone") + '</span><strong>WhatsApp de pedidos</strong><small>' +
      (n ? "Tus pedidos te llegan al " + esc(n.replace(/^57/, "")) : "Pon tu número y recibe tus pedidos directo") + "</small></button>";
  }

  function tile(ico, titulo, detalle, attr, valor, destacado) {
    return '<button type="button" class="tile' + (destacado === "falta" ? " tile--falta" : destacado ? " tile--on" : "") + '" ' + attr + '="' + esc(valor) + '">' +
      '<span class="tile__ico">' + gaIcon(ico) + "</span>" +
      "<strong>" + esc(titulo) + "</strong><small>" + esc(detalle) + "</small></button>";
  }

  function tableroAtemporalHTML(r) {
    var items = (r.carta || []).flatMap(function(sec){return sec.items || [];});
    var foto = items.find(function(it){return it.foto && /manzana.*ginger/i.test(it.n);}) || items.find(function(it){return it.foto && /ginger|latte/i.test(it.n);});
    var abierto = r.abierto !== false, agotados = items.filter(function(it){return it.agotado;}).length;
    return '<section class="at-home" style="grid-column:1/-1"><div class="at-home-hero"><div class="at-home-copy"><p>ATEMPORAL COFFEE · MI NEGOCIO</p><h1>Bienvenido a tu espacio</h1><p>Gestiona tu carta, tus pedidos y lo que tus clientes ven en Servicios Ghost.</p><button type="button" class="at-home-cta" data-tab-ir="especial">Personalizar especial de la semana</button></div>' +
      (foto ? '<img class="at-home-image" src="' + esc(foto.foto) + '" alt="' + esc(foto.n) + '">' : '') + '</div>' +
      '<div class="at-home-kpis"><div class="at-home-kpi"><small>Productos en carta</small><strong>' + items.length + '</strong></div><div class="at-home-kpi"><small>Productos agotados</small><strong>' + agotados + '</strong></div><div class="at-home-kpi"><small>Estado del negocio</small><strong>' + (abierto ? 'Abierto' : 'Cerrado') + '</strong></div></div>' +
      '<div class="tablero__estado' + (abierto ? ' tablero__estado--on' : '') + '"><div><strong>' + (abierto ? 'Recibiendo pedidos' : 'Cerrado temporalmente') + '</strong><small>' + esc(horarioHoyTexto(r)) + '</small></div><button type="button" class="' + (abierto ? 'btn-danger' : 'btn-primary') + '" data-ali-abrir="' + esc(r.id) + '">' + (abierto ? 'Cerrar ahora' : 'Abrir ahora') + '</button></div>' +
      '<h2>Pedidos y clientes</h2><div class="at-home-tools">' +
      tile("cart","Pedidos","Gestiona tus pedidos en tiempo real","data-tab-ir","pedidos") + tileWa(r) + tile("share","Compartir mi carta","Enlace y código QR","data-ali-compartir",r.id) + tile("chart","Mis ventas","Consulta pedidos y ventas","data-ali-ventas",r.id) +
      '</div><h2>Tu carta y promociones</h2><div class="at-home-tools">' +
      tile("bolt","Disponibilidad rápida","Precios y productos agotados","data-ali-disp",r.id,agotados>0) + tarjetaEstado(r) + tile("megaphone","Mi promoción","Destaca una oferta","data-ali-promo",r.id) + tile("cloche","Menú del día","Desayunos y almuerzos","data-tab-ir","almuerzos") + tile("edit","Editar mi carta","Fotos, precios y horarios","data-editar",r.id) + tile("star","Especial de la semana","Personaliza tu espacio en portada","data-tab-ir","especial") +
      '</div><div class="inline-actions"><a class="btn-copy" href="' + esc(urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener">Ver mi carta</a><button type="button" class="btn-copy" data-editar="' + esc(r.id) + '">Editar perfil y portada</button></div></section>';
  }

  function tableroAliadoHTML(r) {
    var abierto = r.abierto !== false;
    var agotados = 0;
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (it.agotado) agotados++; }); });
    var platos = contarPlatos(r);
    var hoyMenu = [menuHoy(r, "desayuno") ? "Desayuno" : "", almuerzoHoy(r) ? "Almuerzo" : ""].filter(Boolean).join(" y ");
    var logo = r.logo
      ? LogoGhost.recuadro(r, "negocio-head__logo", { mosaico: true })
      : '<div class="negocio-head__logo negocio-head__logo--vacio" style="background:' + esc(r.color || "#3b82f6") + '">' + esc(iniciales(r.nombre)) + "</div>";
    var sinFoto = platosSinFoto(r).length, conHorario = tieneHorario(r);
    return '<section class="tablero" style="grid-column:1/-1">' +
        // 1) Quién es el negocio y las acciones principales.
        '<header class="negocio-head">' + logo +
          '<div class="negocio-head__info">' +
            '<h3 class="negocio-head__nombre">' + esc(r.nombre) +
              (r.visible === false ? ' <span class="estado-badge estado-badge--preparando">Sin publicar</span>' : "") + "</h3>" +
            '<p class="muted negocio-head__meta">' + esc(r.cat) + " · " + platos + (platos === 1 ? " producto" : " productos") +
              (agotados ? ' · <span class="falta-precio">' + agotados + " agotado(s)</span>" : "") + "</p>" +
          "</div>" +
          '<div class="negocio-head__acc">' +
            '<button type="button" class="btn-primary" data-editar="' + esc(r.id) + '">Editar mi carta</button>' +
            '<a class="btn-copy" href="' + esc(urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener">Ver</a>' +
          "</div>" +
        "</header>" +
        // 2) ¿Está recibiendo pedidos ahora?
        '<div class="tablero__estado' + (abierto ? " tablero__estado--on" : "") + '">' +
          "<div><strong>" + (abierto ? "Recibiendo pedidos" : "Cerrado temporalmente") + "</strong>" +
            "<small>" + esc(horarioHoyTexto(r)) + (r.visible === false ? " · Aún no publicado en la tienda" : "") + "</small></div>" +
          '<button type="button" class="' + (abierto ? "btn-danger" : "btn-primary") + '" data-ali-abrir="' + esc(r.id) + '">' +
            (abierto ? "Cerrar ahora" : "Abrir ahora") + "</button>" +
        "</div>" +
        // 3) Lo que falta para vender; desaparece cuando está completo.
        bienvenidaAliadoHTML(r) +
        // 4) Herramientas: primero lo de todos los días.
        '<div class="tablero__grupo">' +
          '<h4 class="tablero__rotulo">Todos los días</h4>' +
          '<div class="tablero__grid">' +
            tile("bolt", "Agotados y precios", agotados ? agotados + " agotado(s) ahora" : "Apaga lo que se acabó y cambia precios", "data-ali-disp", r.id, agotados > 0) +
            tile("calendar", "Mi horario", conHorario ? horarioHoyTexto(r) : "Te falta ponerlo. Toca aquí", "data-ali-horario", r.id, !conHorario && "falta") +
            tile("cart", "Pedidos", "Mira y avanza los pedidos que llegan", "data-tab-ir", "pedidos") +
            tile("image", "Fotos de productos", sinFoto ? (sinFoto === 1 ? "Falta la foto de 1 producto" : "Faltan fotos de " + sinFoto + " productos") : "Todos tienen foto", "data-ali-fotos", r.id, sinFoto > 0) +
          "</div>" +
        "</div>" +
        '<div class="tablero__grupo">' +
          '<h4 class="tablero__rotulo">Para vender más</h4>' +
          '<div class="tablero__grid">' +
            tileWa(r) +
            tile("share", "Compartir mi carta", "Enlace y código QR para redes y mesas", "data-ali-compartir", r.id) +
            tile("chart", "Mis ventas", "Pedidos, ventas y lo que más se vende", "data-ali-ventas", r.id) +
            tarjetaEstado(r) +
            tile("megaphone", "Mi promoción", promoVigente(r) ? "“" + r.promo.texto + "”" + (r.promo.hasta ? " · hasta " + fechaBonita(r.promo.hasta) : "") : "Destaca una oferta en tu tarjeta", "data-ali-promo", r.id, promoVigente(r)) +
            tile("cloche", "Menú del día", hoyMenu ? hoyMenu + ": publicado hoy" : "Publica tu desayuno o almuerzo de hoy", "data-tab-ir", "almuerzos", !!hoyMenu) +
          "</div>" +
        "</div>" +
        '<div class="tablero__grupo">' +
          '<h4 class="tablero__rotulo">Tu negocio</h4>' +
          '<div class="tablero__grid">' +
            tile("store", "Foto de portada", r.logo ? "Cámbiala o acomódala" : "Aún no tienes: súbela aquí", "data-editar", r.id, !r.logo) +
            tile("box", "Empaques", "Empaques que elige el cliente y su costo", "data-tab-ir", "empaques") +
          "</div>" +
        "</div>" +
      "</section>";
  }


