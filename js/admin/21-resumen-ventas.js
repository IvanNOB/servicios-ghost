  function seleccionarVitrinaGeneral() {
    if (perfil?.rol !== "admin") return;
    var portada = gaVitrinaVista === "portada";
    $("#vitrinaPrincipal").hidden = portada;
    $("#tabRestaurantes").hidden = !portada;
    var especial = $("#vitrinaHerramientas #ajEspecialAtemporal");
    var mantenimiento = $("#ajMantenimiento");
    if (especial) especial.hidden = gaVitrinaVista !== "especial";
    if (mantenimiento) mantenimiento.hidden = gaVitrinaVista !== "mantenimiento";
  }
  document.addEventListener("click",function(e){
    if(perfil?.rol!=="admin")return;
    if(e.target.closest("[data-ga-mapa]")){abrirMapaGhost();return;}
    if(e.target.closest("[data-ga-alertas]")){document.querySelector(".ga-alert-card")?.scrollIntoView({behavior:"smooth",block:"center"});return;}
    var v=e.target.closest("[data-ga-vitrina]");
    if (v) { cambiarTab("vitrina", v.dataset.gaVitrina); window.scrollTo(0,0); return; }
    if(e.target.closest("[data-ga-menu]")){var menu=$("#gaMenu");if(menu)menu.click();return;}
    var f=e.target.closest("[data-ga-settings]");if(f){gaAjustesVista=f.dataset.gaSettings; if(tabActual()!=="ajustes")cambiarTab("ajustes");else seleccionarAjustesGeneral();return;}
  });
  function seleccionarAjustesGeneral(){
    if(perfil?.rol!=="admin")return;
    var cont=$("#contAjustes");if(!cont||!$("#ajBarrios"))return;
    var vistas=[["horarios","Horarios",$("#contHorarios")],["general","Portada del enlace",$("#ajPortada")],["tarifas","Tarifas y comisión",$("#ajBarrios").closest(".aj-card"),$("#ajComision")?.closest(".aj-card")],["promos","Promociones de inicio",$("#ajPromos")?.closest(".aj-card")],["permisos","Permisos y aliados",$("#ajAliados")?.closest(".aj-card")]];
    var tabs=cont.querySelector(".ga-subnav");
    if(!tabs){tabs=document.createElement("div");tabs.className="ga-subnav";cont.prepend(tabs);}
    tabs.innerHTML=vistas.map(v=>'<button type="button" data-ga-settings="'+v[0]+'" aria-pressed="'+(v[0]===gaAjustesVista)+'">'+v[1]+'</button>').join("");
    vistas.forEach(v=>v.slice(2).forEach(el=>{if(el)el.hidden=v[0]!==gaAjustesVista;}));
  }
  function gaIcon(name){
    var paths={
      menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',phone:'<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
      chat:'<path d="M21 11.5a8.4 8.4 0 0 1-12.5 7.4L3 21l2-5.500A8.500 8.500 0 1 1 21 11.500Z"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.700 10.600 6.600-4M8.700 13.400l6.600 4"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>',
      mapa:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
      home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',cart:'<path d="M2 3h3l3 13h12l3-10H6M9 20h.01M19 20h.01"/><circle cx="9" cy="20" r="1.5"/><circle cx="19" cy="20" r="1.5"/>',
      bike:'<circle cx="5" cy="18" r="4"/><circle cx="19" cy="18" r="4"/><path d="m5 18 5-9 5 9h4l-4-13h4M8 9h5"/>',store:'<path d="M3 9l3-6h12l3 6M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9zM5 15v7h14v-7M10 22v-6h4v6"/>',cloche:'<path d="M2 18h20M4 16a8 8 0 0 1 16 0M12 5v2M2 21h20"/>',
      image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 3-3 5 5"/>',play:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',chart:'<path d="M4 20V12M10 20V7M16 20V3M22 20H2"/>',users:'<circle cx="9" cy="7" r="3"/><path d="M2 20v-3a7 7 0 0 1 14 0v3M17 4a3 3 0 0 1 0 6M22 20v-3a6 6 0 0 0-4-5"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m9 2-1 4-4 1-2 4 3 3-1 4 4 3 4-2 4 2 4-3-1-4 3-3-2-4-4-1-1-4z"/>',tag:'<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1"/>',shield:'<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6"/>',alert:'<path d="M12 3 2 21h20zM12 9v5M12 17h.01"/>',box:'<path d="m12 2 10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',book:'<path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1zM12 5v16"/>',megaphone:'<path d="m3 9 15-6v18L3 15zM3 9v6H1V9zM6 16l2 6h4l-2-5M21 9v6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18"/>',tool:'<path d="m14 7 4-4a6 6 0 0 1-7 8L3 19l2 2 8-8a6 6 0 0 0 8-7l-4 4z"/>',bell:'<path d="M4 17h16l-2-3V8a6 6 0 0 0-12 0v6zM10 21h4"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',plus:'<path d="M12 4v16M4 12h16"/>'};
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.box)+'</svg>';
  }
  function resumenAdminHTML(lista){
    var v=calcularVentas(lista), activos=lista.filter(p=>!["cancelado","entregado"].includes(p.estado)), recibidos=activos.filter(p=>p.estado==="recibido"), reparto=activos.filter(p=>["listo","en-camino"].includes(p.estado));
    var locales=restaurantes.filter(r=>r.visible!==false), abiertos=locales.filter(r=>r.abierto!==false), agotados=locales.reduce((n,r)=>n+(r.carta||[]).reduce((m,sec)=>m+(sec.items||[]).filter(it=>it.agotado).length,0),0), sinPrecio=locales.reduce((n,r)=>n+contarSinPrecio(r),0);
    var dia=new Intl.DateTimeFormat("es-CO",{dateStyle:"full",timeZone:"America/Bogota"}).format(new Date());
    function link(t,tab){return '<button type="button" class="ga-link" data-tab-ir="'+tab+'">'+t+'</button>';}
    function card(cls,ico,title,tab,html){return '<section class="ga-card '+cls+'"><header><h3><i>'+gaIcon(ico)+'</i>'+title+'</h3>'+(tab?link(tab==="ventas"?"Ver ventas":"Ver todos",tab):"")+'</header>'+html+'</section>';}
    var rows=lista.slice().sort((a,b)=>new Date(b.creado_en)-new Date(a.creado_en)).slice(0,5).map(function(p){var nombres=Array.from(new Set((p.items||[]).map(it=>it.restaurante||it.restaurante_id).filter(Boolean)));return '<tr><td><b>'+esc(p.cliente?.nombre||"Sin nombre")+'</b><small>'+esc(p.codigo||"")+'</small></td><td>'+esc(nombres.join(", ")||"—")+'</td><td>'+esc(money((Number(p.total)||0)+(Number(p.cliente?.domicilio)||0)))+'</td><td><span class="ga-status ga-status-'+esc(p.estado)+'">'+esc(ESTADO_LABEL[p.estado]||p.estado)+'</span></td><td>'+botonAbrirPedido(p)+'</td></tr>';}).join("");
    var tabla='<div class="ga-table-wrap"><table class="ga-table"><thead><tr><th>Cliente</th><th>Negocio</th><th>Total</th><th>Estado</th><th></th></tr></thead><tbody>'+(rows||'<tr><td colspan="5" class="ga-empty-row">No hay pedidos de hoy.</td></tr>')+'</tbody></table></div>';
    var sinResp=recibidos.filter(pedidoSinRespuesta).length;
    var avisos=[["Pedidos sin respuesta hace más de "+MINUTOS_SIN_RESPUESTA+" min",sinResp,'data-tab-ir="pedidos"'],["Pedidos nuevos",recibidos.length-sinResp,'data-tab-ir="pedidos"'],["Negocios sin horario",localesSinHorario().length,'data-ga-settings="horarios"'],["Productos agotados",agotados,'data-tab-ir="restaurantes"'],["Productos sin precio",sinPrecio,'data-tab-ir="restaurantes"']].filter(a=>a[1]);
    var kpis=[["cart","Pedidos del día",v.pedidos,"No cancelados","pedidos"],["bike","Pedidos en reparto",reparto.length,"Listos o en camino","repartos"],["store","Establecimientos habilitados",abiertos.length+" / "+locales.length,(locales.length-abiertos.length)+(locales.length-abiertos.length===1?" cerrado":" cerrados"),"restaurantes"],["alert","Alertas pendientes",avisos.length,avisos.length===1?"Tema por revisar":"Temas por revisar","alertas"]];
    var alertas=avisos.length?avisos.map(a=>'<button class="ga-alert" '+a[2]+'><span>'+esc(a[0])+'</span><b>'+a[1]+'</b></button>').join(""):'<p class="ga-empty">Sin alertas de operación.</p>';
    var localesHTML=abiertos.length?'<div class="ga-local-grid">'+abiertos.slice(0,5).map(r=>'<button type="button" class="ga-local-tile" data-tab-ir="restaurantes"><i class="ga-live-dot"></i>'+(r.logo?'<img loading="lazy" src="'+esc(r.logo)+'" alt="">':'<span class="ga-local-inicial">'+esc(iniciales(r.nombre))+'</span>')+'<b>'+esc(r.nombre)+'</b></button>').join("")+'<button class="ga-local-tile" data-tab-ir="restaurantes"><b>Ver todos</b></button></div>':'<p class="ga-empty">No hay establecimientos habilitados.</p>';
    var repHTML=reparto.length?reparto.slice(0,3).map(p=>'<div class="ga-local"><span><b>'+esc(p.cliente?.nombre||p.codigo||"Pedido")+'</b><small>'+esc(p.cliente?.barrio||p.codigo||"")+'</small></span><span class="ga-status ga-status-'+esc(p.estado)+'">'+esc(ESTADO_LABEL[p.estado])+'</span></div>').join(""):'<div class="ga-reparto-empty">'+gaIcon("bike")+'<span>No hay pedidos listos ni en camino hoy.</span></div>';
    var acciones=[["cart","Gestionar pedidos","data-tab-ir","pedidos"],["book","Gestionar carta","data-acceso","disp"],["image","Subir estado","data-acceso","estado"],["megaphone","Crear promoción","data-acceso","promo"],["settings","Ajustes","data-tab-ir","ajustes"]];
    var horas=Array(24).fill(0);lista.filter(p=>p.estado!=="cancelado").forEach(p=>{var h=Number(new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hourCycle:"h23",timeZone:"America/Bogota"}).format(new Date(p.creado_en)));if(Number.isInteger(h)&&h>=0&&h<24)horas[h]+=Number(p.total)||0;});
    var acum=0, vals=horas.map(x=>(acum+=x)), max=Math.max(1,...vals), puntos=vals.map((x,i)=>(i*300/23).toFixed(1)+","+(76-x/max*65).toFixed(1)).join(" ");
    var grafico='<svg class="ga-sales-chart" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Valor de los pedidos acumulado por hora"><defs><linearGradient id="gaArea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e7b22c" stop-opacity=".55"/><stop offset="1" stop-color="#e7b22c" stop-opacity=".03"/></linearGradient></defs><polygon points="0,80 '+puntos+' 300,80" fill="url(#gaArea)"/><polyline points="'+puntos+'" fill="none" stroke="#f7ce59" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
    return '<div class="ga-overview"><div class="ga-overview-heading"><div><h1>Resumen de operación</h1><p>Hoy, '+esc(dia)+'</p></div><button type="button" class="ga-refresh" data-tab-ir="resumen">Actualizar</button></div><div class="ga-kpis">'+kpis.map(k=>'<button type="button" class="ga-kpi ga-kpi-'+k[0]+'" '+(k[4]==="alertas"?'data-ga-alertas':'data-tab-ir="'+k[4]+'"')+'><i>'+gaIcon(k[0])+'</i><span><small>'+k[1]+'</small><strong>'+esc(k[2])+'</strong><em>'+k[3]+'</em></span></button>').join("")+'</div><div class="ga-overview-grid">'+card("ga-orders","cart","Pedidos del día","pedidos",tabla)+'<div class="ga-col ga-right">'+card("ga-delivery","users","Pedidos en reparto","repartos",repHTML)+card("ga-business","store","Establecimientos habilitados","restaurantes",localesHTML)+'</div>'+card("ga-sales-card","chart","Ventas del día","ventas",'<div class="ga-sales"><div><strong>'+esc(money(v.ventas+v.ventasPendientes))+'</strong><span>'+v.pedidos+(v.pedidos===1?' pedido · ':' pedidos · ')+v.entregados+' con entrega confirmada</span></div>'+grafico+'</div>')+card("ga-actions-card","bolt","Acciones rápidas",null,'<div class="ga-actions">'+acciones.map(a=>'<button type="button" '+a[2]+'="'+a[3]+'"><i>'+gaIcon(a[0])+'</i>'+a[1]+'</button>').join("")+'</div>')+card("ga-alert-card","alert","Atención requerida",null,alertas)+'</div></div>';
  }
  function botonAbrirPedido(p){return '<button type="button" class="ga-eye" data-ped-abrir="'+esc(p.codigo||"")+'" aria-label="Abrir pedido '+esc(p.codigo||"")+'">'+gaIcon("eye")+'</button>';}
  // Lleva a Pedidos con ese pedido ya buscado.
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-ped-abrir]");if(!b)return;
    $("#pedGrupo").value="todos";pedFecha="todos";pedEstado="todos";pedHora="todas";pedRest="";
    $("#pedBuscar").value=b.dataset.pedAbrir;pedBusca=textoBusquedaAdmin(b.dataset.pedAbrir);
    cambiarTab("pedidos");window.scrollTo(0,0);
  });
  function filaContacto(tel,extra){return '<div class="ped-enlaces">'+(tel?enlaceTarjeta("https://wa.me/"+telWa(tel),"chat","WhatsApp")+enlaceTarjeta("tel:+"+telWa(tel),"phone","Llamar"):"")+(extra||"")+'</div>';}
  async function cargarOperacion(tipo, panel) {
    if (perfil?.rol !== "admin") return;
    if(tipo==="resumen"){
      var version=++gaResumenVersion;
      panel.innerHTML='<h2 class="panel__title">Resumen de operación</h2><p role="status">Consultando pedidos…</p>';
      try{
        var hoy=await Store.listarPedidos("todos",desdeRango("hoy"),"codigo,estado,total,creado_en,items,cliente");
        if(version===gaResumenVersion&&!panel.hidden&&perfil?.rol==="admin")panel.innerHTML=resumenAdminHTML(hoy);
      }catch(e){if(version===gaResumenVersion&&!panel.hidden)panel.innerHTML='<h2>Resumen de operación</h2><p>No se pudieron cargar los datos.</p><button class="btn-copy" data-tab-ir="resumen">Reintentar</button>';}
      return;
    }
    var titulo = {resumen:"Resumen de operación",repartos:"Pedidos para reparto",clientes:"Clientes de los últimos 7 días"}[tipo];
    var cabecera = '<h2 class="panel__title">' + titulo + '</h2>';
    panel.innerHTML = cabecera + '<p role="status">Consultando pedidos…</p>';
    try {
      var lista = tipo === "repartos"
        ? (await Promise.all(["listo","en-camino"].map(estado=>Store.listarPedidos(estado,null,"codigo,estado,creado_en,total,cliente,items")))).flat()
        : await Store.listarPedidos("todos",desdeRango("7"),tipo === "clientes" ? "nombre:cliente->>nombre,tel:cliente->>telefono" : "estado,total,creado_en,items");
      if (panel.hidden || perfil?.rol !== "admin") return;
      if (tipo === "resumen") {
        var v = calcularVentas(lista);
        panel.innerHTML = cabecera + '<p>Últimos 7 días</p><div class="kpis">' +
          [["Pedidos",v.pedidos],["En curso",v.pendientes],["Entregados",v.entregados],["Ventas entregadas",money(v.ventas)]].map(([k,n])=>
            '<div class="kpi"><span>'+k+'</span><strong class="kpi__val">'+esc(n)+'</strong></div>').join("")+'</div>';
      } else if (tipo === "clientes") {
        var clientes = new Map();
        lista.forEach(function(p){
          var key = p.tel || p.nombre;
          if (!key) return;
          var c = clientes.get(key) || {nombre:p.nombre || "Cliente",tel:p.tel,n:0};
          c.n++; clientes.set(key,c);
        });
        panel.innerHTML = cabecera + (clientes.size ? '<ul class="dir-operacion">'+Array.from(clientes.values()).sort((a,b)=>b.n-a.n).map(c=>'<li><span><b>'+esc(c.nombre)+'</b><small>'+c.n+(c.n===1?' pedido':' pedidos')+'</small></span>'+filaContacto(c.tel)+'</li>').join("")+'</ul>' : '<p>Todavía no hay clientes con pedidos en este periodo.</p>');
      } else {
        panel.innerHTML = cabecera + (lista.length ? '<ul class="dir-operacion">'+lista.map(p=>'<li><span><b>'+esc(p.cliente?.nombre||p.codigo)+'</b><small>'+esc([p.cliente?.barrio,p.cliente?.direccion].filter(Boolean).join(" · ")||"Sin dirección")+'</small><small>'+esc(money((Number(p.total)||0)+(Number(p.cliente?.domicilio)||0)))+' · '+esc(p.codigo)+'</small><span class="ga-status ga-status-'+esc(p.estado)+'">'+esc(ESTADO_LABEL[p.estado])+'</span></span>'+filaContacto(p.cliente?.telefono,'<button type="button" class="ped-enlace" data-ped-abrir="'+esc(p.codigo)+'">Abrir</button>')+'</li>').join("")+'</ul>' : '<p>No hay pedidos listos ni en camino.</p>') + '<button class="btn-copy" data-tab-ir="pedidos">Gestionar pedidos</button>';
      }
    } catch (e) {
      panel.innerHTML = cabecera + '<p>No se pudieron cargar los datos.</p><button class="btn-copy" data-tab-ir="'+tipo+'">Reintentar</button>';
    }
  }

  function calcularVentas(lista) {
    // Lo cobrado (ventas, comisión, domicilios) = SOLO pedidos marcados "Entregado".
    // "valor" = todo lo pedido que no se canceló, esté o no marcado.
    // Lo demás (popularidad, horas pico) cuenta todo lo que no se canceló.
    var r = { pedidos: 0, cancelados: 0, entregados: 0, ventas: 0, domicilios: 0,
      pendientes: 0, ventasPendientes: 0,
      porRest: {}, porPlato: {}, porDia: {}, porHora: new Array(24).fill(0) };
    lista.forEach(function (p) {
      if (p.estado === "cancelado") { r.cancelados++; return; }
      r.pedidos++;
      var entregado = p.estado === "entregado";
      if (!entregado) { r.pendientes++; r.ventasPendientes += Number(p.total) || 0; }
      if (entregado) {
        r.entregados++;
        r.ventas += Number(p.total) || 0;
        var c = p.cliente || {};
        if (typeof c.domicilio === "number") r.domicilios += c.domicilio;
      }
      var dia = fechaColombia(new Date(p.creado_en));
      r.porDia[dia] = (r.porDia[dia] || 0) + (Number(p.total) || 0);
      try {
        var h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Bogota", hour: "2-digit", hourCycle: "h23" })
          .format(new Date(p.creado_en))) % 24;
        r.porHora[h]++;
      } catch (e) { r.porHora[new Date(p.creado_en).getHours()]++; }
      var restEnPedido = {};
      (p.items || []).forEach(function (it) {
        var rid = it.restaurante_id || it.restaurante || "?";
        var R = r.porRest[rid] || (r.porRest[rid] = { nombre: it.restaurante || rid, recibidos: 0, valor: 0, pedidos: 0, unidades: 0, ventas: 0 });
        R.valor += Number(it.subtotal) || 0;
        if (entregado) {
          R.unidades += Number(it.cantidad) || 0;
          R.ventas += Number(it.subtotal) || 0;
        }
        if (!restEnPedido[rid]) { R.recibidos++; if (entregado) R.pedidos++; restEnPedido[rid] = true; }
        if (/^(almuerzo|desayuno)-/.test(it.plato_id || "")) return; // el menú del día cambia cada día
        var kb = rid + "::" + idBase(it.plato_id);
        var P = r.porPlato[kb] || (r.porPlato[kb] = { rest: rid, item: idBase(it.plato_id), restNombre: it.restaurante,
          nombre: String(it.plato || "").replace(/\s*\(.*\)\s*$/, ""), unidades: 0, ventas: 0 });
        P.unidades += Number(it.cantidad) || 0;
        P.ventas += Number(it.subtotal) || 0;
      });
    });
    return r;
  }

  function barrasHTML(pares, formato) {
    var max = Math.max.apply(null, pares.map(function (x) { return x[1]; }).concat([1]));
    return '<div class="barras">' + pares.map(function (x) {
      return '<div class="barra" title="' + esc(x[0] + ": " + formato(x[1])) + '">' +
          '<div class="barra__valor" style="height:' + Math.max(2, Math.round((x[1] / max) * 100)) + '%"></div>' +
          '<span class="barra__etq">' + esc(x[0]) + "</span>" +
        "</div>";
    }).join("") + "</div>";
  }

  function ventasHTML(lista, rango) {
    var v = calcularVentas(lista);
    if (!lista.length) return '<p class="muted">Todavía no hay pedidos en este periodo.</p>';
    var filasRestVacias = !Object.keys(v.porRest).length;
    var aj = window.Store.ajustesDisponibles() ? (cacheAjustes().comision || 0) : 0;
    var comision = Number(aj) || 0;
    var kpis = [
      ["Valor de los pedidos", money(v.ventas + v.ventasPendientes)],
      ["Pedidos", String(v.pedidos)],
      ["Valor promedio", money(v.pedidos ? Math.round((v.ventas + v.ventasPendientes) / v.pedidos) : 0)],
      ["Entregas confirmadas", v.entregados + " · " + money(v.ventas)],
      ["Domicilios confirmados", money(v.domicilios)],
      ["Cancelados", String(v.cancelados)],
    ];
    if (comision) kpis.splice(1, 0, ["Comisión (" + comision + "%)", money(Math.round(v.ventas * comision / 100))]);
    var avisoPend = v.pendientes
      ? '<p class="aviso-sql aviso-sql--inline">Falta confirmar la entrega de ' + v.pendientes + (v.pendientes === 1 ? " pedido (" : " pedidos (") + esc(money(v.ventasPendientes)) + "). " +
        "La comisión solo cuenta los entregados: márcalos en Pedidos.</p>"
      : "";

    var rest = Object.keys(v.porRest).map(function (k) { return v.porRest[k]; })
      .sort(function (a, b) { return b.valor - a.valor; });
    var filasRest = rest.map(function (R) {
      return "<tr><td>" + esc(R.nombre) + "</td><td>" + R.recibidos + "</td><td>" + esc(money(R.valor)) + "</td><td>" + esc(money(R.ventas)) + "</td>" +
        (comision ? "<td>" + esc(money(Math.round(R.ventas * comision / 100))) + "</td>" : "") + "</tr>";
    }).join("");

    var platos = Object.keys(v.porPlato).map(function (k) { return v.porPlato[k]; })
      .sort(function (a, b) { return b.unidades - a.unidades || b.ventas - a.ventas; }).slice(0, 10);

    var dias = Object.keys(v.porDia).sort();
    var graficoDias = dias.length > 1
      ? '<div class="ventas-card"><h3>Valor de los pedidos por día</h3>' +
          barrasHTML(dias.map(function (d) { return [d.slice(8, 10) + "/" + d.slice(5, 7), v.porDia[d]]; }), money) + "</div>"
      : "";
    var horas = [];
    for (var h = 6; h < 24; h++) horas.push([(h % 12 || 12) + (h < 12 ? "a" : "p"), v.porHora[h]]);

    return avisoPend + '<div class="kpis">' + kpis.map(function (k) {
        return '<div class="kpi"><span class="kpi__etq">' + esc(k[0]) + '</span><strong class="kpi__val">' + esc(k[1]) + "</strong></div>";
      }).join("") + "</div>" +
      graficoDias +
      '<div class="ventas-grid">' +
        '<div class="ventas-card"><h3>Por restaurante</h3><div class="tabla-scroll"><table class="tabla">' +
          "<thead><tr><th>Restaurante</th><th>Pedidos</th><th>Valor</th><th>Entregado</th>" + (comision ? "<th>Comisión</th>" : "") + "</tr></thead>" +
          "<tbody>" + (filasRestVacias ? '<tr><td colspan="5" class="muted">Aún no hay pedidos.</td></tr>' : filasRest) + "</tbody></table></div>" +
          (comision ? "" : '<p class="muted" style="font-size:.82rem">Configura tu % de comisión en Ajustes para ver cuánto le corresponde a Ghost de cada aliado.</p>') +
        "</div>" +
        '<div class="ventas-card"><h3>Platos más vendidos</h3><ol class="top-platos">' +
          platos.map(function (P) {
            return "<li><span>" + esc(P.nombre) + ' <span class="muted">· ' + esc(P.restNombre) + "</span></span><strong>" + P.unidades + "</strong></li>";
          }).join("") + "</ol>" +
          '<p class="muted" style="font-size:.82rem" id="notaPopulares"></p>' +
        "</div>" +
      "</div>" +
      '<div class="ventas-card"><h3>Horas con más pedidos</h3>' +
        barrasHTML(horas, function (n) { return n + (n === 1 ? " pedido" : " pedidos"); }) + "</div>";
  }

  function cacheAjustes() {
    return window.Store._ajustesCache ? window.Store._ajustesCache() : {};
  }

