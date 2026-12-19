  function pintarEditor() {
    var r = editando;
    var seccionesHTML = "";
    for (var si = 0; si < r.carta.length; si++) {
      seccionesHTML += seccionHTML(r.carta[si], si);
    }

    elEditorBody.innerHTML =
      importadorHTML(r) +
      publicacionHTML(r) +
      '<h3 class="editor-section__title" style="margin:4px 0 8px">Foto de perfil</h3>' +
      (r.logo ? logoEditorHTML(r) : '<div class="foto-preview" id="fotoPreview">Tu logo o una foto del local (opcional)</div>') +
      '<div class="inline-actions" style="margin-bottom:14px">' +
        '<label class="btn-primary" style="cursor:pointer">' +
          '<span id="subirTxt">📷 ' + (r.logo ? "Cambiar foto" : "Subir foto") + "</span>" +
          '<input type="file" id="fotoInput" accept="image/*" hidden />' +
        "</label>" +
        (r.logo ? '<button type="button" class="btn-danger" data-quitar-foto>Quitar foto</button>' : "") +
      "</div>" +

      '<div class="grid-2">' +
        campo("Nombre", "nombre", r.nombre, "text", "Ej: Obleas y Más") +
        campo("Categoría", "cat", r.cat, "text", "Ej: Postres, Pizza…") +
        campo("Tiempo estimado", "tiempo", r.tiempo, "text", "Ej: 20-30 min") +
        campoColor(r.color) +
      "</div>" +
      campoTextarea("Descripción", "desc", r.desc, "Frase corta sobre el restaurante") +
      // WhatsApp propio para recibir los pedidos (si está vacío, llegan a Servicios Ghost).
      '<div class="field campo-wa">' +
        '<label class="field__label" for="campoWhatsapp">📲 WhatsApp para recibir tus pedidos <span class="muted">(opcional)</span></label>' +
        '<input class="field__input" id="campoWhatsapp" data-campo="whatsapp" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="' +
          esc(r.whatsapp ? String(r.whatsapp).replace(/^57(?=3\d{9}$)/, "") : "") + '" placeholder="Ej: 321 428 6626" />' +
        '<p class="muted campo-wa__ayuda" id="campoWhatsappAyuda">' + ayudaWhatsapp(r.whatsapp) + "</p>" +
      "</div>" +
      // Datos de transferencia: se los ve el cliente cuando elige "Transferencia".
      '<div class="field campo-transferencia">' +
        '<label class="field__label" for="campoTransferencia">💳 Datos para transferencia <span class="muted">(opcional)</span></label>' +
        '<textarea class="field__textarea" id="campoTransferencia" data-campo="transferencia" rows="3" maxlength="400" ' +
          'placeholder="Nequi: 300 123 4567&#10;Bancolombia: cuenta 123-4567890">' + esc(r.transferencia || "") + "</textarea>" +
        '<p class="muted">El cliente ve estos datos al elegir <strong>Transferencia</strong> como forma de pago. ' +
          "Ej: Nequi, Daviplata, número de cuenta y a nombre de quién es.</p>" +
      "</div>" +
      '<label class="pay__option" style="margin:4px 0 6px; max-width:320px">' +
        '<input type="checkbox" id="campoAbierto" ' + (r.abierto ? "checked" : "") + " /> Recibe pedidos</label>" +
      '<p class="muted" style="font-size:.82rem;margin:0 0 14px">Desmárcalo para cerrarlo ya (por ejemplo, si hoy no abre); ' +
        "queda cerrado hasta que lo vuelvas a marcar. Si tiene horario, se abre y se cierra solo según las horas.</p>" +
      horarioEditorHTML(r) +

      '<h3 class="editor-section__title" style="margin:18px 0 6px">Carta</h3>' +
      '<p class="muted carta-ayuda">Tus productos están agrupados por <strong>categorías</strong>. Toca una categoría para abrirla y editar sus productos.</p>' +
      '<div id="secciones" class="cat-lista">' + seccionesHTML + "</div>" +
      categoriasPieHTML(r) +

      '<div class="actions">' +
        '<button type="button" class="btn-primary" id="btnGuardar">Guardar cambios</button>' +
      "</div>";

    enlazarEditor();
    pintarLogoVistas();
    mostrarCategoria(catActiva);
  }

  /* ------------------- Categorías de la carta --------------------- */
  var catActiva = 0;
  var CATEGORIAS_SUGERIDAS = ["🍽️ Platos fuertes", "🥗 Entradas", "🍔 Hamburguesas", "🍕 Pizzas", "🌭 Comidas rápidas", "🥤 Bebidas", "🍰 Postres", "🍟 Acompañamientos", "🍳 Desayunos"];
  function categoriasPieHTML(r) {
    var sugeridas = CATEGORIAS_SUGERIDAS.filter(function (c) {
      return !r.carta.some(function (sc) { return (sc.sec || "").toLowerCase() === c.toLowerCase(); });
    }).slice(0, 6).map(function (c) {
      return '<button type="button" class="btn-copy btn-sm" data-add-seccion="' + esc(c) + '">+ ' + esc(c) + "</button>";
    }).join("");
    return '<button type="button" class="btn-copy cat-nueva" data-add-seccion="">+ Nueva categoría</button>' +
      (sugeridas ? '<div class="cat-sugeridas"><span class="muted">Crear rápido:</span> ' + sugeridas + "</div>" : "");
  }
  function mostrarCategoria(i) {
    var secs = elEditorBody.querySelectorAll("[data-seccion]");
    if (i >= secs.length) i = secs.length - 1;
    if (i < -1) i = -1;
    catActiva = secs.length ? i : -1;
    Array.prototype.forEach.call(secs, function (el, k) {
      var abierta = k === catActiva;
      var body = el.querySelector(".cat-row__body");
      if (body) body.hidden = !abierta;
      el.classList.toggle("is-open", abierta);
    });
  }


  /* ---------------------------- Horario --------------------------- */
  var DIAS_H = [
    ["lun", "Lunes"], ["mar", "Martes"], ["mie", "Miércoles"], ["jue", "Jueves"],
    ["vie", "Viernes"], ["sab", "Sábado"], ["dom", "Domingo"],
  ];
  function horarioEditorHTML(r) {
    var h = r.horario || {};
    var filas = DIAS_H.map(function (d) {
      var x = h[d[0]];
      return '<div class="hor-fila" data-hor="' + d[0] + '">' +
          '<label class="agotado-check hor-dia"><input type="checkbox" data-hor-abre-dia="' + d[0] + '"' + (x ? " checked" : "") + " /> " + d[1] + "</label>" +
          '<input class="field__input hor-hora" type="time" data-hor-abre="' + d[0] + '" value="' + esc(x ? x.abre : "11:00") + '"' + (x ? "" : " disabled") + ' aria-label="Abre ' + d[1] + '" />' +
          '<span class="muted">a</span>' +
          '<input class="field__input hor-hora" type="time" data-hor-cierra="' + d[0] + '" value="' + esc(x ? x.cierra : "22:00") + '"' + (x ? "" : " disabled") + ' aria-label="Cierra ' + d[1] + '" />' +
        "</div>";
    }).join("");
    var activo = !!r.horario;
    return '<details class="editor-section hor"' + (activo ? " open" : "") + ">" +
        '<summary class="editor-section__title">🕒 Horario de atención ' +
          '<span class="muted" style="font-weight:500">' + (activo ? "(se abre y cierra solo)" : "(opcional)") + "</span></summary>" +
        '<p class="muted" style="font-size:.82rem;margin:8px 0">Marca los días que abre. Si cierra después de medianoche, ' +
          "pon la hora de cierre normal (ej. 6:00 p. m. a 2:00 a. m.). Hora de Colombia.</p>" +
        filas +
        '<div class="inline-actions" style="margin-top:8px">' +
          '<button type="button" class="btn-copy btn-sm" data-hor-copiar>Copiar el lunes a todos los días</button>' +
          '<button type="button" class="btn-danger btn-sm" data-hor-limpiar>Quitar horario</button>' +
        "</div>" +
      "</details>";
  }
  function leerHorario() {
    var out = {}, alguno = false;
    DIAS_H.forEach(function (d) {
      var on = elEditorBody.querySelector('[data-hor-abre-dia="' + d[0] + '"]');
      var a = elEditorBody.querySelector('[data-hor-abre="' + d[0] + '"]');
      var c = elEditorBody.querySelector('[data-hor-cierra="' + d[0] + '"]');
      if (on && on.checked && a && c && a.value && c.value) { out[d[0]] = { abre: a.value, cierra: c.value }; alguno = true; }
      else out[d[0]] = null;
    });
    return alguno ? out : null;
  }

