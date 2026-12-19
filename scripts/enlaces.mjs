/* Enlaces rotos: todo href/src/srcset local del HTML, y las rutas de
   assets/ que usa el JS, deben existir. Lo usa scripts/verificar.mjs. */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

export function enlacesRotos(raiz) {
  const html = [".", "cartas", "restaurantes"].flatMap((c) => existsSync(join(raiz, c))
    ? readdirSync(join(raiz, c)).filter((f) => f.endsWith(".html")).map((f) => join(c, f)) : []);
  const rotos = [];
  let total = 0;
  const probar = (origen, ref, base) => {
    const ruta = ref.split(/[?#]/)[0];
    if (!ruta || /^(https?:|mailto:|tel:|data:|javascript:|about:)/.test(ref) || /['"+$<]/.test(ref)) return;
    total++;
    let destino = ruta.startsWith("/") ? join(raiz, ruta) : join(raiz, base, decodeURIComponent(ruta));
    if (existsSync(destino) && statSync(destino).isDirectory()) destino = join(destino, "index.html");
    if (!existsSync(destino)) rotos.push(origen + " → " + ref);
  };
  for (const f of html) {
    const t = readFileSync(join(raiz, f), "utf8");
    for (const m of t.matchAll(/\s(?:href|src)="([^"]*)"/g)) probar(f, m[1], dirname(f));
    for (const m of t.matchAll(/\bsrcset="([^"]*)"/g)) m[1].split(",").forEach((x) => probar(f, x.trim().split(" ")[0], dirname(f)));
  }
  for (const f of readdirSync(join(raiz, "js")).filter((x) => x.endsWith(".js") && !x.endsWith(".min.js"))) {
    for (const m of readFileSync(join(raiz, "js", f), "utf8").matchAll(/["'(](assets\/[\w./-]+\.(?:webp|png|jpe?g|svg|woff2))/g)) probar("js/" + f, m[1], ".");
  }
  return { rotos: [...new Set(rotos)], total };
}
