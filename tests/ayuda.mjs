/* Utilidades compartidas de las pruebas: navegador, servidor y Supabase simulado. */
import { createRequire } from "node:module";
import { iniciarServidor } from "./servidor.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");

// Miércoles al mediodía en Colombia: los restaurantes de prueba están abiertos.
export const AHORA = new Date("2026-12-09T12:30:00-05:00");

export async function abrirTienda({ supabase = {} } = {}) {
  const servidor = await iniciarServidor();
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ serviceWorkers: "block", viewport: { width: 390, height: 844 } });
  const pagina = await contexto.newPage();
  const registro = { errores: [], rpc: [], whatsapp: [] };

  pagina.on("pageerror", (e) => registro.errores.push("Error JS: " + e.message));
  pagina.on("console", (m) => {
    if (/Content Security Policy|Refused to (execute|load)/i.test(m.text())) registro.errores.push("CSP: " + m.text());
  });

  // Supabase simulado: sin red real. Cada RPC se registra para revisarla.
  await contexto.route(/\.supabase\.co\//, async (ruta) => {
    const pedido = ruta.request();
    const url = new URL(pedido.url());
    const rpc = url.pathname.match(/\/rest\/v1\/rpc\/([a-z_]+)/);
    if (rpc) {
      const cuerpo = pedido.postDataJSON() || {};
      registro.rpc.push({ nombre: rpc[1], cuerpo });
      const manejador = supabase[rpc[1]];
      if (manejador) return manejador(ruta, cuerpo, registro);
      return ruta.fulfill({ status: 204, body: "" });
    }
    return ruta.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });
  // Fuentes y CDN fuera: las pruebas no dependen de internet.
  await contexto.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, (ruta) => ruta.abort());
  // WhatsApp: se registra la dirección en vez de salir del sitio.
  await contexto.route(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, (ruta) => {
    registro.whatsapp.push(ruta.request().url());
    return ruta.fulfill({ status: 200, contentType: "text/html", body: "<title>WhatsApp simulado</title>" });
  });

  await pagina.clock.setFixedTime(AHORA);
  return {
    // url: la tienda anterior (clasica.html), que siguen probando estas pruebas;
    // raiz: la página principal (index.html, la interfaz de Ivan).
    pagina, registro, url: servidor.url + "clasica.html", raiz: servidor.url,
    async cerrar() { await navegador.close(); await servidor.cerrar(); },
  };
}

// Respuesta de la RPC ghost_registrar_pedido como la daría Supabase.
export const registrarOk = (ruta, cuerpo) =>
  ruta.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(cuerpo.p_codigo) });

export async function agregarPlato(pagina, nombre) {
  const tarjeta = pagina.locator("article, li, div")
    .filter({ has: pagina.getByText(nombre, { exact: true }) })
    .filter({ has: pagina.getByRole("button", { name: /Agregar/ }) }).last();
  await tarjeta.getByRole("button", { name: /Agregar/ }).click();
  await pagina.getByRole("button", { name: /Agregar al pedido/ }).click();
}

// "Tu pedido" va en tres pasos: 1 Carrito, 2 Entrega, 3 Resumen (y enviar).
export async function irAPaso(pagina, n) {
  await pagina.locator(`#sheetBody .pedido-pasos [data-paso-ir="${n}"]`).click();
}

export async function llenarParaRecoger(pagina, { nombre = "Cliente de prueba", telefono = "3001234567" } = {}) {
  await pagina.locator("#cartBar").click();
  await irAPaso(pagina, 2);
  await pagina.locator(".pay__option", { hasText: "Para recoger" }).click();
  await pagina.locator("input[name=nombre]").fill(nombre);
  await pagina.locator("input[name=telefono]").fill(telefono);
  await irAPaso(pagina, 3);
}

// Reproducir el recorrido real: cerrar el comunicado antes de comprar.
export async function cerrarComunicado(pagina) {
  const aviso=pagina.locator("#sgContinuidad[open]");
  if(await aviso.count()) {
    await aviso.locator("#sgContinuidadContinuar").click();
    await aviso.waitFor({state:"detached"});
  }
}
