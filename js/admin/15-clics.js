  /* ------------------- Delegación de eventos ---------------------- */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t.closest) return;

    // Cerrar editor
    if (t.closest("[data-editor-close]")) { cerrarEditor(); return; }

    // Nuevo restaurante
    if (t.closest("#btnNuevo")) { abrirEditor(nuevoRestaurante()); return; }

    // Pegar carta automática / copiar prompt
    var imp = t.closest("[data-import]");
    if (imp) { importarCarta(imp.getAttribute("data-import")); return; }
    if (t.closest("[data-copiar-prompt]")) { copiarPrompt(); return; }

    // Menú del día (desayunos y almuerzos)
    if (t.closest("[data-alm-close]")) { cerrarPublicarAlmuerzo(); return; }
    var pub = t.closest("[data-alm-publicar]");
    if (pub) { abrirPublicarAlmuerzo(pub.getAttribute("data-alm-publicar")); return; }
    var rep = t.closest("[data-alm-repetir]");
    if (rep) { repetirMenu(rep.getAttribute("data-alm-repetir"), rep); return; }
    var qui = t.closest("[data-alm-quitar]");
    if (qui) { quitarAlmuerzo(qui.getAttribute("data-alm-quitar")); return; }
    if (t.closest("#btnPublicarAlm")) { publicarAlmuerzo(); return; }
    if (t.closest("#btnLeerWhatsapp")) { llenarDesdeWhatsapp(); return; }
    var tm = t.closest("[data-tipo-menu]");
    if (tm) { cambiarTipoMenu(tm.getAttribute("data-tipo-menu")); return; }
    if (t.closest("[data-pub-foto-quitar]")) { $("#pubFoto").value = ""; $("#pubFotoBox").innerHTML = pubFotoHTML(""); return; }
    if (t.closest("#btnNuevoLugarAlm")) {
      var nl = nuevoRestaurante();
      nl.cat = "Almuerzos corrientes";
      nl.almuerzo = { activo: false, titulo: "Almuerzo del día", desc: "", precio: 0, grupos: [] };
      abrirEditor(nl);
      return;
    }

    // Pestañas
    var tab = t.closest("[data-tab]");
    if (tab) { cambiarTab(tab.dataset.tab); window.scrollTo(0, 0); return; }

    // Pedidos: refrescar
    if (t.closest("#btnRefrescarPedidos")) { recargarPedidos(); return; }

    // Visitas: refrescar
    if (t.closest("#btnRefrescarVisitas")) { cargarVisitas(); return; }

    // Pedidos: avanzar estado
    var av = t.closest("[data-avanzar]");
    if (av) { avanzarPedido(av.getAttribute("data-avanzar"), av.getAttribute("data-estado")); return; }

    // Pedidos: cancelar
    var ca = t.closest("[data-cancelar]");
    if (ca) { cancelarPedido(ca.getAttribute("data-cancelar")); return; }

    // Editar / borrar en la lista
    var ed = t.closest("[data-editar]");
    if (ed) {
      var id = ed.getAttribute("data-editar");
      var r = restaurantes.filter(function (x) { return x.id === id; })[0];
      if (r) abrirEditor(r);
      if (r && ed.hasAttribute("data-ir-horario")) {
        var horario = elEditorBody.querySelector("[data-hor]")?.closest("details");
        if (horario) {
          horario.open = true;
          horario.scrollIntoView({block:"start"});
        }
      }
      // "WhatsApp de pedidos": abre el editor justo en ese campo.
      if (r && ed.hasAttribute("data-ir-wa")) setTimeout(function () {
        var w = document.getElementById("campoWhatsapp");
        if (w) { w.scrollIntoView({ block: "center" }); w.focus({ preventScroll: true }); }
      }, 80);
      return;
    }
    var sinc = t.closest("[data-sincronizar]");
    if (sinc) { sincronizarCarta(sinc.getAttribute("data-sincronizar"), sinc); return; }
    var bo = t.closest("[data-borrar]");
    if (bo) { borrar(bo.getAttribute("data-borrar")); return; }

    // Horario: copiar el lunes a todos / quitar
    if (t.closest("[data-hor-copiar]")) {
      var on = elEditorBody.querySelector('[data-hor-abre-dia="lun"]');
      var a0 = elEditorBody.querySelector('[data-hor-abre="lun"]').value;
      var c0 = elEditorBody.querySelector('[data-hor-cierra="lun"]').value;
      DIAS_H.forEach(function (d) {
        elEditorBody.querySelector('[data-hor-abre-dia="' + d[0] + '"]').checked = on.checked;
        var a = elEditorBody.querySelector('[data-hor-abre="' + d[0] + '"]');
        var c = elEditorBody.querySelector('[data-hor-cierra="' + d[0] + '"]');
        a.value = a0; c.value = c0; a.disabled = c.disabled = !on.checked;
      });
      toast("Horario del lunes copiado a toda la semana");
      return;
    }
    if (t.closest("[data-hor-limpiar]")) {
      elEditorBody.querySelectorAll("[data-hor-abre-dia]").forEach(function (x) { x.checked = false; });
      elEditorBody.querySelectorAll("[data-hor-abre],[data-hor-cierra]").forEach(function (x) { x.disabled = true; });
      return;
    }

    // Quitar la foto de un plato
    var qf = t.closest("[data-plato-foto-quitar]");
    if (qf) {
      leerEditor();
      var pq = qf.getAttribute("data-plato-foto-quitar").split("-");
      var itq = editando.carta[Number(pq[0])].items[Number(pq[1])];
      if (itq) delete itq.foto;
      pintarEditor();
      return;
    }

    // Ajustes / ventas / avisos
    if (t.closest("#btnAvisos")) { alternarAvisos(); return; }
    if (t.closest("#btnCsv")) { descargarCsv(); return; }
    var aj = t.closest("[data-aj]");
    if (aj) {
      var accion = aj.getAttribute("data-aj");
      if (accion === "guardar-empaques") { guardarEmpaques(aj); return; }
      if (accion === "activar-mantenimiento" || accion === "desactivar-mantenimiento") { guardarMantenimiento(aj,accion === "activar-mantenimiento"); return; }
      if (accion === "guardar-especial-atemporal") { if (!esAliado() || perfil.restaurante_id === "atemporal") guardarEspecialAtemporal(aj); return; }
      if (accion === "restablecer-especial-atemporal") { if (esAliado()) pintarEspecialAliado(); else cargarVitrinaPrincipal(); return; }
      if (perfil?.rol === "admin" && accion === "guardar-vitrina") { guardarVitrina(aj); return; }
      if (perfil?.rol === "admin" && accion === "descartar-vitrina") {
        if (!vitrinaGuardando && vitrinaPublicada) {
          vitrinaBorrador = structuredClone(vitrinaPublicada);
          renderControlesVitrina();
          directorio.pintar();
        }
        return;
      }
      accionAjustes(accion, aj); return;
    }

    // Quitar foto
    if (t.closest("[data-quitar-foto]")) {
      leerEditor(); editando.logo = ""; editando.logoPos = null; pintarEditor(); return;
    }

    // Secciones
    // Cambiar el orden de secciones y productos
    var ord = t.closest("[data-orden]");
    if (ord) {
      leerEditor();
      var po = ord.getAttribute("data-orden").split("|"), dir = po[2], nueva, sel;
      if (po[0] === "sec") {
        nueva = moverEnLista(editando.carta, Number(po[1]), dir);
        sel = '[data-seccion="' + nueva + '"]';
      } else {
        var k = po[1].split("-"), siO = Number(k[0]);
        nueva = moverEnLista(editando.carta[siO].items, Number(k[1]), dir);
        sel = '[data-plato="' + siO + "-" + nueva + '"]';
      }
      if (nueva < 0) return;
      pintarEditor();
      var movido = elEditorBody.querySelector(sel);
      if (movido) {
        movido.scrollIntoView({ block: "center" });
        movido.classList.add("orden-movido");
        setTimeout(function () { movido.classList.remove("orden-movido"); }, 900);
      }
      toast("Orden cambiado ✓ (recuerda Guardar cambios)");
      return;
    }
    var addSec = t.closest("[data-add-seccion]");
    if (addSec) {
      leerEditor();
      var nombreCat = addSec.getAttribute("data-add-seccion") || "";
      editando.carta.push({ sec: nombreCat, items: nombreCat ? [{ n: "", d: "", p: 0, agotado: false }] : [] });
      catActiva = editando.carta.length - 1;
      pintarEditor();
      if (!nombreCat) { var inpC = elEditorBody.querySelector('[data-sec-nombre="' + catActiva + '"]'); if (inpC) inpC.focus(); }
      return;
    }
    var irCat = t.closest("[data-cat-ir]");
    if (irCat) {
      var kCat = Number(irCat.getAttribute("data-cat-ir"));
      var estaba = catActiva;
      mostrarCategoria(kCat === estaba ? -1 : kCat);
      if (kCat !== estaba) {
        var fila = irCat.closest("[data-seccion]");
        if (fila) setTimeout(function () { fila.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 30);
      }
      return;
    }
    var delSec = t.closest("[data-del-seccion]");
    if (delSec) {
      leerEditor();
      var nSec = ((editando.carta[Number(delSec.getAttribute("data-del-seccion"))] || {}).items || []).length;
      if (nSec && !confirm("¿Quitar esta categoría y sus " + nSec + " productos? (Se aplica al pulsar Guardar cambios)")) return;
      editando.carta.splice(Number(delSec.getAttribute("data-del-seccion")), 1);
      catActiva = Math.max(0, Math.min(catActiva, editando.carta.length - 1));
      pintarEditor(); return;
    }
    // Copiar las adiciones de una sección a todas
    var adicTodas = t.closest("[data-adic-todas]");
    if (adicTodas) {
      leerEditor();
      var origen = editando.carta[Number(adicTodas.getAttribute("data-adic-todas"))];
      var lista = origen && origen.adiciones ? origen.adiciones : [];
      if (!lista.length) return;
      if (!confirm("¿Poner estas " + lista.length + " adiciones en todas las secciones? Reemplaza las que tengan las otras secciones.")) return;
      editando.carta.forEach(function (sc) { sc.adiciones = JSON.parse(JSON.stringify(lista)); });
      var yA = elEditorBody.scrollTop;
      pintarEditor();
      elEditorBody.scrollTop = yA;
      toast("Adiciones copiadas a " + editando.carta.length + " secciones ✓ (falta Guardar cambios)");
      return;
    }
    // Opciones del plato y adiciones: agregar / quitar filas
    var po = t.closest("[data-po-plantilla],[data-po-add-o],[data-po-del-o],[data-po-del-g],[data-ad-add],[data-ad-del]");
    if (po) { editarFilasOpciones(po); return; }
    var addPlato = t.closest("[data-add-plato]");
    if (addPlato) {
      leerEditor();
      var si = Number(addPlato.getAttribute("data-add-plato"));
      editando.carta[si].items.push({ n: "", d: "", p: 0, agotado: false });
      pintarEditor(); return;
    }
    var delPlato = t.closest("[data-del-plato]");
    if (delPlato) {
      leerEditor();
      var parts = delPlato.getAttribute("data-del-plato").split("-");
      editando.carta[Number(parts[0])].items.splice(Number(parts[1]), 1);
      pintarEditor(); return;
    }

    // Guardar
    if (t.closest("#btnGuardar")) { guardar(); return; }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && elAlmSheet && !elAlmSheet.hidden) { cerrarPublicarAlmuerzo(); return; }
    if (e.key === "Escape" && !elEditorSheet.hidden) cerrarEditor();
  });

  // Filtro de pedidos por estado
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (!t) return;
    if (perfil?.rol === "admin" && t.closest("#ajVitrina")) {
      leerControlesVitrina();
      pintarEstadoVitrina();
      directorio.pintarPrevia();
      return;
    }
    if (t.id === "rangoVentas") { cargarVentas(); return; }
    if (t.id === "rangoVisitas") { cargarVisitas(); return; }
    if (t.id === "noContarVisitas") {
      try { localStorage.setItem("ghost-sin-visitas", t.checked ? "1" : "0"); } catch (e) { /* nada */ }
      toast(t.checked ? "Listo: tus visitas desde este navegador no se contarán" : "Tus visitas volverán a contarse");
      return;
    }

    // Horario: activar/desactivar las horas del día
    var dia = t.getAttribute && t.getAttribute("data-hor-abre-dia");
    if (dia) {
      elEditorBody.querySelectorAll('[data-hor-abre="' + dia + '"],[data-hor-cierra="' + dia + '"]')
        .forEach(function (x) { x.disabled = !t.checked; });
      return;
    }

    if (t.id === "pubFotoInput" && t.files && t.files[0]) { subirFotoMenu(t.files[0]); return; }

    // Foto de perfil (logo/foto) y publicar: repintar para ver el resultado al instante
    if ((t.name === "logoAjuste" || t.id === "campoVisible" || t.getAttribute("data-campo") === "color") && editando) {
      var y = elEditorBody.scrollTop;
      leerEditor(); pintarEditor();
      elEditorBody.scrollTop = y;
      return;
    }

    // Foto de un plato
    var key = t.getAttribute && t.getAttribute("data-plato-foto-input");
    if (key && t.files && t.files[0]) subirFotoPlato(key, t.files[0]);
  });

  async function subirFotoPlato(key, file) {
    var txt = elEditorBody.querySelector('[data-plato-foto-txt="' + key + '"]');
    if (txt) txt.innerHTML = '<span class="spinner"></span>Subiendo…';
    try {
      var url = await subirFotoComprimida(file, "platos", 800);
      leerEditor();
      var p = key.split("-");
      var it = editando.carta[Number(p[0])] && editando.carta[Number(p[0])].items[Number(p[1])];
      if (it) it.foto = url;
      pintarEditor();
      toast("Foto del plato lista ✓ (recuerda Guardar cambios)");
    } catch (ex) {
      toast("No se pudo subir la foto: " + (ex && ex.message ? ex.message : "error"), true);
      if (txt) txt.textContent = "Foto del plato";
    }
  }

  async function guardar() {
    leerEditor();
    var r = editando;
    // Fuera filas vacías (opciones sin nombre, grupos sin opciones, adiciones sin nombre).
    (r.carta || []).forEach(function (sc) {
      (sc.items || []).forEach(function (it) {
        if (it.opciones) { it.opciones = limpiarOpciones(it.opciones); if (!it.opciones.length) delete it.opciones; }
      });
      if (sc.adiciones) { sc.adiciones = sc.adiciones.filter(function (a) { return a.n; }); if (!sc.adiciones.length) delete sc.adiciones; }
    });
    if (!r.nombre.trim()) { toast("Ponle un nombre al restaurante", true); return; }
    if (!r.cat.trim()) { toast("Ponle una categoría", true); return; }
    // WhatsApp de pedidos: si escribieron algo, tiene que ser un número válido.
    var waEscrito = String(r.whatsapp || "").replace(/\D/g, "");
    if (waEscrito && !window.Store.normalizarWhatsapp(waEscrito)) {
      avisoWhatsapp("Ese WhatsApp no es válido. Escribe un celular colombiano de 10 dígitos que empiece por 3, por ejemplo 321 428 6626.");
      return;
    }
    if (!r.id) r.id = slug(r.nombre);
    // Si se edita un restaurante de data.js sin "orden", darle uno coherente.
    if (typeof r.orden !== "number") r.orden = restaurantes.length;

    var btn = $("#btnGuardar");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Guardando…';
    try {
      delete r._esNuevo;
      delete r._importTexto;
      delete r._importMsg;
      try {
        await window.Store.guardar(r, { soloActualizar: esAliado() });
      } catch (ex) {
        if (ex.code !== "CAMBIO_AJENO") throw ex;
        if (!confirm(ex.message + "\n\nAceptar: queda lo tuyo y se pierde lo que puso la otra persona.\nCancelar: no se guarda nada y sigues editando.")) {
          btn.disabled = false;
          btn.textContent = "Guardar cambios";
          return;
        }
        await window.Store.guardar(r, { soloActualizar: esAliado(), encima: true });
      }
      var falta = window.Store.columnasFaltantes();
      // Los datos de transferencia no se pudieron guardar porque a la base le falta la columna.
      if (String(r.transferencia || "").trim() && window.Store.columnasRechazadas().indexOf("transferencia") !== -1) {
        btn.disabled = false;
        btn.textContent = "Guardar cambios";
        toast("Lo demás quedó guardado, pero los datos de transferencia no: en Supabase → SQL Editor ejecuta " +
          "alter table public.restaurantes add column if not exists transferencia text default null; y vuelve a guardar.", true);
        await recargarLista();
        return;
      }
      // El número no se pudo guardar porque a la base de datos le falta ese espacio.
      if (waEscrito && window.Store.columnasRechazadas().indexOf("whatsapp") !== -1) {
        btn.disabled = false;
        btn.textContent = "Guardar cambios";
        avisoWhatsapp(esAliado()
          ? "Lo demás quedó guardado, pero <strong>tu número de WhatsApp todavía no</strong>: falta un ajuste de Servicios Ghost. Avísales y vuelve a guardar cuando te confirmen."
          : "Lo demás quedó guardado, pero <strong>el número de WhatsApp no</strong>: a la base de datos le falta ese espacio. En Supabase → <em>SQL Editor</em> ejecuta estas dos líneas, recarga esta página y vuelve a guardar:" +
            '<code class="sql-linea">alter table public.restaurantes add column if not exists whatsapp text default null;\nnotify pgrst, \'reload schema\';</code>');
        await recargarLista();
        return;
      }
      toast(falta.indexOf("horario") !== -1 && r.horario
        ? "Guardado ✓ (el horario se activará al ejecutar supabase/migraciones/003_mejoras.sql)"
        : "Guardado ✓");
      cerrarEditor();
      await recargarLista();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      btn.disabled = false;
      btn.textContent = "Guardar cambios";
    }
  }

