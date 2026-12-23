/* =====================================================================
   Servicios Ghost — Leer el menú del día que un local manda por WhatsApp
   ---------------------------------------------------------------------
   Convierte el mensaje tal como llega (con emojis, mayúsculas y comas
   a medias) en lo que pide la ventana "Menú del día" del panel:
     { precio, desc, grupos, opcionesTexto, aLaCarta, avisos }
   No publica nada: solo llena el formulario para que se revise.

   Entiende secciones como SOPAS, PRINCIPIO, PROTEÍNA, ACOMPAÑANTE,
   BEBIDA, ESPECIAL DEL DÍA y PLATOS A LA CARTA. Si hay especial, arma
   el grupo "Plato" (Corriente / Especial del día) y deja el principio
   y la proteína solo para el corriente.
   ===================================================================== */
(function (global) {
  "use strict";

  function sinTildes(s) {
    return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  // "15.000", "$ 16000", "35k", "12 mil" → número. Sin número → 0.
  function aPesos(txt) {
    if (global.Importar && global.Importar.precio) return global.Importar.precio(txt);
    var s = sinTildes(txt).replace(/\s+/g, "");
    if (/(mil|k)$/.test(s)) return Math.round(Number(s.replace(/(mil|k)$/, "").replace(/[^0-9.,]/g, "").replace(",", ".")) * 1000) || 0;
    return Number(s.replace(/[^0-9]/g, "")) || 0;
  }
  var RE_PRECIO = /\$\s*\d[\d.,]*|\b\d{1,3}(?:[.,]\d{3})+\b|\b\d{4,6}\b|\b\d{1,3}\s*(?:k|mil)\b/i;

  // Los emojis y viñetas hacen de separador: "pericos🍳pollo" → "pericos, pollo".
  function limpiarLinea(linea) {
    return String(linea)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2190}-\u{21FF}•·▪►✓✔]/gu, ",")
      .replace(/[\uFE0F\u200D*_~]/g, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s,.;:\-–—]+|[\s,;\-–—]+$/g, "")
      .trim();
  }

  var SECCIONES = [
    { id: "especial", re: /^especial(es)?\b/ },
    { id: "carta", re: /^(platos?\s+)?a\s+la\s+carta\b/ },
    { id: "sopa", re: /^(sopas?|caldos?)\b/, nombre: "Sopa" },
    { id: "principio", re: /^principios?\b/, nombre: "Principio" },
    { id: "proteina", re: /^(proteinas?|carnes?|seco)\b/, nombre: "Proteína" },
    { id: "acompanante", re: /^acompa[nñ](antes?|amientos?)\b/, nombre: "Acompañante" },
    { id: "bebida", re: /^(bebidas?|jugos?|refrescos?)\b/, nombre: "Bebida" },
  ];
  // Una línea es título de sección si es solo la palabra ("SOPAS", "Proteína:")
  // o la palabra seguida de dos puntos y su lista ("Principio: frijol, lenteja").
  function seccionDe(linea) {
    var s = sinTildes(linea);
    for (var i = 0; i < SECCIONES.length; i++) {
      var m = s.match(SECCIONES[i].re);
      if (!m) continue;
      var resto = linea.slice(m[0].length).trim();
      if (SECCIONES[i].id === "especial" || SECCIONES[i].id === "carta") return { sec: SECCIONES[i], resto: resto.replace(/^(del?\s+(dia|día)\s*)?:?\s*/i, "") };
      if (!resto) return { sec: SECCIONES[i], resto: "" };
      if (/^:/.test(resto)) return { sec: SECCIONES[i], resto: resto.slice(1).trim() };
    }
    return null;
  }

  // Palabras con las que empieza una proteína: sirven para separar
  // "pechuga a la plancha carne molida" cuando falta la coma.
  var INICIOS = /\s+(?=(?:carne|pollo|cerdo|pechuga|chuleta|costilla|chorizo|higado|hígado|chunchull\w*|sobrebarriga|huevos?|pescado|mojarra|bagre|lengua|morcilla|salchicha|res)\b)/gi;
  function partirOpciones(texto, porPalabras) {
    var t = texto.replace(/\bala\b/gi, "a la").replace(/\bsobre\s+barriga\b/gi, "sobrebarriga");
    var partes = t.split(/\s*[,;/]\s*|\s+y\s+|\s+e\s+/i);
    if (porPalabras) {
      partes = partes.flatMap(function (p) {
        return p.split(INICIOS);
      }).reduce(function (acc, p) {
        // No partir "carne de res" ni "pechuga de pollo".
        if (acc.length && /\bde$/i.test(acc[acc.length - 1].trim())) acc[acc.length - 1] += " " + p; else acc.push(p);
        return acc;
      }, []);
    }
    return partes.map(function (p) {
      p = p.replace(/[.:]+$/, "").replace(/^(y|e)\s+/i, "").trim();
      return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : "";
    }).filter(function (p) { return p && !/^(sin|con)$/i.test(p); });
  }

  function leer(texto) {
    var lineas = String(texto || "").split(/\r?\n/).map(limpiarLinea).filter(Boolean);
    var grupos = {}, orden = [], especial = [], precioEspecial = 0, precio = 0;
    var aLaCarta = [], avisos = [], actual = null;

    lineas.forEach(function (linea) {
      var s = sinTildes(linea);
      if (/domicilio|whatsapp|\b3\d{9}\b|variedad|llamanos|llámanos/.test(s) && !/^(platos?\s+)?a la carta/.test(s)) return;
      var h = seccionDe(linea);
      // Dentro del especial, "SOPA" o "ARROZ" son parte del especial, no grupos nuevos.
      if (h && actual === "especial" && h.sec.id !== "carta" && h.sec.id !== "especial") h = null;
      if (h) {
        actual = h.sec.id;
        if (!h.resto) return;
        linea = h.resto;
      }
      if (!actual) {
        var m = s.match(/desde\s*\$?\s*(\d[\d.,]*\s*(k|mil)?)/) || (/almuerzo|corrient/.test(s) && linea.match(RE_PRECIO));
        if (m && !precio) precio = aPesos(m[1] || m[0]);
        return;
      }
      if (actual === "especial") {
        var pe = linea.match(RE_PRECIO);
        if (pe) { precioEspecial = precioEspecial || aPesos(pe[0]); linea = linea.replace(pe[0], ""); }
        especial = especial.concat(partirOpciones(linea, false));
        return;
      }
      if (actual === "carta") {
        partirOpciones(linea.replace(RE_PRECIO, function (p) { return "@" + aPesos(p); }), false).forEach(function (p) {
          var mm = p.match(/^(.*?)\s*@(\d+)$/);
          aLaCarta.push(mm ? { n: mm[1].trim(), p: Number(mm[2]) } : { n: p, p: 0 });
        });
        return;
      }
      if (!grupos[actual]) { grupos[actual] = []; orden.push(actual); }
      grupos[actual] = grupos[actual].concat(partirOpciones(linea, actual === "proteina"));
    });

    var lista = orden.map(function (id) {
      var sec = SECCIONES.filter(function (x) { return x.id === id; })[0];
      var vistos = {};
      var g = { nombre: sec.nombre, tipo: "unico", opciones: grupos[id].filter(function (n) {
        var k = sinTildes(n); if (vistos[k]) return false; vistos[k] = 1; return true;
      }).map(function (n) { return { n: n }; }) };
      if (id === "proteina") g.obligatorio = true;
      return g;
    }).filter(function (g) { return g.opciones.length; });

    var desc = "";
    if (especial.length) {
      var conPlato = lista.filter(function (g) { return g.nombre !== "Sopa"; });
      conPlato.forEach(function (g) { g.mostrarSi = { grupo: "Plato", valor: "Corriente" }; });
      lista.unshift({ nombre: "Plato", tipo: "unico", obligatorio: true, opciones: [
        { n: "Corriente", precio: precio || undefined },
        { n: "Especial del día", precio: precioEspecial || undefined },
      ] });
      desc = "Especial del día: " + especial.map(function (x) { return x.toLowerCase(); }).join(", ") + ".";
      if (!precioEspecial) avisos.push("El especial no trae precio: ponlo en la opción “Especial del día”.");
    }
    if (!precio) avisos.push("No encontré el precio del almuerzo: escríbelo en Precio.");
    if (lista.some(function (g) { return g.nombre === "Proteína" && g.opciones.length > 6; })) {
      avisos.push("Revisa la lista de proteínas: la separé por comas y por nombres de carne.");
    }
    if (aLaCarta.length) {
      avisos.push("Platos a la carta (no van en el menú del día, cárgalos en la carta): " +
        aLaCarta.map(function (p) { return p.n + (p.p ? " $" + p.p.toLocaleString("es-CO") : " sin precio"); }).join(", ") + ".");
    }
    var opcionesTexto = global.Importar && global.Importar.opcionesATexto
      ? global.Importar.opcionesATexto(lista)
      : lista.map(function (g) { return g.nombre + ": " + g.opciones.map(function (o) { return o.n; }).join(", "); }).join("\n");
    return { precio: precio, desc: desc, grupos: lista, opcionesTexto: opcionesTexto, aLaCarta: aLaCarta, avisos: avisos };
  }

  global.MenuWhatsapp = { leer: leer };
})(typeof window !== "undefined" ? window : globalThis);
