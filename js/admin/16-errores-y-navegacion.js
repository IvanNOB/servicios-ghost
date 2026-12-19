  // Traduce errores comunes de Supabase a algo accionable para el admin.
  function mensajeErrorGuardar(ex) {
    var msg = (ex && ex.message) ? String(ex.message) : "";
    var code = ex && ex.code ? String(ex.code) : "";
    // Columna inexistente (p. ej. falta "almuerzo" en la tabla) → 400 PGRST204 / 42703
    if (code === "PGRST204" || code === "42703" || /column .* does not exist/i.test(msg) ||
        /Could not find the '.*' column/i.test(msg)) {
      return "Falta una columna en la base de datos. Ejecuta el SQL de supabase/migraciones/001_setup.sql " +
             "(o el ALTER TABLE de la columna almuerzo) en Supabase y vuelve a intentar.";
    }
    if (code === "CAMBIO_AJENO") return msg + " Recarga el panel y vuelve a intentarlo.";
    if (/No tienes permiso para editar/i.test(msg)) return msg;
    // Sesión caducada / sin permisos → RLS
    if (code === "42501" || /row-level security|JWT|not authorized|permission denied/i.test(msg)) {
      return "Tu sesión caducó o no tienes permisos. Cierra sesión y vuelve a entrar.";
    }
    return "No se pudo guardar: " + (msg || "error desconocido");
  }

  async function borrar(id) {
    var r = restaurantes.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    if (!confirm('¿Borrar "' + r.nombre + '"? Esta acción no se puede deshacer.')) return;
    try {
      await window.Store.eliminar(id);
      toast("Restaurante borrado");
      await recargarLista();
    } catch (ex) {
      toast("No se pudo borrar: " + (ex && ex.message ? ex.message : "error"), true);
    }
  }

  /* ---------- Quedarse en el panel: el logo y "atrás" nunca llevan a la tienda ---------- */
  // Ventana abierta encima (editor, menú del día, herramientas del negocio).
  function capaAbierta() {
    if (elAlmSheet && !elAlmSheet.hidden) return "alm";
    if (elAli && !elAli.hidden) return "ali";
    if (!elEditorSheet.hidden) return "editor";
    return null;
  }
  function inicioPanel() { return perfil?.rol === "admin" ? "resumen" : esAliado() && perfil.restaurante_id === "atemporal" ? "especial" : "restaurantes"; }
  function tabActual() {
    var t = document.querySelector(".tab.tab--active");
    return t ? t.getAttribute("data-tab") : inicioPanel();
  }
  // Cierra lo que esté abierto y vuelve a la primera pestaña.
  function irAlInicioPanel() {
    var c = capaAbierta();
    if (c === "editor" && !confirm("¿Salir sin guardar los cambios de este restaurante?")) return;
    if (c === "alm") cerrarPublicarAlmuerzo();
    else if (c === "ali") cerrarAli();
    else if (c === "editor") cerrarEditor();
    if (!elVistaPanel || elVistaPanel.hidden) return; // aún en la pantalla de entrar
    cambiarTab(inicioPanel());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  var elLogoPanel = document.getElementById("logoPanel");
  if (elLogoPanel) elLogoPanel.addEventListener("click", function (e) { e.preventDefault(); irAlInicioPanel(); });

  // Botón "atrás" del celular o del navegador: primero cierra lo abierto,
  // luego vuelve a la primera pestaña, y nunca sale del panel a la tienda.
  try {
    history.replaceState({ ghostPanel: "base" }, "");
    history.pushState({ ghostPanel: "panel" }, "");
  } catch (e) { /* navegador sin historial */ }
  window.addEventListener("popstate", function () {
    try { history.pushState({ ghostPanel: "panel" }, ""); } catch (e) { /* nada */ }
    if(mapaDialogo){cerrarMapaGhost();return;}
    var c = capaAbierta();
    if (c === "alm") { cerrarPublicarAlmuerzo(); return; }
    if (c === "ali") { cerrarAli(); return; }
    if (c === "editor") {
      if (confirm("¿Salir sin guardar los cambios de este restaurante?")) cerrarEditor();
      return;
    }
    if (elVistaPanel && !elVistaPanel.hidden && tabActual() !== inicioPanel()) { cambiarTab(inicioPanel()); window.scrollTo(0, 0); return; }
    toast("Estás en tu panel 👻 Para salir, toca “Cerrar sesión”.");
  });

  /* ------------------------- Pestañas ----------------------------- */
  function cambiarTab(cual, vistaVitrina) {
    var admin = perfil?.rol === "admin";
    if (cual === "laboratorio" && (!admin || perfil?.legado)) return;
    if (admin && cual === "restaurantes") {
      cual = "vitrina";
      vistaVitrina = "portada";
    }
    var activo = document.querySelector('.panel-nav [data-tab="' + cual + '"]');
    if (!activo || activo.hidden || (esAliado() && activo.closest("[data-solo-admin]"))) return;
    document.querySelectorAll(".panel-nav [data-tab]").forEach(function (t) {
      t.classList.toggle("tab--active", t === activo);
      if (t === activo) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
    $("#nombreSeccion").textContent = activo.querySelector("span").textContent;
    var paneles = { laboratorio:"tabLaboratorio", resumen:"tabResumen", repartos:"tabRepartos", clientes:"tabClientes", vitrina: "tabVitrina", especial: "tabEspecial", empaques:"tabEmpaques", restaurantes: "tabRestaurantes", almuerzos: "tabAlmuerzos", pedidos: "tabPedidos",
      ventas: "tabVentas", visitas: "tabVisitas", ajustes: "tabAjustes" };
    Object.keys(paneles).forEach(function (k) {
      if (admin && k === "restaurantes") return;
      var el = document.getElementById(paneles[k]);
      if (el) el.hidden = k !== cual;
    });
    if (admin) {
      document.body.classList.remove("ga-menu-open");
      $("#gaMenu")?.setAttribute("aria-expanded", "false");
      if (cual === "vitrina") {
        gaVitrinaVista = vistaVitrina || "portada";
        seleccionarVitrinaGeneral();
      }
    }
    if (cual === "especial" && restPorId("atemporal")) pintarEspecialAliado();
    if (cual === "empaques") pintarEmpaques();
    if (cual === "almuerzos") pintarAlmuerzos();
    if (["resumen","repartos","clientes"].includes(cual) && !(cual==="resumen" && elVistaPanel.hidden)) cargarOperacion(cual, $("#"+paneles[cual]));
    if (cual === "ventas") { cargarVentas(); prepararInforme(); }
    if (cual === "visitas") cargarVisitas();
    if (cual === "ajustes") { pintarHorariosRapidos(); pintarAjustes(); }
    if (cual === "pedidos") recargarPedidos();
    if (cual === "laboratorio") window.GhostLabAdmin?.abrir($("#tabLaboratorio"));
    else window.GhostLabAdmin?.cerrar();
  }

