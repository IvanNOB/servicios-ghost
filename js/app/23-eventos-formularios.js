  function actualizarResumenEditor(campo) {
    var editor = campo.closest("[data-editor-key]");
    if (!editor) return;
    var atemporal = elSheet.hasAttribute("data-atemporal");
    var resumen = resumenPersonalizacion(editor.dataset.editorKey, atemporal);
    editor.querySelector("[data-editor-resumen]").textContent = resumen;
    editor.querySelector("[data-editor-accion]").textContent = !atemporal && resumen ? "Editar" : "Personalizar";
    if (atemporal) editor.querySelector("[data-contador-atemporal]").textContent = campo.value.length + "/" + ATEMPORAL_TEXTO_MAX;
  }

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute("data-tarj")) return;
    var k = t.getAttribute("data-tarj");
    var i = Number(t.getAttribute("data-tarj-i")) || 0;
    var lista = Array.isArray(tarjetasCart[k]) ? tarjetasCart[k] : (tarjetasCart[k] = []);
    var o = lista[i] || (lista[i] = {});
    o[t.getAttribute("data-campo-t")] = t.value;
    if (t.getAttribute("data-campo-t") === "msg") {
      var n = t.parentNode.querySelector(".cart-tarj__n");
      if (n) n.textContent = t.value.length + "/" + n.getAttribute("data-max");
    }
    guardarTarjetas();
    actualizarResumenEditor(t);
  });

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !t.hasAttribute || !t.hasAttribute("data-nota")) return;
    if (elSheet.hasAttribute("data-atemporal")) t.value = textoAtemporal(t.value);
    notasCart[t.getAttribute("data-nota")] = t.value.slice(0, t.maxLength);
    guardarNotas();
    actualizarResumenEditor(t);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target && e.target.hasAttribute && e.target.hasAttribute("data-nota")) { e.preventDefault(); e.target.blur(); }
  });

  // Cuando cambia una opción del almuerzo, actualizamos los grupos condicionales
  // (ej: mostrar/ocultar "Sopa" según se elija "Completo" o "Sin sopa").
  document.addEventListener("change", function (e) {
    var caja = e.target && e.target.closest && e.target.closest("[data-menu-box]");
    if (caja) actualizarVisibilidadMenu(caja);
  });

  // En los grupos de "elige 1", tocar otra vez la opción marcada la quita
  // (un botón de radio normal no se puede desmarcar).
  var _radioYaMarcado = null;
  function radioDeMenu(t) {
    var op = t && t.closest && t.closest("[data-menu-box] .alm-op");
    var i = op && op.querySelector('input[type="radio"]');
    return i && !i.disabled ? i : null;
  }
  // Antes del clic: ¿la opción ya estaba marcada?
  ["pointerdown", "keydown"].forEach(function (tipo) {
    document.addEventListener(tipo, function (e) {
      if (tipo === "keydown" && e.key !== " " && e.key !== "Enter") return;
      var i = radioDeMenu(e.target);
      _radioYaMarcado = i && i.checked ? i : null;
    }, true);
  });
  document.addEventListener("click", function (e) {
    var i = e.target;
    if (!i || i.type !== "radio" || !i.closest || !i.closest("[data-menu-box]")) return;
    if (_radioYaMarcado === i) {
      i.checked = false;
      i.dispatchEvent(new Event("change", { bubbles: true }));
    }
    _radioYaMarcado = null;
  });

  // Buscador dentro de la carta de un restaurante
  var _cartaTimer = null;
  document.addEventListener("input", function (e) {
    if (!e.target || e.target.id !== "buscaCarta") return;
    var v = e.target.value;
    clearTimeout(_cartaTimer);
    _cartaTimer = setTimeout(function () {
      filtrarCarta(v);
      var nav = document.getElementById("cartaNav");
      // Que los resultados queden justo debajo del buscador.
      if (v && nav && nav.getBoundingClientRect().top > (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--alto-header"), 10) || 64) + 2) {
        window.scrollTo({ top: nav.getBoundingClientRect().top + window.scrollY - ((parseInt(getComputedStyle(document.documentElement).getPropertyValue("--alto-header"), 10) || 64)), behavior: "smooth" });
      }
    }, 100);
  });

  // Buscador
  var _busqTimer = null;
  elBuscador.addEventListener("input", function (e) {
    termino = e.target.value;
    var limpiar = document.getElementById("buscadorLimpiar");
    if (limpiar) limpiar.hidden = !termino;
    if (vistaActual) irAInicio();
    clearTimeout(_busqTimer);
    _busqTimer = setTimeout(actualizarVista, 120);
  });
  elBuscador.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); elBuscador.blur(); irAResultados(); }
  });
  var _limpiarBtn = document.getElementById("buscadorLimpiar");
  if (_limpiarBtn) _limpiarBtn.addEventListener("click", function () {
    elBuscador.value = ""; termino = ""; _limpiarBtn.hidden = true; actualizarVista(); elBuscador.focus();
  });

  // Cerrar con Escape (teclado)
  document.addEventListener("keydown", function (e) {
    var visor = document.getElementById("fotoVisor");
    if (e.key === "Escape" && visor && !visor.hidden) { cerrarFoto(); return; }
    if (e.key === "Escape" && elMenuSheet && !elMenuSheet.hidden) { cerrarMenuVentana(); return; }
    if (e.key === "Escape" && elTrack && !elTrack.hidden) { cerrarSeguimiento(); return; }
    if (e.key === "Escape" && !elSheet.hidden) closeSheet();
  });

