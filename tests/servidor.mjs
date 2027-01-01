/* Servidor estático mínimo para las pruebas (sin dependencias). */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp",
  ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon" };

export function iniciarServidor() {
  const servidor = createServer(async (req, res) => {
    const ruta = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/\\/g, "/").replace(/^([/\\])+/, "").replace(/(^|\/)$/, "$1index.html"); // una carpeta abre su index, como en GitHub Pages
    if (ruta.startsWith("..")) { res.writeHead(403).end(); return; }
    try {
      const datos = await readFile(join(RAIZ, ruta));
      res.writeHead(200, { "Content-Type": TIPOS[extname(ruta)] || "application/octet-stream" }).end(datos);
    } catch { res.writeHead(404).end("no existe"); }
  });
  return new Promise((ok) => servidor.listen(0, "127.0.0.1", () => ok({
    url: "http://127.0.0.1:" + servidor.address().port + "/",
    cerrar: () => new Promise((fin) => servidor.close(fin)),
  })));
}
