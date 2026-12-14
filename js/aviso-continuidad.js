/* El aviso puede cerrarse sin afectar pedidos, cartas ni navegación. */
(function () {
  "use strict";
  var aviso = document.getElementById("sgContinuidad");
  var cerrar = document.getElementById("sgContinuidadCerrar");
  if (!aviso || !cerrar) return;
  cerrar.addEventListener("click", function () {
    aviso.hidden = true;
  });
}());
