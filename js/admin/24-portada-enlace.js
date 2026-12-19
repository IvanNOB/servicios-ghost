  /* ------------- Portada del enlace (vista previa al compartir) ------------- */
  function portadaEnlaceHTML() {
    var url = window.Store.urlPortadaEnlace ? window.Store.urlPortadaEnlace() : "";
    return '<section class="aj-card" id="ajPortada">' +
      "<h3>🖼️ Portada del enlace</h3>" +
      '<p class="muted">Es la imagen que sale cuando compartes el enlace de la tienda por WhatsApp, Facebook o Instagram. ' +
        "Se recorta sola a 1200 × 630 (horizontal). Pon lo importante en el centro.</p>" +
      '<figure class="og-prev"><img id="ajPortadaImg" src="' + esc(url ? url + "?t=" + Date.now() : "assets/og.jpg") + '" alt="Portada actual del enlace" ' +
        'data-respaldo="assets/og.jpg" />' +
        '<figcaption class="og-prev__txt"><strong>Servicios Ghost · Domicilios en Cartagena del Chairá</strong>' +
        "<span>ivannob.github.io</span></figcaption></figure>" +
      '<div class="inline-actions">' +
        '<label class="btn-primary btn-sm" style="cursor:pointer">📷 Cambiar portada<input type="file" accept="image/*" hidden id="ajPortadaFile" /></label>' +
        '<button type="button" class="btn-copy btn-sm" data-aj="portada-original">↩ Volver a la original</button>' +
      "</div>" +
      '<p class="muted plato-opc__ayuda">WhatsApp guarda la vista previa un tiempo: los enlaces que ya compartiste pueden seguir mostrando la anterior. ' +
        "Para ver la nueva ya, comparte <code>ivannob.github.io/servicios-ghost/?v=2</code> (cambia el número cada vez).</p>" +
    "</section>";
  }
  // Recorta y ajusta cualquier imagen a 1200 × 630 JPEG (lo que piden WhatsApp y Facebook).
  function imagenParaEnlace(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        // WhatsApp solo muestra la foto GRANDE si es horizontal y pesa poco
        // (menos de ~300 KB). Bajamos la calidad, y si hace falta el tamaño, hasta lograrlo.
        var LIMITE = 250 * 1024;
        var pasos = [[1200, 0.85], [1200, 0.75], [1200, 0.65], [1200, 0.55], [1000, 0.6], [900, 0.55], [800, 0.5]];
        function intento(i) {
          var W = pasos[i][0], H = Math.round(W * 630 / 1200), c = document.createElement("canvas");
          c.width = W; c.height = H;
          var ctx = c.getContext("2d");
          ctx.fillStyle = "#0b0b0b"; ctx.fillRect(0, 0, W, H);
          var e = Math.max(W / img.naturalWidth, H / img.naturalHeight);
          var w = img.naturalWidth * e, h = img.naturalHeight * e;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
          c.toBlob(function (b) {
            if (!b) { reject(new Error("No se pudo preparar la imagen")); return; }
            if (b.size > LIMITE && i < pasos.length - 1) { intento(i + 1); return; }
            b._ancho = W; b._alto = H;
            resolve(b);
          }, "image/jpeg", pasos[i][1]);
        }
        intento(0);
      };
      img.onerror = function () { reject(new Error("Ese archivo no es una imagen que el navegador pueda abrir (prueba con JPG o PNG).")); };
      img.src = src;
    });
  }
  async function cambiarPortadaEnlace(src, okMsg) {
    var img = $("#ajPortadaImg");
    try {
      var blob = await imagenParaEnlace(src);
      var url = await window.Store.subirPortadaEnlace(blob);
      if (img) img.src = url + "?t=" + Date.now();
      toast(okMsg);
    } catch (ex) {
      toast(ex && ex.message ? ex.message : "No se pudo cambiar la portada", true);
    }
  }
  document.addEventListener("change", function (e) {
    var f = e.target;
    if (!f || f.id !== "ajPortadaFile" || !f.files || !f.files[0]) return;
    var u = URL.createObjectURL(f.files[0]);
    toast("Subiendo portada…");
    cambiarPortadaEnlace(u, "Portada del enlace cambiada ✓").then(function () { URL.revokeObjectURL(u); f.value = ""; });
  });
  // Si la portada aún no está en la nube (primera vez), se sube la original para que el enlace nunca quede sin imagen.
  async function asegurarPortadaEnlace() {
    var url = window.Store.urlPortadaEnlace && window.Store.urlPortadaEnlace();
    if (!url || !window.Store.subirPortadaEnlace) return;
    try {
      var r = await fetch(url, { method: "HEAD", cache: "no-store" });
      if (r.ok) return;
      if (r.status !== 400 && r.status !== 404) return;
      await cambiarPortadaEnlace("assets/og.jpg", "Portada del enlace lista ✓");
    } catch (e) { /* sin conexión: se intenta la próxima vez */ }
  }

