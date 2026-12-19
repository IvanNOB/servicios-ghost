  /* --------------------- Menú del día (desayuno / almuerzo) ------------------------ */
  var elListaAlm = $("#listaAlmuerzos");
  var elAlmSheet = $("#almSheet");
  var elAlmBody = $("#almSheetBody");
  var almEditando = null; // restaurante cuyo menú se está publicando
  var MENUS_ADM = {
    desayuno: { campo: "desayuno", titulo: "Desayuno del día", nombre: "desayuno",
      ejemploDesc: "Ej: Calentado, huevos al gusto, arepa y bebida caliente",
      ejemploOpc: "Huevos: Pericos, Revueltos, Fritos&#10;Acompañante: Arepa, Pan, Calentado&#10;Bebida: Chocolate, Café con leche, Jugo de naranja (precio=9000)",
      ejemploPrecio: "Ej: 8000" },
    almuerzo: { campo: "almuerzo", titulo: "Almuerzo del día", nombre: "almuerzo",
      ejemploDesc: "Ej: Sopa, arroz, principio, proteína, ensalada y jugo",
      ejemploOpc: "Sopa: Sancocho, Ajiaco&#10;Proteína: Pollo frito, Res, Cerdo (agotado)&#10;Principio: Fríjol, Lenteja&#10;Bebida: Limonada, Jugo de mango",
      ejemploPrecio: "Ej: 13000" },
  };
  var tipoAdm = "almuerzo";
  try { tipoAdm = localStorage.getItem("ghost_admin_tipo_menu") === "desayuno" ? "desayuno" : "almuerzo"; } catch (e) { /* nada */ }

  function menuHoy(r, tipo) {
    var a = r && r[MENUS_ADM[tipo].campo];
    return !!(a && a.activo && (!a.fecha || a.fecha === hoyISO()));
  }

  function pintarAlmuerzos() {
    if (!elListaAlm) return;
    var tabs = $("#menuTiposAdm");
    if (tabs) {
      tabs.innerHTML = ["desayuno", "almuerzo"].map(function (t) {
        var M = MENUS_ADM[t];
        var n = restaurantes.filter(function (r) { return menuHoy(r, t); }).length;
        return '<button type="button" class="tab-mini' + (t === tipoAdm ? " tab-mini--on" : "") + '" data-tipo-menu="' + t + '">' +
          (t === "desayuno" ? "Desayunos" : "Almuerzos") + (n ? " · " + n + " hoy" : "") + "</button>";
      }).join("");
    }
    if (!restaurantes.length) {
      elListaAlm.innerHTML = '<p class="muted">Aún no hay restaurantes.</p>';
      return;
    }
    var M = MENUS_ADM[tipoAdm];
    // Primero los publicados hoy, luego los que ya lo han ofrecido, luego el resto.
    var lista = restaurantes.slice().sort(function (a, b) {
      function peso(r) { return menuHoy(r, tipoAdm) ? 0 : (r[M.campo] && r[M.campo].grupos ? 1 : 2); }
      return peso(a) - peso(b);
    });
    elListaAlm.innerHTML = lista.map(function (r) {
      var a = r[M.campo] || {};
      var hoy = menuHoy(r, tipoAdm);
      var estado = hoy
        ? '<span class="estado-badge estado-badge--entregado">Publicado hoy</span>'
        : (a.fecha ? '<span class="estado-badge estado-badge--cancelado">Último: ' + esc(a.fecha) + "</span>"
                   : '<span class="estado-badge estado-badge--preparando">Sin publicar</span>');
      var resumen = hoy ? esc((a.titulo || M.titulo) + (a.precio ? " · " + money(a.precio) : "")) : "";
      return '<div class="admin-card">' +
          (a.foto ? '<div class="admin-card__cover" style="background-image:url(\'' + esc(a.foto) + '\')"></div>' : "") +
          '<div class="admin-card__info">' +
            '<div class="admin-card__name">' + esc(r.nombre) + "</div>" +
            '<div class="admin-card__meta">' + estado + (resumen ? " " + resumen : "") + "</div>" +
          "</div>" +
          '<div class="admin-card__actions">' +
            '<button type="button" class="btn-primary btn-sm" data-alm-publicar="' + esc(r.id) + '">' +
              (hoy ? "Editar hoy" : "Publicar hoy") + "</button>" +
            (hoy ? '<button type="button" class="btn-danger btn-sm" data-alm-quitar="' + esc(r.id) + '">Quitar</button>' : "") +
          "</div>" +
        "</div>";
    }).join("");
  }

  function cambiarTipoMenu(t) {
    tipoAdm = t === "desayuno" ? "desayuno" : "almuerzo";
    try { localStorage.setItem("ghost_admin_tipo_menu", tipoAdm); } catch (e) { /* nada */ }
    pintarAlmuerzos();
  }

  function abrirPublicarAlmuerzo(id) {
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    var M = MENUS_ADM[tipoAdm];
    almEditando = JSON.parse(JSON.stringify(r));
    almEditando._tipoMenu = tipoAdm;
    var a = almEditando[M.campo] || {};
    var opciones = window.Importar ? window.Importar.opcionesATexto(a.grupos || []) : "";
    $("#almSheetTitle").textContent = (tipoAdm === "desayuno" ? "Desayuno" : "Almuerzo") + " de hoy · " + r.nombre;
    var faltaColumna = tipoAdm === "desayuno" && window.Store.columnasFaltantes().indexOf("desayuno") !== -1;
    elAlmBody.innerHTML =
      (faltaColumna ? '<p class="aviso-sql aviso-sql--inline">Para guardar desayunos falta un paso en Supabase: mira el aviso amarillo de arriba.</p>' : "") +
      '<p class="muted" style="margin-bottom:12px">Hoy es <strong>' + esc(new Date(hoyISO() + "T12:00:00-05:00").toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Bogota" })) + "</strong>. " +
        "Lo de la última vez ya viene cargado: solo cambia lo que sea distinto y pulsa Publicar.</p>" +
      '<div class="pub-foto" id="pubFotoBox">' + pubFotoHTML(a.foto) + "</div>" +
      '<div class="grid-2">' +
        '<div class="field"><label class="field__label" for="pubTitulo">Título</label>' +
          '<input class="field__input" id="pubTitulo" value="' + esc(a.titulo || M.titulo) + '" /></div>' +
        '<div class="field"><label class="field__label" for="pubPrecio">Precio</label>' +
          '<input class="field__input" id="pubPrecio" type="number" min="0" step="500" value="' +
            esc(a.precio || "") + '" placeholder="' + M.ejemploPrecio + '" /></div>' +
      "</div>" +
      '<div class="field"><label class="field__label" for="pubDesc">¿Qué incluye? (opcional)</label>' +
        '<input class="field__input" id="pubDesc" value="' + esc(a.desc || "") +
        '" placeholder="' + M.ejemploDesc + '" /></div>' +
      '<div class="field"><label class="field__label" for="pubOpciones">Opciones que elige el cliente (una línea por grupo)</label>' +
        '<textarea class="field__textarea" id="pubOpciones" rows="7" placeholder="' + M.ejemploOpc + '">' +
          esc(opciones) + "</textarea>" +
        '<p class="muted" style="font-size:.82rem;margin-top:6px">Formato: <code>Grupo: opción, opción</code>. ' +
          "Marca <code>(agotado)</code> si se acabó, o <code>(precio=10000)</code> si esa opción cambia el precio. " +
          "Si no hay opciones, déjalo vacío.</p>" +
        '<p class="muted" style="font-size:.82rem;margin-top:4px">El cliente puede <strong>dejar sin marcar</strong> lo que no quiera ' +
          "(ej. sin principio) y en el pedido sale “Sin principio”. Si un grupo se debe escoger sí o sí, escribe " +
          "<code>(obligatorio)</code> después del nombre: <code>Proteína (obligatorio): Pollo, Res</code>.</p>" +
      "</div>" +
      '<input type="hidden" id="pubFoto" value="' + esc(a.foto || "") + '" />' +
      '<div class="actions">' +
        '<button type="button" class="btn-primary" id="btnPublicarAlm">Publicar para hoy</button>' +
      "</div>";
    elAlmSheet.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function pubFotoHTML(foto) {
    return (foto ? '<img src="' + esc(foto) + '" alt="" />' : '<div class="pub-foto__vacia">Foto del plato de hoy (opcional)<br><small>Con foto se vende más y puede salir en “Recomendado”.</small></div>') +
      '<div class="inline-actions">' +
        '<label class="btn-copy btn-sm" style="cursor:pointer"><span id="pubFotoTxt">' + (foto ? "Cambiar foto" : "Subir foto") + "</span>" +
          '<input type="file" accept="image/*" hidden id="pubFotoInput" /></label>' +
        (foto ? '<button type="button" class="btn-danger btn-sm" data-pub-foto-quitar>Quitar foto</button>' : "") +
      "</div>";
  }

  async function subirFotoMenu(file) {
    var txt = $("#pubFotoTxt");
    if (txt) txt.innerHTML = '<span class="spinner"></span>Subiendo…';
    try {
      var url = await subirFotoComprimida(file, "menus", 1200);
      $("#pubFoto").value = url;
      $("#pubFotoBox").innerHTML = pubFotoHTML(url);
      toast("Foto lista ✓ (pulsa Publicar)");
    } catch (ex) {
      toast("No se pudo subir la foto: " + (ex && ex.message ? ex.message : "error"), true);
      if (txt) txt.textContent = "Subir foto";
    }
  }

  function cerrarPublicarAlmuerzo() {
    elAlmSheet.hidden = true;
    document.body.classList.remove("no-scroll");
    almEditando = null;
  }

  async function guardarRestauranteAlm(r, msgOk) {
    if (typeof r.orden !== "number") r.orden = restaurantes.length;
    delete r._tipoMenu;
    await window.Store.guardar(r, { soloActualizar: esAliado() });
    var faltan = window.Store.columnasFaltantes();
    if (faltan.indexOf("desayuno") !== -1 && r.desayuno && r.desayuno.activo) {
      toast("El desayuno no se guardó: falta ejecutar la línea de SQL del aviso amarillo.", true);
    } else {
      toast(msgOk);
    }
    await recargarLista();
  }

  async function publicarAlmuerzo() {
    var r = almEditando;
    if (!r) return;
    var tipo = r._tipoMenu || tipoAdm, M = MENUS_ADM[tipo];
    var anterior = r[M.campo] || {};
    var grupos = window.Importar.parsearOpciones($("#pubOpciones").value);
    // Conservar condiciones (ej. "Sopa" solo si eligen "Con sopa") de grupos con el mismo nombre.
    grupos.forEach(function (g) {
      (anterior.grupos || []).forEach(function (p) {
        if (p.nombre && p.nombre.toLowerCase() === g.nombre.toLowerCase()) {
          if (p.mostrarSi) g.mostrarSi = p.mostrarSi;
          if (p.tipo) g.tipo = p.tipo;
          if (p.opcional) g.opcional = true;
        }
      });
    });
    var precio = Number($("#pubPrecio").value) || 0;
    var hayPrecioOpcion = grupos.some(function (g) {
      return (g.opciones || []).some(function (o) { return o.precio > 0; });
    });
    if (!precio && !hayPrecioOpcion) { toast("Ponle precio al " + M.nombre, true); return; }

    r[M.campo] = {
      activo: true,
      titulo: $("#pubTitulo").value.trim() || M.titulo,
      desc: $("#pubDesc").value.trim(),
      precio: precio,
      fecha: hoyISO(),
      foto: $("#pubFoto").value || "",
      grupos: grupos,
    };
    var btn = $("#btnPublicarAlm");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Publicando…';
    try {
      await guardarRestauranteAlm(r, (tipo === "desayuno" ? "Desayuno" : "Almuerzo") + " publicado para hoy ✓");
      cerrarPublicarAlmuerzo();
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      btn.disabled = false;
      btn.textContent = "Publicar para hoy";
    }
  }

  async function quitarAlmuerzo(id) {
    var M = MENUS_ADM[tipoAdm];
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    if (!r || !r[M.campo]) return;
    if (!confirm("¿Quitar el " + M.nombre + " de hoy de " + r.nombre + "?")) return;
    var copia = JSON.parse(JSON.stringify(r));
    copia[M.campo].activo = false;
    try {
      await guardarRestauranteAlm(copia, (tipoAdm === "desayuno" ? "Desayuno" : "Almuerzo") + " quitado");
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
    }
  }

  /* ================== Herramientas del negocio (tablero del aliado) ================== */
  // Disponibilidad rápida, abrir/cerrar, promoción propia, mis ventas y compartir con QR.
  var elAli = $("#aliSheet");
  var elAliBody = $("#aliBody");
  var dispCopia = null, dispTimer = null, dispGuardando = null;

  function restPorId(id) { return restaurantes.filter(function (x) { return x.id === id; })[0]; }
