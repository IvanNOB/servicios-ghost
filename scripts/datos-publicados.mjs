/* Lee de Supabase los locales publicados. Lo usan restaurantes.mjs y logos.mjs. */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const leer = (r) => readFileSync(join(RAIZ, r), "utf8");

export async function datosPublicados() {
  const caja = { window: {} };
  vm.createContext(caja);
  vm.runInContext(leer("js/supabase-config.js") + ";this.U=SUPABASE_URL;this.K=SUPABASE_ANON_KEY;", caja);
  const pedir = async (ruta) => {
    const r = await fetch(caja.U + "/rest/v1/" + ruta, { headers: { apikey: caja.K, Authorization: "Bearer " + caja.K }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error("Supabase respondió " + r.status);
    return r.json();
  };
  const [locales, ajuste] = await Promise.all([
    pedir("restaurantes?select=id,nombre,cat,descripcion,logo,carta,visible"),
    pedir("ajustes?select=valor&clave=eq.vitrina"),
  ]);
  const vitrina = ajuste[0]?.valor;
  if (!locales.length) throw new Error("no llegaron locales");
  const ids = vitrina?.activo && vitrina.ids?.length ? vitrina.ids : locales.filter((r) => r.visible !== false).map((r) => r.id);
  return { locales: locales.map((r) => ({ ...r, desc: r.descripcion })), ids };
}
