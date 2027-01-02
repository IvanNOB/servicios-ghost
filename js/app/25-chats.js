  /* ----------------------------- Ghost Chat ------------------------------ */
  // Botón "Chat" de la barra de abajo: bandeja como la vitrina de Ivan (buscador,
  // "Todos" / "Sin leer", último mensaje, hora y contador). Solo lee: los mensajes se
  // escriben en ghost-chat.html, que se abre encima de la carta (js/ghost-chat-integracion.js).
  // La sesión de invitado la crea ese chat; si el celular no tiene una, la bandeja
  // muestra los locales con "Iniciar conversación" y no crea cuentas.
  var chatDisponible = {};
  var chatResumen = {};          // id del local -> { texto, lado, en, sinLeer }
  var chatFiltro = "todos", chatBusqueda = "";
  var chatCliente = null, chatLeyendo = null;
  var CHAT_LLAVE = "ghost-chat-invitado-auth-v1";

  function clienteChat() {
    if (chatCliente) return chatCliente;
    if (!window.supabase || typeof SUPABASE_URL === "undefined") return null;
    try { if (!localStorage.getItem(CHAT_LLAVE)) return null; } catch (e) { return null; }
    // Misma llave que el chat: comparten la sesión y el candado del navegador al renovarla.
    chatCliente = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { storageKey: CHAT_LLAVE, detectSessionInUrl: false, persistSession: true, autoRefreshToken: false }
    });
    return chatCliente;
  }
  function localesConChat() {
    return DATA.filter(function (r) { return chatDisponible[r.id] === true; });
  }
  function totalSinLeer() {
    return localesConChat().reduce(function (s, r) { return s + ((chatResumen[r.id] || {}).sinLeer || 0); }, 0);
  }
  function horaChat(fecha) {
    var d = new Date(fecha), zona = { timeZone: "America/Bogota" };
    if (isNaN(d)) return "";
    if (d.toLocaleDateString("es-CO", zona) !== new Date().toLocaleDateString("es-CO", zona))
      return d.toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "numeric", month: "short" }).replace(".", "");
    return d.toLocaleTimeString("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s+/g, " ");
  }
  function filaChat(r) {
    var c = chatResumen[r.id], n = c ? c.sinLeer : 0;
    var linea = c ? (c.lado === "cliente" ? "Tú · " : "") + (c.texto || "Fotografía") : "Iniciar conversación";
    return '<button type="button" class="sg-conversa' + (n ? " sg-conversa--nueva" : "") + '" data-abrir-chat="' + esc(r.id) +
      '" aria-label="Hablar con ' + esc(r.nombre) + (n ? ", " + n + " sin leer" : "") + '"><span class="sg-conversa__logo">' + visualLocal(r) + "</span>" +
      '<span class="sg-conversa__texto"><span><strong>' + esc(nombreCorto(r)) + "</strong>" + (c && c.en ? "<time>" + esc(horaChat(c.en)) + "</time>" : "") + "</span>" +
      "<span><small>" + esc(linea) + "</small>" + (n ? "<b>" + n + "</b>" : "") + "</span></span></button>";
  }
  function listaChatsHTML() {
    var q = norm(chatBusqueda.trim());
    var lista = localesConChat().filter(function (r) {
      return (chatFiltro !== "sinleer" || (chatResumen[r.id] || {}).sinLeer) &&
        q.split(/\s+/).every(function (w) { return norm(r.nombre + " " + (r.cat || "")).includes(w); });
    }).sort(function (a, b) {
      return String((chatResumen[b.id] || {}).en || "").localeCompare(String((chatResumen[a.id] || {}).en || ""));
    });
    if (lista.length) return lista.map(filaChat).join("");
    if (DATA.some(function (r) { return chatDisponible[r.id] === undefined; })) return '<p class="sg-vacio" role="status">Buscando locales con chat…</p>';
    return '<div class="sg-vacio sg-vacio--chat"><strong>' + (q ? "Sin coincidencias" : chatFiltro === "sinleer" ? "Estás al día" : "Aún no hay locales con chat") + "</strong>" +
      (q || chatFiltro === "sinleer" ? '<button type="button" class="sg-secundario" data-chat-filtro="todos">Ver todos los locales</button>' : "") + "</div>";
  }
  function chatsHTML() {
    var n = totalSinLeer();
    return '<label class="sg-chat-buscar"><svg class="sg-icon" aria-hidden="true"><use href="#sg-buscar"/></svg>' +
      '<input type="search" id="chatBuscar" placeholder="Buscar un local" aria-label="Buscar conversación" value="' + esc(chatBusqueda) + '"></label>' +
      '<div class="sg-chat-filtros" role="group" aria-label="Conversaciones">' +
      '<button type="button" data-chat-filtro="todos" aria-pressed="' + (chatFiltro === "todos") + '">Todos</button>' +
      '<button type="button" data-chat-filtro="sinleer" aria-pressed="' + (chatFiltro === "sinleer") + '">Sin leer' + (n ? " · " + n : "") + "</button></div>" +
      '<div id="chatLista">' + listaChatsHTML() + "</div>" +
      '<a class="sg-conversa sg-conversa--wa" href="https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent("Hola Servicios Ghost, quiero hacer un pedido.") +
      '" target="_blank" rel="noopener"><span class="sg-conversa__logo"><img src="assets/inicio/ghost.webp" alt="" decoding="async"></span>' +
      '<span class="sg-conversa__texto"><span><strong>Servicios Ghost</strong></span><span><small>WhatsApp para cualquier local</small></span></span></a>';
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
  // Último mensaje y no leídos de cada local, con la sesión de invitado del celular.
  function leerBandejas() {
    var sb = clienteChat();
    if (!sb) return Promise.resolve();
    return sb.auth.getSession().then(function (r) {
      if (!r.data || !r.data.session) return;
      return Promise.all(localesConChat().map(function (local) {
        return sb.rpc("ghost_chat_bandeja", { p_restaurante: local.id }).then(function (res) {
          var fila = !res.error && Array.isArray(res.data) ? res.data[0] : null;
          if (!fila || !fila.ultimo_en) { delete chatResumen[local.id]; return; }
          chatResumen[local.id] = { texto: fila.ultimo || "", lado: fila.ultimo_lado, en: fila.ultimo_en, sinLeer: Number(fila.sin_leer) || 0 };
        }, function () {});
      }));
    }).catch(function () {});
  }
  function pintarAvisoChat() {
    var n = totalSinLeer();
    document.querySelectorAll('.sg-dock [data-destino="chats"]').forEach(function (b) {
      b.dataset.cantidad = n ? String(n) : "";
      b.setAttribute("aria-label", n ? "Chat, " + n + " sin leer" : "Chat");
    });
  }
  function enChats() {
    var u = recorrido[recorrido.length - 1];
    return dialogoExplorar.open && u && u.vista === "chats";
  }
  function actualizarChats() {
    if (MODO_PANEL || document.hidden) return Promise.resolve();
    if (chatLeyendo) return chatLeyendo;
    chatLeyendo = revisarChats().then(leerBandejas).then(function () {
      chatLeyendo = null;
      pintarAvisoChat();
      if (enChats() && document.activeElement?.id !== "chatBuscar") pintarExplorador();
    });
    return chatLeyendo;
  }
  // En "Pedidos": un botón por cada local del pedido que atiende por Ghost Chat.
  function chatPedidoHTML(p) {
    var nombres = (Array.isArray(p.items) ? p.items : []).map(function (x) { return x.restaurante; });
    return localesConChat().filter(function (r) { return nombres.includes(r.nombre); }).map(function (r) {
      var n = (chatResumen[r.id] || {}).sinLeer;
      return '<button type="button" class="sg-conversa sg-conversa--pedido" data-abrir-chat="' + esc(r.id) + '"><span class="sg-conversa__logo">' + visualLocal(r) + "</span>" +
        '<span class="sg-conversa__texto"><span><strong>Hablar con ' + esc(nombreCorto(r)) + "</strong>" + (n ? "<b>" + n + "</b>" : "") + "</span>" +
        "<span><small>Pregunta por tu pedido en Ghost Chat</small></span></span></button>";
    }).join("");
  }
  function abrirChatDe(id) {
    if (dialogoExplorar.open) dialogoExplorar.close();
    if (elTrack && !elTrack.hidden) cerrarSeguimiento(true);
    if (chatResumen[id]) chatResumen[id].sinLeer = 0;   // el chat los marca leídos al abrirse
    pintarAvisoChat();
    location.hash = "r=" + id;
    var intentos = 0;
    (function esperar() {
      var b = document.querySelector("#vistaCarta .gc-carta-launch");
      if (b) { b.click(); return; }
      if (++intentos < 40) setTimeout(esperar, 100);
    })();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-abrir-chat],[data-chat-filtro]");
    if (!b) return;
    e.preventDefault();
    if (b.dataset.abrirChat) { abrirChatDe(b.dataset.abrirChat); return; }
    chatFiltro = b.dataset.chatFiltro;
    if (chatFiltro === "todos") chatBusqueda = "";
    pintarExplorador();
  });
  document.addEventListener("input", function (e) {
    if (e.target.id !== "chatBuscar") return;
    chatBusqueda = e.target.value;
    var l = document.getElementById("chatLista");
    $("#explorarContenido").dataset.marca = "";   // lo escrito ya no es lo pintado: la próxima pintada va completa
    if (l) l.innerHTML = listaChatsHTML();
  });
  // Al cerrar una conversación, la bandeja y el contador de la barra se ponen al día.
  document.addEventListener("close", function (e) {
    if (e.target.classList && e.target.classList.contains("gc-launch-dialog")) actualizarChats();
  }, true);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) actualizarChats(); });
  setInterval(actualizarChats, 60000);
  setTimeout(actualizarChats, 1500);
