/* =====================================================================
   Servicios Ghost — Service worker (app instalable)
   ---------------------------------------------------------------------
   Estrategia "primero la red": el cliente SIEMPRE ve la carta y los
   precios más recientes. La copia guardada solo se usa si no hay señal,
   para que la app abra igual y se pueda mirar la carta.
   No toca nada de otros dominios (Supabase, WhatsApp, fuentes).
   ===================================================================== */
var CACHE = "ghost-26edc4fd1f";
var BASICOS = [
  "./",
  "index.html",
  "css/carga.min.css?v=a6c45146df",
  "css/fuentes.min.css?v=252e691cb1",
  "assets/fuentes/dmsans-latin.woff2",
  "css/style.min.css?v=80ebc0ef14",
  "css/barra-dbarrio.min.css?v=1802ee00bb",
  "css/distribucion.min.css?v=34358c3fdd",
  "css/estados.min.css?v=f18455c83b",
  "css/portada.min.css?v=7abea9c847",
  "css/dorado.min.css?v=718a226553",
  "css/dorado-vistas.min.css?v=ec424e9fb3",
  "css/locales.min.css?v=becf0d1157",
  "css/platos.min.css?v=b66c4530fa",
  "css/especiales.min.css?v=8bf7f6f1b9",
  "css/carta-portada.min.css?v=8601428722",
  "css/vitrina.min.css?v=36681d5360",
  "css/checkout-atemporal.min.css?v=dfa06a815d",
  "assets/inicio/ghost.webp",
  "assets/inicio/confirmacion-ghost.webp",
  "assets/inicio/entrega-domicilio.webp",
  "assets/inicio/entrega-recoger.webp",
  "assets/inicio/hora.webp",
  "js/vendor/supabase-js.js?v=ee3be8de19",
  "js/comun.min.js?v=f64308c4ae",
  "js/data.min.js?v=712631e655",
  "js/supabase-config.js?v=35fd075a23",
  "js/logo.min.js?v=34ff431f94",
  "js/store.min.js?v=0aafc2b03b",
  "js/visitas.min.js?v=909d59daaf",
  "js/mantenimiento.min.js?v=f00687713b",
  "js/negocios.min.js?v=4e28f3e07c",
  "js/logos-livianos.js?v=c671501d9d",
  "js/app.min.js?v=9ad813e1d5",
  "css/vitrina-nueva.min.css?v=10c5ab13c2",
  "js/vitrina-nueva.min.js?v=e65322aa58",
  "js/barra-dbarrio.js?v=742c800fb2",
  "js/hielo-dbarrio.js?v=756e557e2b",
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
  // Con mala señal la página no se queda esperando: pasado 1,5 s abre la copia
  // guardada. La carta y los precios se actualizan igual desde Supabase.
  var red = pedirRed();
  e.waitUntil(red.then(function () {}, function () {}));
  e.respondWith(req.mode === "navigate" ? conCopiaSiTarda(clave, red) : red);
  function pedirRed() {
    return fetch(req, opciones).then(function (res) {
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
    });
  }
});

function conCopiaSiTarda(clave, red) {
  var espera = new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () {
    return caches.open(CACHE).then(function (c) { return c.match(clave); });
  }).then(function (copia) { return copia || red; });
  return Promise.race([red, espera]);
}
