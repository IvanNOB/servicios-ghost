/* =====================================================================
   Servicios Ghost — Guardar sin pisar a otros
   ---------------------------------------------------------------------
   Dos personas pueden tener abierto el mismo negocio. Estas funciones
   (puras, sin pantalla) comparan tres versiones de la carta:
     base   = como estaba cuando la abrí
     mia    = como la dejé yo
     actual = como está ahora en la nube
   y juntan los cambios. Solo hay choque si ambos cambiaron lo mismo.
   Las usa js/store.js al guardar. Pruebas: tests/panel.test.mjs
   ===================================================================== */
(function (global) {
  "use strict";

  // Texto estable: el orden de las claves no importa (la base las reordena).
  function texto(v) {
    if (Array.isArray(v)) return "[" + v.map(texto).join(",") + "]";
    if (v && typeof v === "object") {
      return "{" + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; })
        .map(function (k) { return JSON.stringify(k) + ":" + texto(v[k]); }).join(",") + "}";
    }
    return JSON.stringify(v === undefined ? null : v);
  }
  function igual(a, b) { return texto(a) === texto(b); }

  // Categorías, orden de los platos y adiciones: todo menos los datos de cada plato.
  function estructura(carta) {
    return carta.map(function (s) {
      return { sec: s.sec, adiciones: s.adiciones || null, ids: s.items.map(function (it) { return it.id; }) };
    });
  }
  function porId(carta) {
    var m = new Map();
    carta.forEach(function (s) { s.items.forEach(function (it) { m.set(it.id, it); }); });
    return m;
  }

  // Devuelve { carta, choques }: choques trae los nombres de lo que ambos cambiaron distinto.
  function combinarCarta(base, mia, actual) {
    var movi = !igual(estructura(mia), estructura(base));
    var movio = !igual(estructura(actual), estructura(base));
    if (movi && movio && !igual(estructura(mia), estructura(actual))) {
      return { carta: null, choques: ["las categorías o el orden de la carta"] };
    }
    var choques = [], B = porId(base), M = porId(mia), A = porId(actual);
    var carta = (movi ? mia : actual).map(function (s) {
      return Object.assign({}, s, { items: s.items.map(function (it) {
        var b = B.get(it.id), m = M.get(it.id), a = A.get(it.id);
        if (!b || !m || !a) return it; // plato nuevo de uno de los dos
        var junto = {};
        new Set(Object.keys(b).concat(Object.keys(m), Object.keys(a))).forEach(function (k) {
          var yo = !igual(m[k], b[k]), otro = !igual(a[k], b[k]);
          if (yo && otro && !igual(m[k], a[k]) && choques.indexOf(m.n) === -1) choques.push(m.n);
          var v = yo ? m[k] : a[k];
          if (v !== undefined) junto[k] = v;
        });
        return junto;
      }) });
    });
    // Un plato que uno quitó y el otro estaba cambiando también es un choque.
    B.forEach(function (b, id) {
      var m = M.get(id), a = A.get(id);
      if ((!m && a && !igual(a, b)) || (!a && m && !igual(m, b))) choques.push(b.n);
    });
    return { carta: carta, choques: choques };
  }

  global.GhostCambios = Object.freeze({ igual: igual, combinarCarta: combinarCarta });
})(typeof window !== "undefined" ? window : globalThis);
