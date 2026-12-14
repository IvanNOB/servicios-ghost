import { LIMIT, validateJpeg } from "./image.ts";

// Servicio privado de Supabase. No almacenar ni registrar credenciales.
const URL = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const allowed = new Set((Deno.env.get("GHOST_CHAT_ORIGINS") || "https://servicioghost.es,https://ivannob.github.io")
  .split(",").map(s => s.trim()).filter(Boolean));
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;

async function readLimited(req: Request): Promise<Uint8Array> {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > LIMIT || !req.body) throw new Error("Tamaño inválido");
  const reader = req.body.getReader();
  const parts: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > LIMIT) { await reader.cancel(); throw new Error("Tamaño inválido"); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const part of parts) { bytes.set(part,offset); offset += part.length; }
  return bytes;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  const headers = new Headers({
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff",
    "Vary":"Origin",
  });
  if (origin && allowed.has(origin)) {
    headers.set("Access-Control-Allow-Origin",origin);
    headers.set("Access-Control-Allow-Methods","POST,OPTIONS");
    headers.set("Access-Control-Allow-Headers","authorization,apikey,content-type,x-client-info,x-ghost-chat-conversacion,x-ghost-chat-clave,x-region,x-supabase-api-version");
  }
  const respond = (status:number, data:Record<string,unknown>) => new Response(JSON.stringify(data),{status,headers});
  if (origin && !allowed.has(origin)) return respond(403,{error:"Origen no autorizado"});
  if (req.method === "OPTIONS") return new Response(null,{status:204,headers});
  if (req.method !== "POST") return respond(405,{error:"Método no permitido"});
  if (!URL || !ANON || !SERVICE) return respond(503,{error:"Servicio no configurado"});
  const token = req.headers.get("authorization") || "";
  const conversation = (req.headers.get("x-ghost-chat-conversacion") || "").toLowerCase();
  const key = (req.headers.get("x-ghost-chat-clave") || "").toLowerCase();
  if (!/^Bearer [^\s]+$/.test(token)) return respond(401,{error:"Sesión requerida"});
  if (!uuid.test(conversation) || !uuid.test(key) || req.headers.get("content-type")?.split(";")[0] !== "image/jpeg") {
    return respond(400,{error:"Adjunto inválido"});
  }
  try {
    const userResponse = await fetch(URL+"/auth/v1/user",{headers:{apikey:ANON,Authorization:token}});
    if (!userResponse.ok) return respond(401,{error:"Sesión inválida"});
    const user = await userResponse.json();
    if (typeof user.id !== "string" || !uuid.test(user.id)) return respond(401,{error:"Sesión inválida"});
    // La reserva usa el JWT del remitente, nunca la clave de servicio.
    const reserve = await fetch(URL+"/rest/v1/rpc/ghost_chat_reservar_foto",{
      method:"POST", headers:{apikey:ANON,Authorization:token,"Content-Type":"application/json"},
      body:JSON.stringify({p_conversacion:conversation,p_clave:key}),
    });
    if (!reserve.ok) return respond(reserve.status===400?429:403,{error:"Adjunto no autorizado o límite alcanzado"});
    const path = await reserve.json();
    if (path !== conversation+"/"+user.id+"/"+key+".jpg") return respond(403,{error:"Ruta inválida"});
    let jpeg:Uint8Array;
    try { jpeg=validateJpeg(await readLimited(req)); }
    catch (_) { return respond(400,{error:"La fotografía no es un JPEG válido o excede el límite"}); }
    // Solo este servidor puede insertar en el bucket privado. Sin sobrescribir.
    const upload = await fetch(URL+"/storage/v1/object/ghost-chat/"+path.split("/").map(encodeURIComponent).join("/"),{
      method:"POST",headers:{apikey:SERVICE,Authorization:"Bearer "+SERVICE,"Content-Type":"image/jpeg","x-upsert":"false"},
      body:new Uint8Array(jpeg).buffer,
    });
    if (!upload.ok) return respond(409,{error:"No se pudo guardar la fotografía; comprueba si el envío anterior terminó"});
    return respond(200,{path});
  } catch (_) { return respond(503,{error:"No se pudo procesar la fotografía"}); }
});
