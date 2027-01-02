/* =====================================================================
   Interfaz de Ivan (Servicios-Ghost-Vitrina.html) con los datos reales.
   ---------------------------------------------------------------------
   Las partes 02… son el código de su HTML tal cual; aquí solo se arman,
   desde la nube, las mismas listas que su HTML traía de muestra:
   stores, items, assets, popular y tariffs.
   ===================================================================== */
(function () {
  var G = window.GhostComun, N = window.GhostNegocios;
  var LOGO_GHOST = "assets/inicio/ghost.webp";
  var WHATSAPP_GHOST = typeof WHATSAPP === "string" && WHATSAPP ? WHATSAPP : "573214286626";
  var WHATSAPP_ATEMPORAL = "573232277727";

  // Elecciones del diseño de Ivan para cada local (nombre corto, foto de portada…).
  var NOMBRES_CORTOS = {"atemporal":"Atemporal Coffee","tricarne":"Tricarne","granizados-dbarrio":"Granizados D’Barrio","lucarnes":"Lucarnes","ricuras-de-nana":"Las Ricuras de Nana","croasan-bloom":"Croasan Bloom","doble-capricho":"Doble Capricho","zz-chicken-wings":"ZZ Chicken Wings","que-chingon":"Bien Chingón"};
  var ETIQUETAS = {"atemporal":"Atemporal","tricarne":"Tricarne","granizados-dbarrio":"D’Barrio","lucarnes":"Lucarnes","ricuras-de-nana":"Las Ricuras","croasan-bloom":"Croasan","doble-capricho":"Doble Capricho","zz-chicken-wings":"ZZ Wings","que-chingon":"Bien Chingón"};
  var PORTADAS = {"atemporal":"coleccion-acid-love-cdfv","granizados-dbarrio":"gd-mango-biche","lucarnes":"lu-papa-loca","croasan-bloom":"cb-jamon-queso","doble-capricho":"dc-bi-birriamen"};
  var CLASES = {"atemporal":"r0","tricarne":"r1"};
  var PORTADA_GRANDE = [
    {key:"dc-qb-familiar", label:"Combo<br>familiar", detail:"7 quesabirrias con consomé"},
    {key:"cb-jamon-queso", label:"Croasan de<br>jamón y queso", detail:"Con vegetales frescos"},
    {key:"lu-papa-loca", label:"Papa<br>loca", detail:"Carne, pollo y guacamole"},
    {key:"et-iced-manzana-ginger-dofv", label:"Manzana<br>Ginger", detail:"Manzana verde · 600 ml"},
  ];
  var DESAYUNOS = ["desayuno-h2xd","desayuno-cafe-2il6","morning-orange-oi9v","et-iced-naranja-ginger-panini-de-pollo-sencillo-bj66","panini-de-bbq-sencillo-coca-cola-x-650ml-vaso-rhwk","cb-jamon-queso","cb-sandwich-pollo"];
  var ALMUERZOS = ["lu-pechuga-gratinada","lu-tacos","lu-papa-loca","dc-bi-birriamen","dc-bu-burrito","tc-car-filete-pollo-haw","rn-ar-burguer","zz-al-4"];
  // Estados hechos con platos de la carta (texto del diseño de Ivan). Salen
  // después de los estados que el local publica en el panel.
  var ESTADOS_CARTA = [
    ["dc-bi-birriamen", "Birriamen", "Birria desmechada, cilantro, cebolla y un toque de limón."],
    ["dc-qb-familiar", "Combo familiar", "Siete quesabirrias, consomé de birria y salsa para compartir."],
    ["lu-ham-de-la-casa", "De la casa", "Carne y chorizo ahumados con maíz, tocineta y papas."],
    ["frappe-de-chocolate-1i8j", "Frappé de chocolate", "Café, crema chantilly y trocitos de brownie."],
    ["cb-jamon-queso", "Jamón y queso", "Nuestro croasan con jamón, queso y vegetales frescos."],
    ["gd-mango-biche", "Mango biche", "Granizado sin alcohol en tres tamaños."],
    ["tc-ham-sencilla", "Hamburguesa sencilla", "En pan o en plátano. ¿Cómo la prefieres?"],
    ["rn-ar-burguer", "Arepa burguer", "Con carne de hamburguesa, queso y huevo de codorniz."],
    ["zz-al-6", "Seis alitas", "Con papas a la francesa. Elige tu salsa en la carta."],
    ["qc-te-azteca", "Taco Azteca", "Carne desmechada, queso, tocineta doble y guacamole."],
  ];
  // Foto de cada local en la lista de Locales (diseño de Ivan); si no hay, su portada o su logo.
  var FOTOS_LOCALES = {"atemporal":"desayuno-h2xd","granizados-dbarrio":"gd-fresa-sandia"};
  var SUGERIDOS = {"atemporal":"panini-bbq-q9r5","tricarne":"tc-ham-sencilla","granizados-dbarrio":"gd-mango-biche","lucarnes":"lu-papa-loca","ricuras-de-nana":"rn-ar-burguer","croasan-bloom":"cb-jamon-queso","doble-capricho":"dc-qb-familiar","zz-chicken-wings":"zz-al-4","que-chingon":"qc-te-azteca"};

  function nombreCorto(r) { return NOMBRES_CORTOS[r.id] || String(r.nombre || "").replace(/^(Restaurante|Piqueteadero)\s+/i, ""); }
  function guiones(t) { return String(t || "").replace(/(\d)\s*-\s*(\d)/g, "$1–$2"); }
  function logoLiviano(url) {
    var nombre = (/\/fotos\/(?:.*\/)?([\w-]+)\.(?:jpe?g|png|webp)$/i.exec(url || "") || [])[1];
    return nombre && (window.LOGOS_LIVIANOS || []).indexOf(nombre) !== -1 ? "assets/logos/" + nombre + ".webp" : url;
  }
  function vitrinaActiva(a) {
    var v = a && a.vitrina;
    if (!v || !v.activo || !Array.isArray(v.ids) || !v.ids.length) return null;
    var ahora = Date.now();
    if (v.desde && ahora < Date.parse(v.desde)) return null;
    if ((!v.hasta && !v.gestionarCartas) || (v.hasta && !(ahora < Date.parse(v.hasta)))) return null;
    return v;
  }
  function diaColombia() {
    var d = new Intl.DateTimeFormat("en-US", {timeZone:"America/Bogota", weekday:"short"}).format(new Date());
    return ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(d);
  }

  // Locales que se ven hoy, en el orden de la vitrina (igual que la página actual).
  function localesVisibles(lista, ajustes) {
    var v = vitrinaActiva(ajustes), dia = diaColombia();
    var todos = lista.map(function (r) { return N.prepararCatalogo(r, dia, G.money); });
    var visibles = todos.filter(function (r) { return v ? v.ids.indexOf(r.id) !== -1 : r.visible !== false; });
    var orden = ajustes && ajustes.vitrina && ajustes.vitrina.orden;
    if (Array.isArray(orden) && orden.length) {
      var pos = new Map(orden.map(function (id, i) { return [id, i]; }));
      visibles.sort(function (a, b) { return (pos.has(a.id) ? pos.get(a.id) : orden.length) - (pos.has(b.id) ? pos.get(b.id) : orden.length); });
    }
    return visibles.filter(function (r) { return (r.carta || []).some(function (s) { return (s.items || []).length; }); });
  }

  // Empaques que el local cobra aparte (mismo criterio que la página actual y la base).
  function empaquesDe(r, it) {
    var c = r.promo && r.promo.empaques;
    if (r.id === "atemporal" || r.id === "granizados-dbarrio" || !c || !c.activo || (c.ids || []).indexOf(it.id) !== -1) return [];
    var propia = Object.prototype.hasOwnProperty.call(c.porProducto || {}, it.id);
    if (!propia && Array.isArray(c.productos) && c.productos.indexOf(it.id) === -1) return [];
    var permitidos = propia ? c.porProducto[it.id] : c.ids;
    return (r.carta || []).flatMap(function (s) { return s.items || []; }).filter(function (p) {
      return c.ids.indexOf(p.id) !== -1 && permitidos.indexOf(p.id) !== -1 && !p.agotado && Number(p.p) >= 0;
    }).map(function (p) { return {id: p.id, n: p.n, p: Number(p.p)}; });
  }

  function armar(lista, ajustes) {
    ajustes = ajustes || {};
    var locales = localesVisibles(lista, ajustes);
    var assets = {ghost: LOGO_GHOST}, stores = [], items = [], rests = [];
    locales.forEach(function (r, a) {
      var logo = logoLiviano(r.logo) || LOGO_GHOST;
      assets[logo] = logo;
      var secciones = (r.carta || []).filter(function (s) { return (s.items || []).length; });
      stores.push([r.nombre, guiones(r.tiempo || "Por confirmar"), r.cat || "", logo, secciones.map(function (s) { return s.sec; }), r.horario || null, r.desc || r.descripcion || ""]);
      rests.push(r);
      secciones.forEach(function (s, si) {
        s.items.forEach(function (it) {
          var foto = it.foto || "";
          if (foto) assets[foto] = foto;
          var opciones = (it.opciones || []).filter(function (g) { return g && (g.opciones || []).some(function (o) { return o.n && !o.agotado; }); }).map(function (g) {
            return {name: g.nombre, list: g.opciones.filter(function (o) { return o.n && !o.agotado; }).map(function (o) { return [o.n, Number(o.precio) || 0]; })};
          });
          var adiciones = r.id === "granizados-dbarrio" ? [] : (s.adiciones || []).filter(function (x) { return x && x.n && !x.agotado && !/^empaques?(?:$|:)/i.test(x.n); }).map(function (x) { return [x.n, Number(x.precio) || 0]; });
          var dedMax = it.ded && Number(it.ded.max) > 0 ? Math.min(500, Math.round(Number(it.ded.max))) : 0;
          items.push([it.n, foto, Number(it.p) || 0, si + 1, it.d || "", a, it.id, s.sec, opciones, !!it.agotado, dedMax > 0, N.llevaLicor(s.sec, it), adiciones, empaquesDe(r, it), dedMax]);
        });
      });
    });
    var indice = function (clave, rest) {
      return items.findIndex(function (x) { return x[6] === clave && (!rest || rests[x[5]].id === rest); });
    };
    var conFoto = function (i) { return i >= 0 && items[i][1] && !items[i][9]; };
    var populares = (Array.isArray(ajustes.populares) ? ajustes.populares : []).slice()
      .sort(function (a, b) { return (Number(b.veces) || 0) - (Number(a.veces) || 0); })
      .map(function (p) { return indice(p.item, p.rest); }).filter(conFoto)
      .filter(function (i, k, l) { return l.indexOf(i) === k; }).slice(0, 4);
    var horarios = ajustes.domicilios && Array.isArray(ajustes.domicilios.horarios) ? ajustes.domicilios.horarios : [];
    return {
      stores: stores, items: items, assets: assets, rests: rests,
      storeIds: rests.map(function (r) { return r.id; }),
      popular: populares,
      tariffs: horarios.filter(function (h) { return h && h.desde && h.hasta; }).map(function (h) { return {p: Number(h.p) || 0, desde: h.desde, hasta: h.hasta}; }),
      shortNames: rests.map(nombreCorto),
      shortLabels: rests.map(function (r) { return ETIQUETAS[r.id] || nombreCorto(r); }),
      storeClass: rests.map(function (r) { return CLASES[r.id] || ""; }),
      covers: rests.map(function (r) { var i = PORTADAS[r.id] ? indice(PORTADAS[r.id], r.id) : -1; return conFoto(i) ? i : -1; }),
      hero: PORTADA_GRANDE.map(function (h, k) { return {i: indice(h.key), label: h.label, detail: h.detail, cls: "slide" + k}; }).filter(function (h) { return conFoto(h.i); }),
      breakfast: DESAYUNOS.map(function (k) { return indice(k); }).filter(function (i) { return i >= 0; }),
      lunch: ALMUERZOS.map(function (k) { return indice(k); }).filter(function (i) { return i >= 0; }),
      suggested: rests.map(function (r) {
        var i = SUGERIDOS[r.id] ? indice(SUGERIDOS[r.id], r.id) : -1;
        return i >= 0 && !items[i][9] ? i : items.findIndex(function (x) { return x[5] === rests.indexOf(r) && !x[9]; });
      }),
      notes: rests.map(function (r) { return (N.NOTAS_CARTA || {})[r.id] || ""; }),
      whatsapp: rests.map(function (r) {
        if (r.id === "atemporal") return WHATSAPP_ATEMPORAL;
        return (window.Store && Store.normalizarWhatsapp ? Store.normalizarWhatsapp(r.whatsapp) : "") || WHATSAPP_GHOST;
      }),
      whatsappGhost: WHATSAPP_GHOST,
      barrios: (ajustes.domicilios && Array.isArray(ajustes.domicilios.barrios) ? ajustes.domicilios.barrios : []).filter(function (b) { return b && b.n; }).map(function (b) { return {n: String(b.n), p: Number(b.p) || 0}; }),
      transfer: rests.map(function (r) { return String(r.transferencia || "").trim(); }),
      stories: historias(rests).concat(ESTADOS_CARTA.map(function (e) {
        var i = indice(e[0]);
        return i >= 0 && !items[i][9] ? {a: items[i][5], i: i, dish: true, id: "carta-" + e[0], texto: e[1], caption: e[2], duracion: 10500} : null;
      }).filter(Boolean)),
      localPhotos: rests.map(function (r) { var i = FOTOS_LOCALES[r.id] ? indice(FOTOS_LOCALES[r.id], r.id) : -1; return conFoto(i) ? items[i][1] : ""; }),
    };
  }

  // Estados reales de cada local (los que el panel tiene activos ahora).
  function historias(rests) {
    var lista = [];
    rests.forEach(function (r, a) {
      (window.Store && Store.estadosActivos ? Store.estadosActivos(r.promo) : []).forEach(function (e) {
        lista.push({a: a, id: e.id, foto: e.foto, texto: e.texto || "", creado: e.creado || e.desde || "", duracion: (Number(e.duracion) || 5) * 1000});
      });
    });
    return lista;
  }

  window.GhostVitrina = {armar: armar};
