/* Directorio del administrador. Los editores y permisos pertenecen al panel. */
function crearDirectorioAdmin(api) {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = api.esc;
  const normalizar = texto => String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const porPagina = 6;
  let pagina = 1, seleccionado = "", panelLateral = "previa", arrastrado = "";
  let ventas, actualizado = 0, consultando = false;

  function orden() {
    const v = api.vitrina(), ids = new Set(v?.ids);
    const lista = api.ordenar(v || {});
    const incluidos = lista.filter(r => ids.has(r.id));
    return {lista, incluidos,
      posiciones: new Map(incluidos.map((r, i) => [r.id, i + 1]))};
  }
  function menuPendiente(r) {
    return ["desayuno","almuerzo"].some(tipo => r[tipo]?.activo && !api.menuHoy(r,tipo));
  }
  function coincide(r,f,posiciones) {
    switch(f) {
      case "abiertos": return r.abierto !== false;
      case "cerrados": return r.abierto === false;
      case "vitrina": return posiciones.has(r.id);
      case "fuera": return !posiciones.has(r.id);
      case "precio": return api.contarSinPrecio(r) > 0;
      case "menu": return menuPendiente(r);
      default: return true;
    }
  }
  function foto(r,clase) {
    return r.logo ? LogoGhost.recuadro(r,clase,{mosaico:clase==="dir-logo"}) :
      '<span class="' + clase + ' dir-inicial">' + esc(api.iniciales(r.nombre)) + '</span>';
  }
  function interruptor(r) {
    const abierto = r.abierto !== false;
    return '<button class="dir-estado" role="switch" aria-checked="' + abierto + '" aria-label="Recibir pedidos en ' + esc(r.nombre) + '" data-ali-abrir="' + esc(r.id) + '"><i></i>' + (abierto ? 'Abierto' : 'Cerrado') + '</button>';
  }
  function acciones(r) {
    const lapiz = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m4 16 12-12 4 4L8 20H4zm10-10 4 4"/></svg>';
    const enlace = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M13 5h6v6m0-6-8 8m7 0v6H5V6h6"/></svg>';
    return '<button type="button" class="dir-ico" data-editar="' + esc(r.id) + '" aria-label="Editar ' + esc(r.nombre) +
      '">' + lapiz + ' <span class="dir-editar-texto">Editar</span></button> ' +
      '<a class="dir-ico" href="' + esc(api.urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener" aria-label="Vista previa de ' + esc(r.nombre) + '">' + enlace + '</a>';
  }
  function nombre(r) {
    return '<button type="button" class="dir-elegir" aria-pressed="' + (seleccionado===r.id) + '" data-local="' + esc(r.id) + '">' +
      foto(r,"dir-logo") + '<strong>' + esc(r.nombre) + '</strong></button>';
  }
  function tabla(lista, posiciones) {
    const preparado = !!api.vitrina();
    const filas = lista.map(r => {
      const id = esc(r.id), rotulo = esc(r.nombre), posicion = posiciones.get(r.id);
      const control = posicion
        ? '<button type="button" class="dir-grip" draggable="true" data-vit-arrastrar="' + id + '" aria-label="Arrastrar ' + rotulo +
          '" title="Arrastra para cambiar el orden"><i></i></button>' +
          '<input type="text" inputmode="numeric" pattern="[0-9]*" class="dir-rango" data-vit-posicion="' + id +
          '" aria-label="Posición de ' + rotulo + '" value="' + posicion + '">'
        : '<span class="dir-sin-posicion" aria-label="Sin posición">—</span>';
      return '<tr data-vit-fila="' + id + '"' + (r.id===seleccionado ? ' class="elegido"' : '') + '>' +
        '<td class="dir-col-orden"><div class="dir-orden">' + control + '<span class="dir-etiqueta-movil" aria-hidden="true">Orden</span></div></td><td class="dir-col-local">' + nombre(r) + '</td>' +
        '<td class="dir-col-vitrina"><label class="dir-visibilidad"><input type="checkbox" data-vit-id="' + id +
          '" aria-label="Mostrar ' + rotulo + ' en vitrina"' + (posicion ? ' checked' : '') + (preparado ? '' : ' disabled') + '>' +
          (posicion ? '<span class="dir-etiqueta-movil" aria-hidden="true">En vitrina</span>' : '<span>Fuera de vitrina</span>') + '</label></td>' +
        '<td class="dir-col-pedidos">' + interruptor(r) + '</td><td class="dir-col-acciones">' + acciones(r) + '</td></tr>';
    }).join("");
    return '<div class="dir-tabla"><table><thead><tr><th scope="col">Orden en vitrina<small>Se mantiene al filtrar</small></th>' +
      ['Establecimiento','En vitrina','Pedidos','Acciones'].map(t => '<th scope="col">'+ t +'</th>').join("") +
      '</tr></thead><tbody>' + filas + '</tbody></table></div>';
  }
  function estadisticas(r) {
    const nodo=$("dirCifras");
    if (!nodo || nodo.dataset.id!==r.id) return;
    if (!ventas || Date.now()-actualizado > 60000) {
      nodo.textContent = "Consultando ventas…";
      if (consultando) return;
      consultando=true;
      api.ventas().then(datos=>{
        ventas=datos; actualizado=Date.now();
        const actual=api.lista().find(x=>x.id===seleccionado);
        if (api.permitido() && actual) estadisticas(actual);
      }).catch(()=>{if ($("dirCifras")) $("dirCifras").innerHTML='<button data-dir-reintentar>Reintentar consulta de ventas</button>';})
        .finally(()=>{consultando=false;});
      return;
    }
    const v=Object.hasOwn(ventas,r.id)?ventas[r.id]:Object.hasOwn(ventas,r.nombre)?ventas[r.nombre]:{};
    nodo.innerHTML='<span><b>'+ (v.pedidos || 0) +'</b>Pedidos entregados</span><span><b>'+esc(api.money(v.ventas || 0))+'</b>Ventas</span>';
  }
  function detalle(r) {
    const panel=$("dirDetalle");
    panel.innerHTML=r?foto(r,"dir-portada")+'<div class="dir-interior"><h2>'+esc(r.nombre)+'</h2><p>'+esc(r.cat || "Sin categoría")+'</p>'+interruptor(r)+
      '<a class="dir-preview" href="'+esc(api.urlVistaPrevia(r.id))+'" target="_blank" rel="noopener">Ver carta ↗</a><div class="dir-gestion">'+
      [["editar","Información del establecimiento"],["ali-disp","Productos y precios"],["editar","Horarios"," data-ir-horario"],["alm-publicar","Menú del día / Corrientazos"],["ali-estado","Estados e historias"],["ali-promo","Promociones"]].map(([k,t,extra])=>'<button type="button" data-'+k+'="'+esc(r.id)+'"'+(extra || "")+'>'+t+'<i aria-hidden="true">›</i></button>').join("")+
      (api.cartaNueva(r)?'<button type="button" data-sincronizar="'+esc(r.id)+'">Revisar carta nueva <i>›</i></button>':'')+
      '</div><h3>Últimos 7 días</h3><div id="dirCifras" data-id="'+esc(r.id)+'"></div><details><summary>Más acciones</summary><button class="btn-danger" data-borrar="'+esc(r.id)+'">Borrar establecimiento</button></details></div>':
      '<p class="dir-preview-vacia">Selecciona un establecimiento.</p>';
    if (r) estadisticas(r);
  }
  function pintarPrevia() {
    if (!api.permitido() || panelLateral !== "previa") return;
    const v = api.vitrina(), {incluidos} = orden();
    const filas = v ? (v.activo ? incluidos : api.ordenar(v).filter(r => r.visible !== false)) : [];
    const programada = v?.activo && Date.parse(v.desde) > Date.now();
    $("dirPrevia").innerHTML = '<h2>Portada de la tienda</h2><p>' +
      (programada ? 'Así se verá al activarse' : 'Así se verá al publicar') + '</p>' +
      (filas.length ? '<ol aria-label="Cartas en el orden de la tienda">' + filas.map(r =>
        '<li data-vit-previa-local="' + esc(r.id) + '">' + foto(r,"dir-logo") + '<strong>' + esc(r.nombre) + '</strong></li>').join("") +
        '</ol>' : '<p class="dir-preview-vacia">' + (v ? 'No hay cartas en esta selección.' : 'Cargando selección…') + '</p>');
  }
  function pintarLateral() {
    $("dirDetalle").hidden = panelLateral !== "ficha";
    $("dirPrevia").hidden = panelLateral !== "previa";
    document.querySelectorAll("[data-dir-panel]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.dirPanel === panelLateral)));
    if (panelLateral === "ficha") detalle(api.lista().find(r => r.id === seleccionado));
    else pintarPrevia();
  }
  function pintar() {
    if (!api.permitido()) return;
    const {lista,posiciones}=orden(), f=$("dirFiltro").value, cat=$("dirCategoria"), q=normalizar($("buscarCartaAdmin").value);
    const opciones=[...new Set(lista.map(r=>r.cat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
    const html='<option value="">Todas las categorías</option>'+opciones.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join("");
    if(cat.dataset.opciones!==html){const anterior=cat.value;cat.innerHTML=html;cat.value=opciones.includes(anterior)?anterior:"";cat.dataset.opciones=html;}
    const visibles=lista.filter(r=>coincide(r,f,posiciones)&&(!cat.value||r.cat===cat.value)&&normalizar(r.nombre+' '+(r.cat||'')).includes(q));
    const paginas=Math.max(1,Math.ceil(visibles.length/porPagina));
    pagina=Math.max(1,Math.min(paginas,pagina));
    const inicio=(pagina-1)*porPagina, filas=visibles.slice(inicio,inicio+porPagina);
    if (!lista.some(r => r.id === seleccionado)) seleccionado = filas[0]?.id || "";
    $("listaRest").innerHTML=filas.length ? tabla(filas,posiciones) : '<p class="dir-preview-vacia">No hay establecimientos para esta selección.</p>';
    const resumen = !visibles.length ? "0 establecimientos" : "Mostrando " +
      (pagina===1 ? filas.length : (inicio+1) + "–" + (inicio+filas.length)) + " de " + visibles.length;
    $("dirPaginas").innerHTML='<span>' + resumen + '</span>' + (paginas > 1 ?
      '<button type="button" data-dir-pagina="-1" aria-label="Página anterior" '+(pagina===1?'disabled':'')+'>‹</button><b>'+pagina+
      '</b><button type="button" data-dir-pagina="1" aria-label="Página siguiente" '+(pagina===paginas?'disabled':'')+'>›</button>' : '');
    pintarLateral();
  }
  function filtrar(){pagina=1;pintar();}
  $("buscarCartaAdmin").addEventListener("input",filtrar);
  ["dirFiltro","dirCategoria"].forEach(id=>$(id).addEventListener("change",filtrar));
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-dir-pagina],[data-local],[data-acceso],[data-dir-reintentar],[data-dir-panel]");
    if (!b || !api.permitido()) return;
    if (b.hasAttribute("data-acceso")) {
      const r=api.lista().find(x=>x.id===seleccionado)||api.lista()[0];
      if(r) api.abrir(b.dataset.acceso,r.id);
      return;
    }
    if (b.dataset.dirPanel) {
      panelLateral=b.dataset.dirPanel;
      pintarLateral();
      if (b.closest(".dir-publicacion") && matchMedia("(max-width: 1050px)").matches) $("dirInspector").scrollIntoView({block:"start"});
      return;
    }
    if (b.dataset.dirPagina) pagina+=Number(b.dataset.dirPagina);
    if (b.dataset.local) { seleccionado=b.dataset.local; panelLateral="ficha"; }
    pintar();
    if (b.dataset.local && matchMedia("(max-width: 1050px)").matches) $("dirInspector").scrollIntoView({block:"start"});
  });
  $("listaRest").addEventListener("change", e => {
    const campo = e.target;
    if (!api.permitido()) return;
    if (campo.hasAttribute("data-vit-id")) {
      api.marcar(campo.dataset.vitId, campo.checked);
      pintar();
    }
    if (campo.hasAttribute("data-vit-posicion")) {
      const id = campo.dataset.vitPosicion, valor = campo.value.trim(), {incluidos,posiciones} = orden();
      const n = Number(valor);
      if (!/^\d+$/.test(valor) || n < 1 || n > incluidos.length) {
        campo.value = posiciones.get(id);
        return;
      }
      seleccionado = id;
      api.mover(id,n);
      pintar();
    }
  });
  $("listaRest").addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.matches("[data-vit-posicion]")) {
      e.preventDefault();
      e.target.blur();
    }
  });
  function limpiarArrastre() {
    $("listaRest").querySelector(".dir-destino")?.classList.remove("dir-destino");
    arrastrado = "";
  }
  $("listaRest").addEventListener("dragstart", e => {
    const grip = e.target.closest("[data-vit-arrastrar]");
    if (!grip || !api.permitido()) return;
    arrastrado = grip.dataset.vitArrastrar;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", arrastrado);
  });
  $("listaRest").addEventListener("dragover", e => {
    const fila = e.target.closest("[data-vit-fila]");
    $("listaRest").querySelector(".dir-destino")?.classList.remove("dir-destino");
    if (!arrastrado || !fila?.querySelector("[data-vit-posicion]")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    fila.classList.add("dir-destino");
  });
  $("listaRest").addEventListener("drop", e => {
    const rango = e.target.closest("[data-vit-fila]")?.querySelector("[data-vit-posicion]");
    if (!arrastrado || !rango) return;
    e.preventDefault();
    seleccionado = arrastrado;
    api.mover(arrastrado, Number(rango.value));
    limpiarArrastre();
    pintar();
  });
  $("listaRest").addEventListener("dragend", limpiarArrastre);
  return {pintar,pintarPrevia};
}
