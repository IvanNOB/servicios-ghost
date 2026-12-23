  /* ---------------- Nombres claros y productos con licor ---------------- */
  // Sección de la carta donde está un plato (o el plato base si lleva opciones).
  function seccionDe(restId, it) {
    var ids = [it && it._base, it && it.id].filter(Boolean);
    var sec = findRest(restId)?.carta.find(function (s) {
      return s.items.some(function (x) { return ids.includes(x.id); });
    });
    return sec ? sec.sec : "";
  }
  function nombrePlato(restId, it) {
    return it._almuerzo ? it.n : window.GhostNegocios.nombreClaro(seccionDe(restId, it), it.n);
  }
  function cartaConLicor(r) {
    return r.carta.some(function (s) { return s.items.some(function (it) { return window.GhostNegocios.llevaLicor(s.sec, it); }); });
  }
  function pedidoConLicor() {
    return groupedCart().some(function (g) {
      return g.items.some(function (x) { return window.GhostNegocios.llevaLicor(seccionDe(g.rest.id, x.item), x.item); });
    });
  }
  var AVISO_LICOR = '<p class="aviso-licor">El exceso de alcohol es perjudicial para la salud. Prohíbese el expendio de bebidas embriagantes a menores de edad.</p>';

