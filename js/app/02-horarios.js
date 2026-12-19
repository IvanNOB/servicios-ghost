  /* --------------------------- Horarios --------------------------- */
  // Siempre con la hora de Colombia (aunque el celular tenga otra zona).

  var CLAVES_DIA = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"]; // índice = getDay()
  var NOMBRE_DIA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  function dos(n) { return (n < 10 ? "0" : "") + n; }

  // { dia: 0-6 (0 = domingo), min: minutos desde medianoche, fecha: "YYYY-MM-DD" }
  function ahoraColombia() {
    try {
      var partes = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Bogota", weekday: "short", year: "numeric", month: "2-digit",
        day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      }).formatToParts(new Date());
      var v = {};
      partes.forEach(function (p) { v[p.type] = p.value; });
      var dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(v.weekday);
      var hora = Number(v.hour) % 24;
      if (dia >= 0) return { dia: dia, min: hora * 60 + Number(v.minute), fecha: v.year + "-" + v.month + "-" + v.day };
    } catch (e) { /* navegador viejo: usamos la hora local */ }
    var d = new Date();
    return { dia: d.getDay(), min: d.getHours() * 60 + d.getMinutes(),
      fecha: d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()) };
  }

  function aMin(hhmm) { var p = String(hhmm).split(":"); return Number(p[0]) * 60 + Number(p[1]); }
  function horaBonita(min) {
    min = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    return (h % 12 || 12) + (m ? ":" + dos(m) : "") + (h < 12 ? " am" : " pm");
  }
  function tieneHorario(r) {
    var h = r && r.horario;
    if (!h) return false;
    for (var i = 0; i < CLAVES_DIA.length; i++) if (h[CLAVES_DIA[i]]) return true;
    return false;
  }

  // Estado de apertura de un restaurante en este momento:
  // { abierto: bool, texto: "Abierto" | "Cerrado", detalle: "Cierra 10 pm" ... }
  // - "abierto: false" en el panel = cerrado sin importar el horario.
  // - Sin horario configurado = nunca decimos "Abierto": sale "Horario por
  //   confirmar" y solo recibe pedidos mientras Ghost hace domicilios.
  function estadoApertura(r) {
    if (!r) return { abierto: false, texto: "Cerrado", detalle: "" };
    if (!r.abierto) return { abierto: false, texto: "Cerrado", detalle: tieneHorario(r) ? "Temporalmente" : "" };
    if (!tieneHorario(r)) return estadoSinHorario();

    var h = r.horario, ahora = ahoraColombia(), t = ahora.min;
    var hoy = h[CLAVES_DIA[ahora.dia]];
    var ayer = h[CLAVES_DIA[(ahora.dia + 6) % 7]];

    // ¿Sigue abierto un horario de ayer que pasa la medianoche? (ej. 6 pm – 2 am)
    if (ayer && aMin(ayer.cierra) <= aMin(ayer.abre) && t < aMin(ayer.cierra)) {
      return abiertoHasta(aMin(ayer.cierra), t);
    }
    if (hoy) {
      var a = aMin(hoy.abre), c = aMin(hoy.cierra);
      if (c > a && t >= a && t < c) return abiertoHasta(c, t);
      if (c <= a && t >= a) return abiertoHasta(c + 1440, t);
      if (t < a) return { abierto: false, texto: "Cerrado", detalle: "Abre hoy " + horaBonita(a) };
    }
    for (var k = 1; k <= 7; k++) {
      var d = (ahora.dia + k) % 7, x = h[CLAVES_DIA[d]];
      if (x) {
        return { abierto: false, texto: "Cerrado",
          detalle: "Abre " + (k === 1 ? "mañana" : "el " + NOMBRE_DIA[d]) + " " + horaBonita(aMin(x.abre)) };
      }
    }
    return { abierto: false, texto: "Cerrado", detalle: "" };
  }
  // Las horas en que Ghost reparte salen de Ajustes → Domicilio por horario.
  // Si no hay ninguna configurada, no se restringe la hora.
  function estadoSinHorario() {
    var rangos = horariosDomicilio().map(function (h) { return minutosDeHora(h.desde); })
      .filter(function (m) { return m != null; }).sort(function (a, b) { return a - b; });
    if (rangos.length && tarifaHorario() == null) {
      var ahora = ahoraColombia().min;
      var proximo = rangos.find(function (m) { return m > ahora; }) ?? rangos[0];
      return { abierto: false, texto: "Cerrado", detalle: "Domicilios desde las " + horaBonita(proximo) };
    }
    return { abierto: true, texto: "Horario por confirmar", detalle: "", porConfirmar: true };
  }
  function abiertoHasta(cierre, t) {
    var faltan = cierre - t;
    return { abierto: true, texto: faltan <= 30 ? "Cierra pronto" : "Abierto",
      detalle: "Hasta las " + horaBonita(cierre), pronto: faltan <= 30 };
  }
  // ¿Puede recibir pedidos ahora?
  function abiertoAhora(r) { return estadoApertura(r).abierto; }
  // ¿Sabemos con certeza que está abierto? (tiene horario y está dentro de él)
  function abiertoSeguro(r) { var e = estadoApertura(r); return e.abierto && !e.porConfirmar; }

  // Menús del día: el desayuno y el almuerzo funcionan igual (se publican a
  // diario desde el panel → pestaña "Menú del día" y se ocultan solos al día siguiente).
  var MENUS = {
    desayuno: { campo: "desayuno", titulo: "Desayuno del día", emoji: "🍳", nombre: "desayuno", plural: "Desayunos" },
    almuerzo: { campo: "almuerzo", titulo: "Almuerzo del día", emoji: "🍲", nombre: "almuerzo", plural: "Almuerzos" },
  };
  var TIPOS_MENU = ["desayuno", "almuerzo"];

  // ¿El restaurante tiene ese menú publicado para HOY?
  // Si no tiene "fecha" (datos antiguos), se considera permanente.
  function menuVigente(r, tipo) {
    var a = r && r[MENUS[tipo].campo];
    if (!a || !a.activo) return false;
    if (a.fecha && a.fecha !== hoyISO()) return false;
    return true;
  }
  function almuerzoVigente(r) { return menuVigente(r, "almuerzo"); }

  // Registro de almuerzos armados por el cliente (items dinámicos que no
  // están en la carta fija). Clave = id del item de almuerzo.
  var almuerzosArmados = {};

  // Bandera: la hoja está mostrando la pantalla de "¡Pedido enviado!".
  var _mostrandoConfirmacion = false;

  // Busca un plato dentro de un restaurante (o un almuerzo armado).
  function findItem(restId, itemId) {
    // Primero en los almuerzos armados dinámicamente.
    if (almuerzosArmados[itemId] && almuerzosArmados[itemId].restId === restId) {
      var armado = almuerzosArmados[itemId].item;
      if (armado._base && armado._base !== itemId && !armado.foto) {
        var base = findRest(restId)?.carta.flatMap(function (sec) { return sec.items; }).find(function (it) { return it.id === armado._base; });
        if (base?.foto) return Object.assign({},armado,{foto:base.foto});
      }
      return armado;
    }
    var r = findRest(restId);
    if (!r) return null;
    for (var s = 0; s < r.carta.length; s++) {
      var items = r.carta[s].items;
      for (var i = 0; i < items.length; i++) {
        if (items[i].id === itemId) return items[i];
      }
    }
    return null;
  }

