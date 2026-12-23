/* =====================================================================
   Servicios Ghost — Importador automático de cartas (texto → datos)
   ---------------------------------------------------------------------
   Convierte el texto pegado (el que devuelve ChatGPT con el prompt de
   abajo, o una lista sencilla) en la estructura de la app:
     { nombre, cat, tiempo, abierto, desc, carta: [{ sec, items }], almuerzo }

   Formatos que entiende:
     NOMBRE: / CATEGORÍA: / TIEMPO: / ABIERTO: / DESCRIPCIÓN:
     [Sección]            o  ## Sección  o  SECCIÓN: Bebidas
     Plato | descripción | 15000
     Plato || 15000
     Plato - 15000        o  Plato ...... $15.000
     ALMUERZO: precio=12000 | desc=Incluye sopa y jugo
     Grupo: Proteína > Pollo, Res, Cerdo (agotado), Sin sopa (precio=10000)
   ===================================================================== */
(function (global) {
  "use strict";

  var PROMPT =
    "Eres mi asistente para digitalizar la carta de un restaurante. Te voy a dar una foto (o el texto) de un menú. " +
    "Extrae SOLO lo esencial y devuélvemelo en el formato de abajo, sin explicaciones ni texto extra.\n\n" +
    "REGLAS:\n" +
    "1. Devuelve ÚNICAMENTE el bloque de datos. Nada de introducciones ni comentarios.\n" +
    "2. Organiza los platos por SECCIONES entre corchetes, ej: [Hamburguesas].\n" +
    "3. Cada plato en una línea: Nombre | Descripción corta | Precio\n" +
    "   - Precio solo en números, sin $ ni puntos (ej: 16000).\n" +
    "   - Descripción breve (máx. 12 palabras). Si no hay, deja vacío: Nombre || Precio\n" +
    "   - Si un plato viene en varios tamaños o el cliente elige algo (salsa, sabor, proteína), deja UNA sola línea\n" +
    "     con el precio MÁS BAJO y agrega al final las opciones. Si una opción sube el precio, pon cuánto suma:\n" +
    "     Arroz paisa | Cerdo, pollo y maduro | 25000 | Tamaño: Personal, Mediano (precio=5000), Grande (precio=15000)\n" +
    "     Alitas x6 | Con papas | 16000 | Salsa: BBQ, Miel mostaza, Maracuyá\n" +
    "4. Si hay almuerzo o desayuno del día con opciones, agrégalo al final así (DESAYUNO: igual que ALMUERZO:):\n" +
    "   ALMUERZO: precio=12000 | desc=Incluye sopa, principio y bebida\n" +
    "   Grupo: Proteína > Pollo, Res, Cerdo\n" +
    "   Grupo: Bebida > Jugo de mango, Lulo\n" +
    "   Si una opción cambia el precio: Sin sopa (precio=10000). Si está agotada: Lentejas (agotado)\n" +
    "5. Si la carta tiene ADICIONES o ADICIONALES (queso extra, tocineta…), ponlas en una línea debajo de la sección a la que aplican:\n" +
    "   Adiciones: Queso extra $2000, Tocineta $3000, Huevo $1500\n" +
    "6. No inventes platos ni precios. Si un precio no se ve, escribe ?.\n\n" +
    "FORMATO EXACTO:\n\n" +
    "NOMBRE: <nombre del restaurante>\n" +
    "CATEGORÍA: <ej. Pizza, Parrilla, Comida rápida>\n" +
    "TIEMPO: <ej. 30-45 min>\n" +
    "ABIERTO: sí\n\n" +
    "[Sección 1]\n" +
    "Plato uno | descripción breve | 16000\n" +
    "Plato dos | | 20000\n\n" +
    "[Sección 2]\n" +
    "Bebida | | 5000\n\n" +
    "Ahora espera a que te envíe la foto o el texto de la carta y responde solo con el bloque.";

  function limpiar(s) {
    return String(s || "")
      .replace(/\*\*|__|`/g, "")        // negritas / código de markdown
      .replace(/\u00a0/g, " ")
      .trim();
  }

  function sinTildes(s) {
    return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function slug(txt) {
    return sinTildes(txt).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "item";
  }

  // "15.000", "$15,000", "15000", "15 mil", "15k" -> 15000. "?" -> 0
  function precio(txt) {
    var s = sinTildes(limpiar(txt)).replace(/\s+/g, "");
    if (!s || s === "?") return 0;
    var n;
    if (/(mil|k)$/.test(s)) {
      // "15mil", "12,5k" → 15000, 12500
      n = Number(s.replace(/(mil|k)$/, "").replace(/[^0-9.,]/g, "").replace(",", ".")) * 1000;
    } else {
      // En pesos no hay decimales: puntos y comas son separadores de miles.
      n = Number(s.replace(/[^0-9]/g, ""));
    }
    return isFinite(n) ? Math.round(n) : 0;
  }

  // Divide por comas respetando paréntesis: "A, B (con sopa, grande), C"
  function dividirOpciones(txt) {
    var out = [], actual = "", nivel = 0;
    for (var i = 0; i < txt.length; i++) {
      var c = txt[i];
      if (c === "(") nivel++;
      if (c === ")") nivel = Math.max(0, nivel - 1);
      if ((c === "," || c === ";") && nivel === 0) { out.push(actual); actual = ""; continue; }
      actual += c;
    }
    out.push(actual);
    return out.map(limpiar).filter(Boolean);
  }

  // "Sin sopa (precio=10000)" / "Lentejas (agotado)" / "Completo (con sopa)"
  var RE_FLAG = /^\s*(agotado|precio\s*[=:]\s*\$?\s*[\d.,]+)(\s*,\s*(agotado|precio\s*[=:]\s*\$?\s*[\d.,]+))*\s*$/i;
  function parsearOpcion(txt) {
    var n = limpiar(txt), op = { n: "", agotado: false };
    var m;
    while ((m = n.match(/\(([^()]*)\)\s*$/)) && RE_FLAG.test(m[1])) {
      m[1].split(",").forEach(function (f) {
        f = f.trim();
        if (/^agotado$/i.test(f)) op.agotado = true;
        else { var p = precio(f.replace(/^precio\s*[=:]/i, "")); if (p > 0) op.precio = p; }
      });
      n = n.slice(0, m.index).trim();
    }
    op.n = n;
    return op;
  }

  // Una línea de grupo: "Grupo: Proteína > Pollo, Res" o "Proteína: Pollo, Res"
  function parsearLineaGrupo(linea) {
    var s = limpiar(linea).replace(/^[-•*]\s*/, "").replace(/^grupo\s*:\s*/i, "");
    var corte = s.indexOf(">");
    if (corte === -1) corte = s.indexOf(":");
    if (corte === -1) return null;
    var nombre = limpiar(s.slice(0, corte));
    // "Proteína (obligatorio)" o "Proteína*" → el cliente tiene que escoger sí o sí.
    var obligatorio = /\(\s*obligatori[oa]\s*\)\s*$|\*\s*$/i.test(nombre);
    nombre = limpiar(nombre.replace(/\(\s*obligatori[oa]\s*\)\s*$|\*\s*$/i, ""));
    var opciones = dividirOpciones(s.slice(corte + 1)).map(parsearOpcion).filter(function (o) { return o.n; });
    if (!nombre || !opciones.length) return null;
    var g = { nombre: nombre, tipo: "unico", opciones: opciones };
    if (obligatorio) g.obligatorio = true;
    return g;
  }

  // Texto de opciones del almuerzo (una línea por grupo) → array de grupos.
  function parsearOpciones(texto) {
    return String(texto || "").split(/\r?\n/).map(parsearLineaGrupo).filter(Boolean);
  }

  // Adiciones: "Queso extra (precio=2000), Tocineta $3.000, Huevo + 1500 (agotado)"
  // → [{ n, precio, agotado? }]. Acepta el precio escrito como (precio=…), $…, + … o un número al final.
  function parsearAdiciones(texto) {
    var t = String(texto || "").replace(/\r?\n+/g, ", ");
    return dividirOpciones(t).map(function (parte) {
      var op = parsearOpcion(parte);
      var n = op.n, pr = Number(op.precio) || 0;
      if (!pr) {
        var m = n.match(/^(.*?)[\s:\-–—]*(?:\+|\$)\s*\$?\s*(\d[\d.,]*\s*(?:mil|k)?)\s*$/i) ||
                n.match(/^(.*?\D)\s+(\d{1,3}(?:[.,]\d{3})+|\d{3,6})\s*$/);
        if (m && limpiar(m[1])) { pr = precio(m[2]); n = limpiar(m[1]); }
      }
      var a = { n: n.replace(/^[+]\s*/, ""), precio: pr };
      if (op.agotado) a.agotado = true;
      return a;
    }).filter(function (a) { return a.n; });
  }

  // Grupos → texto editable (para la pestaña "Menú del día").
  function opcionesATexto(grupos) {
    return (grupos || []).map(function (g) {
      return g.nombre + (g.obligatorio ? " (obligatorio)" : "") + ": " + (g.opciones || []).map(function (o) {
        var flags = [];
        if (o.agotado) flags.push("agotado");
        if (o.precio) flags.push("precio=" + o.precio);
        return o.n + (flags.length ? " (" + flags.join(", ") + ")" : "");
      }).join(", ");
    }).join("\n");
  }

  // Parámetros de la línea ALMUERZO: "precio=12000 | desc=..." → objeto
  function parsearCabeceraAlmuerzo(resto, alm) {
    resto.split("|").forEach(function (parte) {
      var kv = parte.split("=");
      if (kv.length < 2) return;
      var k = sinTildes(kv[0]).trim(), v = limpiar(kv.slice(1).join("="));
      if (k === "precio") alm.precio = precio(v);
      else if (k === "desc" || k === "descripcion") alm.desc = v;
      else if (k === "titulo") alm.titulo = v;
    });
  }

  var CAMPOS = {
    nombre: "nombre", restaurante: "nombre",
    categoria: "cat", tiempo: "tiempo", abierto: "abierto",
    descripcion: "desc", desc: "desc",
  };

  // Texto completo → { datos, avisos }
  function parsearCarta(texto, prefijoId) {
    var datos = { carta: [] };
    var avisos = [];
    var seccion = null;
    var enAlmuerzo = false;   // false | "almuerzo" | "desayuno" (bloque en curso)
    var usados = {};
    var pref = slug(prefijoId || "p").slice(0, 12).replace(/-+$/, "");

    function nuevaSeccion(nombre) {
      seccion = { sec: limpiar(nombre) || "Carta", items: [] };
      datos.carta.push(seccion);
      enAlmuerzo = false;
    }
    function idUnico(n) {
      var base = pref + "-" + slug(n), id = base, k = 2;
      while (usados[id]) id = base + "-" + (k++);
      usados[id] = true;
      return id;
    }
    function agregarPlato(n, d, p, linea) {
      n = limpiar(n).replace(/^[-•*]\s*/, "");
      if (!n) return;
      if (!seccion) nuevaSeccion("Carta");
      if (!p) avisos.push("Sin precio: " + n);
      seccion.items.push({ id: idUnico(n), n: n, d: limpiar(d), p: p, agotado: false });
    }

