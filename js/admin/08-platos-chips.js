  function platoDedicatoriaHTML(it) {
    var on = !!(it.ded && it.ded.max > 0);
    var max = on ? it.ded.max : DED_MAX_DEF;
    return '<div class="plato-extra plato-ded' + (on ? " plato-ded--on" : "") + '" data-ded-box>' +
        '<label class="plato-extra__head">' +
          '<span class="plato-extra__ico" aria-hidden="true">💌</span>' +
          '<span class="plato-extra__txt"><strong>Mensaje en vaso o tarjeta</strong><small data-ded-sub>' + dedSub(on, max) + "</small></span>" +
          '<span class="disp-toggle"><input type="checkbox" data-plato-ded-on' + (on ? " checked" : "") + ' aria-label="Permitir mensaje en vaso o tarjeta" /><span class="disp-switch"></span></span>' +
        "</label>" +
        '<div class="plato-ded__body">' +
          '<span class="plato-ded__lbl">¿Cuántas letras caben?</span>' +
          '<div class="plato-ded__opts">' +
            DED_LISTOS.map(function (d) {
              return '<button type="button" class="plato-ded__opt' + (d.n === max ? " is-on" : "") + '" data-ded-listo="' + d.n + '">' +
                esc(d.t) + " <b>" + d.n + "</b></button>";
            }).join("") +
            '<label class="plato-ded__otro">Otro: <input class="field__input" type="number" inputmode="numeric" min="5" max="' + DED_MAX_TOPE + '" step="1" data-plato-ded-max value="' + max + '" aria-label="Máximo de letras" /></label>' +
          "</div>" +
          '<p class="muted plato-opc__ayuda">Si tiene varios tamaños, usa las letras del más pequeño.</p>' +
        "</div>" +
      "</div>";
  }
  // Interruptor y letras: el cambio se ve al instante.
  function pintarDed(box) {
    var on = box.querySelector("[data-plato-ded-on]").checked;
    var n = Math.min(DED_MAX_TOPE, Math.max(5, Math.round(Number(box.querySelector("[data-plato-ded-max]").value) || DED_MAX_DEF)));
    box.classList.toggle("plato-ded--on", on);
    box.querySelector("[data-ded-sub]").textContent = dedSub(on, n);
    box.querySelectorAll("[data-ded-listo]").forEach(function (b) { b.classList.toggle("is-on", Number(b.getAttribute("data-ded-listo")) === n); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-ded-listo]");
    if (!b) return;
    var box = b.closest("[data-ded-box]");
    box.querySelector("[data-plato-ded-max]").value = b.getAttribute("data-ded-listo");
    pintarDed(box);
  });
  ["change", "input"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var t = e.target;
      if (!t || !t.matches || !t.matches("[data-plato-ded-on], [data-plato-ded-max]")) return;
      var box = t.closest("[data-ded-box]");
      if (box) pintarDed(box);
    });
  });

  // Encabezado común de las secciones de un producto: ícono, título, ayuda y estado.
  function extraSummary(ico, titulo, sub, estado) {
    return '<summary class="plato-extra__head">' +
      '<span class="plato-extra__ico" aria-hidden="true">' + ico + "</span>" +
      '<span class="plato-extra__txt"><strong>' + esc(titulo) + "</strong><small>" + esc(sub) + "</small></span>" +
      (estado || "") + '<span class="plato-extra__flecha" aria-hidden="true">›</span>' +
    "</summary>";
  }
  function chip(txt, tipo) { return '<span class="plato-chip' + (tipo ? " plato-chip--" + tipo : "") + '">' + esc(txt) + "</span>"; }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-msg-listo]");
    if (!b) return;
    var box = b.closest("[data-msg-box]");
    var inp = box && box.querySelector("[data-plato-msg]");
    if (!inp) return;
    inp.value = b.getAttribute("data-msg-listo");
    var on = box.querySelector("[data-plato-msg-on]");
    if (on) on.checked = true;
    inp.focus();
  });

  // Opciones que elige el cliente (tamaño, sabor, salsa…): sin códigos, con casillas.
  var PLANTILLAS_OPC = {
    tamano: { t: "📏 Tamaños", g: { nombre: "Tamaño", opciones: [{ n: "Pequeño" }, { n: "Mediano" }, { n: "Grande" }] } },
    chantilly: { t: "🍦 Con / sin chantilly", g: { nombre: "Chantilly", opciones: [{ n: "Sin chantilly" }, { n: "Con chantilly" }] } },
    salsa: { t: "🥫 Salsas", g: { nombre: "Salsa", opciones: [{ n: "" }, { n: "" }] } },
    otro: { t: "➕ Otra cosa", g: { nombre: "", opciones: [{ n: "" }, { n: "" }] } },
  };

  function editarFilasOpciones(btn) {
    leerEditor();
    var y = elEditorBody.scrollTop;
    var plato = function (k) { var p = k.split("-"); return editando.carta[Number(p[0])].items[Number(p[1])]; };
    var v;
    if ((v = btn.getAttribute("data-po-plantilla"))) {
      var pp = v.split("|"), it = plato(pp[0]);
      it.opciones = (it.opciones || []).concat([JSON.parse(JSON.stringify(PLANTILLAS_OPC[pp[1]].g))]);
    } else if ((v = btn.getAttribute("data-po-add-o"))) {
      var pa = v.split("|"); plato(pa[0]).opciones[Number(pa[1])].opciones.push({ n: "" });
    } else if ((v = btn.getAttribute("data-po-del-o"))) {
      var pd = v.split("|"); plato(pd[0]).opciones[Number(pd[1])].opciones.splice(Number(pd[2]), 1);
    } else if ((v = btn.getAttribute("data-po-del-g"))) {
      var pg = v.split("|"); plato(pg[0]).opciones.splice(Number(pg[1]), 1);
    } else if ((v = btn.getAttribute("data-ad-add"))) {
      var sc = editando.carta[Number(v)]; sc.adiciones = (sc.adiciones || []).concat([{ n: "", precio: 0 }]);
    } else if ((v = btn.getAttribute("data-ad-del"))) {
      var px = v.split("|"); editando.carta[Number(px[0])].adiciones.splice(Number(px[1]), 1);
    }
    pintarEditor();
    elEditorBody.scrollTop = y;
    // Poner el cursor en la primera casilla vacía de lo que se agregó.
    var cont = btn.getAttribute("data-ad-add") != null ? elEditorBody.querySelector('[data-ad="' + btn.getAttribute("data-ad-add") + '"]')
      : elEditorBody.querySelector('[data-po="' + String(v).split("|")[0] + '"]');
    var vacio = cont && [].filter.call(cont.querySelectorAll("[data-po-gn],[data-op-n]"), function (i) { return !i.value; }).pop();
    if (vacio && !btn.hasAttribute("data-po-del-o") && !btn.hasAttribute("data-po-del-g") && !btn.hasAttribute("data-ad-del")) vacio.focus({ preventScroll: true });
  }

  // "👀 El cliente ve" se actualiza mientras escribe.
  function refrescarVistaOpc(el) {
    var pEl = el.closest("[data-plato]");
    if (!pEl) return;
    var base = Number((pEl.querySelector("[data-plato-p]") || {}).value) || 0;
    var grupos = leerOpcionesPlato(pEl);
    pEl.querySelectorAll("[data-po-g]").forEach(function (gEl, gi) {
      var v = gEl.querySelector("[data-po-vista]");
      var txt = vistaOpcTexto(base, grupos[gi] || {});
      if (v) v.textContent = txt ? "👀 El cliente ve: " + txt : "";
    });
  }
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("#editorBody") && (t.closest("[data-po-g]") || t.hasAttribute("data-plato-p"))) refrescarVistaOpc(t);
  });

  function precioTxtAdm(n) { return "$" + Number(n || 0).toLocaleString("es-CO"); }

  // "Así lo ve el cliente: Pequeño $14.000 · Mediano $17.000"
  function vistaOpcTexto(base, g) {
    var ops = (g.opciones || []).filter(function (o) { return o.n; });
    if (!ops.length) return "";
    return ops.map(function (o) {
      return o.n + (base > 0 ? " " + precioTxtAdm(base + (Number(o.precio) || 0)) : (o.precio > 0 ? " +" + precioTxtAdm(o.precio) : "")) + (o.agotado ? " (agotado)" : "");
    }).join(" · ");
  }

  function filaOpcionHTML(attrs, o, quitar) {
    return '<div class="op-fila" ' + attrs + ">" +
        '<input class="field__input op-fila__n" data-op-n value="' + esc(o.n || "") + '" placeholder="Nombre (ej. Grande)" />' +
        '<label class="op-fila__p"><span>+ $</span><input class="field__input" data-op-p type="number" min="0" step="500" inputmode="numeric" value="' +
          (Number(o.precio) > 0 ? Number(o.precio) : "") + '" placeholder="0" aria-label="Cuánto más cuesta" /></label>' +
        '<label class="op-fila__ag" title="Se acabó"><input type="checkbox" data-op-ag' + (o.agotado ? " checked" : "") + " /> Agotado</label>" +
        '<button type="button" class="btn-danger btn-sm op-fila__x" ' + quitar + ' aria-label="Quitar">✕</button>' +
      "</div>";
  }

  function platoOpcionesHTML(it, key) {
    var grupos = Array.isArray(it.opciones) ? it.opciones : [];
    var base = Number(it.p) || 0;
    var html = '<details class="plato-opc plato-extra"' + (grupos.length ? " open" : "") + ' data-po="' + key + '">' +
      extraSummary("⚙", "¿El cliente elige algo?", "Tamaño, sabor, salsa…",
        grupos.length ? chip(grupos.map(function (g) { return g.nombre || "Opción"; }).join(" · "), "on") : chip("No")) +
      '<div class="plato-extra__body">';
    grupos.forEach(function (g, gi) {
      var k = key + "|" + gi;
      html += '<div class="op-grupo" data-po-g="' + k + '">' +
        '<div class="op-grupo__head">' +
          '<input class="field__input op-grupo__n" data-po-gn value="' + esc(g.nombre || "") + '" placeholder="¿Qué elige? (ej. Tamaño)" />' +
          '<button type="button" class="btn-link btn-sm" data-po-del-g="' + k + '">Quitar</button>' +
        "</div>" +
        (g.opciones || []).map(function (o, oi) { return filaOpcionHTML("data-po-o", o, 'data-po-del-o="' + k + "|" + oi + '"'); }).join("") +
        '<button type="button" class="btn-copy btn-sm" data-po-add-o="' + k + '">+ Otra opción</button>' +
        '<p class="op-vista" data-po-vista>' + (vistaOpcTexto(base, g) ? "👀 El cliente ve: " + esc(vistaOpcTexto(base, g)) : "") + "</p>" +
      "</div>";
    });
    html += '<div class="op-plantillas"><span class="muted">' + (grupos.length ? "Agregar otra:" : "Agregar:") + "</span>" +
      Object.keys(PLANTILLAS_OPC).map(function (k) {
        return '<button type="button" class="btn-copy btn-sm" data-po-plantilla="' + key + "|" + k + '">' + PLANTILLAS_OPC[k].t + "</button>";
      }).join("") + "</div>" +
      '<p class="muted plato-opc__ayuda">En <strong>+ $</strong> pon cuánto <strong>más</strong> cuesta esa opción (ej. Grande + $3.000). Si cuesta lo mismo, déjalo vacío.</p>' +
      "</div></details>";
    return html;
  }

  // Lee las opciones de un plato desde las casillas.
  function leerOpcionesPlato(pEl) {
    var grupos = [];
    pEl.querySelectorAll("[data-po-g]").forEach(function (gEl) {
      var nombre = (gEl.querySelector("[data-po-gn]") || {}).value || "";
      var ops = [];
      gEl.querySelectorAll("[data-po-o]").forEach(function (oEl) {
        var n = (oEl.querySelector("[data-op-n]").value || "").trim();
        var o = { n: n };
        var pr = Number(oEl.querySelector("[data-op-p]").value) || 0;
        if (pr > 0) o.precio = pr;
        if (oEl.querySelector("[data-op-ag]").checked) o.agotado = true;
        ops.push(o);
      });
      grupos.push({ nombre: nombre.trim(), opciones: ops });
    });
    return grupos;
  }
  // Al guardar: fuera filas y grupos vacíos.
  function limpiarOpciones(grupos) {
    return (grupos || []).map(function (g) {
      return Object.assign({}, g, { nombre: g.nombre || "Opción", opciones: (g.opciones || []).filter(function (o) { return o.n; }) });
    }).filter(function (g) { return g.opciones.length; });
  }

