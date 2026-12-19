  function opcionesEnTarjetas(restId) {
    var locales = AJUSTES.vitrina?.opcionesEnTarjetas;
    return Array.isArray(locales) && locales.includes(restId);
  }

  // En estos negocios los platos con foto van primero dentro de cada sección,
  // sin cambiar el orden entre ellos ni el de la carta guardada.
  var FOTOS_PRIMERO = { donatello: true };
  function ordenarConFotoPrimero(r, items) {
    if (!FOTOS_PRIMERO[r.id]) return items;
    return items.filter(function (it) { return it.foto; })
      .concat(items.filter(function (it) { return !it.foto; }));
  }

  function dishHTML(r, it, seccion, carga) {
    var arrozChino = /comida chin[ao]|restaurante chin[ao]/.test(norm(r.cat + " " + r.nombre)) ||
      /arroz chino/.test(norm(it.n + " " + seccion));
    var estiloCompacto = arrozChino || r.id === "zz-chicken-wings";
    var imagenClase = (estiloCompacto ? " dish--compacto" : "") + (it.foto ? " dish--foto" : " dish--foto dish--ilustrado");
    var agotadoClase = it.agotado ? " dish--agotado" : "";
    var etiqueta = it.agotado ? ' <span class="agotado-tag">Agotado</span>' : "";
    var sePuedePedir = !it.agotado && abiertoAhora(r);
    return (
      '<div class="dish' + agotadoClase + imagenClase + '" data-dish data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '">' +
        fotoHTML(it, r, seccion, carga) +
        '<div class="dish__info">' +
          msgHTML(it) +
          '<div class="dish__name">' + esc(it.n) + etiqueta + "</div>" +
          (it.d ? '<div class="dish__desc">' + esc(it.d) + "</div>" : "") +
        "</div>" +
        '<div class="dish__pie">' +
          '<div class="dish__price' + (it.p > 0 ? "" : " dish__price--confirmar") + '">' + esc((it.p > 0 && tieneOpciones(it) ? "desde " : "") + precioTxt(it.p)) + "</div>" +
          (sePuedePedir ? '<div class="dish__action"><button type="button" class="add-btn" data-producto-detalle data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '" aria-haspopup="dialog">Agregar +</button></div>' : '<div class="dish__action"><span class="muted">' + (it.agotado ? "Agotado" : "Cerrado") + '</span></div>') +
        "</div>" +
      "</div>"
    );
  }

  // Mensaje del negocio en el producto (solo si decidió mostrarlo).
  function msgHTML(it) {
    var m = it && it.msg;
    if (!m || m.mostrar === false || !String(m.texto || "").trim()) return "";
    return '<span class="dish__msg">' + esc(String(m.texto).trim()) + "</span>";
  }

  var ICONOS_PRODUCTO = [
    [/granizado|frappe|smoothie|malteada|batido|limonada|refresco|soda|gaseosa|jugo|iced|bebidas? frias/, "🥤", "frio"],
    [/croas[ae]n|croissant|medialuna/, "🥐", "horno"],
    [/cafe|latte|capuc+h?ino|espresso|dalgona|chocolisto|bebidas? calientes/, "☕", "horno"],
    [/pizza/, "🍕", "horno"],
    [/hamburgues|burger/, "🍔", "horno"],
    [/sandwich|panini|tostada/, "🥪", "horno"],
    [/taco|burrito|quesadilla|enchilada|mexican/, "🌮", "horno"],
    [/helado|sundae/, "🍨", "dulce"],
    [/postre|brownie|torta|crepe|dulces|cuchareable/, "🍰", "dulce"],
    [/ensalada/, "🥗", "fresco"],
    [/sopa|caldo/, "🥣", "horno"],
    [/pollo|alitas/, "🍗", "horno"],
    [/asado|parrill|carne/, "🥩", "horno"],
    [/arroz/, "🍚", "horno"],
  ];

  function imagenProductoSinFoto(it, r, clase, seccion) {
    var tipo = ICONOS_PRODUCTO.find(function (icono) { return icono[0].test(norm(it.n)); });
    if (!tipo) {
      var grupo = seccion || (r.carta.find(function (s) { return s.items.indexOf(it) !== -1; }) || {}).sec;
      tipo = ICONOS_PRODUCTO.find(function (icono) { return icono[0].test(norm(grupo)); });
    }
    var figura = tipo ? tipo[1] : "🍽️";
    var tono = tipo ? tipo[2] : "horno";
    // En la carta no se repite el logo en cada plato: parecía la misma foto 70 veces.
    var logo = r.logo && !/dish__foto/.test(clase)
      ? '<img class="producto-ilustrado__logo" src="' + esc(r.logo) +
        '" alt="" loading="lazy" decoding="async" onerror="this.hidden=true" />'
      : "";
    return '<span class="' + clase + ' producto-ilustrado producto-ilustrado--' + tono +
      '" aria-hidden="true"><span>' + figura + "</span>" + logo + "</span>";
  }

  var miniaturasObleas = new Set("bf-lim-cerezada bf-lim-hierbabuena bf-lim-maracuya bf-michelada bs-helado he-affogato he-crujiente he-ensalada he-fantasia he-festival he-fresas-crema he-frutal he-frutos-amarillos he-frutos-rojos he-malteada he-maracumango he-michelada-mango he-queso he-sunday mi-oceano mi-osito mi-payasito ob-nachos sa-deditos sa-panzerotti sa-sandwich-ranchero so-queso sp-especial wa-especial".split(" "));
  function fotoMiniatura(url) {
    var archivo = /^assets\/obleas-y-mas\/([\w-]+)\.webp$/.exec(url);
    return archivo && miniaturasObleas.has(archivo[1]) ? "assets/obleas-y-mas/mini/" + archivo[1] + ".webp" : url;
  }

  elVistaCarta.addEventListener("toggle", function (e) {
    var grupo = e.target;
    if (!grupo.open || !grupo.matches(".carta-grupo")) return;
    grupo.querySelectorAll("img[data-src]").forEach(function (img) {
      img.src = img.dataset.src;
      img.removeAttribute("data-src");
    });
  }, true);

  // Foto del plato (si la subieron en el panel). Carga diferida: no gasta datos
  // hasta que el cliente baja hasta ese plato.
  function fotoHTML(it, r, seccion, carga) {
    if (!it.foto) return imagenProductoSinFoto(it, r, "dish__foto", seccion);
    var atributo = carga === "plegado" ? "data-src" : "src";
    return '<img class="dish__foto" ' + atributo + '="' + esc(fotoMiniatura(it.foto)) + '" alt="' + esc(it.n) +
      '" loading="' + (carga === "eager" ? "eager" : "lazy") + '" decoding="async" width="96" height="96" data-foto-ver="' + esc(it.foto) + '" title="Ver foto" />';

  }

