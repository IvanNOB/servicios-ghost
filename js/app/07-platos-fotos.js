  function opcionesEnTarjetas(restId) {
    var locales = AJUSTES.vitrina?.opcionesEnTarjetas;
    return Array.isArray(locales) && locales.includes(restId);
  }

  // Los platos con foto van primero dentro de cada sección, sin cambiar
  // el orden entre ellos ni el de la carta guardada.
  function ordenarConFotoPrimero(items) {
    return items.filter(function (it) { return it.foto; })
      .concat(items.filter(function (it) { return !it.foto; }));
  }

  function dishHTML(r, it, carga) {
    var imagenClase = it.foto ? " dish--foto" : " dish--sin-foto";
    var agotadoClase = it.agotado ? " dish--agotado" : "";
    var etiqueta = it.agotado ? ' <span class="agotado-tag">Agotado</span>' : "";
    var sePuedePedir = !it.agotado && abiertoAhora(r);
    // Interfaz nueva: con foto (menos Atemporal), nombre y precio van juntos encima de la foto.
    var sobre = it.foto && r.id !== "atemporal";
    return (
      '<div class="dish' + agotadoClase + imagenClase + '" data-dish data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '">' +
        fotoHTML(it, carga) + (sobre ? '<div class="dish__sobre">' : "") +
        '<div class="dish__info">' +
          msgHTML(it) +
          '<div class="dish__name">' + esc(it.n) + etiqueta + "</div>" +
          (it.d && norm(it.d).replace(/\.$/, "").trim() !== norm(it.n).trim() ? '<div class="dish__desc">' + esc(it.d) + "</div>" : "") +
        "</div>" +
        '<div class="dish__pie">' +
          '<div class="dish__price' + (it.p > 0 ? "" : " dish__price--confirmar") + '">' + esc((it.p > 0 && tieneOpciones(it) ? "desde " : "") + precioTxt(it.p)) + "</div>" +
          (sePuedePedir ? '<div class="dish__action"><button type="button" class="add-btn" data-producto-detalle data-rest="' + esc(r.id) + '" data-item="' + esc(it.id) + '" aria-haspopup="dialog">Agregar</button></div>' : '<div class="dish__action"><span class="muted">' + (it.agotado ? "Agotado" : "Cerrado") + '</span></div>') +
        "</div>" + (sobre ? "</div>" : "") +
      "</div>"
    );
  }

  // Encuadre propio de una foto (js/negocios.js), para que el plato salga centrado.
  function encuadreHTML(url) {
    var marco = ENCUADRES[String(url).split("/").pop()];
    return marco ? ' style="object-view-box:inset(' + marco + ')"' : "";
  }

  // La misma tarjeta para cualquier plato fuera de su carta (portada): foto
  // cuadrada arriba y, debajo, nombre, negocio y precio. "p" puede traer un destino propio.
  function tarjetaPlato(r, p) {
    var estado = estadoApertura(r);
    var foto = p.foto
      ? '<img class="tarjeta-plato__foto" src="' + esc(fotoMiniatura(p.foto)) + '"' + encuadreHTML(p.foto) + ' alt="" loading="lazy" decoding="async" />'
      : p.menu ? "" : imagenProductoSinFoto(r, "tarjeta-plato__foto");
    var llena = !p.menu;
    return '<button type="button" class="tarjeta-plato' + (llena ? " tarjeta-plato--llena" : "") + '" data-rest-foto="' + esc(r.id) + '" ' +
        (p.destino || 'data-ir-rest="' + esc(r.id) + '" data-ir-item="' + esc(p.id) + '"') + ">" + foto +
      (llena ? '<span class="tarjeta-plato__sobre">' : "") + '<span class="tarjeta-plato__info"><strong>' + esc(p.menu ? p.n : nombrePlato(r.id, p)) + "</strong>" +
        '<span class="tarjeta-plato__local">' + esc(r.nombre) + "</span>" +
        (p.detalle ? '<span class="tarjeta-plato__detalle">' + esc(p.detalle) + "</span>" : "") + "</span>" +
      '<span class="tarjeta-plato__pie"><b>' + esc(p.precio || (p.p > 0 && tieneOpciones(p) ? "desde " : "") + precioTxt(p.p)) + "</b>" +
        (estado.abierto ? "" : '<span class="tarjeta-plato__local">' + esc(estado.detalle || estado.texto) + "</span>") +
      "</span>" + (llena ? "</span>" : "") + "</button>";
  }
  // De a dos por fila: si sobra una tarjeta, no se muestra para no dejar un hueco.
  function enPares(lista) {
    return lista.length > 1 && lista.length % 2 ? lista.slice(0, -1) : lista;
  }

  // Portada de la carta: la primera foto de plato del local, la misma que ya sale en su carta.
  // Atemporal y D'Barrio no la llevan: sus fotos van sobre blanco o tienen su afiche.
  function fotoPortadaCarta(r) {
    if (r.id === "atemporal" || r.id === "granizados-dbarrio") return "";
    var it = productosDisponibles(r).find(function (x) { return x.foto && !x.agotado; });
    return it ? it.foto : "";
  }

  // Mensaje del negocio en el producto (solo si decidió mostrarlo).
  function msgHTML(it) {
    var m = it && it.msg;
    if (!m || m.mostrar === false || !String(m.texto || "").trim()) return "";
    return '<span class="dish__msg">' + esc(String(m.texto).trim()) + "</span>";
  }

  // Sin foto del plato: el logo del restaurante o sus iniciales. Nunca un dibujo de relleno.
  function imagenProductoSinFoto(r, clase) {
    var logo = r.logo
      ? '<img class="producto-ilustrado__logo" src="' + esc(r.logo) +
        '" alt="" loading="lazy" decoding="async" onerror="this.hidden=true" />'
      : "";
    return '<span class="' + clase + ' producto-ilustrado" aria-hidden="true"><span>' +
      esc(iniciales(r.nombre)) + "</span>" + logo + "</span>";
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
  // hasta que el cliente baja hasta ese plato. Sin foto, el plato va solo con texto.
  function fotoHTML(it, carga) {
    if (!it.foto) return "";
    var atributo = carga === "plegado" ? "data-src" : "src";
    return '<img class="dish__foto" ' + atributo + '="' + esc(fotoMiniatura(it.foto)) + '"' + encuadreHTML(it.foto) + ' alt="' + esc(it.n) +
      '" loading="' + (carga === "eager" ? "eager" : "lazy") + '" decoding="async" width="128" height="128" data-foto-ver="' + esc(it.foto) + '" title="Ver foto" />';

  }

