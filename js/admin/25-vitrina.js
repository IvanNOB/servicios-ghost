  /* ------------------ Modo vitrina (lanzamiento) ------------------ */
  // Por un tiempo la tienda muestra SOLO los negocios elegidos (y se puede pedir).
  // Se apaga sola a la hora fijada. Las horas son de Colombia (UTC-5).
  var VIT_MSG_DEF = "Muy pronto más negocios en Servicios Ghost";
  var vitrinaPublicada = null, vitrinaBorrador = null, vitrinaGuardando = false;
  function isoCol(fecha, hora) { return fecha ? fecha + "T" + (hora || "00:00") + ":00-05:00" : ""; }
  function partesCol(iso) {
    var t = Date.parse(iso || "");
    if (isNaN(t)) return { f: "", h: "" };
    var d = new Date(t - 5 * 3600000).toISOString();
    return { f: d.slice(0, 10), h: d.slice(11, 16) };
  }
  async function cargarVitrinaPrincipal() {
    var panel = $("#vitrinaHerramientas");
    panel.textContent = "Cargando la vitrina…";
    var ajustes = await window.Store.leerAjustes();
    if (!ajustes) {
      panel.textContent = "No se pudo cargar la configuración.";
      if (!vitrinaBorrador) $("#dirCambios").textContent = "No se pudo cargar la vitrina. Recarga para reintentar.";
      return;
    }
    panel.innerHTML = mantenimientoAdminHTML(ajustes.vitrina?.mantenimiento || {}) + especialAtemporalAdminHTML(Object.assign({}, ajustes.vitrina?.especialAtemporal || {}, restPorId("atemporal")?.promo?.especialAtemporal || {}, {activo: ajustes.vitrina?.especialAtemporal?.activo !== false && restPorId("atemporal")?.promo?.especialAtemporal?.activo !== false}));
    conectarEspecial();
    if (perfil?.rol === "admin") {
      if (!vitrinaBorrador) {
        vitrinaPublicada = modeloVitrina(ajustes.vitrina || {});
        vitrinaBorrador = structuredClone(vitrinaPublicada);
      }
      renderControlesVitrina();
      directorio.pintar();
      actualizarEstadoAdmin(ajustes.vitrina?.mantenimiento);
      seleccionarVitrinaGeneral();
    }
  }

  function mantenimientoAdminHTML(c) {
    return '<section class="aj-card" id="ajMantenimiento"><h2 class="panel__title">Modo mantenimiento de la tienda</h2><p class="muted">Suspende temporalmente el acceso de clientes. Tú y los restaurantes con sesión podrán revisar los cambios. No se enviarán pedidos reales desde la tienda mientras esté activo.</p><p id="ajMantEstado" role="status" class="mant-estado">'+(c.activo?"Mantenimiento activo":"Tienda abierta")+'</p><label class="vit-campo">Mensaje al cliente<textarea id="ajMantMensaje" class="field__input" maxlength="220" rows="2" placeholder="Estamos realizando algunas modificaciones. Volveremos pronto.">'+esc(c.mensaje||"")+'</textarea></label><div class="inline-actions"><button type="button" class="btn-primary" data-aj="activar-mantenimiento" '+(c.activo?"disabled":"")+'>Activar mantenimiento</button><button type="button" class="btn-copy" data-aj="desactivar-mantenimiento" '+(!c.activo?"disabled":"")+'>Reabrir tienda</button><a class="btn-copy" href="index.html" target="_blank" rel="noopener">Ver tienda / vista de prueba</a></div></section>';
  }
  async function guardarMantenimiento(boton,activo){
    if(perfil?.rol!=="admin"||perfil.legado)return;
    if(activo&&!confirm("¿Activar mantenimiento? Los clientes no podrán hacer pedidos hasta que reabras la tienda."))return;
    boton.disabled=true;
    try{
      var actual=await window.Store.leerAjustes(true);
      if(!actual)throw Error("No se pudo leer la configuración actual.");
      var cfg={activo:activo,mensaje:$("#ajMantMensaje").value.trim().slice(0,220)};
      await window.Store.guardarAjuste("vitrina",Object.assign({},actual.vitrina||{},{mantenimiento:cfg}));
      var respuesta=await fetch(SUPABASE_URL+"/rest/v1/ajustes?select=valor&clave=eq.vitrina",{headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY},cache:"no-store"});
      if(!respuesta.ok)throw Error("Guardado, pero no se pudo verificar la lectura pública.");
      var filas=await respuesta.json();
      if(filas[0]?.valor?.mantenimiento?.activo!==activo)throw Error("Guardado, pero el estado público no coincide. Revisa las políticas de Supabase.");
      toast(activo?"Mantenimiento activo ✓":"Tienda abierta ✓");
    }catch(e){toast(e.message||"No se pudo guardar mantenimiento",true);}
    finally{boton.disabled=false;cargarVitrinaPrincipal();}
  }

  async function pintarEspecialAliado() {
    if (!esAliado() || perfil.restaurante_id !== "atemporal") return;
    var zona = $("#tabEspecial");
    var local = restPorId("atemporal");
    if (!local) { zona.textContent = "Cargando tu carta…"; return; }
    var a = await window.Store.leerAjustes();
    zona.innerHTML = especialAtemporalAdminHTML(Object.assign({}, a?.vitrina?.especialAtemporal || {}, local.promo?.especialAtemporal || {}));
    conectarEspecial();
  }

  function especialAtemporalAdminHTML(c) {
    var local = restPorId("atemporal");
    var items = (local?.carta || []).flatMap(function (sec) {
      return (sec.items || []).filter(function(it){return it.n && Number(it.p)>0 && !it.agotado;}).map(function(it){return Object.assign({},it,{categoria:sec.sec});});
    });
    var categorias = Array.from(new Set(items.map(function(it){return it.categoria;})));
    var seleccion = Array.isArray(c.productos) ? c.productos : [];
    return '<section class="aj-card" id="ajEspecialAtemporal"><h2 class="panel__title">Especial de la semana · Atemporal Coffee</h2>' +
      '<p class="muted">Personaliza el espacio de Atemporal en la portada de Servicios Ghost.</p><div class="at-editor"><div class="at-controls">' +
      '<label class="vit-on"><span><input type="checkbox" id="atAdminActivo"' + (c.activo !== false ? " checked" : "") + '> Mostrar mi especial en Servicios Ghost</span></label>' +
      '<div class="at-switches"><label><span><input type="checkbox" id="atAdminBanner"' + (c.banner !== false ? " checked" : "") + '> Mostrar banner</span></label>' +
      '<label><span><input type="checkbox" id="atAdminRecomendaciones"' + (c.recomendaciones !== false ? " checked" : "") + '> Mostrar recomendaciones</span></label></div>' +
      '<label>Título<input class="field__input" id="atAdminTitulo" maxlength="70" value="' + esc(c.titulo || "Especial de la semana") + '"></label>' +
      '<label>Mensaje promocional<input class="field__input" id="atAdminMensaje" maxlength="140" value="' + esc(c.mensaje || "") + '" placeholder="Refresca tu semana con nuestros Iced Ginger"></label>' +
      '<label>Imagen principal<select class="field__input" id="atAdminPortada"><option value="">Automática</option>' +
      items.filter(function(it){return it.foto;}).map(function(it){return '<option value="' + esc(it.id) + '" data-foto="' + esc(it.foto) + '"' + (c.portada === it.id ? " selected" : "") + '>' + esc(it.n) + '</option>';}).join("") + '</select></label>' +
      '<div class="at-upload"><input type="hidden" id="atFotoPersonalizada" value="' + esc(c.fotoPersonalizada || "") + '"><label for="atFotoArchivo">Subir foto personalizada del banner</label><small class="muted">Medida recomendada: 900 × 1200 px (vertical, proporción 3:4). Centra el producto y deja espacio alrededor para evitar recortes en celulares y computadores.</small><input class="field__input" type="file" id="atFotoArchivo" accept="image/jpeg,image/png,image/webp"><div class="inline-actions"><button type="button" class="btn-copy btn-sm" id="atQuitarFoto">Quitar foto personalizada</button><small id="atFotoEstado" role="status">' + (c.fotoPersonalizada ? "Foto personalizada seleccionada" : "JPG, PNG o WebP · máximo 10 MB") + '</small></div></div>' +
      '<label><span><input type="checkbox" id="atAdminAuto"' + (!Array.isArray(c.productos) ? " checked" : "") + '> Selección automática de recomendaciones</span></label></div>' +
      '<div><p class="muted">Vista previa del banner</p><div class="at-preview" id="atPreview"><img id="atPreviewFoto" alt="" hidden><span class="at-preview-tag" id="atPreviewTitulo"></span><h2>ATEMPORAL COFFEE</h2><p id="atPreviewMensaje"></p><div class="at-preview-actions"><span>Ver carta</span><span>Pedir ahora</span></div></div><p class="muted" id="atPreviewEstado"></p></div></div>' +
      '<h3>Productos recomendados (máximo 3)</h3><div class="at-tools"><input type="search" class="field__input" id="atBuscar" placeholder="Buscar producto…"><select class="field__input" id="atCategoria" aria-label="Categoría"><option value="">Todas las categorías</option>' +
      categorias.map(function(cat){return '<option value="' + esc(cat) + '">' + esc(cat) + '</option>';}).join("") + '</select><strong id="atContador"></strong></div><div class="at-products">' +
      items.map(function(it){return '<label class="at-tile" data-at-nombre="' + esc(it.n.toLowerCase()) + '" data-at-categoria="' + esc(it.categoria) + '"><input type="checkbox" data-at-producto value="' + esc(it.id) + '" data-foto="' + esc(it.foto || "") + '"' + (seleccion.includes(it.id) ? " checked" : "") + '>' +
      (it.foto ? '<img src="' + esc(it.foto) + '" alt="" loading="lazy">' : '<span class="at-no-photo"></span>') + '<b>' + esc(it.n) + '</b><small>' + esc(money(it.p)) + '</small></label>';}).join("") +
      '</div><div class="inline-actions" style="margin-top:18px"><button type="button" class="btn-copy btn-sm" data-aj="restablecer-especial-atemporal">Restablecer</button><button type="button" class="btn-primary btn-sm" data-aj="guardar-especial-atemporal">Guardar cambios</button></div></section>';
  }

  function conectarEspecial() {
    var zona = $("#ajEspecialAtemporal");
    if (!zona) return;
    function actualizar(ev) {
      var checks = Array.from(zona.querySelectorAll("[data-at-producto]:checked"));
      if (ev?.target?.matches("[data-at-producto]")) {
        $("#atAdminAuto").checked = false;
        if (checks.length > 3) { ev.target.checked = false; checks = checks.filter(function(x){return x !== ev.target;}); toast("Máximo tres productos",true); }
      }
      $("#atContador").textContent = $("#atAdminAuto").checked ? "Automático" : checks.length + " de 3 seleccionados";
      var bus = $("#atBuscar").value.toLowerCase(), cat = $("#atCategoria").value;
      zona.querySelectorAll(".at-tile").forEach(function(tile){tile.hidden = !tile.dataset.atNombre.includes(bus) || (!!cat && tile.dataset.atCategoria !== cat);});
      $("#atPreviewTitulo").textContent = $("#atAdminTitulo").value || "Especial de la semana";
      $("#atPreviewMensaje").textContent = $("#atAdminMensaje").value || "Refresca tu semana con nuestros Iced Ginger";
      var select = $("#atAdminPortada"), foto = $("#atFotoPersonalizada").value || select.selectedOptions[0]?.dataset.foto || checks.find(function(x){return x.dataset.foto;})?.dataset.foto || Array.from(select.options).find(function(o){return /manzana.*ginger/i.test(o.textContent);})?.dataset.foto || Array.from(select.options).find(function(o){return /ginger|latte/i.test(o.textContent);})?.dataset.foto || select.options[1]?.dataset.foto;
      var img = $("#atPreviewFoto"); img.hidden = !foto; if(foto && img.getAttribute("src") !== foto) img.src = foto;
      $("#atPreviewEstado").textContent = !$("#atAdminActivo").checked ? "Especial oculto" : !$("#atAdminBanner").checked ? "Banner oculto" : "Banner visible";
    }
    var archivo = $("#atFotoArchivo"), estadoFoto = $("#atFotoEstado"), quitar = $("#atQuitarFoto"), guardar = zona.querySelector('[data-aj="guardar-especial-atemporal"]');
    archivo.addEventListener("change", async function () {
      var file = archivo.files && archivo.files[0]; if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10*1024*1024) { estadoFoto.textContent = "Elige JPG, PNG o WebP de máximo 10 MB."; archivo.value = ""; return; }
      archivo.disabled = quitar.disabled = guardar.disabled = true; estadoFoto.textContent = "Subiendo fotografía…";
      try {
        var url = await subirFotoComprimida(file,"especial-atemporal",1600);
        if (!/^https:\/\//i.test(url || "")) throw new Error("No se obtuvo la URL de la foto");
        zona.querySelector("#atFotoPersonalizada").value = url;
        estadoFoto.textContent = "Foto lista. Guarda los cambios para publicarla.";
        if (zona.isConnected) actualizar();
      } catch(ex) { estadoFoto.textContent = mensajeErrorGuardar(ex); }
      finally { archivo.disabled = quitar.disabled = guardar.disabled = false; archivo.value = ""; }
    });
    quitar.addEventListener("click",function(){ $("#atFotoPersonalizada").value = ""; estadoFoto.textContent = "Se usará una foto de la carta al guardar."; actualizar(); });
    zona.addEventListener("input",actualizar); zona.addEventListener("change",actualizar); actualizar();
  }

  async function guardarEspecialAtemporal(boton) {
    if (esAliado() && perfil.restaurante_id !== "atemporal") return;
    var auto = $("#atAdminAuto").checked;
    var ids = Array.from(document.querySelectorAll("#ajEspecialAtemporal [data-at-producto]:checked"),function(el){return el.value;});
    if (!auto && ids.length > 3) { toast("Selecciona máximo tres productos",true); return; }
    var c = {activo:$("#atAdminActivo").checked,banner:$("#atAdminBanner").checked,recomendaciones:$("#atAdminRecomendaciones").checked,titulo:$("#atAdminTitulo").value.trim(),mensaje:$("#atAdminMensaje").value.trim(),portada:$("#atAdminPortada").value,fotoPersonalizada:$("#atFotoPersonalizada").value,productos:auto ? null : ids};
    var local = restPorId("atemporal");
    if (!local) {toast("No se encontró Atemporal",true);return;}
    boton.disabled = true;
    try {
      var promo = await window.Store.actualizarPromoParcial(local.id,{especialAtemporal:c});
      reemplazarEnMemoria(Object.assign({},local,{promo:promo}));
      if (!esAliado()) {
        var actual = await window.Store.leerAjustes(true);
        if (!actual) throw new Error("No se pudo actualizar el permiso general");
        await window.Store.guardarAjuste("vitrina",Object.assign({},actual.vitrina || {},{especialAtemporal:c}));
      }
      toast("Especial de Atemporal guardado ✓");
    } catch(ex){toast(mensajeErrorGuardar(ex),true);} finally {boton.disabled=false;}
  }

  function pintarEmpaques() {
    var panel = $("#tabEmpaques");
    var id = esAliado() ? perfil.restaurante_id : panel.dataset.local || restaurantes[0]?.id;
    var r = restPorId(id);
    if (!r) return;
    var selector = document.createElement("select");
    selector.className = "field__input";
    selector.setAttribute("aria-label","Establecimiento");
    restaurantes.forEach(local => selector.add(new Option(local.nombre, local.id, false, local.id === id)));
    selector.onchange = () => { panel.dataset.local = selector.value; pintarEmpaques(); };
    if (id === "atemporal") {
      panel.textContent = "Atemporal Coffee opera sin empaques.";
      panel.prepend(selector);
      return;
    }
    var c = r.promo?.empaques || {};
    var secciones = r.carta || [];
    var items = secciones.flatMap(sec=>(sec.items||[]).map(it=>Object.assign({},it,{sec:sec.sec})));
    var esPack = it=>/empaque|portavaso|porta vaso|bolsa|aislante|bowl|vaso de cart[oó]n|vaso to go/i.test(it.n+" "+it.sec);
    var candidatos = items.filter(it=>esPack(it)||(c.ids||[]).includes(it.id));
    var productos = items.filter(it=>!esPack(it)&&!(c.ids||[]).includes(it.id));
    panel.innerHTML = '<section id="atEmpaquesAdmin"><div class="panel__row"><div><h2 class="panel__title">Empaques · '+esc(r.nombre)+'</h2><p class="muted">Administra los empaques existentes de tu carta y su costo adicional.</p></div><button class="btn-primary" data-editar="'+esc(id)+'">+ Nuevo empaque / editar carta</button></div><label class="vit-on"><input type="checkbox" id="packActivo" '+(c.activo !== false?'checked':'')+'> Habilitar selección de empaques</label><div class="at-pack-table"><div class="at-pack-row at-pack-head"><b>Empaque</b><b>Precio adicional</b><b>Estado</b><b>Acciones</b></div>'+
      (candidatos.length ? "" : '<p class="at-pack-vacio">Esta carta aún no tiene empaques. Agrega uno como producto, en una categoría llamada “Empaques”.</p>') +
      candidatos.map(it=>'<div class="at-pack-row"><div class="at-pack-item">'+(it.foto?'<img src="'+esc(it.foto)+'" alt="" loading="lazy">':'<span></span>')+'<div><strong>'+esc(it.n)+'</strong><small>'+esc(it.d||"")+'</small></div></div><b class="at-pack-price">'+(it.p?'+ '+money(it.p):'Sin costo')+'</b><label><input type="checkbox" data-pack-id value="'+esc(it.id)+'" '+((c.ids||[]).includes(it.id)?'checked':'')+' '+(it.agotado?'disabled':'')+'> '+(it.agotado?'Agotado':'Mostrar')+'</label><button class="btn-copy btn-sm" data-ali-disp="'+esc(id)+'">Editar</button></div>').join("")+
      '</div><div class="at-pack-settings"><section class="aj-card"><h3>Mensaje al cliente</h3><textarea class="field__input" id="packMensaje" maxlength="160" rows="2" placeholder="El valor del empaque se cobra por separado y puede variar según la presentación seleccionada.">'+esc(c.mensaje||"")+'</textarea><small class="at-pack-counter" id="packContador"></small></section><section class="aj-card"><h3>Asignación</h3><p class="muted">¿En qué productos se mostrará?</p><div class="pack-scope-options"><label><input type="radio" name="packScope" value="all" '+(!Array.isArray(c.productos)?'checked':'')+'> En todo el menú</label><label><input type="radio" name="packScope" value="selected" '+(Array.isArray(c.productos)?'checked':'')+'> En productos seleccionados</label></div><p id="packCantidad" class="muted"></p></section></div><section class="pack-exclusive"><h3>Empaques exclusivos por producto</h3><p class="muted">Selecciona uno o varios productos y asigna los mismos empaques en un solo paso.</p><div class="pack-workspace"><div class="pack-product-browser"><input type="search" id="packIndividualBuscar" class="field__input" placeholder="Buscar producto…" aria-label="Buscar producto para asignar"><select id="packIndividualCategoria" class="field__input" aria-label="Categoría"><option value="">Todas las categorías</option>'+Array.from(new Set(productos.map(it=>it.sec||"Otros"))).map(cat=>'<option value="'+esc(cat)+'">'+esc(cat)+'</option>').join("")+'</select><div class="pack-bulk"><button type="button" class="btn-copy btn-sm" id="packMarcar">Seleccionar visibles</button><button type="button" class="btn-copy btn-sm" id="packLimpiar">Limpiar selección</button><button type="button" class="btn-copy btn-sm" id="packGeneralGrupo">Incluir en asignación general</button></div><div class="pack-browser-list">'+productos.map(it=>'<button type="button" class="pack-browser-product" data-pack-pick="'+esc(it.id)+'" data-nombre="'+esc(String(it.n||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""))+'" data-cat="'+esc(it.sec||"Otros")+'">'+(it.foto?'<img src="'+esc(it.foto)+'" alt="" loading="lazy">':'<span class="pack-placeholder"></span>')+'<span><strong>'+esc(it.n)+'</strong><small>'+esc(it.sec||"Otros")+'</small></span><i aria-hidden="true"></i></button>').join("")+'</div><select id="packProductoIndividual" hidden aria-label="Producto para asignar empaques"><option value="">Selecciona un producto</option>'+productos.map(it=>'<option value="'+esc(it.id)+'">'+esc(it.n)+'</option>').join("")+'</select></div><div class="pack-workspace-detail"><div id="packIndividualVacio" class="pack-empty-detail">Selecciona uno o varios productos para configurar sus empaques.</div><div id="packIndividualOpciones" hidden><div class="pack-selected-head" id="packSelectedHead"></div><p id="packIndividualEstado" class="muted"></p><h4>Selecciona los empaques permitidos:</h4><div id="packIndividualGrid" class="at-pack-assign">'+candidatos.map(it=>'<label class="pack-product"><input type="checkbox" data-pack-exclusive value="'+esc(it.id)+'">'+(it.foto?'<img src="'+esc(it.foto)+'" alt="" loading="lazy">':'<span class="pack-placeholder"></span>')+'<span class="pack-product-info"><strong>'+esc(it.n)+'</strong><b>'+esc(money(it.p||0))+'</b></span></label>').join("")+'</div><div class="pack-individual-actions"><button type="button" id="packUsarGeneral" class="btn-copy btn-sm">Usar configuración general</button><button type="button" id="packNinguno" class="btn-copy btn-sm">Limpiar selección</button><button type="button" id="packAplicar" class="btn-primary">✓ Aplicar a seleccionados</button></div></div></div></div><details class="pack-rules"><summary id="packReglasResumen"></summary><div id="packReglasLista"></div></details></section><div class="inline-actions"><button type="button" class="btn-primary" data-aj="guardar-empaques">Guardar cambios</button></div></section>';
    panel.prepend(selector);
    var mensaje = panel.querySelector("#packMensaje"), contador = panel.querySelector("#packContador");
    if(mensaje && contador){var contar=function(){contador.textContent=mensaje.value.length+"/160";};mensaje.addEventListener("input",contar);contar();}
    var reglas=Object.assign(Object.create(null),c.porProducto||{});
    var generalIds=new Set(c.productos||[]), seleccion=new Set();
    var root=panel.querySelector("#atEmpaquesAdmin");
    root._packReglas=reglas;root._packGeneral=generalIds;
    var opciones=panel.querySelector("#packIndividualOpciones"), listaReglas=panel.querySelector("#packReglasLista");
    var exclusivos=Array.from(panel.querySelectorAll("[data-pack-exclusive]"));
    var botones=Array.from(panel.querySelectorAll("[data-pack-pick]"));
    var buscarIndividual=panel.querySelector("#packIndividualBuscar"), catIndividual=panel.querySelector("#packIndividualCategoria");
    var scope=()=>panel.querySelector('[name=packScope]:checked').value;
    var habilitados=()=>Array.from(panel.querySelectorAll("[data-pack-id]:checked:not(:disabled)"),x=>x.value);
    function refrescarReglas(){
      var ids=Object.keys(reglas);
      panel.querySelector("#packReglasResumen").textContent=ids.length+" productos con configuración personalizada";
      listaReglas.innerHTML=ids.map(id=>{var p=productos.find(x=>x.id===id);return p?'<button type="button" class="btn-copy btn-sm" data-pack-rule="'+esc(id)+'">'+esc(p.n)+' · '+(reglas[id].length?reglas[id].length+" empaques":"Sin empaques")+'</button>':"";}).join("");
      panel.querySelector("#packCantidad").textContent=scope()==="all"?"Configuración general en todo el menú":"Configuración general en "+generalIds.size+" productos. Usa el selector inferior para incluirlos o quitarlos.";
      panel.querySelector("#packGeneralGrupo").hidden=scope()==="all";
    }
    function mostrar(){
      var ids=Array.from(seleccion), disponibles=habilitados();
      opciones.hidden=!ids.length;panel.querySelector("#packIndividualVacio").hidden=!!ids.length;
      botones.forEach(x=>{var activo=seleccion.has(x.dataset.packPick);x.classList.toggle("is-active",activo);x.setAttribute("aria-pressed",String(activo));x.classList.toggle("pack-general-included",scope()==="selected"&&generalIds.has(x.dataset.packPick));});
      refrescarReglas();if(!ids.length)return;
      var p=productos.find(x=>x.id===ids[0]);
      panel.querySelector("#packSelectedHead").innerHTML=ids.length===1&&p?(p.foto?'<img src="'+esc(p.foto)+'" alt="">':"")+'<span><small>Producto seleccionado</small><strong>'+esc(p.n)+'</strong></span>':'<span><small>Asignación múltiple</small><strong>'+ids.length+' productos seleccionados</strong></span>';
      var listas=ids.map(id=>Object.prototype.hasOwnProperty.call(reglas,id)?reglas[id]:(scope()==="all"||generalIds.has(id)?disponibles:[]));
      exclusivos.forEach(x=>{x.disabled=!disponibles.includes(x.value);x.checked=!x.disabled&&listas.every(l=>l.includes(x.value));x.indeterminate=!x.disabled&&!x.checked&&listas.some(l=>l.includes(x.value));x.closest("label").classList.toggle("pack-disabled",x.disabled);});
      panel.querySelector("#packIndividualEstado").textContent=ids.length>1?"Marca los empaques y aplica. Se reemplazarán las asignaciones exclusivas de los productos seleccionados.":"Marca los empaques y aplica a este producto.";
    }
    function filtrar(){var q=buscarIndividual.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""),cat=catIndividual.value;botones.forEach(x=>{x.hidden=!(x.dataset.nombre.includes(q)&&(!cat||x.dataset.cat===cat));});}
    buscarIndividual.addEventListener("input",filtrar);catIndividual.addEventListener("change",filtrar);
    botones.forEach(x=>x.addEventListener("click",()=>{var id=x.dataset.packPick;if(seleccion.has(id))seleccion.delete(id);else seleccion.add(id);mostrar();}));
    panel.querySelector("#packMarcar").addEventListener("click",()=>{botones.filter(x=>!x.hidden).forEach(x=>seleccion.add(x.dataset.packPick));mostrar();});
    panel.querySelector("#packLimpiar").addEventListener("click",()=>{seleccion.clear();mostrar();});
    panel.querySelector("#packGeneralGrupo").addEventListener("click",()=>{var todos=Array.from(seleccion).every(id=>generalIds.has(id));seleccion.forEach(id=>todos?generalIds.delete(id):generalIds.add(id));mostrar();});
    panel.querySelector("#packAplicar").addEventListener("click",()=>{var ids=exclusivos.filter(x=>x.checked&&!x.disabled).map(x=>x.value);seleccion.forEach(id=>reglas[id]=ids.slice());mostrar();toast("Asignación preparada para "+seleccion.size+" productos. Guarda los cambios.");});
    panel.querySelector("#packUsarGeneral").addEventListener("click",()=>{seleccion.forEach(id=>delete reglas[id]);mostrar();});
    panel.querySelector("#packNinguno").addEventListener("click",()=>{exclusivos.forEach(x=>{x.checked=false;x.indeterminate=false;});});
    listaReglas.addEventListener("click",e=>{var btn=e.target.closest("[data-pack-rule]");if(btn){seleccion.clear();seleccion.add(btn.dataset.packRule);mostrar();}});
    root.addEventListener("change",e=>{if(e.target.matches("[data-pack-id],[name=packScope]"))mostrar();});
    mostrar();
  }
  async function guardarEmpaques(boton) {
    var id = $("#tabEmpaques select").value;
    if (id === "atemporal" || esAliado() && id !== perfil.restaurante_id) return;
    var r = restPorId(id);
    if (!r) return;
    var ids=Array.from(document.querySelectorAll("[data-pack-id]:checked"),el=>el.value);
    var productos=document.querySelector('[name=packScope]:checked').value==="all"?null:Array.from($("#atEmpaquesAdmin")._packGeneral||[]);
    var c={activo:$("#packActivo").checked,ids:ids,productos:productos,porProducto:$("#atEmpaquesAdmin")._packReglas||{},mensaje:$("#packMensaje").value.trim()};

    boton.disabled=true;
    try{var promo=await window.Store.actualizarPromoParcial(r.id,{empaques:c});reemplazarEnMemoria(Object.assign({},r,{promo:promo}));toast("Empaques guardados ✓");}catch(ex){toast(mensajeErrorGuardar(ex),true);}finally{boton.disabled=false;}
  }

