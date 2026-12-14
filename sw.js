/* =====================================================================
   Servicios Ghost — Service worker (app instalable)
   ---------------------------------------------------------------------
   Estrategia "primero la red": el cliente SIEMPRE ve la carta y los
   precios más recientes. La copia guardada solo se usa si no hay señal,
   para que la app abra igual y se pueda mirar la carta.
   No toca nada de otros dominios (Supabase, WhatsApp, fuentes).
   ===================================================================== */
var CACHE = "ghost-7ba546df2a";
var BASICOS = [
  "./",
  "index.html",
  "assets/inicio/aviso-whatsapp.webp",
  "css/aviso-continuidad.css?v=c7afdbe919",
  "js/aviso-continuidad.js?v=d14b606786",
  "css/carga.min.css?v=a6c45146df",
  "css/fuentes.min.css?v=252e691cb1",
  "assets/fuentes/dmsans-latin.woff2",
  "css/style.min.css?v=cdf0e3516a",
  "css/barra-dbarrio.min.css?v=5bd394f7ef",
  "css/distribucion.min.css?v=a616247237",
  "css/estados.min.css?v=cbce6bfe85",
  "css/portada.min.css?v=d0601dc6d9",
  "css/dorado.min.css?v=e13d3fd586",
  "css/checkout-atemporal.min.css?v=b0a2edd3ab",
  "assets/inicio/ghost.webp",
  "assets/inicio/confirmacion-ghost.webp",
  "assets/inicio/entrega-domicilio.webp",
  "assets/inicio/entrega-recoger.webp",
  "assets/inicio/hora.webp",
  "js/vendor/supabase-js.js?v=ee3be8de19",
  "js/data.min.js?v=c2fbb615b5",
  "js/supabase-config.js?v=35fd075a23",
  "js/logo.min.js?v=34ff431f94",
  "js/store.min.js?v=5da3e0bc1a",
  "js/visitas.min.js?v=909d59daaf",
  "js/mantenimiento.min.js?v=5dd869826c",
  "js/negocios.min.js?v=9a07daf1ab",
  "js/app.min.js?v=5692e1f65c",
  "js/barra-dbarrio.js?v=077469de3d",
  "js/hielo-dbarrio.js?v=756e557e2b",
  "assets/logo-sm.webp",
  "assets/icon-192.png",
  "manifest.webmanifest",
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(BASICOS); })
      .catch(function () { /* si algo falla, igual se instala */ })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(claves.filter(function (k) { return k.startsWith("ghost-") && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, fuentes, CDN: directo a la red

  var recursoInterfaz = /\.(js|css)$/.test(url.pathname);
  var clave = url.origin + url.pathname;
  if (recursoInterfaz && url.searchParams.has("v")) clave += "?v=" + encodeURIComponent(url.searchParams.get("v"));
  // Las revisiones del manifiesto ya se precargaron al instalar esta versión.
  if (recursoInterfaz && BASICOS.includes(url.pathname.slice(1) + url.search)) {
    e.respondWith(caches.open(CACHE).then(async function (cache) {
      var guardado = await cache.match(clave);
      if (guardado) return guardado;
      var respuesta = await fetch(req);
      if (respuesta.ok) await cache.put(clave,respuesta.clone()).catch(function () {});
      return respuesta;
    }));
    return;
  }
  var opciones = req.mode === "navigate" || recursoInterfaz ? {cache:"no-cache"} : undefined;
  e.respondWith(
    fetch(req, opciones).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copia = res.clone();
        e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(clave, copia); }).catch(function () {}));
      }
      return res;
    }).catch(function () {
      return caches.match(clave).then(function (r) {
        if (r) return r;
        if (req.mode !== "navigate") return new Response("", { status: 503, statusText: "Sin conexión" });
        return caches.match(new URL("./", self.location).href).then(function (inicio) {
          return inicio || new Response(
            "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'>" +
            "<body style='background:#0b0b0b;color:#f2f2f2;font-family:sans-serif;text-align:center;padding:40px'>" +
            "<h1>👻 Sin conexión</h1><p>Revisa tu señal y vuelve a intentar.</p></body>",
            { headers: { "Content-Type": "text/html; charset=utf-8" } });
        });
      });
    })
  );
});
