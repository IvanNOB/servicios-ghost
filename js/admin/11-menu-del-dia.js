  /* --------------------- Menú del día (desayuno / almuerzo) ------------------------ */
  var elListaAlm = $("#listaAlmuerzos");
  var elAlmSheet = $("#almSheet");
  var elAlmBody = $("#almSheetBody");
  var almEditando = null; // restaurante cuyo menú se está publicando
  var MENUS_ADM = {
    desayuno: { campo: "desayuno", titulo: "Desayuno del día", nombre: "desayuno",
      partes: ["Huevos", "Acompañante", "Bebida"], ejemploDesc: "Ej: Incluye bebida caliente",
      ejemploPrecio: "Ej: 8000" },
    almuerzo: { campo: "almuerzo", titulo: "Almuerzo del día", nombre: "almuerzo",
      partes: ["Sopa", "Proteína", "Principio", "Bebida"], ejemploDesc: "Ej: Incluye arroz, ensalada y jugo",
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
        : (a.fecha ? "Última vez: " + esc(fechaLarga(a.fecha))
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
              (hoy ? "Cambiar" : "Publicar hoy") + "</button>" +
            (!hoy && a.precio ? '<button type="button" class="btn-copy btn-sm" data-alm-repetir="' + esc(r.id) + '">Repetir el último</button>' : "") +
            (hoy ? '<button type="button" class="btn-danger btn-sm" data-alm-quitar="' + esc(r.id) + '">Quitar</button>' : "") +
          "</div>" +
        "</div>";
    }).join("");
  }

  function fechaLarga(iso) {
    return new Date(iso + "T12:00:00-05:00").toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Bogota" });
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
    menuEnEdicion = leerMenuGuardado(a, tipoAdm);
    $("#almSheetTitle").textContent = (tipoAdm === "desayuno" ? "Desayuno" : "Almuerzo") + " de hoy · " + r.nombre;
    var faltaColumna = tipoAdm === "desayuno" && window.Store.columnasFaltantes().indexOf("desayuno") !== -1;
    elAlmBody.innerHTML =
      (faltaColumna ? '<p class="aviso-sql aviso-sql--inline">Para guardar desayunos falta un paso en Supabase: mira el aviso amarillo de arriba.</p>' : "") +
      '<p class="muted menu-hoy">Hoy es <strong>' + esc(fechaLarga(hoyISO())) + "</strong>. Toca lo que hay hoy y publica.</p>" +
      (tipoAdm === "almuerzo" && window.MenuWhatsapp ? '<details class="importar">' +
        '<summary class="importar__summary">Pegar el menú que el local manda por WhatsApp</summary>' +
        '<div class="importar__body"><textarea class="field__textarea importar__texto" id="pubWhatsapp" rows="6" ' +
          'aria-label="Mensaje de WhatsApp del local" placeholder="Pega aquí el mensaje tal como llegó, con emojis y todo"></textarea>' +
          '<button type="button" class="btn-copy" id="btnLeerWhatsapp">Llenar con este mensaje</button>' +
          '<div class="importar__msg" id="pubWhatsappMsg" role="status"></div></div></details>' : "") +
      '<div class="field"><label class="field__label" for="pubPrecio">Precio' + (tipoAdm === "almuerzo" ? " del completo" : "") + "</label>" +
        '<input class="field__input" id="pubPrecio" type="number" inputmode="numeric" min="0" step="500" value="' +
          esc(menuEnEdicion.precio || "") + '" placeholder="' + M.ejemploPrecio + '" /></div>' +
      (tipoAdm === "almuerzo"
        ? '<label class="menu-check"><input type="checkbox" id="pubSinSopa"' + (menuEnEdicion.sinSopa ? " checked" : "") + " /> También lo vendo sin sopa</label>" +
          '<div class="field" id="pubSinSopaCaja"' + (menuEnEdicion.sinSopa ? "" : " hidden") + '><label class="field__label" for="pubPrecioSinSopa">Precio sin sopa</label>' +
            '<input class="field__input" id="pubPrecioSinSopa" type="number" inputmode="numeric" min="0" step="500" value="' + esc(menuEnEdicion.sinSopa || "") + '" placeholder="Ej: 10000" /></div>'
        : "") +
      '<div id="pubGrupos"></div>' +
      '<div class="menu-agregar"><input class="field__input" id="pubGrupoNuevo" maxlength="40" aria-label="Nombre de otra parte del menú" placeholder="Otra parte. Ej: Ensalada" />' +
        '<button type="button" class="btn-copy" data-menu-grupo-agregar>Agregar</button></div>' +
      '<details class="menu-mas"' + (a.foto || a.desc ? " open" : "") + "><summary>Foto, nombre y qué incluye</summary>" +
        '<div class="pub-foto" id="pubFotoBox">' + pubFotoHTML(a.foto) + "</div>" +
        '<div class="field"><label class="field__label" for="pubTitulo">Nombre</label>' +
          '<input class="field__input" id="pubTitulo" maxlength="60" value="' + esc(a.titulo || M.titulo) + '" /></div>' +
        '<div class="field"><label class="field__label" for="pubDesc">¿Qué incluye? (opcional)</label>' +
          '<input class="field__input" id="pubDesc" maxlength="160" value="' + esc(a.desc || "") + '" placeholder="' + M.ejemploDesc + '" /></div>' +
      "</details>" +
      '<input type="hidden" id="pubFoto" value="' + esc(a.foto || "") + '" />' +
      '<div class="actions menu-publicar">' +
        '<button type="button" class="btn-primary" id="btnPublicarAlm">Publicar para hoy</button>' +
      "</div>";
    pintarGruposMenu();
    elAlmSheet.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function pubFotoHTML(foto) {
    return (foto ? '<img src="' + esc(foto) + '" alt="" />' : '<div class="pub-foto__vacia">Foto del plato de hoy (opcional)</div>') +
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
    // Lo que quedó escrito sin tocar "Agregar" también cuenta.
    elAlmBody.querySelectorAll("[data-menu-nueva]").forEach(function (campo) { agregarOpcionesMenu(campo, true); });
    var sinSopa = $("#pubSinSopa")?.checked ? Number($("#pubPrecioSinSopa").value) || 0 : 0;
    var precio = Number($("#pubPrecio").value) || 0;
    if ($("#pubSinSopa")?.checked && !sinSopa) { toast("Escribe el precio sin sopa o quita la marca", true); return; }
    var armado = gruposParaGuardar(menuEnEdicion.grupos, precio, sinSopa);
    if (armado.error) { toast(armado.error, true); return; }
    var grupos = armado.grupos;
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

  // Publica hoy lo mismo de la última vez, con un toque. Si algo cambió, "Cambiar" lo corrige.
  async function repetirMenu(id, btn) {
    var M = MENUS_ADM[tipoAdm], r = restPorId(id);
    if (!r || !r[M.campo]) return;
    var copia = JSON.parse(JSON.stringify(r));
    copia[M.campo].activo = true;
    copia[M.campo].fecha = hoyISO();
    var menu = leerMenuGuardado(copia[M.campo], tipoAdm), armado = gruposParaGuardar(menu.grupos, menu.precio, menu.sinSopa);
    if (armado.error) { abrirPublicarAlmuerzo(id); toast(armado.error, true); return; }
    copia[M.campo].grupos = armado.grupos;
    btn.disabled = true;
    try {
      await guardarRestauranteAlm(copia, (tipoAdm === "desayuno" ? "Desayuno" : "Almuerzo") + " publicado para hoy. Si algo cambió, toca Cambiar.");
    } catch (ex) {
      toast(mensajeErrorGuardar(ex), true);
      btn.disabled = false;
    }
  }

  // Llena el menú con el mensaje de WhatsApp del local. No publica: se revisa
  // y se pulsa "Publicar para hoy" como siempre. Las condiciones (principio y
  // proteína solo con el corriente) viajan en los grupos aunque no se vean.
  function llenarDesdeWhatsapp() {
    var leido = window.MenuWhatsapp.leer($("#pubWhatsapp").value), msg = $("#pubWhatsappMsg");
    if (!almEditando || !menuEnEdicion || !leido.grupos.length) {
      msg.innerHTML = '<div class="importar__avisos">No encontré sopas, principios ni proteínas en ese mensaje.</div>';
      return;
    }
    menuEnEdicion.grupos = leido.grupos.map(function (g) {
      g.opciones.forEach(function (o) { o.agotado = false; if (!o.precio) delete o.precio; });
      return g;
    });
    if (leido.precio) { menuEnEdicion.precio = leido.precio; $("#pubPrecio").value = leido.precio; }
    // El mensaje trae su propio "Plato": la marca "sin sopa" de la vez pasada se quitaría la sopa al especial.
    menuEnEdicion.sinSopa = 0;
    if ($("#pubSinSopa")) { $("#pubSinSopa").checked = false; $("#pubSinSopaCaja").hidden = true; $("#pubPrecioSinSopa").value = ""; }
    if (leido.desc) { $("#pubDesc").value = leido.desc.slice(0, 160); $("#pubDesc").closest("details").open = true; }
    pintarGruposMenu();
    msg.innerHTML = "Listo: revisa el precio y lo que hay hoy, y pulsa Publicar para hoy." +
      (leido.avisos.length ? '<div class="importar__avisos"><ul>' + leido.avisos.map(function (x) {
        return "<li>" + esc(x) + "</li>";
      }).join("") + "</ul></div>" : "");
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
