/* =====================================================================
   Servicios Ghost — Reglas de catálogo de cada negocio
   ---------------------------------------------------------------------
   Transformaciones PURAS (sin pantalla) que adaptan la carta de algunos
   negocios antes de mostrarla. Viven aparte de app.js para poder
   cambiarlas y probarlas (tests/negocios.test.mjs) sin tocar la tienda.

   Ojo: la base de datos valida cada pedido contra la carta
   (supabase/migraciones/009 y 010). Si cambias aquí qué opciones o
   precios ve el cliente, revisa que el servidor acepte lo mismo.
   ===================================================================== */
(function (global) {
  "use strict";

  /* ---------------- Granizados D'Barrio: sabores del vaso ------------- */
  const SABORES_DBARRIO = [
    { n: "Alpinito Cremoso", color: "#ff4b9f" },
    { n: "Tote D’Barrio", color: "#078fff" },
    { n: "Eclipse (fresa con uva)", color: "#fb3156", color2: "#8f2fec" },
    { n: "Frutos Amarillos", color: "#ffba18" },
    { n: "Mango Biche sin licor", color: "#94e819" },
    { n: "Uva sin licor", color: "#a634de" },
  ];
  const GOMITAS_DBARRIO = ["Gusanos", "Ositos", "Aros", "Sandías"];
  const SABOR_DBARRIO_POR_CONFIRMAR = "Sabor por confirmar";

  function prepararVasoDbarrio(r) {
    if (r.id !== "granizados-dbarrio") return r;
    var grupoSabor = { nombre: "Sabor", opciones: [{ n: SABOR_DBARRIO_POR_CONFIRMAR }].concat(SABORES_DBARRIO, SABORES_DBARRIO.map(function (s) { return { n: s.n + " (por confirmar)" }; })) };
    return Object.assign({}, r, { carta: r.carta.map(function (seccion) {
      if (seccion.sec !== "Granizados") return seccion;
      return Object.assign({}, seccion, { items: seccion.items.map(function (it) {
        if (!/^gd-(8|12|16|fruta)$/.test(it.id) || !it.opciones || it.opciones.length !== 1 ||
            it.opciones[0].nombre !== "Empaque" || !Array.isArray(it.opciones[0].opciones) ||
            it.opciones[0].opciones.length !== 2) return it;
        return Object.assign({}, it, { opciones: it.opciones.concat(grupoSabor) });
      }) });
    }) });
  }

  /* ---------------- Tricarne: una promoción por día ------------------ */
  // dia: 0 = domingo … 6 = sábado (hora de Colombia).
  function promocionesTricarne(r, dia, precioTxt) {
    if (r.id !== "tricarne") return r;
    var dias = { "tc-carta-93": 1, "tc-carta-92": 2, "tc-carta-88": 4, "tc-carta-89": 5 };
    var activa;
    var carta = r.carta.map(function (seccion) {
      var items = seccion.items.filter(function (item) {
        if (!(item.id in dias)) return true;
        if (dias[item.id] !== dia) return false;
        activa = item;
        return true;
      });
      return Object.assign({}, seccion, { items: items });
    }).filter(function (seccion) { return seccion.items.length; });
    var promo = r.promo;
    if (promo && /^Promociones por día ·/.test(promo.texto || "")) {
      promo = Object.assign({}, promo, { texto: activa ? activa.n + " · " + precioTxt(activa.p) : "" });
    }
    return Object.assign({}, r, { carta: carta, promo: promo });
  }

  /* ---------------- Empaques: Atemporal y negocios que los ocultan ---- */
  // Los empaques no se venden como producto suelto: se quitan de la carta
  // y se ofrecen al finalizar el pedido.
  function cartaCliente(r) {
    if (r.id !== "atemporal" && r.promo?.empaques?.activo !== false) return r;
    const ids = new Set(r.promo?.empaques?.ids || []);
    const esPack = n => /^empaques?(?:$|:)/i.test(String(n || "").trim());
    (r.carta || []).filter(sec => esPack(sec.sec)).forEach(sec => (sec.items || []).forEach(it => ids.add(it.id)));
    return {...r, carta:(r.carta || []).filter(sec => !esPack(sec.sec)).map(sec => ({
      ...sec, adiciones:(sec.adiciones || []).filter(a => !esPack(a.n)),
      items:(sec.items || []).filter(it => !ids.has(it.id)).map(it => it.opciones
        ? {...it, opciones:it.opciones.filter(g => !esPack(g.nombre))} : it)
    }))};
  }

  // Orden en que se aplican las reglas a cada restaurante.
  // Productos ocultos (oculto: true): siguen guardados en la carta y el panel,
  // pero el cliente no los ve. Sirve para los sabores del día de D'Barrio.
  // Las secciones que quedan vacías tampoco se muestran.
  function sinOcultos(r) {
    if (!(r.carta || []).some(sec => (sec.items || []).some(it => it && it.oculto))) return r;
    return {...r, carta:(r.carta || []).map(sec => ({...sec, items:(sec.items || []).filter(it => !(it && it.oculto))}))
      .filter(sec => sec.items.length)};
  }

  function prepararCatalogo(r, dia, precioTxt) {
    return promocionesTricarne(cartaCliente(prepararVasoDbarrio(sinOcultos(r))), dia, precioTxt);
  }

  /* ---------------- Encuadre de algunas fotos -------------------------- */
  // Fotos apaisadas con el plato a un lado o con bordes borrosos: cuánto se recorta
  // (arriba, derecha, abajo, izquierda) para que el plato quede centrado en la tarjeta.
  // Si el negocio sube otra foto, cambia el nombre del archivo y esto deja de aplicar.
  const ENCUADRES = {
    "1797123971172-xzcg68.webp": "8% 52% 0% 2%", // Lucarnes: De la Casa
    "1797124101016-45ywwk.webp": "25% 31.5% 0% 31.5%", // Lucarnes: Tacos Tradicionales
    "1797124232738-vbgexb.webp": "25% 31.5% 0% 31.5%", // Lucarnes: Cerezada
    "1797124123305-170mkg.webp": "20% 30% 0% 30%", // Lucarnes: Pechuga Gratinada
    "pizza-familiar-mixta-6.webp": "0% 25.4% 0% 25.4%", // Donatello: pizza familiar mixta
  };

  /* ---------------- Licor y nombres sueltos ---------------------------- */
  // ¿Este producto lleva licor? Se mira la sección, el nombre y la descripción.
  function llevaLicor(seccion, it) {
    var texto = [seccion, it && it.n, it && it.d].join(" ").replace(/sin (licor|alcohol)/gi, "");
    return /\b(licor|ron|tequila|aguardiente|vodka|whisky|cerveza)\b/i.test(texto);
  }
  // "Pequeño" o "Triple" no dicen nada fuera de su sección: se muestra "Dorilocos: Pequeño".
  // Solo cambia lo que se lee; el pedido se registra con el nombre de la carta.
  function nombreClaro(seccion, nombre) {
    var suelto = /^(pequeñ[oa]|median[oa]|grande|triple|doble|cl[aá]sic[oa]|sencill[oa]|entrada|plato fuerte)(\s+x\d+)?(?=\s*(\(|\+|$))/i;
    var sec = String(seccion || "").replace(/\s*\(.*?\)/g, "").trim();
    return sec && suelto.test(nombre) ? sec + ": " + nombre : nombre;
  }

  /* ---------------- Especiales de la semana (portada) ------------------ */
  // Los locales que rotan en la portada: máximo 4. Aquí solo va el texto; el precio,
  // la foto y si está agotado salen siempre de la carta. Si el plato se agota, se oculta
  // o se queda sin foto, su especial no se muestra. Lo de Atemporal (producto, foto y
  // mensaje) se elige en el panel; aquí solo está su texto de respaldo.
  // fondoClaro: la foto tiene fondo blanco y se funde con el panel dorado.
  // completa: el producto se ve entero (un vaso) en vez de llenar el panel.
  const ESPECIALES_SEMANA = [
    { rest: "atemporal", texto: "Refresca tu semana", fondoClaro: true, completa: true },
    { rest: "doble-capricho", item: "dc-qb-familiar", titulo: "Combo familiar x7", texto: "7 quesabirrias con consomé y salsa" },
    { rest: "croasan-bloom", item: "cb-jamon-queso", titulo: "Croasan de jamón y queso", texto: "Con vegetales frescos" },
    { rest: "lucarnes", item: "lu-papa-loca", titulo: "Papa Loca", texto: "Carne, pollo, chorizo, tocineta y guacamole" },
  ];

  /* ---------------- Notas fijas en la carta de un negocio -------------- */
  // Se muestran arriba de la carta, debajo del encabezado del negocio.
  const NOTAS_CARTA = {
    // Doble Capricho no lleva nota: sus precios ya incluyen el empaque.
    "que-chingon": "Para llevar, cada producto sube $1.000.",
  };

  global.GhostNegocios = Object.freeze({
    NOTAS_CARTA: NOTAS_CARTA,
    ESPECIALES_SEMANA: ESPECIALES_SEMANA,
    llevaLicor: llevaLicor,
    nombreClaro: nombreClaro,
    ENCUADRES: ENCUADRES,
    SABORES_DBARRIO: SABORES_DBARRIO,
    GOMITAS_DBARRIO: GOMITAS_DBARRIO,
    SABOR_DBARRIO_POR_CONFIRMAR: SABOR_DBARRIO_POR_CONFIRMAR,
    prepararVasoDbarrio: prepararVasoDbarrio,
    promocionesTricarne: promocionesTricarne,
    cartaCliente: cartaCliente,
    sinOcultos: sinOcultos,
    prepararCatalogo: prepararCatalogo,
  });
})(typeof window !== "undefined" ? window : globalThis);
