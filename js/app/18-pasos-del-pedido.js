  /* ------------------------ Pasos de "Tu pedido" ------------------------ */
  // La hoja del pedido va en tres pasos: Carrito, Entrega y Resumen. Los tres
  // están siempre en la misma hoja y el formulario es uno solo, así que lo que
  // el cliente escribe no se pierde al moverse entre pasos.
  var pasoPedido = 1;
  var NOMBRES_PASOS = ["Carrito", "Entrega", "Resumen"];
  function pestanasPedidoHTML() {
    return '<nav class="pedido-pasos" aria-label="Pasos del pedido">' + NOMBRES_PASOS.map(function (n, i) {
      return '<button type="button" data-paso-ir="' + (i + 1) + '"' + (pasoPedido === i + 1 ? ' aria-current="step"' : "") + "><b>" + (i + 1) + "</b> " + n + "</button>";
    }).join("") + "</nav>";
  }
  function irAPasoPedido(n) {
    pasoPedido = Math.min(3, Math.max(1, Number(n) || 1));
    elSheetBody.dataset.paso = pasoPedido;
    elSheetBody.querySelectorAll(".pedido-pasos [data-paso-ir]").forEach(function (b) {
      if (Number(b.dataset.pasoIr) === pasoPedido) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    var panel = elSheet.querySelector(".sheet__panel") || elSheetBody;
    panel.scrollTop = 0;
    elSheetBody.scrollTop = 0;
    var primero = elSheetBody.querySelector('[data-paso-de="' + pasoPedido + '"] input:not([type=hidden]), [data-paso-de="' + pasoPedido + '"] button');
    if (primero && pasoPedido > 1) primero.focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#sheetBody [data-paso-ir]");
    if (b) { e.preventDefault(); irAPasoPedido(b.dataset.pasoIr); }
  });
