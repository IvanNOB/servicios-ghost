/* =====================================================================
   Servicios Ghost — Funciones comunes
   ---------------------------------------------------------------------
   Un solo lugar para lo que usan la tienda (js/app/) y el panel
   (js/admin/). Antes de crear una utilidad nueva, revisa si ya está aquí.
   ===================================================================== */
window.GhostComun = (function () {
  "use strict";

  // Formatea pesos colombianos sin decimales: 12000 -> "$12.000"
  var pesos = null;
  try {
    pesos = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
  } catch (e) { /* navegador viejo: se usa el respaldo */ }
  function money(n) {
    if (pesos) return pesos.format(n);
    return "$" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  // Escapa texto antes de ponerlo dentro de HTML.
  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // "Atemporal Coffee" -> "AC"
  function iniciales(nombre) {
    return String(nombre).split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (w) { return w[0]; }).join("").toUpperCase();
  }

  // "Arroz Chino" -> "arroz-chino". Si no queda nada, usa el respaldo.
  function slug(txt, respaldo) {
    return String(txt).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || respaldo || "x";
  }

  // Fecha YYYY-MM-DD en Colombia, sin importar la zona del aparato.
  function fechaColombia(d) {
    d = d || new Date();
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    } catch (e) {
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }
  }
  function hoyISO() { return fechaColombia(); }

  // ¿La promoción propia del negocio sigue activa hoy?
  function promoVigente(r) {
    var p = r && r.promo;
    return !!(p && p.texto && (!p.hasta || p.hasta >= hoyISO()));
  }

  // Deja máximo `tope` elementos de cada local, sin cambiar el orden.
  function limitarPorLocal(lista, tope, localDe) {
    var usados = {};
    return lista.filter(function (x) {
      var id = localDe(x);
      usados[id] = (usados[id] || 0) + 1;
      return usados[id] <= tope;
    });
  }

  // Última versión buena que llegó de la nube, guardada en el aparato: la tienda
  // abre con ella al instante y se pone al día por detrás.
  function leerCopia(clave, maxDias) {
    try {
      var c = JSON.parse(localStorage.getItem("ghost-copia-" + clave));
      return c && Date.now() - c.t < maxDias * 86400000 ? c.v : null;
    } catch (e) { return null; }
  }
  function guardarCopia(clave, valor) {
    try { localStorage.setItem("ghost-copia-" + clave, JSON.stringify({ t: Date.now(), v: valor })); }
    catch (e) { /* sin espacio o modo privado: se sigue usando la nube */ }
  }

  return { leerCopia: leerCopia, guardarCopia: guardarCopia, money: money, esc: esc, iniciales: iniciales, slug: slug, fechaColombia: fechaColombia,
    hoyISO: hoyISO, promoVigente: promoVigente, limitarPorLocal: limitarPorLocal };
})();
