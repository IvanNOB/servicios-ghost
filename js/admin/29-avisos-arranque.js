  /* ------------------- Avisos de pedidos nuevos ------------------- */
  var LS_AVISOS = "ghost_admin_avisos";
  var avisos = { on: false, vistos: null, timer: null, ctx: null, tituloBase: document.title };
  try { avisos.on = localStorage.getItem(LS_AVISOS) === "1"; } catch (e) { /* nada */ }

  function pintarBotonAvisos() {
    var b = $("#btnAvisos");
    if (!b) return;
    b.hidden = false;
    b.textContent = avisos.on ? "🔔 Avisos activos" : "🔕 Activar avisos";
    b.classList.toggle("btn-avisos--on", avisos.on);
  }

  function iniciarAvisos() {
    pintarBotonAvisos();
    sondearPedidos();
    if (avisos.timer) clearInterval(avisos.timer);
    avisos.timer = setInterval(sondearPedidos, 20000);
    window.addEventListener("focus", function () { document.title = avisos.tituloBase; });
  }

  function alternarAvisos() {
    avisos.on = !avisos.on;
    try { localStorage.setItem(LS_AVISOS, avisos.on ? "1" : "0"); } catch (e) { /* nada */ }
    if (avisos.on) {
      sonar(); // el primer sonido necesita un toque del usuario para desbloquear el audio
      if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
      toast("Te avisaremos con sonido cuando llegue un pedido. Deja esta pestaña abierta.");
    }
    pintarBotonAvisos();
  }

  // "Ding-dong" generado (no necesita archivos de audio).
  function sonar() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      avisos.ctx = avisos.ctx || new AC();
      var ctx = avisos.ctx;
      if (ctx.state === "suspended") ctx.resume();
      [[880, 0], [660, 0.22], [880, 0.6], [660, 0.82]].forEach(function (n) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, ctx.currentTime + n[1]);
        g.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + n[1] + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + n[1] + 0.35);
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + n[1]); o.stop(ctx.currentTime + n[1] + 0.4);
      });
    } catch (e) { /* sin audio */ }
  }

  // Cada 20 segundos: solo la última semana y lo justo para avisar, para no gastar datos.
  async function sondearPedidos() {
    var lista;
    try { lista = await window.Store.listarPedidos("recibido", desdeRango("7"), "id,codigo,total,creado_en,nombre:cliente->>nombre"); } catch (e) { return; }
    var badge = $("#badgePedidos");
    // Mientras la pestaña de Pedidos no está abierta, la insignia cuenta los
    // pendientes del rango de fechas elegido (si no, la pone pintarPedidos).
    var panelPed = document.getElementById("tabPedidos");
    if (badge && panelPed && panelPed.hidden) {
      var pendientes = filtrarPorFecha(lista).length;
      badge.hidden = !pendientes;
      badge.textContent = String(pendientes);
    }
    var ids = {};
    lista.forEach(function (p) { ids[p.id] = true; });
    if (avisos.vistos) {
      var nuevos = lista.filter(function (p) { return !avisos.vistos[p.id]; });
      if (nuevos.length) {
        var txt = nuevos.length === 1
          ? "Pedido nuevo " + (nuevos[0].codigo || "") + " · " + (nuevos[0].nombre || "") + " · " + money(nuevos[0].total || 0)
          : nuevos.length + " pedidos nuevos";
        toast("🛎️ " + txt);
        if (avisos.on) {
          sonar();
          if (document.hidden || !document.hasFocus()) document.title = "(" + nuevos.length + ") 🛎️ Pedido nuevo · Ghost";
          if ("Notification" in window && Notification.permission === "granted") {
            try { new Notification("🛎️ Servicios Ghost", { body: txt, icon: "assets/icon-192.png", tag: "pedido-nuevo" }); }
            catch (e) { /* algunos celulares no permiten notificaciones desde la página */ }
          }
        }
        var tabP = $("#tabPedidos");
        if (tabP && !tabP.hidden) recargarPedidos();
        if(perfil?.rol==="admin" && tabActual()==="resumen")cargarOperacion("resumen",$("#tabResumen"));
      }
    }
    avisos.vistos = ids;
  }

  /* --------------------------- Arranque --------------------------- */
  (async function init() {
    if (!window.Store || !window.Store.supabaseDisponible()) {
      mostrar("config");
      // Si la configuración está pero la conexión no cargó, casi siempre es el
      // navegador o un programa del computador bloqueándola (no falta configurar nada).
      var configurado = typeof SUPABASE_URL === "string" && /^https:\/\//.test(SUPABASE_URL) && !/xxxx/.test(SUPABASE_URL);
      if (configurado && typeof window.supabase === "undefined") {
        var av = document.getElementById("avisoConfig");
        if (av) av.innerHTML =
          '<h2 class="panel__title">No pudimos conectar desde este navegador</h2>' +
          '<p class="muted">El panel no logró cargar la conexión. Casi siempre es un <strong>bloqueador de anuncios</strong>, ' +
          "el <strong>antivirus</strong> o un <strong>navegador desactualizado</strong>. Prueba así:</p>" +
          '<ol class="muted" style="line-height:1.7">' +
            "<li>Abre esta página en <strong>Google Chrome</strong> actualizado (o Edge).</li>" +
            "<li>Si tienes un bloqueador de anuncios (AdBlock, uBlock…), desactívalo para esta página.</li>" +
            "<li>Prueba en una <strong>ventana de incógnito</strong> (Ctrl + Shift + N).</li>" +
            "<li>Si estás en una red de oficina o colegio, prueba con otra red o con los datos del celular.</li>" +
          "</ol>" +
          '<button type="button" class="btn-primary" onclick="location.reload()">Volver a intentar</button>';
      }
      return;
    }
    enlazarLogin();
    try {
      await iniciarPanel();
    } catch (ex) {
      mostrar("login");
      var le = $("#loginError");
      if (le) le.textContent = errorEntrada(ex);
    }
  })();
})();
