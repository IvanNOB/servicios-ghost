  /* ------------- Partes del menú del día: se tocan, no se escriben códigos ------------- */
  // menuEnEdicion = { precio, sinSopa, grupos:[{ nombre, tipo, obligatorio, opciones:[{ n, precio, agotado }] }] }
  // "agotado" es lo que hoy no hay: queda guardado para prenderlo otro día.
  var menuEnEdicion = null;
  var OPCION_SOPA = "Opción", CON_SOPA = "Completo (con sopa)", SIN_SOPA = "Sin sopa";

  function esSopa(g) { return /^sopas?$/i.test(String(g.nombre || "").trim()); }

  // El grupo "Completo / Sin sopa" se maneja con los dos precios, no como una parte más.
  function esGrupoSinSopa(g) {
    var ops = g.opciones || [];
    return ops.length === 2 && ops.every(function (o) { return o.precio > 0; }) &&
      ops.some(function (o) { return /^sin sopa$/i.test(o.n); });
  }

  function leerMenuGuardado(a, tipo) {
    var grupos = JSON.parse(JSON.stringify(Array.isArray(a.grupos) ? a.grupos : []));
    var m = { precio: a.precio || 0, sinSopa: 0, grupos: grupos };
    var doble = grupos.find(esGrupoSinSopa);
    if (doble && grupos.some(esSopa)) {
      doble.opciones.forEach(function (o) {
        if (/^sin sopa$/i.test(o.n)) m.sinSopa = o.precio; else m.precio = o.precio;
      });
      m.grupos = grupos.filter(function (g) { return g !== doble; });
      m.grupos.forEach(function (g) { if (g.mostrarSi && g.mostrarSi.grupo === doble.nombre) delete g.mostrarSi; });
    }
    if (!m.grupos.length) {
      m.grupos = MENUS_ADM[tipo].partes.map(function (n) { return { nombre: n, tipo: "unico", opciones: [] }; });
    }
    return m;
  }

  // Deja los grupos como los entiende la tienda. Las partes vacías no se guardan.
  function gruposParaGuardar(grupos, precio, sinSopa) {
    var lista = JSON.parse(JSON.stringify(grupos)).filter(function (g) { return g.opciones.length; });
    var apagado = lista.find(function (g) { return g.obligatorio && g.opciones.every(function (o) { return o.agotado; }); });
    if (apagado) return { error: "Marca qué hay hoy en " + apagado.nombre };
    if (sinSopa) {
      var sopa = lista.find(esSopa);
      if (!sopa || sopa.opciones.every(function (o) { return o.agotado; })) return { error: "Marca cuál sopa hay hoy, o quita “sin sopa”" };
      if (!precio) return { error: "Ponle precio al completo" };
      sopa.mostrarSi = { grupo: OPCION_SOPA, valor: CON_SOPA };
      lista.unshift({ nombre: OPCION_SOPA, tipo: "unico", opciones: [{ n: CON_SOPA, precio: precio, agotado: false }, { n: SIN_SOPA, precio: sinSopa, agotado: false }] });
    }
    return { grupos: lista };
  }

  function pintarGruposMenu() {
    $("#pubGrupos").innerHTML = menuEnEdicion.grupos.map(function (g, i) {
      return '<section class="menu-parte" aria-label="' + esc(g.nombre) + '">' +
        '<div class="menu-parte__head"><strong>' + esc(g.nombre) + "</strong>" +
          '<button type="button" class="btn-link" data-menu-grupo-quitar="' + i + '" aria-label="Quitar ' + esc(g.nombre) + '">Quitar</button></div>' +
        (g.opciones.length ? '<div class="menu-fichas">' + g.opciones.map(function (o, k) {
          return '<span class="menu-ficha' + (o.agotado ? "" : " menu-ficha--si") + '">' +
            '<button type="button" data-menu-opcion="' + i + "-" + k + '" aria-pressed="' + !o.agotado + '">' + esc(o.n) +
              (o.precio ? " <small>" + esc(money(o.precio)) + "</small>" : "") + "</button>" +
            '<button type="button" class="menu-ficha__x" data-menu-opcion-borrar="' + i + "-" + k + '" aria-label="Borrar ' + esc(o.n) + '">×</button></span>';
        }).join("") + "</div>" : "") +
        '<div class="menu-agregar"><input class="field__input" data-menu-nueva="' + i + '" aria-label="Agregar a ' + esc(g.nombre) + '" placeholder="Escribe y agrega" enterkeyhint="done" />' +
          '<button type="button" class="btn-copy" data-menu-opcion-agregar>Agregar</button></div>' +
        '<label class="menu-check"><input type="checkbox" data-menu-obligatorio="' + i + '"' + (g.obligatorio ? " checked" : "") + " /> El cliente tiene que escoger</label>" +
      "</section>";
    }).join("");
  }

  // Acepta varias separadas por coma, y un precio distinto al final: "Costilla 15000".
  function agregarOpcionesMenu(campo, sinPintar) {
    var i = Number(campo.getAttribute("data-menu-nueva")), g = menuEnEdicion.grupos[i];
    if (!campo.value.trim()) return;
    window.Importar.parsearAdiciones(campo.value).forEach(function (o) {
      var igual = g.opciones.find(function (x) { return x.n.toLowerCase() === o.n.toLowerCase(); });
      var dato = igual || { n: o.n };
      dato.agotado = false;
      if (o.precio) dato.precio = o.precio;
      if (!igual) g.opciones.push(dato);
    });
    campo.value = "";
    if (sinPintar) return;
    pintarGruposMenu();
    $('[data-menu-nueva="' + i + '"]').focus();
  }

  function agregarParteMenu() {
    var campo = $("#pubGrupoNuevo"), nombre = campo.value.trim();
    if (!nombre) return;
    if (menuEnEdicion.grupos.some(function (g) { return g.nombre.toLowerCase() === nombre.toLowerCase(); })) { toast("Ya tienes " + nombre, true); return; }
    menuEnEdicion.grupos.push({ nombre: nombre, tipo: "unico", opciones: [] });
    campo.value = "";
    pintarGruposMenu();
    $('[data-menu-nueva="' + (menuEnEdicion.grupos.length - 1) + '"]').focus();
  }

  elAlmBody.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || !menuEnEdicion) return;
    var d = b.dataset, par = (d.menuOpcion || d.menuOpcionBorrar || "").split("-").map(Number);
    if (d.menuOpcion) {
      var o = menuEnEdicion.grupos[par[0]].opciones[par[1]];
      o.agotado = !o.agotado;
      pintarGruposMenu();
      $('[data-menu-opcion="' + d.menuOpcion + '"]').focus();
    } else if (d.menuOpcionBorrar) {
      menuEnEdicion.grupos[par[0]].opciones.splice(par[1], 1);
      pintarGruposMenu();
    } else if (d.menuGrupoQuitar) {
      var g = menuEnEdicion.grupos[Number(d.menuGrupoQuitar)];
      if (g.opciones.length && !confirm("¿Quitar " + g.nombre + " con todo lo que tiene?")) return;
      menuEnEdicion.grupos.splice(Number(d.menuGrupoQuitar), 1);
      pintarGruposMenu();
    } else if ("menuOpcionAgregar" in d) agregarOpcionesMenu(b.parentElement.querySelector("input"));
    else if ("menuGrupoAgregar" in d) agregarParteMenu();
  });
  elAlmBody.addEventListener("change", function (e) {
    var i = e.target.getAttribute("data-menu-obligatorio");
    if (i !== null) { if (e.target.checked) menuEnEdicion.grupos[i].obligatorio = true; else delete menuEnEdicion.grupos[i].obligatorio; }
    if (e.target.id === "pubSinSopa") $("#pubSinSopaCaja").hidden = !e.target.checked;
  });
  elAlmBody.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    if (e.target.hasAttribute("data-menu-nueva")) { e.preventDefault(); agregarOpcionesMenu(e.target); }
    if (e.target.id === "pubGrupoNuevo") { e.preventDefault(); agregarParteMenu(); }
  });

