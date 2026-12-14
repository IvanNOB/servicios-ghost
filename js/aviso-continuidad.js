/* Mostrar el comunicado una vez por carga de pagina, sin alterar la navegacion. */
(function () {
  "use strict";
  var aviso = document.getElementById("sgContinuidad");
  var cerrar = document.getElementById("sgContinuidadCerrar");
  var continuar = document.getElementById("sgContinuidadContinuar");
  if (!aviso || !cerrar || !continuar || typeof aviso.showModal !== "function") return;
  function cerrarAviso() { if (aviso.open) aviso.close(); }
  cerrar.addEventListener("click", cerrarAviso);
  continuar.addEventListener("click", cerrarAviso);
  if (!aviso.open) aviso.showModal();
}());
