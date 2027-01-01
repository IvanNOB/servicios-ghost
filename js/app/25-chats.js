  /* ----------------------------- Ghost Chat ------------------------------ */
  // Botón "Chat" de la barra de abajo: los locales que ya atienden por Ghost Chat.
  // Al tocar uno se abre su carta y su conversación (js/ghost-chat-integracion.js).
  // Los demás se atienden por el WhatsApp de Servicios Ghost.
  var chatDisponible = {};
  function chatsHTML() {
    var conChat = DATA.filter(function (r) { return chatDisponible[r.id] === true; });
    var pendientes = DATA.some(function (r) { return chatDisponible[r.id] === undefined; });
    return (conChat.map(function (r) {
      return '<button type="button" class="sg-fila sg-fila--chat" data-abrir-chat="' + esc(r.id) + '"><span class="sg-fila__foto">' + visualLocal(r) +
        "</span><span><strong>" + esc(r.nombre) + "</strong><small>Iniciar conversación</small></span>" +
        '<span class="sg-chevron" aria-hidden="true">›</span></button>';
    }).join("") || (pendientes ? '<p class="sg-vacio" role="status">Buscando locales con chat…</p>' : "")) +
      '<a class="sg-fila sg-fila--chat" href="https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent("Hola Servicios Ghost, quiero hacer un pedido.") +
      '" target="_blank" rel="noopener"><span class="sg-fila__foto"><img src="assets/inicio/ghost.webp" alt="" decoding="async"></span>' +
      "<span><strong>Servicios Ghost</strong><small>WhatsApp para cualquier local</small></span>" +
      '<span class="sg-chevron" aria-hidden="true">›</span></a>';
  }
  function revisarChats() {
    var faltan = DATA.filter(function (r) { return chatDisponible[r.id] === undefined; });
    if (!faltan.length || typeof SUPABASE_URL === "undefined") {
      faltan.forEach(function (r) { chatDisponible[r.id] = false; });
      return Promise.resolve();
    }
    return Promise.all(faltan.map(function (r) {
      return fetch(SUPABASE_URL + "/rest/v1/rpc/ghost_chat_disponible", {
        method: "POST", headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ p_restaurante: r.id }), cache: "no-store"
      }).then(function (res) { return res.ok ? res.json() : false; })
        .then(function (ok) { chatDisponible[r.id] = ok === true; })
        .catch(function () { chatDisponible[r.id] = false; });
    }));
  }
  function abrirChatDe(id) {
    if (dialogoExplorar.open) dialogoExplorar.close();
    location.hash = "r=" + id;
    var intentos = 0;
    (function esperar() {
      var b = document.querySelector("#vistaCarta .gc-carta-launch");
      if (b) { b.click(); return; }
      if (++intentos < 40) setTimeout(esperar, 100);
    })();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-abrir-chat]");
    if (b) { e.preventDefault(); abrirChatDe(b.dataset.abrirChat); }
  });
