  /* ------------------------ Domicilio por barrio ------------------------ */
  // Lista configurada en el panel (Ajustes → Domicilios). Vacía = el
  // domicilio se confirma por WhatsApp, como siempre.
  function barriosDomicilio() {
    var d = AJUSTES.domicilios;
    return d && Array.isArray(d.barrios) ? d.barrios.filter(function (b) { return b && b.n; }) : [];
  }
  // Rangos de hora con tarifa propia: [{ desde:"18:00", hasta:"23:30", p:5000 }].
  function horariosDomicilio() {
    var d = AJUSTES.domicilios;
    return d && Array.isArray(d.horarios)
      ? d.horarios.filter(function (h) { return h && h.desde && h.hasta; })
      : [];
  }
  function minutosDeHora(txt) {
    var m = String(txt || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    var h = Number(m[1]), mi = Number(m[2]);
    return h > 23 || mi > 59 ? null : h * 60 + mi;
  }
  function minutosAhoraColombia() {
    try {
      var s = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Bogota", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
      return minutosDeHora(s);
    } catch (e) {
      var d = new Date(Date.now() - 5 * 3600000);
      return d.getUTCHours() * 60 + d.getUTCMinutes();
    }
  }
  // Tarifa del horario que aplica ahora (o null si ninguno).
  function tarifaHorario() {
    var ahora = minutosAhoraColombia(), lista = horariosDomicilio();
    if (ahora == null || !lista.length) return null;
    for (var i = 0; i < lista.length; i++) {
      var d = minutosDeHora(lista[i].desde), h = minutosDeHora(lista[i].hasta);
      if (d == null || h == null) continue;
      // Los rangos pueden cruzar la medianoche (ej. 18:00 → 02:00).
      var dentro = h >= d ? (ahora >= d && ahora <= h) : (ahora >= d || ahora <= h);
      if (dentro) return Number(lista[i].p) || 0;
    }
    return null;
  }
  var BARRIO_OTRO = "__otro__";
  function tarifaBarrio(nombre) {
    var lista = barriosDomicilio();
    for (var i = 0; i < lista.length; i++) if (lista[i].n === nombre) return Number(lista[i].p) || 0;
    return null; // no está en la lista: se confirma
  }
  // Lo que se cobra de domicilio: manda el horario; si no, el barrio.
  function tarifaDomicilio(nombre) {
    var horario = tarifaHorario();
    if (horario != null) return horario;
    return nombre ? tarifaBarrio(nombre) : null;
  }

  // Lo que el cliente ve antes de dar su dirección: "Domicilio $ 3.000".
  function domicilioVisible() {
    var ahora = tarifaHorario();
    if (ahora != null) return "Domicilio " + (ahora > 0 ? money(ahora) : "gratis");
    var precios = barriosDomicilio().map(function (b) { return Number(b.p) || 0; });
    return precios.length ? "Domicilio desde " + money(Math.min.apply(null, precios)) : "";
  }

  // En el inicio, antes de escoger: cuánto cuesta el domicilio.
  function pintarDomicilioInicio() {
    var el = $("#domicilioInicio"), texto = domicilioVisible();
    if (!texto) {
      var precios = horariosDomicilio().map(function (h) { return Number(h.p) || 0; });
      if (precios.length) texto = "Domicilio desde " + money(Math.min.apply(null, precios));
    }
    el.hidden = !texto || enModoFiltro();
    el.innerHTML = texto ? iconoInicio("envio") + "<span>" + esc(texto) + "</span>" : "";
  }

  // Código del pedido que se está armando (el mismo para copiar y enviar).
  var codigoActual = null, enviandoPedido = false;
  ["click","change","submit","keydown"].forEach(t=>document.addEventListener(t,function(e){if(enviandoPedido){e.preventDefault();e.stopImmediatePropagation();}},true));
  function codigoPedido() {
    if (!codigoActual) {
      codigoActual = window.Store && window.Store.nuevoCodigo
        ? window.Store.nuevoCodigo()
        : "GH-" + Date.now().toString(36).toUpperCase().slice(-6);
    }
    return codigoActual;
  }
  function urlSeguimiento(codigo) {
    return location.origin + location.pathname + "#pedido=" + encodeURIComponent(codigo);
  }

