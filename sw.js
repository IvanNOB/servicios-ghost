/* =====================================================================
   Servicios Ghost — Service worker (app instalable)
   ---------------------------------------------------------------------
   Estrategia "primero la red": el cliente SIEMPRE ve la carta y los
   precios más recientes. La copia guardada solo se usa si no hay señal,
   para que la app abra igual y se pueda mirar la carta.
   No toca nada de otros dominios (Supabase, WhatsApp, fuentes).
   ===================================================================== */
var CACHE = "ghost-c9888154fd";
var BASICOS = [
  "./",
  "index.html",
  "css/carga.css?v=5ffb56d6dc",
  "css/style.css?v=055a24cd94",
  "css/barra-dbarrio.css?v=86ed7d2bf8",
  "css/distribucion.css?v=596651a315",
  "css/estados.css?v=c8a67cfd15",
  "css/portada.css?v=94acd0a2f5",
  "css/dorado.css?v=ca14331417",
  "css/checkout-atemporal.css?v=5b6663a15e",
  "assets/inicio/ghost.webp",
  "assets/inicio/confirmacion-ghost.webp",
  "assets/inicio/entrega-domicilio.webp",
  "assets/inicio/entrega-recoger.webp",
  "assets/inicio/hora.webp",
  "js/vendor/supabase-js.js?v=ee3be8de19",
  "js/data.js?v=9ad4c6c1ba",
  "js/supabase-config.js?v=35fd075a23",
  "js/logo.js?v=611c6884f9",
  "js/store.js?v=bd44aed960",
  "js/visitas.js?v=51e6ad3d0b",
  "js/mantenimiento.js?v=b93876a503",
  "js/negocios.js?v=6e1c0e183b",
  "js/app.js?v=f7ac669a93",
  "js/barra-dbarrio.js?v=077469de3d",
  "js/hielo-dbarrio.js?v=756e557e2b",
  "assets/logo-sm.png",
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
