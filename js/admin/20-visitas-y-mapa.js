  /* ---------------------------- Ventas ---------------------------- */
  var ventasPedidos = [];

  // Fecha ISO desde la que se cuentan las ventas (medianoche de Colombia).
  function desdeRango(v) {
    var hoy = fechaColombia();
    function medianoche(fecha) { return new Date(fecha + "T00:00:00-05:00").toISOString(); }
    if (v === "hoy") return medianoche(hoy);
    if (v === "mes") return medianoche(hoy.slice(0, 8) + "01");
    if (v === "7" || v === "30") {
      var d = new Date(new Date(hoy + "T12:00:00-05:00").getTime() - (Number(v) - 1) * 86400000);
      return medianoche(fechaColombia(d));
    }
    return null;
  }

  /* --------------------------- Visitas ---------------------------- */
  // Contador anónimo de entradas a la tienda (solo lo ve el administrador).
  async function cargarVisitas() {
    var cont = $("#contVisitas");
    if (!cont) return;
    var rango = ($("#rangoVisitas") || {}).value || "7";
    var chk = $("#noContarVisitas");
    if (chk) { try { chk.checked = localStorage.getItem("ghost-sin-visitas") === "1"; } catch (e) { /* nada */ } }
    cont.innerHTML = '<p class="muted">Calculando visitas…</p>';
    try {
      var d = await window.Store.resumenVisitas(desdeRango(rango));
      if (!$("#contVisitas")) return;
      var kpis = [
        ["Visitas hoy", String(d.hoy || 0)],
        ["Personas hoy", String(d.personas_hoy || 0)],
        ["Visitas en el periodo", String(d.total || 0)],
        ["Personas en el periodo", String(d.personas || 0)],
      ];
      var html = '<div class="kpis">' + kpis.map(function (k) {
        return '<div class="kpi"><span class="kpi__etq">' + esc(k[0]) + '</span><strong class="kpi__val">' + esc(k[1]) + "</strong></div>";
      }).join("") + "</div>";

      if (!d.total) {
        html += '<div class="ventas-card"><p class="muted" style="margin:0">Aún no hay visitas registradas en este periodo. En cuanto alguien abra la tienda, aparecerá aquí.</p></div>';
        cont.innerHTML = html;
        return;
      }

      // Visitas por día
      var dias = Object.keys(d.por_dia || {}).sort().slice(-31);
      if (dias.length) {
        html += '<div class="ventas-card"><h3>Visitas por día</h3>' +
          barrasHTML(dias.map(function (x) { return [x.slice(8, 10) + "/" + x.slice(5, 7), Number(d.por_dia[x]) || 0]; }), function (n) { return n + (n === 1 ? " visita" : " visitas"); }) + "</div>";
      }

      // Horas con más entradas
      var horas = [];
      for (var h = 0; h < 24; h++) horas.push([h + "h", Number((d.por_hora || {})[h]) || 0]);
      if (horas.some(function (x) { return x[1] > 0; })) {
        html += '<div class="ventas-card"><h3>Horas con más visitas</h3>' +
          barrasHTML(horas, function (n) { return n + (n === 1 ? " visita" : " visitas"); }) + "</div>";
      }

      // Dispositivos y tipo de visitante
      var disp = Object.keys(d.dispositivos || {}).map(function (k) {
        var nombre = k === "movil" ? "Móvil" : k === "escritorio" ? "Computador" : "Otro";
        return { n: nombre, v: Number(d.dispositivos[k]) || 0 };
      }).sort(function (a, b) { return b.v - a.v; });
      var totDisp = disp.reduce(function (s, x) { return s + x.v; }, 0) || 1;
      var filasDisp = disp.map(function (x) {
        return '<div class="visita-disp"><span>' + esc(x.n) + '</span><strong>' + x.v + ' (' + Math.round(x.v / totDisp * 100) + '%)</strong></div>';
      }).join("");
      html += '<div class="ventas-card"><h3>¿Desde dónde entran?</h3>' + (filasDisp || '<p class="muted">Sin datos.</p>') +
        '<p class="muted visitas-nota">' + (d.nuevas || 0) + " entraron por primera vez · " + (d.recurrentes || 0) + " ya habían entrado antes.</p>" +
        (d.ultima ? '<p class="muted visitas-nota">Última visita: ' + esc(fechaCorta(d.ultima)) + " · " + esc(haceCuanto(d.ultima)) + "</p>" : "") +
        "</div>";

      cont.innerHTML = html;
    } catch (ex) {
      cont.innerHTML = ex && ex.code === "SIN_SQL"
        ? '<p class="aviso-sql aviso-sql--inline">El contador de visitas se activa cuando se ejecute <code>supabase/migraciones/005_visitas.sql</code> en Supabase (SQL Editor → Run).</p>'
        : '<p class="muted">No se pudieron cargar las visitas: ' + esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  async function cargarVentas() {
    var cont = $("#contVentas");
    if (!cont) return;
    cont.innerHTML = '<p class="muted">Calculando ventas…</p>';
    var rango = ($("#rangoVentas") || {}).value || "7";
    try {
      await window.Store.leerAjustes();
      ventasPedidos = await window.Store.listarPedidos("todos", desdeRango(rango));
      cont.innerHTML = ventasHTML(ventasPedidos, rango);
      publicarPopulares(ventasPedidos, rango);
    } catch (ex) {
      cont.innerHTML = '<p class="muted">No se pudieron cargar las ventas: ' + esc(ex && ex.message ? ex.message : "error") + "</p>";
    }
  }

  /* Administración general: navegación agrupada y resumen con datos reales. */
  var gaVitrinaVista="portada", gaAjustesVista="horarios", gaResumenVersion=0;
  // Mapa privado. Solo se carga al abrirlo desde una sesión de administración.
  // Los borradores no sustituyen las tarifas que valida el servidor de pedidos.
  var mapaDialogo = null;
  function cerrarMapaGhost(){
    if(!mapaDialogo)return;
    var modal=mapaDialogo;
    if(modal.puedeCerrar && !modal.puedeCerrar())return;
    mapaDialogo=null;
    modal.close();modal.remove();
    document.documentElement.style.overflow=modal.overflowAnterior;
    if(location.hash==="#mapa")history.replaceState(history.state,"",location.pathname+location.search);
  }
  async function abrirMapaGhost(){
    if(perfil?.rol!=="admin" || elVistaPanel.hidden || mapaDialogo)return;
    document.body.classList.remove("ga-menu-open");
    $("#gaMenu")?.setAttribute("aria-expanded","false");
    var modal=document.createElement("dialog");
    mapaDialogo=modal;
    modal.id="gaMapa";
    modal.setAttribute("aria-label","Mapa de domicilios");
    modal.style.cssText="position:fixed;inset:0;margin:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;border:0;border-radius:0;background:#101216;color:white;overflow:hidden;box-sizing:border-box";
    modal.innerHTML='<div style="padding:20px"><button type="button" class="btn-copy">Volver al panel</button> <span role="status">Cargando mapa…</span></div>';
    modal.querySelector("button").onclick=cerrarMapaGhost;
    modal.addEventListener("cancel",function(e){e.preventDefault();cerrarMapaGhost();});
    modal.overflowAnterior=document.documentElement.style.overflow;
    document.documentElement.style.overflow="hidden";
    document.body.appendChild(modal);modal.showModal();
    if(location.hash!=="#mapa")history.replaceState(history.state,"","#mapa");
    var clave="mapa_sectores",datos=await window.Store.leerAjustes(true).catch(()=>null);
    if(mapaDialogo!==modal||perfil?.rol!=="admin"||elVistaPanel.hidden)return;
    var marco=document.createElement("iframe");
    marco.title="Editor del mapa de domicilios";
    marco.style.cssText="position:absolute;inset:0;width:100%;height:100%;border:0;display:block;visibility:hidden";
    var revision=datos?.[clave]?.revision || null;
    marco.mapaGhost={
      datos:datos?.[clave]?.sectores, conectado:!!datos,
      listo:function(puedeCerrar){
        modal.puedeCerrar=puedeCerrar;
        modal.querySelector("div").hidden=true;
        marco.style.visibility="visible";marco.focus();
      },
      cerrar:cerrarMapaGhost,
      guardar:async function(sectores){
        if(mapaDialogo!==modal||perfil?.rol!=="admin"||elVistaPanel.hidden)throw Error("sesion");
        var actual=await window.Store.leerAjustes(true);
        if(!actual)throw Error("conexion");
        if((actual[clave]?.revision||null)!==revision)throw Error("conflicto");
        var siguiente=new Date().toISOString();
        await window.Store.guardarAjuste(clave,{revision:siguiente,sectores:sectores});
        revision=siguiente;
      }
    };
    marco.srcdoc='<!doctype html><html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="css/mapa-admin.css?v=5ad936542b"></head><body><script src="js/mapa-admin.js?v=b9f7364418"></script></body></html>';
    modal.appendChild(marco);
    setTimeout(function(){if(mapaDialogo===modal&&!modal.puedeCerrar)modal.querySelector("span").textContent="El mapa está tardando. Revisa tu conexión y vuelve a abrirlo.";},10000);
  }
  window.addEventListener("hashchange",function(){
    if(location.hash==="#mapa")abrirMapaGhost();
    else if(mapaDialogo)cerrarMapaGhost();
  });

  function configurarAdminGeneral(){
    var nav=$(".panel-nav__principal");if(!nav||nav.dataset.gaOrganizado)return;
    nav.dataset.gaOrganizado="1";
    nav.querySelector('[data-tab="restaurantes"]').hidden = true;
    $("#tabVitrina").appendChild($("#tabRestaurantes"));
    var grupos=[
      ["Operación",[["resumen","Resumen","home"],["pedidos","Pedidos","cart"],["repartos","Repartos","bike"]]],
      ["Negocios",[["almuerzos","Corrientazos","cloche"],["empaques","Empaques","box"]]],
      ["Tienda",[["vitrina","Vitrina","store"],["@estado","Estados","play"],["@promo","Promociones","megaphone"]]],
      ["Análisis",[["ventas","Ventas","chart"],["clientes","Clientes","users"],["visitas","Visitas","eye"]]],
      ["Administración",[["laboratorio","Laboratorio de pruebas","tool"],["ajustes","Configuración","settings"]]]
    ];
    grupos.forEach(function(grupo){
      var box=document.createElement("div");box.className="ga-nav-group";
      var title=document.createElement("p");title.textContent=grupo[0];box.appendChild(title);
      grupo[1].forEach(function(item){var key=item[0],sel=key[0]==="@"?'[data-acceso="'+key.slice(1)+'"]':'[data-tab="'+key+'"]';var btn=nav.querySelector(sel);if(!btn)return;btn.querySelector("span").textContent=item[1];btn.querySelector("i").innerHTML=gaIcon(item[2]);box.appendChild(btn);});
      nav.appendChild(box);
    });
    var tienda=nav.querySelectorAll(".ga-nav-group")[2], admin=nav.querySelectorAll(".ga-nav-group")[4];
    function extra(box,label,icon,attr,value){var b=document.createElement("button");b.type="button";b.className="tab";b.setAttribute(attr,value);b.innerHTML="<i>"+gaIcon(icon)+"</i><span>"+label+"</span>";box.appendChild(b);}
    extra(tienda,"Especial de la semana","star","data-ga-vitrina","especial");extra(admin,"Mapa de domicilios","mapa","data-ga-mapa","abrir");extra(admin,"Tarifas","tag","data-ga-settings","tarifas");extra(admin,"Permisos","shield","data-ga-settings","permisos");
    // Mantener el acceso existente desde la ficha del establecimiento y los accesos rápidos.
    var disp=nav.querySelector('[data-acceso="disp"]');if(disp)disp.classList.add("ga-redundante");
    var right=$("#headerRight"),bar=document.createElement("div");bar.className="ga-header-tools";
    bar.innerHTML='<span class="ga-store-state" id="gaStoreState">Comprobando tienda…</span><button type="button" class="ga-maint" data-ga-vitrina="mantenimiento">'+gaIcon("tool")+' <span>Mantenimiento</span><i id="gaMaintSwitch" aria-hidden="true"></i></button><a class="ga-view-store" href="index.html" target="_blank" rel="noopener">Ver tienda</a>';
    right.prepend(bar);
    var avis=$("#btnAvisos");if(avis){avis.classList.add("ga-notify");} var user=$("#adminUser"), salir=$("#btnSalir");var cuenta=document.createElement("details");cuenta.className="ga-account";cuenta.innerHTML="<summary aria-label=\"Cuenta\">"+gaIcon("user")+"</summary><div></div>";right.appendChild(cuenta);cuenta.querySelector("div").append(user,salir);
    var title=document.createElement("div");title.className="ga-header-title";title.innerHTML='<strong>Panel de operación</strong><small>Administrador general</small>';$("#logoPanel").after(title);
    var menu=document.createElement("button");menu.type="button";menu.id="gaMenu";menu.className="ga-menu-btn";menu.innerHTML=gaIcon("menu");menu.setAttribute("aria-label","Abrir menú");menu.setAttribute("aria-expanded","false");$("#logoPanel").before(menu);
    menu.addEventListener("click",function(){var abierto=document.body.classList.toggle("ga-menu-open");menu.setAttribute("aria-expanded",String(abierto));});
    // Tocar fuera del menú lo cierra.
    document.addEventListener("click",function(e){if(!document.body.classList.contains("ga-menu-open")||e.target.closest(".panel-nav,#gaMenu,[data-ga-menu]"))return;document.body.classList.remove("ga-menu-open");menu.setAttribute("aria-expanded","false");});
    var dock=document.createElement("nav");dock.className="ga-mobile-dock";dock.setAttribute("aria-label","Accesos rápidos");dock.innerHTML='<button data-tab-ir="resumen">'+gaIcon("home")+'<small>Resumen</small></button><button data-tab-ir="pedidos">'+gaIcon("cart")+'<small>Pedidos</small></button><button data-tab-ir="vitrina">'+gaIcon("store")+'<small>Vitrina</small></button><button type="button" data-ga-menu>'+gaIcon("menu")+'<small>Más</small></button>';elVistaPanel.appendChild(dock);
  }
  function actualizarEstadoAdmin(c){
    var el=$("#gaStoreState"),sw=$("#gaMaintSwitch");if(!el)return;
    var activo=c?.activo===true;el.textContent=activo?"En mantenimiento":"Tienda abierta";el.classList.toggle("ga-maint-on",activo);if(sw)sw.classList.toggle("is-on",activo);
  }
