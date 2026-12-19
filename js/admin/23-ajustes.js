  /* ---------------------------- Ajustes --------------------------- */
  var ajLocal = null; // copia editable { barrios: [], promos: [], comision: 0 }

  async function pintarAjustes() {
    var cont = $("#contAjustes");
    if (!cont) return;
    cont.innerHTML = '<p class="muted">Cargando…</p>';
    var a = (await window.Store.leerAjustes(true)) || {};
    ajLocal = {
      barrios: ((a.domicilios && a.domicilios.barrios) || []).map(function (b) { return { n: b.n, p: b.p }; }),
      horarios: ((a.domicilios && a.domicilios.horarios) || []).map(function (h) { return { desde: h.desde, hasta: h.hasta, p: h.p }; }),
      promos: Array.isArray(a.promos) ? a.promos.slice()
        : (typeof PROMOCIONES !== "undefined" ? PROMOCIONES.map(function (p) { return Object.assign({ activo: true }, p); }) : []),
      comision: Number(a.comision) || 0,
    };
    renderAjustes();
    asegurarPortadaEnlace();
    cargarAliados();
  }

  function opcionesRestaurantes(sel) {
    return '<option value="">— Ninguno —</option>' + restaurantes.map(function (r) {
      return '<option value="' + esc(r.id) + '"' + (r.id === sel ? " selected" : "") + ">" + esc(r.nombre) + "</option>";
    }).join("");
  }

  function renderAjustes() {
    var sinSql = window.Store.ajustesDisponibles() === false;
    var avisoSql = sinSql ? '<p class="aviso-sql aviso-sql--inline">Para guardar esto, ejecuta <code>supabase/migraciones/003_mejoras.sql</code> en Supabase (una sola vez).</p>' : "";
    var a = ajLocal;
    $("#contAjustes").innerHTML =
      portadaEnlaceHTML() +
      // Domicilios
      '<section class="aj-card">' +
        "<h3>Domicilio por barrio</h3>" +
        '<p class="muted">El cliente elige su barrio al pedir y ve el valor del domicilio y el total a pagar. ' +
          "Si su barrio no está en la lista, se confirma por WhatsApp. Déjala vacía para confirmar siempre por WhatsApp.</p>" +
        avisoSql +
        '<div class="aj-filas" id="ajBarrios">' + (a.barrios.length ? a.barrios.map(function (b, i) {
          return '<div class="aj-fila" data-barrio="' + i + '">' +
              '<input class="field__input" data-b-n value="' + esc(b.n || "") + '" placeholder="Barrio" />' +
              '<input class="field__input aj-precio" data-b-p type="number" min="0" step="500" value="' + esc(b.p != null ? b.p : "") + '" placeholder="Valor" />' +
              '<button type="button" class="btn-danger btn-sm" data-aj="del-barrio" data-i="' + i + '" aria-label="Quitar barrio">✕</button>' +
            "</div>";
        }).join("") : '<p class="muted">Aún no hay barrios.</p>') + "</div>" +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-aj="add-barrio">+ Agregar barrio</button>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-barrios">Guardar domicilios</button>' +
        "</div>" +
        '<details class="aj-pegar"><summary>Pegar una lista de barrios</summary>' +
          '<textarea class="field__textarea" id="ajPegarBarrios" rows="4" placeholder="Centro - 3000&#10;El Progreso - 4000&#10;Villa del Río 5.000"></textarea>' +
          '<button type="button" class="btn-copy btn-sm" data-aj="pegar-barrios">Agregar estos barrios</button>' +
        "</details>" +
        // Domicilio por horario
        '<h3 class="aj-sub">Domicilio por horario <span class="muted">(opcional)</span></h3>' +
        '<p class="aj-horario-nota">Cuando el pedido entra dentro de un rango, ese valor manda sobre el del barrio. ' +
          "Sirve para cobrar más de noche. Si el pedido entra fuera de todos los rangos, se usa el valor del barrio.</p>" +
        '<div class="aj-filas" id="ajHorarios">' + ((a.horarios || []).length ? a.horarios.map(function (h, i) {
          return '<div class="aj-fila" data-horario="' + i + '">' +
              '<input class="field__input aj-hora" data-h-desde type="time" value="' + esc(h.desde || "") + '" aria-label="Desde" />' +
              '<span class="muted">a</span>' +
              '<input class="field__input aj-hora" data-h-hasta type="time" value="' + esc(h.hasta || "") + '" aria-label="Hasta" />' +
              '<input class="field__input aj-precio" data-h-p type="number" min="0" step="500" value="' + esc(h.p != null ? h.p : "") + '" placeholder="Valor" aria-label="Valor" />' +
              '<button type="button" class="btn-danger btn-sm" data-aj="del-horario" data-i="' + i + '" aria-label="Quitar horario">✕</button>' +
            "</div>";
        }).join("") : '<p class="muted">Sin horarios: se usa el valor del barrio a cualquier hora.</p>') + "</div>" +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-aj="add-horario">+ Agregar horario</button>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-barrios">Guardar domicilios</button>' +
          '<button type="button" class="btn-copy btn-sm" data-ga-mapa="abrir">Ver mapa de domicilios</button>' +
        "</div>" +
      "</section>" +

      // Promociones
      '<section class="aj-card">' +
        "<h3>Promociones del inicio</h3>" +
        '<p class="muted">Se muestran en la franja de la tienda. Si eliges un restaurante, al tocarla se abre su carta.</p>' +
        avisoSql +
        '<div class="aj-filas" id="ajPromos">' + (a.promos.length ? a.promos.map(function (p, i) {
          return '<div class="aj-promo" data-promo="' + i + '">' +
              '<input type="hidden" data-p-emoji value="' + esc(p.emoji || "") + '" />' +
              '<input class="field__input" data-p-titulo value="' + esc(p.titulo || "") + '" placeholder="Título (ej. 2x1 en hamburguesas)" />' +
              '<input class="field__input" data-p-texto value="' + esc(p.texto || "") + '" placeholder="Texto corto" />' +
              '<select class="field__input field__select" data-p-rest aria-label="Restaurante">' + opcionesRestaurantes(p.rest) + "</select>" +
              '<label class="agotado-check"><input type="checkbox" data-p-activo' + (p.activo !== false ? " checked" : "") + " /> Visible</label>" +
              '<button type="button" class="btn-danger btn-sm" data-aj="del-promo" data-i="' + i + '" >Quitar</button>' +
            "</div>";
        }).join("") : '<p class="muted">No hay promociones.</p>') + "</div>" +
        '<div class="inline-actions">' +
          '<button type="button" class="btn-copy btn-sm" data-aj="add-promo">+ Agregar promoción</button>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-promos">Guardar promociones</button>' +
        "</div>" +
      "</section>" +

      // Comisión
      '<section class="aj-card">' +
        "<h3>Comisión de Servicios Ghost</h3>" +
        '<p class="muted">Porcentaje que cobras a los restaurantes sobre sus ventas. Se usa en la pestaña Ventas.</p>' +
        avisoSql +
        '<div class="inline-actions">' +
          '<input class="field__input aj-precio" id="ajComision" type="number" min="0" max="100" step="0.5" value="' + esc(a.comision || "") + '" placeholder="Ej: 10" />' +
          '<span class="muted">%</span>' +
          '<button type="button" class="btn-primary btn-sm" data-aj="guardar-comision">Guardar comisión</button>' +
        "</div>" +
      "</section>" +

      // Aliados
      '<section class="aj-card">' +
        "<h3>Cuentas de restaurantes aliados</h3>" +
        '<p class="muted">Cada aliado entra a este mismo panel con su correo y <strong>solo</strong> puede editar su carta, ' +
          "marcar agotados, cambiar su horario, publicar su menú del día y atender sus propios pedidos. No ve los pedidos ni las ventas de los demás.</p>" +
        '<ol class="muted aj-pasos">' +
          "<li>En Supabase → <em>Authentication → Users → Add user</em>, crea la cuenta con el correo del aliado y una contraseña (marca <em>Auto Confirm User</em>).</li>" +
          "<li>Aquí abajo escribe ese correo, elige su restaurante y toca <strong>Dar acceso</strong>.</li>" +
          "<li>Pásale al aliado el enlace del panel, su correo y su contraseña.</li>" +
        "</ol>" +
        '<div class="aj-fila">' +
          '<input class="field__input" id="ajAliadoEmail" type="email" placeholder="correo@del-aliado.com" />' +
          '<select class="field__input field__select" id="ajAliadoRest" aria-label="Restaurante">' + opcionesRestaurantes("") + "</select>" +
          '<button type="button" class="btn-primary btn-sm" data-aj="asignar">Dar acceso</button>' +
        "</div>" +
        '<div id="ajAliados" class="aj-aliados"><p class="muted">Cargando aliados…</p></div>' +
      "</section>";
    seleccionarAjustesGeneral();
  }

  // Pasa lo escrito en pantalla a ajLocal (para no perderlo al repintar).
  function leerAjustesDOM() {
    if (!ajLocal) return;
    var bs = [];
    document.querySelectorAll("#ajBarrios [data-barrio]").forEach(function (f) {
      bs.push({ n: f.querySelector("[data-b-n]").value.trim(), p: Number(f.querySelector("[data-b-p]").value) || 0 });
    });
    if (document.querySelector("#ajBarrios")) ajLocal.barrios = bs;
    var hs = [];
    document.querySelectorAll("#ajHorarios [data-horario]").forEach(function (f) {
      hs.push({
        desde: f.querySelector("[data-h-desde]").value,
        hasta: f.querySelector("[data-h-hasta]").value,
        p: Number(f.querySelector("[data-h-p]").value) || 0,
      });
    });
    if (document.querySelector("#ajHorarios")) ajLocal.horarios = hs;
    var ps = [];
    document.querySelectorAll("#ajPromos [data-promo]").forEach(function (f) {
      ps.push({
        emoji: f.querySelector("[data-p-emoji]").value.trim(),
        titulo: f.querySelector("[data-p-titulo]").value.trim(),
        texto: f.querySelector("[data-p-texto]").value.trim(),
        rest: f.querySelector("[data-p-rest]").value || "",
        activo: f.querySelector("[data-p-activo]").checked,
      });
    });
    if (document.querySelector("#ajPromos")) ajLocal.promos = ps;
    var c = $("#ajComision");
    if (c) ajLocal.comision = Number(c.value) || 0;

  }

