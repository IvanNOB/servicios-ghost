  /* --------------------- Ver una foto en grande --------------------- */
  function verFoto(src, titulo) {
    if (!src) return;
    var v = document.getElementById("fotoVisor");
    if (!v) {
      v = document.createElement("div");
      v.id = "fotoVisor";
      v.className = "visor";
      v.setAttribute("role", "dialog");
      v.setAttribute("aria-modal", "true");
      document.body.appendChild(v);
    }
    v.innerHTML = '<div class="visor__fondo" data-visor-close></div>' +
      '<figure class="visor__fig"><img src="' + esc(src) + '" alt="' + esc(titulo) + '" />' +
      (titulo ? "<figcaption>" + esc(titulo) + "</figcaption>" : "") + "</figure>" +
      '<button type="button" class="visor__x icon-btn" data-visor-close aria-label="Cerrar foto">✕</button>';
    v.hidden = false;
  }
  function cerrarFoto() {
    var v = document.getElementById("fotoVisor");
    if (v) { v.hidden = true; v.innerHTML = ""; }
  }

  /* -------------------------- Promociones ------------------------- */
  // Las del panel (Ajustes → Promociones) mandan; si no hay, las de data.js.
  function listaPromos() {
    if (Array.isArray(AJUSTES.promos)) return AJUSTES.promos.filter(function (p) { return p && p.activo !== false && (p.titulo || p.texto); });
    return (typeof PROMOCIONES !== "undefined" && Array.isArray(PROMOCIONES)) ? PROMOCIONES : [];
  }
  function renderPromos() {
    var cont = document.getElementById("promos");
    if (!cont) return;
    var sec = document.getElementById("promosInicio") || cont;
    // La campana solo aparece si hay algo que contar.
    document.querySelectorAll(".sg-alertas").forEach(function (b) { b.hidden = !listaPromos().length; });
    var lista = enModoFiltro() ? [] : listaPromos();
    var html = "";
    for (var i = 0; i < lista.length; i++) {
      var p = lista[i];
      var destino = p.rest && findRest(p.rest);
      if (p.rest && !destino && _vitrinaOcultos[p.rest]) continue;  // promo de un negocio escondido por la vitrina
      // Tarjeta como la vitrina: local arriba, título grande, texto y la foto del local a la derecha.
      var foto = destino && fotoPortadaCarta(destino);
      var interior =
        (foto ? '<img class="promo__foto" src="' + esc(foto) + '"' + encuadreHTML(foto) + ' alt="" loading="lazy" decoding="async" />' : "") +
        '<div class="promo__text">' +
          (destino ? '<span class="promo__local">' + logoMini(destino) + esc(destino.nombre) + "</span>" : "") +
          '<div class="promo__title">' + esc(p.titulo || "") + "</div>" +
          '<div class="promo__sub">' + esc(p.texto || "") + "</div>" +
          (destino ? '<div class="promo__cta">Ver en ' + esc(nombreCorto(destino)) + "</div>" : "") +
        "</div>";
      html += destino
        ? '<button type="button" class="promo promo--link' + (foto ? " promo--foto" : "") + '" data-ir-rest="' + esc(destino.id) + '">' + interior + "</button>"
        : '<div class="promo">' + interior + "</div>";
    }
    cont.innerHTML = html;
    cont.hidden = sec.hidden = !html;
  }

  /* ------------------------- Lo más pedido ------------------------ */
  // El panel calcula los platos más vendidos y los publica en Ajustes.
  var MAX_POPULARES_POR_LOCAL = 2; // ningún negocio ocupa toda la sección
  function renderPopulares() {
    var sec = document.getElementById("populares");
    var cont = document.getElementById("gridPopulares");
    if (!sec || !cont) return;
    if (enModoFiltro()) { sec.hidden = true; return; }
    var lista = (Array.isArray(AJUSTES.populares) ? AJUSTES.populares : [])
      .map(function (p) {
        var r = findRest(p.rest);
        var it = r ? findItem(r.id, p.item) : null;
        return r && it && !it.agotado ? { rest: r, item: it, veces: p.veces } : null;
      })
      .filter(Boolean);
    // Es una vitrina de comida: si alcanzan los que tienen foto, solo salen esos.
    var conFoto = lista.filter(function (x) { return x.item.foto; });
    if (conFoto.length >= 2) lista = conFoto;
    lista = enPares(limitarPorLocal(lista, MAX_POPULARES_POR_LOCAL, function (x) { return x.rest.id; }).slice(0, 4));
    sec.hidden = lista.length < 2;
    cont.innerHTML = sec.hidden ? "" : lista.map(function (x) { return tarjetaPlato(x.rest, x.item); }).join("");
  }

  /* ------------- Transición con el fantasma al entrar/salir de una carta -------------
     Rápida (~0,4 s): aparece el logo, se cambia la vista por detrás y se va. */
  // Abre la carta de un restaurante y, si se indica, resalta un plato.
  function irAPlato(restId, itemId) {
    if (!findRest(restId)) return;
    abrirCarta(restId);
    resaltarPlato(itemId);
  }
  function resaltarPlato(itemId) {
    if (!itemId) return;
    var nodo = elVistaCarta.querySelector('[data-dish][data-item="' + cssId(itemId) + '"]');
    if (!nodo) return;
    var grupo = nodo.closest(".carta-grupo");
    if (grupo) {
      if (grupo.hidden) {
        elVistaCarta.querySelector('[data-categoria-carta="todas"]')?.click();
        filtrarCarta("");
      }
      grupo.open = true;
    }
    setTimeout(function () {
      if (nodo.scrollIntoView) nodo.scrollIntoView({ behavior: "smooth", block: "center" });
      nodo.classList.add("dish--destacado");
      setTimeout(function () { nodo.classList.remove("dish--destacado"); }, 2200);
    }, 340);
  }

