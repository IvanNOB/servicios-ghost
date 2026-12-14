const project = Deno.env.get("SUPABASE_URL")!;
const adminKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const origin = "https://servicioghost.es";
// Huella SHA-256 de la clave anon publicada en js/supabase-config.js.
const storefrontKeyHash = "283c3e42d0d4d8d5f3b9f5e39cb5c2ca28944a25265bbe261db9c89a2b116e2b";
const encode = (value: string) => new TextEncoder().encode(value);
const hex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, "0")).join("");

function json(status: number, data: unknown) {
  return Response.json(data, { status, headers: {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-ghost-chat-key",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
  } });
}

function post(path: string, key: string, body: unknown, token = key) {
  return fetch(project + path, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

Deno.serve(async (req: Request) => {
  if (req.headers.get("origin") !== origin) return json(403, { error: "Origen no autorizado" });
  if (req.method === "OPTIONS") return json(200, {});
  if (req.method !== "POST") return json(405, { error: "Método no permitido" });
  if (!project || !anonKey || !adminKey) return json(503, { error: "Chat sin configurar" });
  const storefrontKey = req.headers.get("x-ghost-chat-key") || "";
  if (storefrontKey.length !== 208 || hex(await crypto.subtle.digest("SHA-256", encode(storefrontKey))) !== storefrontKeyHash) {
    return json(403, { error: "Clave pública de la tienda no válida" });
  }

  const restaurant = new URL(req.url).searchParams.get("restaurante") ?? "atemporal";
  if (!/^[a-z0-9-]{1,80}$/.test(restaurant)) return json(400, { error: "Restaurante inválido" });

  let userId: string | undefined;
  try {
    const address = req.headers.get("cf-connecting-ip") || "sin-ip";
    const hash = await crypto.subtle.sign("HMAC", await crypto.subtle.importKey(
      "raw", encode(adminKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
    ), encode(address));
    const source = hex(hash);
    const limit = await post("/rest/v1/rpc/ghost_chat_reservar_invitado_en", adminKey, { p_origen: source, p_restaurante: restaurant });
    if (!limit.ok) throw Error("No se pudo reservar acceso");
    if (!await limit.json()) return json(429, { error: "Chat temporalmente no disponible. Intenta más tarde." });

    const uuid = crypto.randomUUID();
    const email = `ghost-chat-${uuid}@guest.servicioghost.invalid`;
    const password = hex(crypto.getRandomValues(new Uint8Array(24)).buffer) + "aA!1";
    const created = await post("/auth/v1/admin/users", adminKey, {
      email, password, email_confirm: true, app_metadata: { ghost_chat_guest: "atemporal" },
    });
    if (!created.ok) throw Error("No se pudo crear sesión");
    userId = (await created.json()).id;
    if (!userId) throw Error("No se confirmó la cuenta");
    const login = await post("/auth/v1/token?grant_type=password", storefrontKey, { email, password });
    if (!login.ok) throw Error("No se pudo iniciar el chat");
    const { access_token, refresh_token } = await login.json();
    if (!access_token || !refresh_token) throw Error("Sesión no disponible");
    const access = await post("/rest/v1/rpc/ghost_chat_acceder_invitado", storefrontKey,
      { p_restaurante: restaurant }, access_token);
    if (!access.ok || !await access.json()) throw Error("No se pudo habilitar el acceso");
    return json(200, { access_token, refresh_token });
  } catch (_) {
    if (userId) await fetch(`${project}/auth/v1/admin/users/${userId}`, {
      method: "DELETE", headers: { apikey: adminKey, Authorization: `Bearer ${adminKey}` },
    }).catch(() => {});
    return json(503, { error: "No se pudo abrir el chat. Intenta de nuevo en un momento." });
  }
});
