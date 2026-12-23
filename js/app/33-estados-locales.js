  function colorEstado(local) {
    return coloresEstado[local.id] || (/^#[0-9a-f]{6}$/i.test(local.color) ? local.color : "#d4af37");
  }
  function ghSeen(item,mark){
    var key=item.local.id+":"+item.estado.id, seen=leerLS("ghost_story_seen_v1",{})||{};
    if(mark){seen[key]=Date.now();Object.keys(seen).forEach(k=>{if(Date.now()-seen[k]>7*86400000)delete seen[k];});escribirLS("ghost_story_seen_v1",seen);}
    return !!seen[key];
  }
  function ghReaction(item,value){
    var key=item.local.id+":"+item.estado.id, all=leerLS("ghost_story_reactions_v1",{})||{};
    if(value!==undefined){if(all[key]===value)delete all[key];else all[key]=value;var keys=Object.keys(all);if(keys.length>300)keys.slice(0,keys.length-300).forEach(k=>delete all[k]);escribirLS("ghost_story_reactions_v1",all);
      if(window.GhostMaintenance?.canOrder()&&window.Store?.registrarReaccion){var dispositivo=leerLS("ghost_story_device_v1",null);if(!dispositivo){dispositivo=crypto.randomUUID();escribirLS("ghost_story_device_v1",dispositivo);}window.Store.registrarReaccion(item.local.id,item.estado.id,dispositivo,all[key]||null).catch(()=>{});}
    }
    return all[key]||"";
  }
  function ghStoryClock(ms){
    clearTimeout(ghStoryTimer);ghStoryRemaining=ms;ghStoryStarted=Date.now();ghStoryPaused=false;
    var bar=$("#estadoProgreso").querySelector(".gh-current");if(bar){bar.style.animationDuration=ms+"ms";bar.style.animationPlayState="running";}
    ghStoryTimer=setTimeout(function(){if(!visorEstado.hidden){if(estadoSeleccionado+1<estadosVisibles.length)mostrarEstado(estadoSeleccionado+1);else cerrarEstado();}},ms);
  }
  function ghPauseStory(pause){
    var bar=$("#estadoProgreso").querySelector(".gh-current");
    if(pause&&!ghStoryPaused){clearTimeout(ghStoryTimer);ghStoryRemaining=Math.max(50,ghStoryRemaining-(Date.now()-ghStoryStarted));ghStoryPaused=true;if(bar)bar.style.animationPlayState="paused";}
    else if(!pause&&ghStoryPaused){ghStoryPaused=false;ghStoryStarted=Date.now();if(bar)bar.style.animationPlayState="running";ghStoryTimer=setTimeout(function(){if(estadoSeleccionado+1<estadosVisibles.length)mostrarEstado(estadoSeleccionado+1);else cerrarEstado();},ghStoryRemaining);}
  }
  // Ivan pidió esconder "Estados" en la portada por ahora (23 dic 2026).
  // Para volver a mostrarlos: cambiar a true. Lo publicado en el panel no se borra.
  var MOSTRAR_ESTADOS = false;
  function renderEstados() {
    var grupos = DATA.map(function (local) {
      var estados = window.Store?.estadosActivos(local.promo) || [];
      return {local:local, estados:estados};
    }).filter(function (grupo) { return grupo.estados.length; });
    var lista = grupos.flatMap(function (grupo) {
      return grupo.estados.map(function (estado) { return {local:grupo.local, estado:estado}; });
    });
    var zona = $("#estadosLocales");
    zona.hidden = !MOSTRAR_ESTADOS || !DATA.length;
    var contenedor = $("#estadosLista");
    var html = grupos.map(function (grupo) {
      var local = grupo.local;
      var estado = grupo.estados[grupo.estados.length - 1];
      var video = esVideoEstado(estado.foto);
      var medio = local.logo ? '<img src="'+esc(local.logo)+'" alt="" loading="lazy" decoding="async">' : (video?'<video src="'+esc(estado.foto)+'" preload="metadata" muted playsinline></video>':'<img src="'+esc(estado.foto)+'" alt="" loading="lazy">');
      var visto=grupo.estados.every(e=>ghSeen({local:local,estado:e},false));
      return '<button type="button" aria-label="Estados de ' + esc(local.nombre) + '" data-estado-local="' + esc(local.id) + '" class="'+(visto?'gh-seen':'gh-unseen')+'" style="--estado-color:' + colorEstado(local) + '">' +
        '<span class="estado-medio">' + medio + '</span>' + (grupo.estados.length > 1 ? '<span class="estado-cantidad">' + grupo.estados.length + '</span>' : '') + '<strong>' + esc(nombreCorto(local)) + '</strong></button>';
    }).join("");
    var conEstado = new Set(grupos.map(function (g) { return g.local.id; }));
    var otros = DATA.filter(function (r) { return !conEstado.has(r.id); }).slice(0, Math.max(0, 6 - grupos.length));
    var novedades = lista.length ? '<button type="button" data-novedades><span class="estado-medio sg-novedades">' +
      imagenInicio("assets/inicio/ghost.webp") + '</span><strong>Novedades</strong></button>' : '';
    html = novedades + html + otros.map(function (r) {
      return '<button type="button" data-explorar-carta="' + esc(r.id) + '" aria-label="Ver carta de ' + esc(r.nombre) + '"><span class="estado-medio sg-local">' +
        visualLocal(r) + '</span><strong>' + esc(nombreCorto(r)) + '</strong></button>';
    }).join("") + '<button type="button" data-destino="restaurantes"><span class="estado-medio sg-todos">' +
      iconoInicio("mas") + '</span><strong>Ver todos</strong></button>';
    if (contenedor.dataset.contenido !== html) {
      contenedor.innerHTML = html;
      contenedor.dataset.contenido = html;
    }
    var destacado=lista.filter(x=>x.estado.portada!==false).sort((a,b)=>Date.parse(b.estado.creado||b.estado.hasta)-Date.parse(a.estado.creado||a.estado.hasta))[0];
    var feature=$("#ghStoryFeatured"); if(feature){feature.hidden=!destacado;var fhtml=destacado?'<div class="gh-feature-brand">'+(destacado.local.logo?'<img src="'+esc(destacado.local.logo)+'" alt="">':"")+'<span><b>'+esc(destacado.local.nombre)+'</b><small>Historia destacada</small></span></div><button class="gh-feature-media" data-gh-open="'+esc(destacado.estado.id)+'" data-gh-local="'+esc(destacado.local.id)+'" aria-label="Ver historia">'+(esVideoEstado(destacado.estado.foto)?'<video preload="metadata" muted playsinline src="'+esc(destacado.estado.foto)+'"></video><i>▶</i>':'<img src="'+esc(destacado.estado.foto)+'" loading="lazy" alt="">')+'</button><p>'+esc(destacado.estado.texto)+'</p><div class="gh-feature-actions"><button data-gh-menu-local="'+esc(destacado.local.id)+'">Ver carta</button><button data-gh-menu-local="'+esc(destacado.local.id)+'">Pedir ahora</button></div>':"";if(feature.dataset.render!==fhtml){feature.innerHTML=fhtml;feature.dataset.render=fhtml;}}
    var actual = estadosVisibles[estadoSeleccionado];
    estadosVisibles = lista;
    var indice = lista.findIndex(function (item) { return item.local.id === actual?.local.id && item.estado.id === actual?.estado.id; });
    if (!lista.length) cerrarEstado();
    else if (!visorEstado.hidden) {if(indice<0)cerrarEstado();else mostrarEstado(indice);}
  }
  function esVideoEstado(url) {
    return /\.(mp4|webm)(?:[?#]|$)/i.test(url);
  }
  function cerrarEstado() {
    visorEstado.hidden = true;
    clearTimeout(ghStoryTimer);ghStoryPaused=false;document.documentElement.classList.remove("gh-story-open");
    $("#estadoVideo").pause();
    if(ghStoryFocus&&ghStoryFocus.isConnected)ghStoryFocus.focus();ghStoryFocus=null;
    $("#estadosLista").querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
  }
  function mostrarEstado(indice) {
    var item = estadosVisibles[indice];
    if (!item) return;
    if(visorEstado.hidden)ghStoryFocus=document.activeElement;
    var local = item.local;
    var estado = item.estado;
    var cambiarMedio = visorEstado.hidden || estadoSeleccionado !== indice || visorEstado.dataset.foto !== estado.foto;
    estadoSeleccionado = indice;
    $("#estadoLocal").textContent = local.nombre;
    $("#ghStoryTime").textContent=estado.creado?fechaRelativa(estado.creado):"Historia del establecimiento";
    var logo=$("#ghStoryLogo");logo.hidden=!local.logo;if(local.logo)logo.src=local.logo;
    ghSeen(item,true);
    $("#estadosLista").querySelectorAll("[data-estado-local]").forEach(b=>{var seen=estadosVisibles.filter(x=>x.local.id===b.dataset.estadoLocal).every(x=>ghSeen(x));b.classList.toggle("gh-seen",seen);b.classList.toggle("gh-unseen",!seen);});
    visorEstado.querySelectorAll("[data-gh-reaction]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ghReaction===ghReaction(item))));
    var imagen = $("#estadoImagen");
    var video = $("#estadoVideo");
    var esVideo = esVideoEstado(estado.foto);
    imagen.hidden = esVideo;
    video.hidden = !esVideo;
    if (esVideo && video.getAttribute("src") !== estado.foto) video.src = estado.foto;
    if (!esVideo) {
      video.pause();
      if (imagen.getAttribute("src") !== estado.foto) imagen.src = estado.foto;
    }
    imagen.alt = estado.texto ? "" : "Foto publicada por " + local.nombre;
    $("#estadoDescripcion").textContent = estado.texto;
    $("#estadoPosicion").textContent = (indice+1) + " de " + estadosVisibles.length;
    visorEstado.style.setProperty("--estado-color",colorEstado(local));
    visorEstado.querySelector('[data-estado-paso="-1"]').disabled = indice === 0;
    visorEstado.querySelector('[data-estado-paso="1"]').disabled = indice === estadosVisibles.length-1;
    $("#estadosLista").querySelectorAll("[data-estado-local]").forEach(function (boton) {
      boton.setAttribute("aria-pressed", String(boton.dataset.estadoLocal === local.id));
    });
    visorEstado.hidden = false;document.documentElement.classList.add("gh-story-open");
    if (cambiarMedio) {
      visorEstado.dataset.foto = estado.foto;
      $("#estadoProgreso").innerHTML = estadosVisibles.map(function (entry, i) {
        if(entry.local.id!==local.id)return "";
        return i<indice ? "<span class=estado-paso-activo></span>" : i===indice?"<span><i class=gh-current></i></span>":"<span></span>";
      }).join("");
      clearTimeout(ghStoryTimer);
      if(esVideo){try{video.currentTime=0;}catch(e){}video.play().catch(()=>{});ghStoryPaused=false;}
      else ghStoryClock((estado.duracion||5)*1000);
      visorEstado.querySelector("[data-estado-cerrar]").focus({preventScroll:true});
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        (esVideo ? video : imagen).animate([{opacity:.65,transform:"scale(.985)"},{opacity:1,transform:"scale(1)"}], {duration:200});
      }
    }
  }
  $("#estadosLista").addEventListener("click",function (e) {
    var boton = e.target.closest("[data-estado-local]");
    if (!boton) return;
    var first=estadosVisibles.findIndex(item=>item.local.id===boton.dataset.estadoLocal&&!ghSeen(item));
    mostrarEstado(first>=0?first:estadosVisibles.findIndex(function (item) { return item.local.id === boton.dataset.estadoLocal; }));
  });
  $("#ghStoryFeatured").addEventListener("click",function(e){var b=e.target.closest("[data-gh-open],[data-gh-menu-local]");if(!b)return;if(b.dataset.ghMenuLocal){irAPlato(b.dataset.ghMenuLocal);return;}mostrarEstado(estadosVisibles.findIndex(x=>x.estado.id===b.dataset.ghOpen&&x.local.id===b.dataset.ghLocal));});
  $("#estadoVideo").addEventListener("ended",()=>{if(visorEstado.hidden)return;if(estadoSeleccionado+1<estadosVisibles.length)mostrarEstado(estadoSeleccionado+1);else cerrarEstado();});
  $("#estadoVideo").addEventListener("timeupdate",()=>{var video=$("#estadoVideo"),bar=$("#estadoProgreso").querySelector(".gh-current");if(!visorEstado.hidden&&bar&&video.duration){bar.style.animation="none";bar.style.width=(video.currentTime/video.duration*100)+"%";}});
  document.addEventListener("keydown",function(e){if(visorEstado.hidden)return;if(e.key==="Tab"){var focus=Array.from(visorEstado.querySelectorAll("button:not([disabled]),video:not([hidden])")).filter(x=>!x.hidden);var first=focus[0],last=focus[focus.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;}if(e.key==="Escape"){e.preventDefault();cerrarEstado();}else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();mostrarEstado(estadoSeleccionado+(e.key==="ArrowRight"?1:-1));}});
  document.addEventListener("visibilitychange",function(){if(visorEstado.hidden)return;var item=estadosVisibles[estadoSeleccionado];if(esVideoEstado(item?.estado.foto||"")){if(document.hidden)$("#estadoVideo").pause();}else ghPauseStory(document.hidden);});
  var inicioGestoEstado = null;
  var medioEstado = visorEstado.querySelector(".estado-visor__medio");
  medioEstado.addEventListener("pointerdown", function (e) {
    if (e.target.matches("video")||e.target.closest("button")) return;
    ghPauseStory(true);
    inicioGestoEstado = {x:e.clientX, y:e.clientY};
  });
  medioEstado.addEventListener("pointercancel", function () { inicioGestoEstado = null;ghPauseStory(false); });
  medioEstado.addEventListener("pointerup", function (e) {
    if (!inicioGestoEstado) return;
    var dx = e.clientX - inicioGestoEstado.x;
    var dy = e.clientY - inicioGestoEstado.y;
    inicioGestoEstado = null;
    ghPauseStory(false);
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {var dir=dx<0?1:-1,cur=estadosVisibles[estadoSeleccionado]?.local.id,i=estadoSeleccionado+dir;while(estadosVisibles[i]?.local.id===cur)i+=dir;if(dir<0&&estadosVisibles[i]){var prev=estadosVisibles[i].local.id;while(estadosVisibles[i-1]?.local.id===prev)i--;}mostrarEstado(i);}
    else if(Math.abs(dx)<12&&Math.abs(dy)<12){var bounds=medioEstado.getBoundingClientRect();mostrarEstado(estadoSeleccionado+(e.clientX<bounds.left+bounds.width/2?-1:1));}
  });
  visorEstado.addEventListener("click",function (e) {
    var reaction=e.target.closest("[data-gh-reaction]");if(reaction){var item=estadosVisibles[estadoSeleccionado];if(item){var value=ghReaction(item,reaction.dataset.ghReaction);visorEstado.querySelectorAll("[data-gh-reaction]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.ghReaction===value)));}return;}
    var paso = e.target.closest("[data-estado-paso]");
    if (paso) mostrarEstado(estadoSeleccionado + Number(paso.dataset.estadoPaso));
    if (e.target.closest("[data-estado-cerrar]")) cerrarEstado();
    if (e.target.closest("[data-estado-carta]")) {
      var local = estadosVisibles[estadoSeleccionado]?.local;
      cerrarEstado();
      if (local) irAPlato(local.id);
    }
  });

