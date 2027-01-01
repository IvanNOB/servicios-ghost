  /* ---------------- Especiales de la semana (portada) ---------------- */
  // Qué locales salen y su texto: ESPECIALES_SEMANA en js/negocios.js.
  // Precio, foto y disponibilidad salen de la carta publicada.

  // Atemporal elige en su panel el producto, la foto y el mensaje.
  function especialAtemporal() {
    var r = DATA.find(function (local) { return local.id === "atemporal" && local.visible !== false; });
    var config = Object.assign({}, AJUSTES.vitrina?.especialAtemporal || {}, r?.promo?.especialAtemporal || {});
    if (!r || AJUSTES.vitrina?.especialAtemporal?.activo === false || config.activo === false) return null;
    var items = productosDisponibles(r).filter(function (it) { return Number(it.p) > 0; });
    if (!items.length) return null;
    var porId = function (id) { return items.find(function (it) { return it.id === id; }); };
    var elegidos = [];
    [/manzana.*ginger|ginger.*manzana/i, /fresa.*kiwi|kiwi.*fresa/i, /panini/i].forEach(function (patron) {
      var item = items.find(function (it) { return patron.test(it.n) && !elegidos.includes(it); });
      if (item) elegidos.push(item);
    });
    items.slice().sort(function (a,b) { return Number(!!b.foto)-Number(!!a.foto); }).forEach(function (it) {
      if (elegidos.length < 4 && !elegidos.includes(it)) elegidos.push(it);
    });
    if (Array.isArray(config.productos)) elegidos = config.productos.map(porId).filter(Boolean).slice(0, 3);
    var conFoto = function (it) { return it.foto; };
    var propia = /^https:\/\//i.test(config.fotoPersonalizada || "") ? config.fotoPersonalizada : "";
    var elegida = porId(config.portada);
    var portada = (elegida?.foto ? elegida : null) || elegidos.find(conFoto) || items.find(conFoto);
    return {
      r: r, config: config,
      item: elegida || elegidos[0],
      propia: propia, foto: propia || portada?.foto || "",
      ginger: items.some(function (it) { return /ginger/i.test(it.n); }),
    };
  }

  // Los especiales que se pueden mostrar ahora: primero los locales abiertos.
  function especialesVisibles(at) {
    return ESPECIALES_SEMANA.map(function (e) {
      if (e.rest === "atemporal") {
        if (!at || at.config.banner === false || !at.item) return null;
        // La foto debe ser del producto que se anuncia (o la que subió el negocio).
        return {r: at.r, it: at.item, foto: at.propia || at.item.foto || "", etiqueta: at.config.titulo, fondoClaro: e.fondoClaro, completa: e.completa,
          titulo: at.item.n.replace(/^Et\.\s*/, ""), texto: at.config.mensaje || (/ginger/i.test(at.item.n) ? e.texto : "")};
      }
      var r = DATA.find(function (local) { return local.id === e.rest && local.visible !== false; });
      var it = r && productosDisponibles(r).find(function (x) { return x.id === e.item && x.p > 0 && x.foto; });
      return it ? Object.assign({r: r, it: it, foto: it.foto}, e) : null;
    }).filter(Boolean).sort(function (a, b) {
      // Primero los que llenan el banner con su foto (vitrina), luego los abiertos.
      var fa = a.foto && !a.fondoClaro && !a.completa ? 1 : 0, fb = b.foto && !b.fondoClaro && !b.completa ? 1 : 0;
      return fb - fa || Number(abiertoAhora(b.r)) - Number(abiertoAhora(a.r));
    });
  }

  function especialHTML(e, i) {
    var portada = e.foto && !e.fondoClaro && !e.completa;
    return '<article class="especial' + (e.foto ? "" : " especial--sin-foto") + (portada ? " especial--portada" : "") + '">' +
      (e.foto ? '<span class="especial__panel"><img class="especial__foto' + (e.fondoClaro ? " especial__foto--clara" : "") + (e.completa ? " especial__foto--completa" : "") + '" src="' + esc(e.foto) + '"' + encuadreHTML(e.foto) +
        ' alt="" ' + (i ? 'loading="lazy" ' : "") + 'decoding="async"></span>' : "") +
      (portada ? "" : '<span class="especial__etiqueta">' + esc(e.etiqueta || "Especial de la semana") + "</span>") +
      '<span class="especial__local">' + (e.r.logo ? '<img src="' + esc(logoLiviano(e.r.logo)) + '" alt="" decoding="async">' : "") + esc(portada ? nombreCorto(e.r) : e.r.nombre) + "</span>" +
      '<h2 class="especial__titulo">' + esc(e.titulo) + "</h2>" +
      (e.texto ? '<p class="especial__texto">' + esc(e.texto) + "</p>" : "") +
      '<button type="button" class="especial__boton" data-ir-rest="' + esc(e.r.id) + '" data-ir-item="' + esc(e.it.id) + '" aria-label="' +
        esc((abiertoAhora(e.r) ? "Ver producto: " : "Consultar carta: ") + e.titulo + ", " + e.r.nombre) + '">' +
        // En la vitrina el botón muestra el precio, como en la imagen de Ivan.
        (portada ? (tieneOpciones(e.it) ? "Desde " : "") + esc(precioTxt(e.it.p)) : abiertoAhora(e.r) ? "Ver producto" : "Consultar carta") + "</button>" +
      '<b class="especial__precio">' + (tieneOpciones(e.it) ? "<small>desde</small> " : "") + esc(precioTxt(e.it.p)) + "</b></article>";
  }

  function renderEspeciales() {
    var zona = document.getElementById("especialAtemporal");
    if (!zona) return;
    if (enModoFiltro()) { zona.hidden = true; return; }
    var at = especialAtemporal();
    var lista = especialesVisibles(at);
    var html = lista.length ? '<div class="especiales__pista">' + lista.map(especialHTML).join("") + "</div>" : "";
    if (lista.length > 1) html += '<div class="especiales__puntos">' + lista.map(function (e, i) {
      return '<button type="button" data-especial="' + i + '" aria-label="Ver especial de ' + esc(e.r.nombre) + '"' + (i ? "" : ' aria-current="true"') + "></button>";
    }).join("") + "</div>";
    if (zona._html !== html) { zona.innerHTML = html; zona._html = html; }
    zona.hidden = !html;
    girarEspeciales(zona);
  }

  // Dentro de la carta de Atemporal, su especial va solo.
  function especialAtemporalCarta(r) {
    var at = r.id === "atemporal" && !enModoFiltro() ? especialAtemporal() : null;
    if (!at || at.config.banner === false) return "";
    return '<div class="at-hero">' +
      (at.foto ? '<img class="at-hero-photo" src="' + esc(at.foto) + '" alt="" loading="lazy" decoding="async">' : "") +
      '<span class="at-tag">' + esc(at.config.titulo || "Especial de la semana") + '</span><div class="at-brand">' +
      (r.logo ? '<img class="at-logo" src="' + esc(r.logo) + '" alt="" loading="lazy" decoding="async">' : "") +
      '<div><h2 class="at-name">' + esc(r.nombre) + '</h2><p class="at-sub">' + esc(r.cat || "Café y bebidas") + "</p></div></div>" +
      '<p class="at-slogan">' + esc(at.config.mensaje || (at.ginger ? "Refresca tu semana con nuestros Iced Ginger" : "Sabor que cambia tu rutina")) + "</p>" +
      '<div class="at-actions"><button type="button" class="at-cta" data-ir-rest="' + esc(r.id) + '"' + (at.item ? ' data-ir-item="' + esc(at.item.id) + '"' : "") + ">" +
        (abiertoAhora(r) ? "Pedir ahora" : "Consultar carta") + "</button></div></div>";
  }

  /* Rotación: cambia sola cada 6 segundos hasta que el cliente la toca. */
  var _especialTurno = null, _especialTocado = false;
  function especialActual(pista) {
    var paso = pista.children[1].offsetLeft - pista.children[0].offsetLeft;
    return paso ? Math.min(pista.children.length - 1, Math.round(pista.scrollLeft / paso)) : 0;
  }
  function irAEspecial(pista, i) {
    var destino = pista.children[i % pista.children.length];
    var quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    pista.scrollTo({left: destino.offsetLeft - pista.children[0].offsetLeft, behavior: quieto ? "auto" : "smooth"});
  }
  function girarEspeciales(zona) {
    var pista = zona.querySelector(".especiales__pista");
    if (!zona._eventos) {
      zona._eventos = true;
      ["pointerdown", "wheel", "focusin"].forEach(function (tipo) {
        zona.addEventListener(tipo, function () { _especialTocado = true; }, {passive: true});
      });
      zona.addEventListener("click", function (e) {
        var punto = e.target.closest("[data-especial]");
        if (punto) irAEspecial(zona.querySelector(".especiales__pista"), Number(punto.dataset.especial));
      });
      // "scroll" no burbujea: se escucha en captura.
      zona.addEventListener("scroll", function (e) {
        if (!e.target.matches?.(".especiales__pista") || e.target.children.length < 2) return;
        var actual = especialActual(e.target);
        zona.querySelectorAll("[data-especial]").forEach(function (b, i) {
          if (i === actual) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
        });
      }, {capture: true, passive: true});
    }
    if (_especialTurno || !pista || pista.children.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    _especialTurno = setInterval(function () {
      if (_especialTocado) { clearInterval(_especialTurno); return; }
      var p = zona.querySelector(".especiales__pista");
      if (document.hidden || zona.hidden || vistaActual || !p || p.children.length < 2 || p.matches(":hover")) return;
      var caja = p.getBoundingClientRect();
      if (!caja.height || caja.bottom < 0 || caja.top > innerHeight) return;
      // En computador caben dos: al llegar al final vuelve al primero.
      irAEspecial(p, p.scrollLeft + p.clientWidth >= p.scrollWidth - 4 ? 0 : especialActual(p) + 1);
    }, 6000);
  }

