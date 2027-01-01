  /* ---------------------- Categorías y búsqueda ---------------------- */
  // Las categorías que escribe cada negocio son muy variadas ("Comida rápida y
  // pescados", "Café y Repostería"...). Las agrupamos en pocas y claras.
  // cat = se busca en la categoría; sec = en los nombres de las secciones de la carta.
  var GRUPOS = [
    { k: "rapida", t: "Comida rápida", cat: /rapida|hamburgues|burger/, sec: /hamburgues|perro|salchipap|burger|alitas|paninis?|sandwich/ },
    { k: "pizza", t: "Pizza", cat: /pizza/, sec: /pizza/ },
    { k: "parrilla", t: "Parrilla", cat: /parrill|asad/, sec: /parrill|picada|al barril/ },
    { k: "mar", t: "Pescados y mar", cat: /pescad|marisc/, sec: /pescad|marisc|camaron|de mar/ },
    { k: "china", t: "China", cat: /china|chino/, sec: /arroz chino/ },
    { k: "mexicana", t: "Mexicana", cat: /mexican/, sec: /taco|birria|quesadill|enchilad|burrito/ },
    { k: "helados", t: "Helados y postres", cat: /helad|postre|reposter/, sec: /helad|oblea|copas?$/ },
    { k: "cafe", t: "Café", cat: /caf[e]|panader/, sec: /^cafes?$|capuchin|capuccin/ },
  ];
  var ESPECIALES = {
    todos: "Todos",
    abiertos: "Abiertos ahora",
    promos: "Promos",
    desayuno: "Desayunos",
    almuerzo: "Almuerzos",
  };

  function norm(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  // Grupos a los que pertenece un restaurante (se calcula una vez).
  function gruposDe(r) {
    if (r._grupos) return r._grupos;
    var cat = norm(r.cat), secs = (r.carta || []).map(function (s) { return norm(s.sec); });
    r._grupos = GRUPOS.filter(function (g) {
      return g.cat.test(cat) || secs.some(function (x) { return g.sec.test(x); });
    }).map(function (g) { return g.k; });
    return r._grupos;
  }

  function cumpleFiltro(r, f) {
    if (!f || f === "todos") return true;
    if (f === "abiertos") return abiertoSeguro(r);
    if (f === "promos") return promoVigente(r);
    if (f === "desayuno") return menuVigente(r, "desayuno");
    if (f === "almuerzo") return almuerzoVigente(r);
    return gruposDe(r).indexOf(f) !== -1;
  }

  function etiquetaFiltro(f) {
    if (ESPECIALES[f]) return ESPECIALES[f];
    var g = GRUPOS.filter(function (x) { return x.k === f; })[0];
    return g ? g.t : "Todos";
  }

  function categorias() {
    var cats = ["todos"];
    var abiertos = DATA.filter(abiertoSeguro).length;
    if (abiertos && abiertos < DATA.length) cats.push("abiertos");
    if (DATA.some(promoVigente)) cats.push("promos");
    if (DATA.some(function (r) { return menuVigente(r, "desayuno"); })) cats.push("desayuno");
    if (DATA.some(almuerzoVigente)) cats.push("almuerzo");
    GRUPOS.forEach(function (g) {
      if (DATA.some(function (r) { return gruposDe(r).indexOf(g.k) !== -1; })) cats.push(g.k);
    });
    return cats;
  }

  // Ícono y nombre corto de cada categoría para las pestañas de la vitrina.
  function iconoCategoria(k) {
    var t = norm(k === "todos" ? "todos" : etiquetaFiltro(k));
    var iconos = [["todos", "sg-categorias"], ["rapid", "sg-cat-rapida"], ["hambur", "sg-cat-rapida"], ["parrill", "sg-cat-parrilla"],
      ["asad", "sg-cat-parrilla"], ["mexic", "sg-cat-mexicana"], ["postre", "sg-cat-postres"], ["helad", "sg-cat-postres"],
      ["cafe", "sg-cat-cafe"], ["panader", "sg-cat-cafe"], ["pizza", "sg-cat-pizza"], ["pesc", "sg-cat-mar"], ["mar", "sg-cat-mar"],
      ["chin", "sg-cat-china"], ["granizad", "sg-cat-bebida"], ["bebid", "sg-cat-bebida"]];
    for (var i = 0; i < iconos.length; i++) if (t.indexOf(iconos[i][0]) !== -1) return iconos[i][1];
    return "sg-cat-plato";
  }
  function nombreCortoCategoria(t) {
    return String(t).replace(/^comida\s+/i, "").replace(/^helados y\s+/i, "").replace(/^pescados y\s+/i, "Pescados y ").replace(/^./, function (c) { return c.toUpperCase(); });
  }
  function renderChips() {
    var cats = categorias();
    if (cats.indexOf(filtroCategoria) === -1) filtroCategoria = "todos";
    elChips.innerHTML = cats.map(function (k) {
      var n = k === "todos" ? 0 : DATA.filter(function (r) { return cumpleFiltro(r, k); }).length;
      var nombre = etiquetaFiltro(k);
      return '<button type="button" class="chip" data-chip="' + esc(k) + '" aria-pressed="' + (k === filtroCategoria) + '" aria-label="' + esc(nombre) + '">' +
        '<svg class="sg-icon chip__ico" aria-hidden="true"><use href="#' + iconoCategoria(k) + '"/></svg>' +
        '<span class="chip__txt">' + esc(nombreCortoCategoria(nombre)) + "</span>" + (n ? ' <span class="chip__n">' + n + "</span>" : "") + "</button>";
    }).join("");
  }

  /* --------------------- Lista de restaurantes -------------------- */

  function matchBusqueda(r, q) {
    if (!q) return true;
    if (norm(r.nombre).indexOf(q) !== -1 || norm(r.cat).indexOf(q) !== -1) return true;
    for (var s = 0; s < r.carta.length; s++) {
      if (norm(r.carta[s].sec).indexOf(q) !== -1) return true;
      var items = r.carta[s].items;
      for (var i = 0; i < items.length; i++) {
        if (norm(items[i].n).indexOf(q) !== -1) return true;
      }
    }
    return false;
  }

  function restaurantesFiltrados() {
    var q = norm(termino.trim());
    return DATA.filter(function (r) { return cumpleFiltro(r, filtroCategoria) && matchBusqueda(r, q); });
  }

  // Platos de TODOS los restaurantes que coinciden con lo que se escribe.
  function platosQueCoinciden(q, max) {
    var out = [];
    DATA.forEach(function (r) {
      if (!cumpleFiltro(r, filtroCategoria)) return;
      (r.carta || []).forEach(function (s) {
        (s.items || []).forEach(function (it) {
          var n = norm(it.n), d = norm(it.d), sec = norm(s.sec);
          var peso = n.indexOf(q) === 0 ? 0 : n.indexOf(q) !== -1 ? 1 : sec.indexOf(q) !== -1 ? 2 : d.indexOf(q) !== -1 ? 3 : -1;
          if (peso < 0) return;
          // Llamarse "Hamburguesa…" o estar en la sección Hamburguesas vale igual para alternar locales.
          var fila = (peso < 3 ? 0 : 3) + (abiertoAhora(r) ? 0 : 10) + (it.agotado ? 20 : 0);
          out.push({ r: r, it: it, peso: peso, fila: fila, seccion: peso === 2 ? s.sec.replace(/\s*\(.*?\)/g, "") : "" });
        });
      });
    });
    out.sort(function (a, b) { return a.fila - b.fila || a.peso - b.peso || Number(!!b.it.foto) - Number(!!a.it.foto) || (a.it.p || 0) - (b.it.p || 0); });
    // Alterna los locales: que uno solo no llene toda la pantalla.
    var turnos = {};
    out.forEach(function (x) { var k = x.fila + "|" + x.r.id; x.turno = turnos[k] = (turnos[k] || 0) + 1; });
    out.sort(function (a, b) { return a.fila - b.fila || a.turno - b.turno; });
    return { lista: out.slice(0, max), total: out.length };
  }

  function resaltar(texto, q) {
    var t = String(texto || ""), i = norm(t).indexOf(q);
    if (!q || i < 0) return esc(t);
    return esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.length)) + "</mark>" + esc(t.slice(i + q.length));
  }

  function renderResultadosPlatos() {
    var sec = document.getElementById("resultados");
    var cont = document.getElementById("resultadosPlatos");
    if (!sec || !cont) return;
    var q = norm(termino.trim());
    if (q.length < 2) { sec.hidden = true; cont.innerHTML = ""; return; }
    var res = platosQueCoinciden(q, 24);
    sec.hidden = !res.total;
    document.getElementById("resultadosTitulo").textContent =
      res.total + (res.total === 1 ? " plato" : " platos") + " con “" + termino.trim() + "”";
    cont.innerHTML = res.lista.map(function (x) {
      var img = x.it.foto
        ? '<img class="res__img" src="' + esc(fotoMiniatura(x.it.foto)) + '" alt="" loading="lazy" decoding="async" />'
        : imagenProductoSinFoto(x.r, "res__img");
      var precio = x.it.p > 0 ? (tieneOpciones(x.it) ? "desde " : "") + money(x.it.p) : precioTxt(0);
      return '<button type="button" class="res' + (x.it.agotado || !abiertoAhora(x.r) ? " res--off" : "") + '" data-ir-rest="' + esc(x.r.id) + '" data-ir-item="' + esc(x.it.id) + '">' +
          img +
          '<span class="res__info"><span class="res__plato">' + resaltar(nombrePlato(x.r.id, x.it), q) + "</span>" +
            '<span class="res__rest">' + esc(x.r.nombre + (x.seccion ? " · " + x.seccion : "")) + (x.it.agotado ? " · Agotado" : !abiertoAhora(x.r) ? " · Cerrado" : "") + "</span></span>" +
          '<span class="res__precio">' + esc(precio) + "</span>" +
        "</button>";
    }).join("") +
      (res.total > res.lista.length ? '<p class="muted res__mas">Y ' + (res.total - res.lista.length) + " más. Escribe algo más específico para encontrarlo.</p>" : "");
  }

  // Sin resultados: se dice qué se buscó y se ofrecen categorías que sí tienen platos.
  function pintarSinResultados() {
    var q = termino.trim();
    $("#sinResultadosTexto").textContent = q ? "No encontramos “" + q + "” en los locales de hoy." : "No hay locales en esta categoría.";
    $("#sinResultadosIdeas").innerHTML = categorias().filter(function (k) { return k !== "todos" && k !== filtroCategoria; }).slice(0, 4)
      .map(function (k) { return '<button type="button" class="chip" data-idea="' + esc(k) + '">' + esc(etiquetaFiltro(k)) + "</button>"; }).join("");
  }

  // ¿El cliente está buscando o filtrando? Entonces mostramos solo resultados.
  function enModoFiltro() { return !!termino.trim() || filtroCategoria !== "todos"; }

