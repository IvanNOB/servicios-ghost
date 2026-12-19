  /* --------------------------- Avisos (toast) --------------------- */
  function toast(msg, ms, clase) {
    var t = document.createElement("div");
    t.className = clase ? "toast-app " + clase : "toast-app";
    t.setAttribute("role", "status");
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("toast-app--ver"); });
    setTimeout(function () {
      t.classList.remove("toast-app--ver");
      setTimeout(function () { t.remove(); }, 300);
    }, ms || 2800);
  }

  /* --------------------------- Instalar app ----------------------- */
  var _promptInstalar = null;
  var elInstalar = document.getElementById("btnInstalar");
  var esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  // Dentro de WhatsApp, Instagram o Facebook el navegador se comporta como
  // una app y antes hacíamos creer que ya estaba instalada: por eso el botón
  // no salía en algunos celulares. Ahora esos casos cuentan como "no instalada".
  var yaInstalada = !enNavegadorInterno() &&
    ((window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true);
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    _promptInstalar = e;
    if (elInstalar) elInstalar.hidden = false;
  });
  window.addEventListener("appinstalled", function () {
    yaInstalada = true;
    if (elInstalar) elInstalar.textContent = "✅ App instalada";
    toast("¡Listo! Servicios Ghost quedó instalada 👻");
  });
  // El botón se muestra siempre que la app no esté ya instalada. Muchas veces
  // Chrome no ofrece el aviso automático (app ya instalada, navegador interno de
  // WhatsApp/Instagram, o el usuario lo cerró antes), así que damos los pasos.
  // El botón queda siempre a la vista: si el navegador no ofrece el aviso,
  // al tocarlo explicamos los pasos del teléfono o del computador.
  if (elInstalar) {
    elInstalar.hidden = false;
    if (yaInstalada) elInstalar.textContent = "✅ App instalada";
  }
  function enNavegadorInterno() {
    return /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp|Twitter|Snapchat|; wv\)/i.test(navigator.userAgent || "");
  }
  function pasosInstalar() {
    if (enNavegadorInterno()) {
      return [
        "Estás dentro de WhatsApp, Instagram o Facebook, y esos navegadores no dejan instalar apps.",
        "Toca el menú ⋯ (arriba a la derecha) y elige “Abrir en el navegador” o “Abrir en Chrome”.",
        "Ya en Chrome o Safari, toca otra vez “📲 Instalar la app” y sigue los pasos.",
      ];
    }
    if (esIOS) {
      return [
        "Abre esta página en Safari.",
        "Toca el botón Compartir (el cuadro con la flecha hacia arriba).",
        "Elige “Agregar a pantalla de inicio” y luego “Agregar”.",
      ];
    }
    if (/android/i.test(navigator.userAgent || "")) {
      return [
        "Abre esta página en Chrome.",
        "Toca el menú ⋮ de Chrome (arriba a la derecha).",
        "Elige “Instalar aplicación” o “Agregar a pantalla principal” y confirma.",
      ];
    }
    return [
      "En Chrome o Edge: toca el ícono de instalar de la barra de direcciones (una pantalla con una flecha).",
      "Si no aparece, abre el menú ⋮ y elige “Instalar Servicios Ghost” (o “Aplicaciones → Instalar este sitio”).",
      "En Safari de Mac: menú Archivo → “Añadir al Dock”.",
    ];
  }
  function mostrarInstalar() {
    if (document.getElementById("instalarSheet")) { document.getElementById("instalarSheet").hidden = false; document.body.classList.add("no-scroll"); return; }
    var d = document.createElement("div");
    d.className = "sheet";
    d.id = "instalarSheet";
    d.innerHTML = '<div class="sheet__backdrop" data-inst-close></div>' +
      '<div class="sheet__panel" role="dialog" aria-modal="true" aria-labelledby="instalarTitle">' +
        '<div class="sheet__head">' +
          '<h2 class="sheet__title" id="instalarTitle">📲 Instalar la app</h2>' +
          '<button type="button" class="icon-btn" data-inst-close aria-label="Cerrar">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
          "</button>" +
        "</div>" +
        '<div class="sheet__body" style="padding:16px">' +
          '<p style="margin-top:0">' + (yaInstalada
            ? "✅ Ya estás usando la app instalada. Si quieres instalarla en otro teléfono, sigue estos pasos."
            : "Así la app queda en tu pantalla de inicio y pides más rápido.") + "</p>" +
          '<ol class="instalar__pasos">' + pasosInstalar().map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ol>" +
          '<p class="muted" style="font-size:.85rem">Si ya la tenías instalada, búscala en tu pantalla de inicio con el nombre <strong>Ghost</strong>.</p>' +
          '<button type="button" class="btn btn--dark" data-inst-close style="width:100%">Entendido</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(d);
    document.body.classList.add("no-scroll");
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest("[data-inst-close]");
    if (!c) return;
    var m = document.getElementById("instalarSheet");
    if (m) { m.hidden = true; document.body.classList.remove("no-scroll"); }
  });
  function instalarApp() {
    if (_promptInstalar) {
      _promptInstalar.prompt();
      _promptInstalar.userChoice.finally(function () { _promptInstalar = null; });
      return;
    }
    mostrarInstalar();
  }
