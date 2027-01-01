/* Entrada a la central de despacho. Usa la misma sesión del panel de la tienda:
   si ya entraste en admin.html, no pide nada. Con una cuenta de administrador
   Supabase entrega la llave, se descarga la central cifrada (central.enc), se
   descifra en este celular y se abre. Sin esa llave el archivo no sirve de nada. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  var estado = $("centralEstado"), form = $("centralForm"), botonSalir = $("centralSalir");

  function aviso(texto, error) {
    estado.textContent = texto;
    estado.classList.toggle("central-estado--error", !!error);
  }

  async function sesion() {
    var r = await sb.auth.getSession();
    return r.data && r.data.session;
  }

  async function llave() {
    var r = await sb.from("central_llave").select("llave").eq("id", 1).maybeSingle();
    if (r.error) throw new Error("No se pudo revisar el permiso: " + r.error.message);
    if (!r.data) throw new Error("Esta cuenta no es de administrador. Entra con la cuenta de Servicios Ghost.");
    return r.data.llave;
  }

  async function descifrar(hex) {
    var res = await fetch("central.enc?v=" + Date.now().toString(36), { cache: "no-store" });
    if (!res.ok) throw new Error("No se pudo descargar la central (" + res.status + ").");
    var datos = new Uint8Array(await res.arrayBuffer());
    var bytes = new Uint8Array(hex.match(/../g).map(function (h) { return parseInt(h, 16); }));
    var clave = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["decrypt"]);
    var plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: datos.slice(0, 12) }, clave, datos.slice(12));
    return new TextDecoder().decode(plano);
  }

  async function abrir() {
    form.hidden = true;
    botonSalir.hidden = true;
    aviso("Abriendo la central…");
    try {
      var hex = await llave();
      aviso("Descargando el mapa…");
      var html = await descifrar(hex);
      window.ghostCentral = {
        url: SUPABASE_URL,
        anon: SUPABASE_ANON_KEY,
        token: async function () {
          var s = await sesion();
          if (!s) throw new Error("Tu sesión terminó.");
          return s.access_token;
        },
        salir: function () { location.reload(); },
      };
      document.open();
      document.write(html);
      document.close();
    } catch (e) {
      aviso(e.message || "No se pudo abrir la central.", true);
      botonSalir.hidden = false;
    }
  }

  form.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    aviso("Entrando…");
    var r = await sb.auth.signInWithPassword({ email: $("centralCorreo").value.trim(), password: $("centralClave").value });
    if (r.error) {
      aviso(/invalid/i.test(r.error.message) ? "Correo o contraseña incorrectos." : r.error.message, true);
      return;
    }
    $("centralClave").value = "";
    abrir();
  });

  botonSalir.addEventListener("click", async function () {
    await sb.auth.signOut();
    botonSalir.hidden = true;
    form.hidden = false;
    aviso("Entra con tu cuenta de administrador.");
  });

  sesion().then(function (s) {
    if (s) return abrir();
    form.hidden = false;
    aviso("Entra con tu cuenta de administrador.");
  }, function () {
    form.hidden = false;
    aviso("Entra con tu cuenta de administrador.");
  });
})();
