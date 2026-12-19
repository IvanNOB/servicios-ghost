  /* ----------------------------- Login ---------------------------- */
  function enlazarLogin() {
    var form = $("#loginForm");
    var err = $("#loginError");
    var btn = $("#btnEntrar");
    if (!form || !btn) return;
    var procesando = false;

    function aviso(msg) {
      if (err) err.textContent = msg;
    }

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (procesando) return;   // evita envíos duplicados

      var email = String(($("#loginEmail") || {}).value || "").trim();
      var pass = String(($("#loginPass") || {}).value || "");

      // Validación propia y visible (el formulario tiene novalidate):
      // así el navegador nunca bloquea el envío en silencio.
      if (!email || !pass) {
        aviso("Escribe tu correo y tu contraseña para entrar.");
        var foco = !email ? $("#loginEmail") : $("#loginPass");
        if (foco) foco.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        aviso("Ese correo no parece válido. Revísalo, por ejemplo: nombre@correo.com");
        var campo = $("#loginEmail");
        if (campo) campo.focus();
        return;
      }
      if (!window.Store || typeof window.Store.entrar !== "function") {
        aviso("No pudimos cargar la conexión con el servidor. Recarga la página e intenta de nuevo.");
        return;
      }

      procesando = true;
      aviso("");
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span>Entrando…';
      try {
        await conTiempo(window.Store.entrar(email, pass), 25000);
        await conTiempo(iniciarPanel(), 25000);
      } catch (ex) {
        aviso(errorEntrada(ex));
      } finally {
        procesando = false;
        btn.disabled = false;
        btn.textContent = "Entrar";
      }
    });
  }

  $("#btnSalir").addEventListener("click", async function () {
    await window.Store.salir();
    location.reload();
  });

