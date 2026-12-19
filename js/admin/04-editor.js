  /* --------------------------- Editor ----------------------------- */
  function nuevoRestaurante() {
    return {
      id: "", nombre: "", cat: "", tiempo: "20-30 min", abierto: true,
      color: "#3b82f6", desc: "", logo: "", logoAjuste: "foto", visible: true, carta: [], orden: restaurantes.length,
      _esNuevo: true,
    };
  }

  function abrirEditor(rest) {
    editando = JSON.parse(JSON.stringify(rest));
    if (!editando.carta) editando.carta = [];
    catActiva = -1;
    elEditorTitle.textContent = rest._esNuevo ? "Nuevo restaurante" : "Editar: " + rest.nombre;
    pintarEditor();
    elEditorSheet.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function cerrarEditor() {
    elEditorSheet.hidden = true;
    document.body.classList.remove("no-scroll");
    editando = null;
  }

  // Fondo cuando no hay foto de perfil. Las fotos se pintan con LogoGhost (js/logo.js).
  function estiloPortada(r) { return 'style="background:' + esc(r.color || "#3b82f6") + '"'; }
  /* ------------- Editor de la foto de perfil: cada negocio la acomoda -------------
     Dos marcos (la carta y la lista), cada uno con su propio ajuste. En cada
     uno se puede agrandar la foto (para recortar) o achicarla (para que se vea
     completa); lo que sobra toma el color de fondo, que por defecto es el
     color del borde de la foto, para que no se note. */
  var _marcoLogo = "carta"; // marco que se está acomodando: "carta" | "lista"

  function posLogo(r) { return r.logoPos || { z: 1, x: 50, y: 50 }; }
  function marcoActual(r) {
    var p = posLogo(r);
    if (_marcoLogo === "lista") return p.l || { z: p.z, x: p.x, y: p.y };
    return { z: p.z, x: p.x, y: p.y };
  }

  function logoEditorHTML(r) {
    var p = posLogo(r);
    return (
      '<div class="logo-ed" id="logoEd">' +
        '<div class="logo-ed__vistas">' +
          '<button type="button" class="logo-ed__fig logo-ed__fig--banner" data-logo-marco="carta">' +
            '<span class="logo-ed__banner" id="logoEdBanner"></span>' +
            '<span class="logo-ed__cap">En tu carta</span>' +
          "</button>" +
          '<button type="button" class="logo-ed__fig logo-ed__fig--cuadro" data-logo-marco="lista">' +
            '<span class="logo-ed__cuadro" id="logoEdCuadro"></span>' +
            '<span class="logo-ed__cap">En la lista</span>' +
          "</button>" +
        "</div>" +
        '<p class="logo-ed__ayuda" id="logoEdAyuda"></p>' +

        '<div class="logo-ed__rapidos">' +
          '<button type="button" class="logo-ed__rapido" data-logo-ajustar="completa">🖼️ Que se vea completa</button>' +
          '<button type="button" class="logo-ed__rapido" data-logo-ajustar="llenar">⬛ Llenar el marco</button>' +
        "</div>" +

        '<div class="logo-ed__fila">' +
          '<span class="logo-ed__lbl">🔍 Tamaño</span>' +
          '<button type="button" class="logo-ed__btn" data-logo-zoom="-5" aria-label="Más pequeña">−</button>' +
          '<input type="range" id="logoZoom" min="' + Math.round(LogoGhost.ZMIN * 100) + '" max="' + Math.round(LogoGhost.ZMAX * 100) + '" step="1" aria-label="Tamaño de la foto en el marco" />' +
          '<button type="button" class="logo-ed__btn" data-logo-zoom="5" aria-label="Más grande">+</button>' +
          '<span class="logo-ed__val" id="logoZoomTxt"></span>' +
        "</div>" +

        '<div class="logo-ed__fila" id="logoFondoFila">' +
          '<span class="logo-ed__lbl">🎨 Fondo</span>' +
          '<label class="logo-ed__color"><input type="color" id="logoFondo" value="' + esc(p.b || "#111111") + '" /> <span>Elegir color</span></label>' +
          '<button type="button" class="btn-link" data-logo-fondo-auto>Color de la foto</button>' +
        "</div>" +

        '<div class="logo-ed__pie">' +
          '<span class="muted">Así lo verán tus clientes. Se guarda al tocar <strong>Guardar cambios</strong>.</span>' +
          '<button type="button" class="btn-link" data-logo-reset>↺ Empezar de nuevo</button>' +
        "</div>" +
      "</div>"
    );
  }

  // Repinta las dos vistas previas (rápido, sin redibujar el editor).
  function pintarLogoVistas() {
    var r = editando;
    if (!r || !r.logo) return;
    [["logoEdBanner", false], ["logoEdCuadro", true]].forEach(function (v) {
      var el = document.getElementById(v[0]);
      if (!el) return;
      var c = LogoGhost.portada(r, { sinLazy: true, mosaico: v[1] });
      var img = el.querySelector("img");
      if (img && img.getAttribute("src") === r.logo) {
        var tmp = document.createElement("div"); tmp.innerHTML = c.html;
        img.setAttribute("style", tmp.firstChild.getAttribute("style"));
        img.className = tmp.firstChild.className;
      } else {
        el.innerHTML = c.html;
        var nueva = el.querySelector("img");
        if (nueva && v[0] === "logoEdBanner") nueva.addEventListener("load", function () { guardarForma(nueva); fondoAutomatico(false); });
      }
      el.classList.add("lg");
      el.setAttribute("style", c.estilo);
    });
    document.querySelectorAll("#logoEd [data-logo-marco]").forEach(function (b) {
      b.classList.toggle("logo-ed__fig--on", b.getAttribute("data-logo-marco") === _marcoLogo);
    });
    var m = marcoActual(r);
    var ay = document.getElementById("logoEdAyuda");
    if (ay) ay.innerHTML = "Estás acomodando el marco <strong>" + (_marcoLogo === "carta" ? "de tu carta" : "de la lista") +
      "</strong> (toca el otro para cambiar). 👆 <strong>Arrastra</strong> la foto para moverla; para agrandarla o achicarla usa " +
      "<strong>dos dedos</strong>, la <strong>rueda del mouse</strong> o la barra.";
    var zt = document.getElementById("logoZoomTxt"); if (zt) zt.textContent = Math.round(m.z * 100) + "%";
    var z = document.getElementById("logoZoom"); if (z) z.value = Math.round(m.z * 100);
    var col = document.getElementById("logoFondo"); if (col && posLogo(r).b) col.value = posLogo(r).b;
  }

  function cambiarLogo(cambios) {
    if (!editando) return;
    var p = Object.assign({}, posLogo(editando));
    var m = Object.assign(marcoActual(editando), cambios);
    m.z = Math.min(LogoGhost.ZMAX, Math.max(LogoGhost.ZMIN, m.z));
    m.x = Math.min(100, Math.max(0, m.x));
    m.y = Math.min(100, Math.max(0, m.y));
    if (_marcoLogo === "lista") p.l = m;
    else {
      // El de la lista queda "pegado" al de la carta hasta que lo ajusten aparte.
      if (!p.l) p.l = { z: p.z, x: p.x, y: p.y };
      p.z = m.z; p.x = m.x; p.y = m.y;
    }
    editando.logoPos = p;
    editando.logoAjuste = "foto";
    pintarLogoVistas();
  }

  // Guarda la forma de la foto (ancho / alto): con eso la tienda la coloca
  // con medidas exactas, sea más grande o más pequeña que el marco.
  function guardarForma(img) {
    if (!editando || !img || !img.naturalWidth || img.getAttribute("src") !== editando.logo) return;
    var a = img.naturalWidth / img.naturalHeight;
    var p = Object.assign({}, posLogo(editando));
    if (p.a && Math.abs(p.a - a) < 0.001) return;
    p.a = a;
    editando.logoPos = p;
    pintarLogoVistas();
  }

  // Tamaño con el que la foto se ve COMPLETA en el marco actual.
  function zoomCompleta() {
    var marco = document.getElementById(_marcoLogo === "carta" ? "logoEdBanner" : "logoEdCuadro");
    var img = marco && marco.querySelector("img");
    if (!img || !img.naturalWidth) return 1;
    var W = marco.clientWidth, H = marco.clientHeight, w = img.naturalWidth, h = img.naturalHeight;
    return Math.min(W / w, H / h) / Math.max(W / w, H / h);
  }

  // Color de fondo = color promedio del borde de la foto (así no se nota el marco).
  function fondoAutomatico(forzar) {
    if (!editando || !editando.logo) return;
    if (!forzar && posLogo(editando).b) return;
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function () {
      try {
        var c = document.createElement("canvas"), N = 40;
        c.width = N; c.height = N;
        var ctx = c.getContext("2d");
        ctx.drawImage(im, 0, 0, N, N);
        var d = ctx.getImageData(0, 0, N, N).data, rr = 0, gg = 0, bb = 0, n = 0;
        for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
          if (x > 1 && x < N - 2 && y > 1 && y < N - 2) continue; // solo el borde
          var i = (y * N + x) * 4;
          if (d[i + 3] < 30) continue; // transparente
          rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++;
        }
        var hex = n ? "#" + [rr, gg, bb].map(function (v) { return ("0" + Math.round(v / n).toString(16)).slice(-2); }).join("") : "#ffffff";
        var p = Object.assign({}, posLogo(editando)); p.b = hex;
        editando.logoPos = p;
        pintarLogoVistas();
      } catch (e) {
        if (forzar) toast("No se pudo leer el color de la foto. Elige uno con “Elegir color”.", true);
      }
    };
    im.onerror = function () { if (forzar) toast("No se pudo leer la foto.", true); };
    im.src = editando.logo;
  }

  // Arrastrar con un dedo / el mouse; agrandar o achicar con dos dedos.
  var _dedos = {}, _gesto = null;
  function nDedos() { return Object.keys(_dedos).length; }
  function distDedos() {
    var k = Object.keys(_dedos), a = _dedos[k[0]], b = _dedos[k[1]];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  function iniciarGesto(el) {
    var m = marcoActual(editando), k = Object.keys(_dedos), d = _dedos[k[0]];
    _gesto = { el: el, x0: d.x, y0: d.y, px: m.x, py: m.y, pz: m.z, d0: nDedos() > 1 ? distDedos() : 0 };
  }
  document.addEventListener("pointerdown", function (e) {
    var el = e.target.closest && e.target.closest("#logoEdBanner, #logoEdCuadro");
    if (!el || !editando || !editando.logo) return;
    e.preventDefault();
    var marco = el.id === "logoEdBanner" ? "carta" : "lista";
    if (marco !== _marcoLogo) { _marcoLogo = marco; pintarLogoVistas(); }
    _dedos[e.pointerId] = { x: e.clientX, y: e.clientY };
    el.classList.add("logo-ed--arrastrando");
    iniciarGesto(el);
    try { if (el.setPointerCapture) el.setPointerCapture(e.pointerId); } catch (ex) { /* sin captura: igual funciona */ }
  });
  document.addEventListener("pointermove", function (e) {
    if (!_gesto || !_dedos[e.pointerId]) return;
    _dedos[e.pointerId] = { x: e.clientX, y: e.clientY };
    var g = _gesto;
    if (nDedos() > 1 && g.d0) { cambiarLogo({ z: g.pz * distDedos() / g.d0 }); return; }
    // La foto sigue exactamente al dedo. Sobra = marco − foto (negativo si la
    // foto es más grande); la posición x/y es el % de ese sobrante.
    var W = g.el.clientWidth, H = g.el.clientHeight, a = posLogo(editando).a || (W / H);
    var ancho = Math.max(W, H * a) * g.pz, alto = ancho / a;
    var sobraX = W - ancho, sobraY = H - alto;
    cambiarLogo({
      x: Math.abs(sobraX) < 1 ? g.px : g.px + (e.clientX - g.x0) / sobraX * 100,
      y: Math.abs(sobraY) < 1 ? g.py : g.py + (e.clientY - g.y0) / sobraY * 100,
    });
  });
  function soltarDedo(e) {
    if (!_dedos[e.pointerId]) return;
    delete _dedos[e.pointerId];
    if (!nDedos()) { if (_gesto) _gesto.el.classList.remove("logo-ed--arrastrando"); _gesto = null; }
    else if (_gesto) iniciarGesto(_gesto.el);
  }
  document.addEventListener("pointerup", soltarDedo);
  document.addEventListener("pointercancel", soltarDedo);
  document.addEventListener("wheel", function (e) {
    var el = e.target.closest && e.target.closest("#logoEdBanner, #logoEdCuadro");
    if (!el || !editando) return;
    e.preventDefault();
    var marco = el.id === "logoEdBanner" ? "carta" : "lista";
    if (marco !== _marcoLogo) _marcoLogo = marco;
    cambiarLogo({ z: marcoActual(editando).z * (e.deltaY < 0 ? 1.06 : 1 / 1.06) });
  }, { passive: false });

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !editando) return;
    if (t.id === "logoZoom") cambiarLogo({ z: Number(t.value) / 100 });
    else if (t.id === "logoFondo") { var p = Object.assign({}, posLogo(editando)); p.b = t.value; editando.logoPos = p; pintarLogoVistas(); }
  });
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t.closest || !editando) return;
    var mb = t.closest("[data-logo-marco]");
    if (mb) { _marcoLogo = mb.getAttribute("data-logo-marco"); pintarLogoVistas(); return; }
    var zb = t.closest("[data-logo-zoom]");
    if (zb) { cambiarLogo({ z: marcoActual(editando).z + Number(zb.getAttribute("data-logo-zoom")) / 100 }); return; }
    var aj = t.closest("[data-logo-ajustar]");
    if (aj) {
      cambiarLogo(aj.getAttribute("data-logo-ajustar") === "completa" ? { z: zoomCompleta(), x: 50, y: 50 } : { z: 1, x: 50, y: 50 });
      return;
    }
    if (t.closest("[data-logo-fondo-auto]")) { fondoAutomatico(true); return; }
    if (t.closest("[data-logo-reset]")) {
      var forma = posLogo(editando).a;
      editando.logoPos = forma ? { z: 1, x: 50, y: 50, a: forma } : null;
      _marcoLogo = "carta"; pintarLogoVistas(); fondoAutomatico(true);
    }
  });

  function urlVistaPrevia(id) {
    return location.href.replace(/admin\.html.*$/, "index.html") + "#r=" + encodeURIComponent(id) + "&previa=1";
  }

