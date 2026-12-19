  function contarSinPrecio(r) {
    var n = 0;
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { if (!(it.p > 0)) n++; }); });
    return n;
  }

  // Las casillas solo muestran nombre, precio y agotado. Lo demás que tenga una opción
  // (su foto, si es obligatoria…) se conserva buscándola por su nombre.
  function conservarDatosOpciones(grupos, antes) {
    return grupos.map(function (g) {
      var previo = (antes || []).find(function (x) { return x.nombre === g.nombre; });
      if (!previo) return g;
      return Object.assign({}, previo, g, { opciones: g.opciones.map(function (o) {
        var op = Object.assign({}, (previo.opciones || []).find(function (x) { return x.n === o.n; }));
        delete op.precio; delete op.agotado;
        return Object.assign(op, o);
      }) });
    });
  }

  // Lee los valores actuales del formulario hacia el objeto "editando".
  function leerEditor() {
    var r = editando;
    elEditorBody.querySelectorAll("[data-campo]").forEach(function (el) {
      var k = el.getAttribute("data-campo");
      if (k === "color") r.color = el.value;
      else r[k] = el.value;
    });
    var ab = $("#campoAbierto");
    r.abierto = ab ? ab.checked : true;
    var vis = $("#campoVisible");
    if (vis) r.visible = vis.checked;
    var aj = elEditorBody.querySelector("input[name=logoAjuste]:checked");
    if (aj) r.logoAjuste = aj.value;
    var imp = $("#importTexto");
    if (imp) r._importTexto = imp.value;
    if (elEditorBody.querySelector("[data-hor]")) r.horario = leerHorario();
    var usadosIds = {}, previos = {};
    (r.carta || []).forEach(function (s) { (s.items || []).forEach(function (it) { previos[it.id] = it; }); });

    // Secciones y platos
    var nuevasSecs = [];
    elEditorBody.querySelectorAll("[data-seccion]").forEach(function (secEl) {
      var si = secEl.getAttribute("data-seccion");
      var nombreSec = secEl.querySelector('[data-sec-nombre="' + si + '"]');
      var items = [];
      secEl.querySelectorAll("[data-plato]").forEach(function (pEl) {
        var key = pEl.getAttribute("data-plato");
        var n = pEl.querySelector('[data-plato-n="' + key + '"]');
        var d = pEl.querySelector('[data-plato-d="' + key + '"]');
        var p = pEl.querySelector('[data-plato-p="' + key + '"]');
        var ag = pEl.querySelector('[data-plato-ag="' + key + '"]');
        var nombre = n ? n.value.trim() : "";
        if (!nombre) return;
        // Conservar el id existente (así los carritos de clientes no se rompen).
        var idPlato = pEl.getAttribute("data-plato-id") || "";
        if (!idPlato || usadosIds[idPlato]) idPlato = slug(nombre) + "-" + Math.random().toString(36).slice(2, 6);
        usadosIds[idPlato] = true;
        var plato = {
          id: idPlato,
          n: nombre,
          d: d ? d.value.trim() : "",
          p: p ? Number(p.value) || 0 : 0,
          agotado: ag ? ag.checked : false,
        };
        var oculto = pEl.querySelector("[data-plato-oculto]");
        if (oculto && oculto.checked) plato.oculto = true;
        var fotoEl = pEl.querySelector('[data-plato-foto="' + key + '"]');
        if (fotoEl && fotoEl.value) plato.foto = fotoEl.value;
        var msgEl = pEl.querySelector("[data-plato-msg]");
        if (msgEl && msgEl.value.trim()) {
          var msgOn = pEl.querySelector("[data-plato-msg-on]");
          plato.msg = { texto: msgEl.value.trim().slice(0, 60), mostrar: msgOn ? msgOn.checked : true };
        }
        var dedOn = pEl.querySelector("[data-plato-ded-on]");
        if (dedOn && dedOn.checked) {
          var dedMax = pEl.querySelector("[data-plato-ded-max]");
          var nMax = Math.round(Number(dedMax && dedMax.value) || DED_MAX_DEF);
          plato.ded = { max: Math.min(DED_MAX_TOPE, Math.max(5, nMax)) };
        }
        // Opciones del plato (salsa, tamaño…). Antes se perdían al guardar.
        var gruposOpc = conservarDatosOpciones(leerOpcionesPlato(pEl), (previos[idPlato] || {}).opciones);
        if (gruposOpc.length) plato.opciones = gruposOpc;
        items.push(plato);
      });
      var secNueva = { sec: nombreSec ? nombreSec.value.trim() : "Sección", items: items };
      var adic = secEl.querySelector("[data-ad]") ? leerAdicionesSeccion(secEl) : [];
      if (adic.length) secNueva.adiciones = adic;
      nuevasSecs.push(secNueva);
    });
    r.carta = nuevasSecs;
  }

  function enlazarEditor() {
    // Subir foto
    var fotoInput = $("#fotoInput");
    if (fotoInput) {
      fotoInput.addEventListener("change", async function () {
        var file = fotoInput.files && fotoInput.files[0];
        if (!file) return;
        var txt = $("#subirTxt");
        txt.innerHTML = '<span class="spinner"></span>Subiendo…';
        try {
          var url = await subirFotoComprimida(file, "restaurantes", 1400);
          editando.logo = url;
          editando.logoPos = null;  // foto nueva: empieza centrada
          leerEditor();           // conservar lo escrito
          pintarEditor();         // repintar con la foto
          toast("Foto subida ✓");
        } catch (ex) {
          toast("No se pudo subir: " + (ex && ex.message ? ex.message : "error"), true);
          txt.textContent = "📷 Subir foto";
        }
      });
    }
  }

