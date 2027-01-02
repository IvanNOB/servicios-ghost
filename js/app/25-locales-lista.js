  /* --------------------- Locales (botón de la barra) --------------------- */
  // Como la vitrina de Ivan: buscador de locales y platos, pestañas Todos /
  // Más rápidos / Favoritos y una fila por local con logo redondo, tiempo,
  // estado y corazón. Tocar la fila abre la carta.
  var localesFiltro = "todos", localesBusqueda = "";
  function minutosLocal(r) { return parseInt(r.tiempo, 10) || 999; }
  function filaDirectorio(r) {
    return '<div class="sg-local"><button type="button" class="sg-local__ir" data-explorar-carta="' + esc(r.id) + '" aria-label="Ver la carta de ' + esc(r.nombre) + '">' +
      '<span class="sg-conversa__logo">' + visualLocal(r) + '</span><span class="sg-conversa__texto"><strong>' + esc(r.nombre) + "</strong>" +
      (r.cat ? "<small>" + esc(r.cat) + "</small>" : "") + '<span class="sg-local__meta">' +
      (r.tiempo ? '<span><svg class="sg-icon" aria-hidden="true"><use href="#sg-reloj"/></svg>' + esc(r.tiempo) + "</span>" : "") +
      estadoHTML(r, false) + "</span></span></button>" + botonFavorito(r) + "</div>";
  }
  function listaLocalesHTML() {
    var palabras = norm(localesBusqueda.trim()).split(/\s+/).filter(Boolean);
    var lista = DATA.filter(function (r) {
      if (localesFiltro === "favoritos" && !favoritosLocales.includes(r.id)) return false;
      if (!palabras.length) return true;
      var texto = norm([r.nombre, r.cat || ""].concat(productosDisponibles(r).map(function (it) { return it.n; })).join(" "));
      return palabras.every(function (w) { return texto.includes(w); });
    });
    if (localesFiltro === "rapidos") lista = lista.slice().sort(function (a, b) { return minutosLocal(a) - minutosLocal(b); });
    if (lista.length) return lista.map(filaDirectorio).join("");
    return '<div class="sg-vacio sg-vacio--chat"><strong>' + (localesFiltro === "favoritos" && !palabras.length ? "Aún no tienes favoritos" : "Sin coincidencias") + "</strong>" +
      (localesFiltro === "favoritos" && !palabras.length ? "<p>Toca el corazón de un local para guardarlo aquí.</p>" : "") +
      '<button type="button" class="sg-secundario" data-locales-filtro="todos">Ver todos los locales</button></div>';
  }
  function localesHTML() {
    return '<label class="sg-chat-buscar"><svg class="sg-icon" aria-hidden="true"><use href="#sg-buscar"/></svg>' +
      '<input type="search" id="localesBuscar" placeholder="Busca un local o un plato" aria-label="Buscar locales" value="' + esc(localesBusqueda) + '"></label>' +
      '<div class="sg-chat-filtros" role="group" aria-label="Ordenar locales">' +
      [["todos", "Todos"], ["rapidos", "Más rápidos"], ["favoritos", "Favoritos"]].map(function (f) {
        return '<button type="button" data-locales-filtro="' + f[0] + '" aria-pressed="' + (f[0] === localesFiltro) + '">' + f[1] + "</button>";
      }).join("") + '</div><div id="localesLista">' + listaLocalesHTML() + "</div>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-locales-filtro]");
    if (!b) return;
    e.preventDefault();
    localesFiltro = b.dataset.localesFiltro;
    if (localesFiltro === "todos") localesBusqueda = "";
    pintarExplorador();
  });
  document.addEventListener("input", function (e) {
    if (e.target.id !== "localesBuscar") return;
    localesBusqueda = e.target.value;
    var l = document.getElementById("localesLista");
    $("#explorarContenido").dataset.marca = "";   // lo escrito ya no es lo pintado: la próxima pintada va completa
    if (l) l.innerHTML = listaLocalesHTML();
  });
