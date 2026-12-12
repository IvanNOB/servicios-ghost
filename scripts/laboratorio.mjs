/* =====================================================================
   Servicios Ghost — Generador de la copia del laboratorio
   ---------------------------------------------------------------------
   El laboratorio (admin → Laboratorio de pruebas) ejecuta la MISMA
   tienda, pero con almacenamiento, ubicación, historial y envío
   simulados por js/laboratorio-vista.js (window.GhostLab).

   En vez de mantener una copia a mano que se queda vieja, la copia se
   genera aquí desde js/app.js e index.html con unos pocos cambios.
   Cada cambio exige encontrar su texto exacto: si alguien modifica esa
   parte de app.js, la construcción falla y avisa qué ajustar aquí.
   ===================================================================== */

function reemplazarUna(texto, buscar, poner, nombre) {
  const total = typeof buscar === "string"
    ? texto.split(buscar).length - 1
    : (texto.match(new RegExp(buscar.source, buscar.flags.includes("g") ? buscar.flags : buscar.flags + "g")) || []).length;
  if (total !== 1) {
    throw new Error(`Laboratorio: el cambio "${nombre}" esperaba 1 coincidencia en js/app.js y encontró ${total}. ` +
      "Revisa scripts/laboratorio.mjs.");
  }
  return texto.replace(buscar, poner);
}

export function generarAppLaboratorio(app) {
  let s = app;
  s = "/* COPIA GENERADA DEL CHECKOUT PARA EL LABORATORIO (scripts/laboratorio.mjs). NO EDITAR. NO USAR EN INDEX.HTML. */\n" + s;

  s = reemplazarUna(s, '(function () {\n  "use strict";\n',
    '(function () {\n  "use strict";\n  if (!window.GhostLab || window.parent === window) return;\n', "solo dentro del laboratorio");

  // Almacenamiento en memoria: no toca el del navegador del administrador.
  const antes = s;
  s = s.replace(/(?<![\w.])(localStorage|sessionStorage)\./g, "window.GhostLab.$1.");
  if (s === antes) throw new Error("Laboratorio: no encontré usos de localStorage/sessionStorage en js/app.js.");

  s = reemplazarUna(s, 'location.href = location.pathname.replace(/[^/]*$/, "") + "admin.html";',
    "window.GhostLab.volver();", "volver al panel");

  s = reemplazarUna(s, "navigator.geolocation.getCurrentPosition(",
    "window.GhostLab.geolocation.getCurrentPosition(", "ubicación ficticia");

  // Confirmación: sin enlaces de WhatsApp reales.
  s = reemplazarUna(s,
    "'<p>Utiliza este enlace solo si aún no enviaste el mensaje.</p></details>';\n    }\n",
    "'<p>Utiliza este enlace solo si aún no enviaste el mensaje.</p></details>';\n    }\n" +
    '    botones = ""; // Laboratorio: ningún enlace de envío real.\n',
    "sin botones de WhatsApp");

  s = reemplazarUna(s, /'<p class="confirm__text">' \+ \(varios[\s\S]*?\) \+ '<\/p>' \+\n/,
    "'<p class=\"confirm__text\">Pedido de prueba. No se ha enviado a WhatsApp, al local ni a repartidores.</p>' +\n",
    "texto de confirmación");

  // Huella sin WebCrypto (el iframe aislado no es un contexto seguro).
  s = reemplazarUna(s,
    /\n( *)var bytes=await crypto\.subtle\.digest\("SHA-256",new TextEncoder\(\)\.encode\(JSON\.stringify\(payload\)\)\);\n *var huella=Array\.from\(new Uint8Array\(bytes\),x=>x\.toString\(16\)\.padStart\(2,"0"\)\)\.join\(""\);\n/,
    "\n$1// Identidad de la simulación: sin dependencia de WebCrypto en iframe aislado.\n$1var huella=JSON.stringify(payload);\n",
    "huella del pedido");

  // Tras "registrar": avisar al panel en vez de abrir WhatsApp.
  s = reemplazarUna(s, /\n( *)completarEnvioRegistrado\(destinos,\{[\s\S]*?\n\1\}\);\n/,
    "\n$1try{recordarPedido(datos,codigo,atemporal);mostrarConfirmacion(destinos,codigo,datos);vaciarCarrito(atemporal);codigoActual=null;escribirLS(\"ghost_intento_pedido_v1\",null);}\n" +
    "$1finally{enviandoPedido=false;}\n" +
    "$1window.GhostLab.simular(destinos,codigo);\n" +
    "$1refreshCart();renderRepetir();\n" +
    "$1return;\n",
    "simular el envío");

  // El laboratorio no modifica el historial del navegador del panel.
  for (const fn of ["registrarRutaGhost(hash)", "reemplazarRutaGhost(hash)", "prepararHistorialGhost()",
                    "sincronizarVentanaGhost()", "programarVentanaGhost()"]) {
    s = reemplazarUna(s, "  function " + fn + " {\n",
      "  function " + fn + " {\n    return; // Laboratorio: sin historial.\n", "sin historial: " + fn);
  }

  // Sin service worker dentro del iframe.
  s = reemplazarUna(s, '  if ("serviceWorker" in navigator && location.protocol === "https:") {\n',
    '  if (false && "serviceWorker" in navigator && location.protocol === "https:") {\n', "sin service worker");
  return s;
}

export function generarHtmlLaboratorio(index, labHtml) {
  // La cabecera (CSP estricta, estilos) y los scripts finales son propios
  // del laboratorio; el cuerpo de la tienda se copia de index.html.
  const finCabecera = labHtml.indexOf("<body>\n");
  const inicioScripts = labHtml.search(/\n<script defer src="js\/data\.js/);
  if (finCabecera < 0 || inicioScripts < 0) throw new Error("laboratorio-vista.html: no encuentro <body> o sus scripts.");
  const cabecera = labHtml.slice(0, finCabecera + "<body>\n".length);
  const scripts = labHtml.slice(inicioScripts + 1);

  const inicioCuerpo = index.indexOf("<body>\n");
  const finCuerpo = index.search(/\n *<!-- Librería local/);
  if (inicioCuerpo < 0 || finCuerpo < 0) throw new Error("index.html: no encuentro <body> o el comentario «Librería local».");
  let cuerpo = index.slice(inicioCuerpo + "<body>\n".length, finCuerpo + 1);
  if (/<script/i.test(cuerpo)) throw new Error("index.html: el cuerpo tiene scripts en línea; el laboratorio no los permite.");

  cuerpo = reemplazarUna(cuerpo, /<div id="ghostMaintenancePreview" hidden>[^\n]*<\/div>/,
    '<div id="ghostMaintenancePreview" hidden>LABORATORIO · No se envían pedidos reales</div>', "aviso del laboratorio");
  // La CSP del laboratorio no permite atributos on...= en el HTML.
  cuerpo = cuerpo.replace(/\son[a-z]+="[^"]*"/g, "");
  return cabecera + cuerpo + scripts;
}

export function generarLaboratorio({ app, index, labHtml }) {
  return { app: generarAppLaboratorio(app), html: generarHtmlLaboratorio(index, labHtml) };
}
