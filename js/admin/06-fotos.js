  /* ------------------- Fotos (comprimidas al subir) ---------------- */
  // Una foto de celular pesa 3-8 MB; la reducimos a ~150 KB antes de subirla
  // para que la carta cargue rápido incluso con datos móviles.
  function comprimirImagen(file, maxLado, calidad) {
    return new Promise(function (resolve) {
      if (!file || !/^image\//.test(file.type) || /gif|svg/.test(file.type)) { resolve(file); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var esc2 = Math.min(1, maxLado / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.round(img.naturalWidth * esc2), h = Math.round(img.naturalHeight * esc2);
        var c = document.createElement("canvas");
        c.width = w; c.height = h;
        var ctx = c.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        var tipo = c.toDataURL("image/webp").indexOf("image/webp") === 5 ? "image/webp" : "image/jpeg";
        c.toBlob(function (blob) {
          if (!blob || blob.size >= file.size) { resolve(file); return; }
          var ext = tipo === "image/webp" ? "webp" : "jpg";
          try { resolve(new File([blob], "foto." + ext, { type: tipo })); }
          catch (e) { blob.name = "foto." + ext; resolve(blob); }
        }, tipo, calidad);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  async function subirFotoComprimida(file, carpeta, maxLado) {
    var lista = await comprimirImagen(file, maxLado || 1200, 0.8);
    // Cada aliado sube a su propia carpeta (las reglas de Supabase lo exigen).
    if (esAliado()) carpeta = "aliados/" + perfil.restaurante_id + "/" + carpeta;
    return window.Store.subirFoto(lista, carpeta);
  }

  // Publicado o no en la tienda + vista previa.
  function publicacionHTML(r) {
    if (r._esNuevo) return "";
    var visible = r.visible !== false;
    return '<div class="publicar' + (visible ? " publicar--on" : "") + '">' +
        '<label class="publicar__switch"><input type="checkbox" id="campoVisible"' + (visible ? " checked" : "") + ' /> ' +
          "<span><strong>" + (visible ? "✅ Publicado en la tienda" : "🙈 Oculto: aún no sale en la tienda") + "</strong>" +
          "<small>" + (visible ? "Los clientes ven este negocio y pueden pedir." : "Organiza tu carta con calma. Cuando esté lista, marca esta casilla y pulsa Guardar.") + "</small></span></label>" +
        '<a class="btn-copy btn-sm" href="' + esc(urlVistaPrevia(r.id)) + '" target="_blank" rel="noopener">👁️ Ver cómo se ve</a>' +
      "</div>";
  }

  // Caja "Pegar carta": convierte texto en carta automáticamente.
  function importadorHTML(r) {
    var abierto = r._esNuevo || r._importTexto || r._importMsg;
    return (
      '<details class="importar"' + (abierto ? " open" : "") + ">" +
        '<summary class="importar__summary">📋 Pegar carta (se llena sola)</summary>' +
        '<div class="importar__body">' +
          '<ol class="importar__pasos muted">' +
            "<li>Toca <strong>“Copiar prompt”</strong> y pégalo en ChatGPT junto con la foto del menú.</li>" +
            "<li>Copia lo que te responda y pégalo aquí abajo (también sirve una lista simple: <code>Plato - 15000</code>).</li>" +
            "<li>Toca <strong>“Llenar carta”</strong>, revisa y pulsa <strong>Guardar cambios</strong>.</li>" +
          "</ol>" +
          '<textarea class="field__textarea importar__texto" id="importTexto" rows="9" placeholder="NOMBRE: …&#10;CATEGORÍA: …&#10;&#10;[Hamburguesas]&#10;Sencilla | Carne, queso y vegetales | 12000&#10;Doble carne || 15000">' +
            esc(r._importTexto || "") + "</textarea>" +
          '<div class="inline-actions">' +
            '<button type="button" class="btn-primary" data-import="reemplazar">✨ Llenar carta</button>' +
            (r.carta && r.carta.length
              ? '<button type="button" class="btn-copy" data-import="agregar">+ Agregar a la carta actual</button>' : "") +
            '<button type="button" class="btn-copy" data-copiar-prompt>📄 Copiar prompt para ChatGPT</button>' +
          "</div>" +
          '<div class="importar__msg" id="importMsg">' + (r._importMsg || "") + "</div>" +
        "</div>" +
      "</details>"
    );
  }

  // Lee el texto pegado y llena el restaurante en edición.
  function importarCarta(modo) {
    leerEditor();
    var r = editando;
    var texto = r._importTexto || "";
    if (!texto.trim()) { toast("Primero pega el texto de la carta", true); return; }
    if (!window.Importar) { toast("No se cargó el importador. Recarga la página.", true); return; }

    // 1ª pasada para conocer el nombre (y así armar ids con prefijo del restaurante)
    var previo = window.Importar.parsearCarta(texto, "r").datos;
    var prefijo = r.id || slug(previo.nombre || r.nombre || "rest");
    var res = window.Importar.parsearCarta(texto, prefijo);
    var d = res.datos;
    var nPlatos = 0;
    d.carta.forEach(function (s) { nPlatos += s.items.length; });

    if (!nPlatos && !d.almuerzo && !d.desayuno && !d.nombre) {
      toast("No encontré platos en el texto. Revisa el formato.", true);
      return;
    }
    if (modo === "reemplazar" && r.carta && r.carta.length && nPlatos &&
        !confirm("Esto reemplazará la carta actual (" + contarPlatos(r) + " platos) por la nueva (" + nPlatos + " platos). ¿Continuar?")) {
      return;
    }

    // Datos generales: en "reemplazar" mandan los del texto; en "agregar" solo llenan vacíos.
    ["nombre", "cat", "tiempo", "desc"].forEach(function (k) {
      if (d[k] && (modo === "reemplazar" || !r[k])) r[k] = d[k];
    });
    if (typeof d.abierto === "boolean") r.abierto = d.abierto;

    if (modo === "agregar") {
      var usados = {};
      (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { usados[it.id] = true; }); });
      d.carta.forEach(function (s) {
        s.items.forEach(function (it) {
          var base = it.id, k = 2;
          while (usados[it.id]) it.id = base + "-" + (k++);
          usados[it.id] = true;
        });
      });
      r.carta = (r.carta || []).concat(d.carta);
    } else if (nPlatos) {
      conservarAdiciones(r.carta, d.carta);
      r.carta = d.carta;
    }
    if (d.almuerzo) { d.almuerzo.fecha = hoyISO(); r.almuerzo = d.almuerzo; }
    if (d.desayuno) { d.desayuno.fecha = hoyISO(); r.desayuno = d.desayuno; }

    var msg = "✅ Listo: " + d.carta.length + " secciones y " + nPlatos + " platos" +
      (d.almuerzo ? " + almuerzo del día" : "") + (d.desayuno ? " + desayuno del día" : "") + ". Revisa abajo y pulsa <strong>Guardar cambios</strong>.";
    if (res.avisos.length) {
      msg += '<div class="importar__avisos">⚠️ Revisa:<ul>' +
        res.avisos.slice(0, 10).map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") +
        (res.avisos.length > 10 ? "<li>… y " + (res.avisos.length - 10) + " más</li>" : "") + "</ul></div>";
    }
    r._importTexto = "";
    r._importMsg = msg;
    pintarEditor();
    toast("Carta cargada: " + nPlatos + " platos ✓");
  }

  // Copia el prompt de ChatGPT al portapapeles.
  function copiarPrompt() {
    var texto = window.Importar ? window.Importar.PROMPT : "";
    function ok() { toast("Prompt copiado ✓ Pégalo en ChatGPT con la foto del menú"); }
    function respaldo() {
      var ta = document.createElement("textarea");
      ta.value = texto; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { toast("No se pudo copiar", true); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(ok, respaldo);
    } else {
      respaldo();
    }
  }

  // Editor del "almuerzo del día": activar, precio, grupos y opciones (con agotados).
  function avisoWhatsapp(html) {
    var a = document.getElementById("campoWhatsappAyuda");
    var w = document.getElementById("campoWhatsapp");
    if (a) { a.innerHTML = html; a.classList.add("campo-wa__ayuda--error"); }
    if (w) { w.scrollIntoView({ block: "center", behavior: "smooth" }); w.focus({ preventScroll: true }); }
    toast(html.replace(/<[^>]+>/g, "").split(":")[0], true);
  }

