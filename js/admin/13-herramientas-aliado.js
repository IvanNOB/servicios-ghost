  /* ---- Abrir / cerrar ya ---- */
  async function alternarAbierto(id, boton) {
    var r = restPorId(id);
    if (!r) return;
    var copia = JSON.parse(JSON.stringify(r));
    copia.abierto = !(r.abierto !== false);
    if (!copia.abierto && !confirm("¿Cerrar " + r.nombre + " ahora? Los clientes verán “Cerrado” y no podrán pedir hasta que lo vuelvas a abrir.")) return;
    boton.disabled = true;
    boton.innerHTML = '<span class="spinner"></span>';
    try {
      await window.Store.guardar(copia, { soloActualizar: esAliado() });
      reemplazarEnMemoria(copia);
      toast(copia.abierto ? "▶️ " + r.nombre + " ya recibe pedidos" : "⏸️ " + r.nombre + " quedó cerrado");
      pintarLista();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      pintarLista();
    }
  }

  /* ---- Disponibilidad rápida: agotados y precios, se guarda solo ---- */
  function abrirDisponibilidad(id) {
    var r = restPorId(id);
    if (!r) return;
    dispCopia = JSON.parse(JSON.stringify(r));
    var html =
      '<p class="muted" style="margin-top:0">Apaga lo que se te acabó y ajusta precios aquí mismo. <strong>Todo se guarda solo</strong> y se ve en la tienda al instante.</p>' +
      '<div class="disp-barra">' +
        '<input class="field__input" id="dispBuscar" type="search" placeholder="🔎 Buscar producto…" autocomplete="off" />' +
        '<span class="disp-estado" id="dispEstado" role="status" aria-live="polite"></span>' +
      "</div>";
    (dispCopia.carta || []).forEach(function (s, si) {
      html += '<div class="disp-sec" data-disp-sec><h4>' + esc(s.sec) + "</h4>";
      (s.items || []).forEach(function (it, pi) {
        var k = si + "-" + pi;
        html +=
          '<div class="disp-fila' + (it.agotado ? " disp-fila--agotado" : "") + '" data-disp-fila data-n="' + esc(String(it.n || "").toLowerCase()) + '">' +
            '<label class="disp-toggle" title="Disponible / agotado"><input type="checkbox" data-disp-ag="' + k + '"' + (it.agotado ? "" : " checked") +
              ' aria-label="' + esc(it.n) + ' disponible" /><span class="disp-switch"></span></label>' +
            '<span class="disp-nombre">' + esc(it.n) +
              (Array.isArray(it.opciones) && it.opciones.length ? ' <small class="muted">· con opciones</small>' : "") +
              '<small class="disp-tag">' + (it.agotado ? "Agotado" : "Disponible") + "</small></span>" +
            '<span class="disp-precio"><span>$</span><input class="field__input" type="number" min="0" step="100" inputmode="numeric" data-disp-p="' + k + '" value="' +
              esc(it.p || "") + '" aria-label="Precio de ' + esc(it.n) + '" /></span>' +
          opcionesRapidas(it, k) +
          "</div>";
      });
      html += "</div>";
    });
    if (!(dispCopia.carta || []).length) html += '<p class="muted">Aún no tienes productos. Agrégalos en “Editar mi carta”.</p>';
    abrirAli("Productos y precios · " + r.nombre, html);
  }
  function opcionesRapidas(it, clave) {
    var grupos = it.opciones || [];
    if (!grupos.length) return "";
    return '<details class="disp-opciones"><summary>Precios de opciones</summary>' + grupos.map(function (g, i) {
      return '<fieldset><legend>' + esc(g.nombre) + '</legend>' + (g.opciones || []).map(function (o, j) {
        return '<label>' + esc(o.n) + '<span>Adicional $ <input type="number" min="0" step="1" inputmode="numeric" data-disp-extra="' + clave +
          '" data-grupo="' + i + '" data-opcion="' + j + '" value="' + (Number(o.precio) || 0) + '"></span></label>';
      }).join("") + '</fieldset>';
    }).join("") + '</details>';
  }
  function itemDisp(k) {
    var p = k.split("-");
    var s = dispCopia && dispCopia.carta[Number(p[0])];
    return s && s.items[Number(p[1])];
  }
  function programarGuardadoDisp() {
    var est = $("#dispEstado");
    if (est) { est.textContent = "Guardando…"; est.className = "disp-estado"; }
    if (dispTimer) clearTimeout(dispTimer);
    dispTimer = setTimeout(function () { dispTimer = null; guardarDisp(); }, 700);
  }
  async function guardarDisp() {
    if (!dispCopia) return;
    var copia = JSON.parse(JSON.stringify(dispCopia));
    var est = $("#dispEstado");
    dispGuardando = (async function () {
      try {
        await window.Store.guardar(copia, { soloActualizar: esAliado() });
        if (dispCopia && dispCopia.id === copia.id) dispCopia._base = copia._base;
        reemplazarEnMemoria(copia);
        if (est) { est.textContent = "✓ Guardado"; est.className = "disp-estado disp-estado--ok"; }
      } catch (ex) {
        if (est) { est.textContent = "⚠️ " + mensajeErrorGuardar(ex); est.className = "disp-estado disp-estado--error"; }
      } finally { dispGuardando = null; }
    })();
    return dispGuardando;
  }

  /* ---- Promoción propia ---- */
  function abrirPromo(id) {
    var r = restPorId(id);
    if (!r) return;
    var p = r.promo || {};
    var faltaSql = window.Store.columnasFaltantes().indexOf("promo") !== -1;
    abrirAli("🔥 Mi promoción · " + r.nombre,
      (faltaSql ? '<p class="aviso-sql aviso-sql--inline">Las promociones se activan cuando el equipo de Servicios Ghost termine de configurar el sistema.</p>' : "") +
      '<p class="muted" style="margin-top:0">Sale como una etiqueta dorada en tu tarjeta y arriba de tu carta. Que sea corta y clara.</p>' +
      '<div class="promo-ideas">' + ["2x1 en granizados", "10% en tu primer pedido", "Postre gratis desde $40.000", "Combo del día $15.000"].map(function (t) {
        return '<button type="button" class="chip chip--sm" data-promo-idea="' + esc(t) + '">' + esc(t) + "</button>";
      }).join("") + "</div>" +
      '<div class="field"><label class="field__label" for="promoTexto">Texto de la promoción <span class="muted">(máx. 40 letras)</span></label>' +
        '<input class="field__input" id="promoTexto" maxlength="40" value="' + esc(p.texto || "") + '" placeholder="Ej: 2x1 en granizados" /></div>' +
      '<div class="field"><label class="field__label" for="promoHasta">Válida hasta <span class="muted">(opcional; se quita sola)</span></label>' +
        '<input class="field__input" id="promoHasta" type="date" min="' + esc(hoyISO()) + '" value="' + esc(p.hasta || "") + '" /></div>' +
      '<div class="promo-vista" id="promoVista"></div>' +
      '<div class="actions">' +
        '<button type="button" class="btn-primary" data-promo-guardar="' + esc(id) + '">💾 Guardar promoción</button>' +
        (p.texto ? '<button type="button" class="btn-danger" data-promo-quitar="' + esc(id) + '">Quitar promoción</button>' : "") +
      "</div>");
    pintarVistaPromo();
  }
  function pintarVistaPromo() {
    var v = $("#promoVista"), t = (($("#promoTexto") || {}).value || "").trim();
    if (v) v.innerHTML = t ? 'Así se verá: <span class="promo-badge">🔥 ' + esc(t) + "</span>" : "";
  }
  async function guardarPromo(id, quitar, boton) {
    var r = restPorId(id);
    if (!r) return;
    var texto = quitar ? "" : (($("#promoTexto") || {}).value || "").trim();
    if (!quitar && !texto) { toast("Escribe el texto de la promoción", true); return; }
    var copia = JSON.parse(JSON.stringify(r));
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      copia.promo = await window.Store.actualizarPromoParcial(id, {texto:texto, hasta:($("#promoHasta") || {}).value || ""});
      reemplazarEnMemoria(copia);
      toast(texto ? "Promoción publicada" : "Promoción quitada");
      cerrarAli();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      boton.disabled = false;
      boton.textContent = quitar ? "Quitar promoción" : "💾 Guardar promoción";
    }
  }

  var fotoEstadoTemporal;
  function liberarFotoEstado() {
    if (fotoEstadoTemporal) URL.revokeObjectURL(fotoEstadoTemporal);
    fotoEstadoTemporal = null;
  }

  function tiempoEstado(estado) {
    var minutos = Math.max(1, Math.ceil((Date.parse(estado.hasta) - Date.now()) / 60000));
    var horas = Math.floor(minutos / 60);
    return horas ? "Quedan " + horas + " h " + minutos % 60 + " min" : "Quedan " + minutos + " min";
  }

  function tarjetaEstado(local) {
    var estados = window.Store.estadosActivos(local.promo);
    return '<button type="button" class="tile tile-estado" data-ali-estado="' + esc(local.id) + '">' +
      '<span class="tile-estado__icono" aria-hidden="true">' +
      (estados.length ? estados.length : "+") + '</span>' +
      '<strong>Mi estado</strong><small>' + (estados.length ? estados.length + " en el aire" : "Comparte por 24 h") +
      '</small><span class="tile-estado__accion">' + "Gestionar estados" + '</span></button>';
  }

  function esVideoArchivoEstado(archivo) {
    return !!archivo && /^video\/(mp4|webm)$/.test(archivo.type) && /\.(mp4|webm)$/i.test(archivo.name);
  }

  function abrirEstado(id) {
    var local=restPorId(id);
    if(!local || (esAliado()&&perfil.restaurante_id!==id))return;
    liberarFotoEstado();
    if(!window.GhostHistoriasAdmin){toast("No se pudo cargar el editor de estados. Recarga la página.",true);return;}
    abrirAli("Estados e historias · "+local.nombre,'<div id="ghStoryEditor"></div>');
    window.GhostHistoriasAdmin.mount($("#ghStoryEditor"),{
      local:local, toast:toast,
      upload:function(file){return esVideoArchivoEstado(file)?window.Store.subirFoto(file,esAliado()?"aliados/"+id+"/estados":"estados"):subirFotoComprimida(file,"estados",1440);},
      save:async function(transform){local.promo=await window.Store.actualizarPromoParcial(id,function(promo){return {estados:transform((Array.isArray(promo?.estados)?promo.estados:promo?.estado?[promo.estado]:[]).filter(x=>Date.parse(x.hasta)>Date.now()))};});return local.promo;},
      close:cerrarAli,
      draftKey:"ghost-historias:"+id+":"+String(perfil?.id||$("#adminUser").textContent||"")
    });
  }
  async function guardarEstado(boton, quitar) {
    // Compatibilidad con controles antiguos; el nuevo editor gestiona la publicación.
    if(quitar){var id=boton.dataset.estadoQuitar,local=restPorId(id);if(!local||(esAliado()&&perfil.restaurante_id!==id))return;
      try{local.promo=await window.Store.actualizarPromoParcial(id,p=>({estados:(p?.estados|| (p?.estado?[p.estado]:[])).filter(x=>x.id!==boton.dataset.estadoId)}));abrirEstado(id);}catch(e){toast(mensajeErrorGuardar(e),true);}}
  }

