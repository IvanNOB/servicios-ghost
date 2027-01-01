  /* ---------------------- Calificaciones de los locales ------------------- */
  // Reales: el cliente califica su pedido entregado desde el seguimiento
  // (supabase/migraciones/020_calificaciones.sql). La tienda muestra el promedio
  // de un local solo cuando ya tiene 5 calificaciones o más. Se guarda en el
  // celular para pintarlo al abrir, y se actualiza por detrás.
  var LS_CALIF = "ghost_calificaciones_v1", LS_CALIFICADOS = "ghost_calificados_v1";
  var CALIFICACIONES = leerLS(LS_CALIF, {}) || {};

  function promedioTexto(c) { return c.promedio.toFixed(1).replace(".", ","); }
  function calificacionHTML(r, clase) {
    var c = CALIFICACIONES[r.id];
    if (!c || !(c.total >= 5) || !isFinite(c.promedio)) return "";
    return '<span class="sg-calif ' + (clase || "") + '" role="img" aria-label="' + esc("Calificación " + promedioTexto(c) + " de 5, de " + c.total + " clientes") + '">' +
      iconoInicio("estrella") + esc(promedioTexto(c)) + "</span>";
  }
  function cargarCalificaciones() {
    if (!window.Store || typeof window.Store.promediosCalificaciones !== "function") return;
    window.Store.promediosCalificaciones().then(function (m) {
      if (!m || JSON.stringify(m) === JSON.stringify(CALIFICACIONES)) return;
      CALIFICACIONES = m;
      escribirLS(LS_CALIF, m);
      if (!elVistaInicio.hidden) renderGrid();
      else if (vistaActual && findRest(vistaActual)) { var y = window.scrollY; abrirCarta(vistaActual); window.scrollTo(0, y); }
    }).catch(function () {});
  }

  // En el seguimiento de un pedido entregado: 5 estrellas que guardan la calificación.
  function yaCalificado(codigo) { return (leerLS(LS_CALIFICADOS, []) || []).includes(codigo); }
  function calificarHTML(codigo) {
    if (yaCalificado(codigo)) return '<p class="sg-calificado">Gracias por calificar tu pedido.</p>';
    if (!/^GH-[A-Z0-9]{10}$/.test(codigo)) {
      return '<p>¿Cómo estuvo el servicio?</p><div class="sg-estrellas">' + [1, 2, 3, 4, 5].map(function (n) {
        var msg = "Mi calificación para el pedido " + codigo + " es " + n + " de 5 estrellas.";
        return '<a href="https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener" aria-label="Calificar con ' + n + ' de 5 por WhatsApp">' + iconoInicio("estrella") + "</a>";
      }).join("") + "</div><small>Envía tu calificación por WhatsApp.</small>";
    }
    return '<p>¿Cómo estuvo tu pedido?</p><div class="sg-estrellas" role="group" aria-label="Calificar el pedido">' + [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" data-calificar="' + n + '" aria-label="Calificar con ' + n + ' de 5">' + iconoInicio("estrella") + "</button>";
    }).join("") + "</div><small>Tu calificación se suma al promedio del local.</small>";
  }
  function marcarCalificado(codigo) {
    var lista = (leerLS(LS_CALIFICADOS, []) || []).filter(function (c) { return c !== codigo; });
    escribirLS(LS_CALIFICADOS, [codigo].concat(lista).slice(0, 30));
  }
  async function enviarCalificacion(boton) {
    var caja = boton.closest(".sg-calificar");
    var codigo = caja && caja.dataset.codigo;
    if (!codigo) return;
    var n = Number(boton.dataset.calificar);
    caja.querySelectorAll("[data-calificar]").forEach(function (b, i) { b.disabled = true; b.classList.toggle("sg-estrella--on", i < n); });
    try {
      await window.Store.calificarPedido(codigo, n);
      marcarCalificado(codigo);
      caja.innerHTML = '<p class="sg-calificado">Gracias. Tu calificación ayuda a otros clientes a elegir.</p>';
    } catch (e) {
      if (/ya fue calificado/i.test(e.message)) { marcarCalificado(codigo); caja.innerHTML = '<p class="sg-calificado">Este pedido ya fue calificado. Gracias.</p>'; return; }
      caja.querySelectorAll("[data-calificar]").forEach(function (b) { b.disabled = false; b.classList.remove("sg-estrella--on"); });
      toast(e.message || "No se pudo guardar la calificación. Intenta de nuevo.");
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-calificar]");
    if (b && !b.disabled) enviarCalificacion(b);
  });
