  /* ---------------- Ubicación del cliente (opcional) ---------------- */
  // El cliente puede mandar su ubicación GPS con el pedido. Solo se guarda en
  // memoria mientras arma este pedido (no en el celular) y vence a los 30 min.
  // Límites de referencia del mapa de Ghost, en [longitud, latitud]. El cálculo
  // se hace aquí, sin enviar coordenadas a servicios de geocodificación.
  // Los importes siempre vienen de Ajustes, igual que en la validación del pedido.
  var SECTORES_GPS = [
    { nombre: "Centro", puntos: [[-74.843388,1.336029],[-74.842526,1.336543],[-74.842016,1.33757],[-74.840772,1.336478],[-74.839815,1.334969],[-74.839273,1.334648],[-74.83889,1.333717],[-74.839879,1.333043],[-74.841538,1.332305],[-74.842622,1.332979],[-74.843483,1.333749],[-74.843866,1.334745]] },
    { nombre: "Camilo Torres", puntos: [[-74.848428,1.337409],[-74.847662,1.337827],[-74.846609,1.337409],[-74.845525,1.33773],[-74.844185,1.337281],[-74.843037,1.337698],[-74.842016,1.33757],[-74.842526,1.336543],[-74.843388,1.336029],[-74.843866,1.334745],[-74.845046,1.334424],[-74.846992,1.334905],[-74.848364,1.334456],[-74.848842,1.335804]] },
    { nombre: "Comuneros", puntos: [[-74.847407,1.341069],[-74.845844,1.340973],[-74.844121,1.340267],[-74.843196,1.339239],[-74.842016,1.33757],[-74.843037,1.337698],[-74.844185,1.337281],[-74.845525,1.33773],[-74.846609,1.337409],[-74.847662,1.337827],[-74.847056,1.339143],[-74.847535,1.339946]] },
    { nombre: "15 de Junio", puntos: [[-74.851554,1.339143],[-74.85082,1.340235],[-74.850182,1.341326],[-74.849161,1.341069],[-74.84846,1.341487],[-74.847407,1.341069],[-74.847535,1.339946],[-74.847056,1.339143],[-74.847662,1.337827],[-74.848428,1.337409],[-74.849512,1.337795],[-74.849863,1.338308],[-74.850852,1.338019]] },
    { nombre: "Bellavista", puntos: [[-74.848364,1.334456],[-74.846992,1.334905],[-74.845046,1.334424],[-74.843866,1.334745],[-74.843483,1.333749],[-74.843834,1.332915],[-74.843324,1.331759],[-74.844536,1.330764],[-74.845334,1.329255],[-74.846833,1.329833],[-74.847439,1.330571],[-74.848236,1.330892],[-74.848491,1.332112],[-74.849321,1.332947]] },
    { nombre: "Primavera", puntos: [[-74.843483,1.333749],[-74.842622,1.332979],[-74.841538,1.332305],[-74.839879,1.333043],[-74.83889,1.333717],[-74.83838,1.332979],[-74.83838,1.331695],[-74.839528,1.330154],[-74.840389,1.329255],[-74.841984,1.329383],[-74.843133,1.328709],[-74.845334,1.329255],[-74.844536,1.330764],[-74.843324,1.331759],[-74.843834,1.332915]] }
  ];
  function sectorDeUbicacion(u) {
    if (!Number.isFinite(u.acc) || u.acc <= 0 || u.acc > 100) return { aviso: "precision" };
    var sector = "";
    for (var zona of SECTORES_GPS) {
      var dentro = false, puntos = zona.puntos;
      for (var i = 0, j = puntos.length - 1; i < puntos.length; j = i++) {
        var a = puntos[j], b = puntos[i];
        // Proyección local en metros alrededor de Cartagena del Chairá.
        var x = (a[0] - u.lng) * 111290, y = (a[1] - u.lat) * 110575;
        var dx = (b[0] - a[0]) * 111290, dy = (b[1] - a[1]) * 110575;
        var t = Math.max(0, Math.min(1, -(x*dx + y*dy) / (dx*dx + dy*dy || 1)));
        // El círculo de precisión alcanza un límite. No inventar un barrio.
        if (Math.hypot(x + t*dx, y + t*dy) <= u.acc) return { aviso: "limite" };
        if ((a[1] > u.lat) !== (b[1] > u.lat) && x - y*dx/dy > 0) dentro = !dentro;
      }
      if (dentro) {
        if (sector) return { aviso: "limite" };
        sector = zona.nombre;
      }
    }
    return sector ? { sector: sector } : { aviso: "fuera" };
  }
  var ubicacion = null, solicitudGPS = 0, venceGPS;
  function borrarUbicacion() {
    solicitudGPS++;
    clearTimeout(venceGPS);
    ubicacion = null;
    _ubiEstado = "";
  }
  var _ubiEstado = "";           // "", "buscando", "error:<texto>"
  var UBI_VENCE_MS = 30 * 60 * 1000;
  function ubicacionVigente() {
    return ubicacion && Date.now() - ubicacion.t < UBI_VENCE_MS ? ubicacion : null;
  }
  function enlaceMapa(u) { return "https://maps.google.com/?q=" + u.lat + "," + u.lng; }
  function ubicacionHTML() {
    var u = ubicacionVigente(), cuerpo;
    if (_ubiEstado === "buscando") {
      cuerpo = '<button type="button" class="ubi__btn" disabled><span class="spinner"></span> Calculando tu domicilio…</button>';
    } else if (u) {
      cuerpo = '<div class="ubi__precio" role="status" aria-live="polite"></div>' +
        '<div class="ubi__acciones"><a class="btn-link" href="' + esc(enlaceMapa(u)) + '" target="_blank" rel="noopener noreferrer">Ver ubicación</a>' +
        '<button type="button" class="btn-link" data-ubi-pedir>Actualizar</button>' +
        '<button type="button" class="btn-link" data-ubi-quitar>Quitar</button></div>';
    } else {
      cuerpo = '<button type="button" class="ubi__btn" data-ubi-pedir>' + iconoInicio("envio") + 'Calcular domicilio con mi ubicación</button>' +
        '<small class="muted ubi__ayuda">Úsala si estás en el lugar de entrega. La ubicación se incluirá en tu pedido.</small>';
    }
    if (_ubiEstado.indexOf("error:") === 0) cuerpo += '<p role="alert" class="ubi__aviso">' + esc(_ubiEstado.slice(6)) + '</p>';
    return '<div class="ubi" id="ubiBox">' + cuerpo + '</div>';
  }
  function pintarPrecioGPS(form, datos) {
    var el = form.querySelector(".ubi__precio"), u = datos.ubicacion;
    if (!el || !u) return;
    var zona = u.zona;
    var avisos = {
      precision: "El GPS tiene poca precisión. Actualiza tu ubicación o escribe la dirección.",
      limite: "Estás cerca de un límite. Confirma el barrio con el restaurante.",
      fuera: "Punto fuera del mapa de sectores. Confirma la cobertura y el precio antes de pagar."
    };
    var detalle = zona.sector ? "Sector estimado · " + zona.sector : avisos[zona.aviso];
    var valor = datos.domicilio == null ? "Por confirmar" : datos.domicilio > 0 ? money(datos.domicilio) : "Gratis";
    var titulo = datos.domicilio == null ? "Domicilio" : datos.estimadoGPS ? "Domicilio estimado" : "Tu domicilio";
    var texto = '<div><span>' + titulo + '</span><strong>' + esc(valor) + '</strong></div>' +
      '<small>' + esc(detalle) + '</small>' +
      (datos.domicilio == null ? '<small>Sin tarifa disponible. Confirma el valor con el restaurante.</small>' : '') +
      '<small class="muted">Ubicación agregada · Precisión ±' + u.acc + ' m</small>';
    if (el._precioGPS !== texto) { el.innerHTML = texto; el._precioGPS = texto; }
  }
  function pintarUbicacion() {
    var box = document.getElementById("ubiBox");
    if (!box) return;
    var form = box.closest("form");
    box.outerHTML = ubicacionHTML();
    if (form) form.dispatchEvent(new Event("actualizar-tarifa"));
  }
  function pedirUbicacion() {
    if (enviandoPedido || _ubiEstado === "buscando") return;
    if (!("geolocation" in navigator) || window.isSecureContext === false) {
      _ubiEstado = "error:Este navegador no permite compartir la ubicación. Escribe tu dirección y referencias.";
      pintarUbicacion();
      return;
    }
    borrarUbicacion();
    var solicitud = solicitudGPS;
    _ubiEstado = "buscando";
    pintarUbicacion();
    function fallo(err) {
      if (solicitud !== solicitudGPS) return;
      var msg = err && err.code === 1
        ? "No diste permiso. Puedes escribir tu dirección o permitir la ubicación en el navegador."
        : err && err.code === 3
          ? "La búsqueda tardó demasiado. Vuelve a intentarlo cerca de una ventana o escribe tu dirección."
          : "No pudimos obtener tu ubicación. Comprueba el GPS o escribe tu dirección.";
      _ubiEstado = "error:" + msg;
      pintarUbicacion();
    }
    function recibir(pos) {
      if (solicitud !== solicitudGPS) return;
      var c = pos && pos.coords;
      if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude) ||
          Math.abs(c.latitude) > 90 || Math.abs(c.longitude) > 180 || !Number.isFinite(c.accuracy) || c.accuracy < 0) return fallo();
      ubicacion = {
        lat: Math.round(c.latitude * 1e6) / 1e6, lng: Math.round(c.longitude * 1e6) / 1e6,
        acc: Math.max(1, Math.ceil(c.accuracy)), t: Date.now()
      };
      ubicacion.zona = sectorDeUbicacion(ubicacion);
      _ubiEstado = "";
      venceGPS = setTimeout(caducarUbicacion, UBI_VENCE_MS);
      pintarUbicacion();
    }
    try {
      navigator.geolocation.getCurrentPosition(recibir, fallo, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    } catch (err) { fallo(err); }
  }
  function caducarUbicacion() {
    if (!ubicacion || ubicacionVigente()) return;
    borrarUbicacion();
    _ubiEstado = "error:La ubicación venció. Actualízala o escribe la dirección de entrega.";
    pintarUbicacion();
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest || enviandoPedido) return;
    if (t.closest("[data-ubi-pedir]")) { e.preventDefault(); pedirUbicacion(); return; }
    if (t.closest("[data-ubi-quitar]")) { e.preventDefault(); borrarUbicacion(); pintarUbicacion(); }
  });

