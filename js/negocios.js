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
    { n: "Ahy Mango – Tequila", color: "#ffb020", color2: "#ff7a1a" },
    { n: "Terros de Barrio – Vodka", color: "#3fa7ff", color2: "#1e5fd6" },
    { n: "Beso Negro", color: "#5a2d82", color2: "#1b1b22" },
    { n: "Frutos Rojos – Tequila", color: "#e5283b", color2: "#ff6b5a" },
    { n: "Smirnoff de Lulo", color: "#7fd13b", color2: "#c6f04a" },
    { n: "Cremoso – Ron Viejo de Caldas", color: "#c98a4b", color2: "#f2d6a2" },
    { n: "Flow de Barrio – Aguardiente Amarillo", color: "#ffd23f", color2: "#fff3a6" },
    { n: "Fresa Maracuyá sin licor", color: "#ff5c8a", color2: "#ffb020" },
    { n: "Mango Biche sin licor", color: "#94e819", color2: "#d4f542" },
    { n: "Mora Azul sin licor", color: "#5b3fd1", color2: "#3fa7ff" },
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
  function prepararCatalogo(r, dia, precioTxt) {
    return promocionesTricarne(cartaCliente(prepararVasoDbarrio(r)), dia, precioTxt);
  }

  global.GhostNegocios = Object.freeze({
    SABORES_DBARRIO: SABORES_DBARRIO,
    GOMITAS_DBARRIO: GOMITAS_DBARRIO,
    SABOR_DBARRIO_POR_CONFIRMAR: SABOR_DBARRIO_POR_CONFIRMAR,
    prepararVasoDbarrio: prepararVasoDbarrio,
    promocionesTricarne: promocionesTricarne,
    cartaCliente: cartaCliente,
    prepararCatalogo: prepararCatalogo,
  });
})(typeof window !== "undefined" ? window : globalThis);
