    var lineas = String(texto || "").split(/\r?\n/);
    for (var i = 0; i < lineas.length; i++) {
      var raw = lineas[i];
      var l = limpiar(raw);
      if (!l || /^```/.test(l) || /^-{3,}$/.test(l)) continue;

      // Inicio de un menú del día: "ALMUERZO: precio=12000 | desc=..." o "DESAYUNO: ..."
      var ma = l.match(/^(almuerzo|desayuno)(?: del dia| del día)?\s*:?\s*(.*)$/i);
      if (ma && (/^\s*$/.test(ma[2]) || /=/.test(ma[2]) || /^\(/.test(ma[2]))) {
        var tipoM = ma[1].toLowerCase();
        enAlmuerzo = tipoM;
        datos[tipoM] = datos[tipoM] || { activo: true, titulo: tipoM === "desayuno" ? "Desayuno del día" : "Almuerzo del día", desc: "", precio: 0, grupos: [] };
        parsearCabeceraAlmuerzo(ma[2], datos[tipoM]);
        continue;
      }

      // Campo "CLAVE: valor"
      var mc = l.match(/^([A-Za-zÁÉÍÓÚáéíóúÑñ ]{3,20})\s*:\s*(.*)$/);
      if (mc && l.indexOf("|") === -1) {
        var clave = sinTildes(mc[1]).trim();
        if (CAMPOS[clave]) {
          var v = limpiar(mc[2]);
          if (CAMPOS[clave] === "abierto") datos.abierto = !/^(no|cerrado|false)/i.test(sinTildes(v));
          else datos[CAMPOS[clave]] = v;
          continue;
        }
        if (clave === "seccion") { nuevaSeccion(mc[2]); continue; }
        // "Adiciones: Queso extra $2.000, Tocineta $3.000" → adiciones de la sección actual
        if ((clave === "adiciones" || clave === "adicionales" || clave === "extras") && !enAlmuerzo) {
          if (!seccion) nuevaSeccion("Carta");
          var adic = parsearAdiciones(mc[2]);
          if (adic.length) seccion.adiciones = (seccion.adiciones || []).concat(adic);
          continue;
        }
      }

      // Dentro del bloque ALMUERZO
      if (enAlmuerzo) {
        if (/^precio\s*=|^desc\s*=/i.test(l)) { parsearCabeceraAlmuerzo(l, datos[enAlmuerzo]); continue; }
        var g = parsearLineaGrupo(l);
        if (g) { datos[enAlmuerzo].grupos.push(g); continue; }
      }

      // Sección: [Nombre]  /  ## Nombre  /  "Nombre:" sin precio
      var ms = l.match(/^\[(.+)\]$/) || l.match(/^#{1,4}\s*(.+)$/);
      if (ms) { nuevaSeccion(ms[1]); continue; }

      // Plato con barras: Nombre | desc | precio | Grupo: opción, opción (opcional)
      if (l.indexOf("|") !== -1) {
        var partes = l.split("|").map(limpiar);
        // Partes finales con forma "Grupo: a, b" son opciones que elige el cliente.
        var opcionesPlato = [];
        while (partes.length > 3 && /^[^:]{2,25}:\s*\S/.test(partes[partes.length - 1])) {
          var gOpc = parsearLineaGrupo(partes.pop());
          if (gOpc) opcionesPlato.unshift({ nombre: gOpc.nombre, opciones: gOpc.opciones });
        }
        if (opcionesPlato.length) {
          agregarPlato(partes[0], partes.length > 2 ? partes.slice(1, -1).filter(Boolean).join(" · ") : "",
            precio(partes[partes.length - 1]), raw);
          seccion.items[seccion.items.length - 1].opciones = opcionesPlato;
          continue;
        }
        var nombre = partes[0];
        var p = precio(partes[partes.length - 1]);
        var desc = partes.length > 2 ? partes.slice(1, -1).filter(Boolean).join(" · ") : "";
        // Si la "última" no era precio (p. ej. "Nombre | desc"), la tomamos como descripción.
        if (!p && partes.length === 2 && !/^\s*\??\s*$/.test(partes[1])) desc = partes[1];
        agregarPlato(nombre, desc, p, raw);
        continue;
      }

      // Plato sencillo: "Nombre - 15000", "Nombre ..... $15.000", "Nombre $15.000"
      var mp = l.match(/^(.*?)[\s.\-–—:]*\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d{3,7}|\d+\s*(?:mil|k))\s*$/i);
      if (mp && limpiar(mp[1])) {
        var resto = limpiar(mp[1]);
        var d2 = "";
        var paren = resto.match(/^(.*?)\s*\((.+)\)$/);
        if (paren) { resto = paren[1]; d2 = paren[2]; }
        agregarPlato(resto, d2, precio(mp[2]), raw);
        continue;
      }

      // Línea sin precio que termina en ":" → sección
      if (/:$/.test(l)) { nuevaSeccion(l.slice(0, -1)); continue; }

      // Texto suelto "largo" (parece descripción) debajo de un plato sin descripción
      var ultimo = seccion && seccion.items.length ? seccion.items[seccion.items.length - 1] : null;
      if (ultimo && !ultimo.d && (l.length > 25 || l.indexOf(",") !== -1)) {
        ultimo.d = l;
        continue;
      }
      // Si no hay platos aún, una línea suelta la tomamos como sección.
      if (!seccion || !seccion.items.length) { nuevaSeccion(l); continue; }
      // Línea corta sin precio → plato sin precio (se avisa para revisarlo)
      agregarPlato(l, "", 0, raw);
    }

    // Quitar secciones vacías
    datos.carta = datos.carta.filter(function (s) { return s.items.length; });
    return { datos: datos, avisos: avisos };
  }

  global.Importar = {
    PROMPT: PROMPT,
    parsearCarta: parsearCarta,
    parsearOpciones: parsearOpciones,
    opcionesATexto: opcionesATexto,
    parsearAdiciones: parsearAdiciones,
    precio: precio,
  };
})(typeof window !== "undefined" ? window : globalThis);
