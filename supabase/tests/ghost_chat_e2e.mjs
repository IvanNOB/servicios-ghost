// Ejecutar exclusivamente contra Supabase local descartable.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { chromium } from "playwright";

const URL_LOCAL=process.env.API_URL;
const DB=process.env.DB_URL;
const ANON=process.env.ANON_KEY||process.env.PUBLISHABLE_KEY;
const SERVICE=process.env.SERVICE_ROLE_KEY||process.env.SECRET_KEY;
for(const [key,value] of Object.entries({URL_LOCAL,DB,ANON,SERVICE}))assert.ok(value,key+" no configurado");
assert.ok(["127.0.0.1","localhost"].includes(new URL(URL_LOCAL).hostname),"Prohibido usar API remota");
assert.ok(["127.0.0.1","localhost"].includes(new URL(DB).hostname),"Prohibido usar DB remota");
const ROOT=new URL("../../",import.meta.url);
const password="Ghost-test-"+randomUUID()+"!1";
const uuid=()=>randomUUID();
async function api(path,{token=ANON,body,method=body===undefined?"GET":"POST",headers={}}={}) {
  const res=await fetch(URL_LOCAL+path,{method,headers:{apikey:ANON,Authorization:"Bearer "+token,...(body===undefined?{}:{"Content-Type":"application/json"}),...headers},body:body===undefined?undefined:body instanceof Uint8Array?body:JSON.stringify(body)});
  const raw=await res.text();let data;try{data=JSON.parse(raw)}catch{data=raw}
  return {ok:res.ok,status:res.status,data};
}
async function create(name) {
  const email=name+"@example.invalid";
  const result=await api("/auth/v1/admin/users",{token:SERVICE,body:{email,password,email_confirm:true}});
  assert.equal(result.ok,true,"Crear usuario ficticio: "+name+" HTTP "+result.status);
  const id=result.data.id;assert.match(id,/^[a-f0-9-]{36}$/);
  const login=await api("/auth/v1/token?grant_type=password",{body:{email,password}});
  assert.equal(login.ok,true,"Autenticar usuario de prueba: "+name);
  return {id,email,token:login.data.access_token};
}
const customer=await create("ghost-cliente-a"), other=await create("ghost-cliente-b"), staff=await create("ghost-aliado-at"), foreign=await create("ghost-aliado-fenix"), supervisor=await create("ghost-supervisor");
const seed=`
insert into public.restaurantes(id,nombre,cat,carta,visible) values('atemporal','Atemporal Coffee · Ficticio','Cafetería','[]',true),('fenix-prueba','Fénix · Ficticio','Comida china','[]',true) on conflict(id) do nothing;
insert into public.perfiles(user_id,rol,restaurante_id) values ('${staff.id}','aliado','atemporal'),('${foreign.id}','aliado','fenix-prueba'),('${supervisor.id}','admin',null);
insert into public.ghost_chat_pilotos(restaurante_id,activo) values('atemporal',true),('fenix-prueba',true) on conflict(restaurante_id) do update set activo=true;
insert into public.ghost_chat_accesos(restaurante_id,user_id,lado,nombre) values ('atemporal','${customer.id}','cliente','Cliente A'),('atemporal','${other.id}','cliente','Cliente B'),('atemporal','${staff.id}','restaurante','Aliado AT'),('fenix-prueba','${foreign.id}','restaurante','Aliado Fénix'),('fenix-prueba','${other.id}','cliente','Cliente B');
`;
const seeded=spawnSync("psql",[DB,"-v","ON_ERROR_STOP=1"],{input:seed,encoding:"utf8"});
assert.equal(seeded.status,0,seeded.stderr);
const rpc=(u,name,body={})=>api("/rest/v1/rpc/"+name,{token:u.token,body});
async function success(p){const x=await p;assert.equal(x.ok,true,"HTTP "+x.status+" "+JSON.stringify(x.data).slice(0,500));return x.data;}
const conv=await success(rpc(customer,"ghost_chat_abrir",{p_restaurante:"atemporal"}));
const convOther=await success(rpc(other,"ghost_chat_abrir",{p_restaurante:"atemporal"}));
const foreignConv=await success(rpc(other,"ghost_chat_abrir",{p_restaurante:"fenix-prueba"}));
assert.notEqual(conv,convOther);
assert.equal((await rpc(foreign,"ghost_chat_enviar",{p_conversacion:conv,p_texto:"NO",p_foto:null,p_clave:uuid()})).ok,false);
console.log("Auth real y conversaciones separadas: OK");

// Servidor local fijo solo para navegador y pruebas CORS. No toca archivos fuente.
const types={html:"text/html",js:"application/javascript",css:"text/css",webp:"image/webp",png:"image/png"};
const server=createServer((req,res)=>{
  try {
    const path=new URL(req.url,"http://127.0.0.1:8789").pathname;
    if(path==="/js/supabase-config.js"){
      res.writeHead(200,{"Content-Type":"application/javascript"});
      return res.end("const SUPABASE_URL="+JSON.stringify(URL_LOCAL)+"; const SUPABASE_ANON_KEY="+JSON.stringify(ANON)+";");
    }
    if(path==="/realtime-test.html"){
      res.writeHead(200,{"Content-Type":"text/html"});
      return res.end('<!doctype html><script src="/js/vendor/supabase-js.js"></script>');
    }
    const url=new URL("."+path,ROOT);
    if(!url.href.startsWith(ROOT.href)){res.writeHead(403).end();return;}
    let bytes=readFileSync(url);
    if(path==="/ghost-chat.html"){
      const ws=URL_LOCAL.replace(/^http/,"ws");
      bytes=Buffer.from(bytes.toString("utf8").replaceAll("https://pljbshoffskusdvjmidv.supabase.co",URL_LOCAL).replaceAll("wss://pljbshoffskusdvjmidv.supabase.co",ws));
    }
    res.writeHead(200,{"Content-Type":types[path.split(".").pop()]||"application/octet-stream","Cache-Control":"no-store"});res.end(bytes);
  } catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(8789,"127.0.0.1",resolve));
const browser=await chromium.launch();
const base="http://127.0.0.1:8789/";
const contexts=[];
async function newPage(width=390){const c=await browser.newContext({viewport:{width,height:844},serviceWorkers:"block"});contexts.push(c);return c.newPage();}
try {
  // Realtime real con el mismo SDK que usa la página; verificar entrega y exclusión.
  const watch=await newPage(), deny=await newPage();
  async function subscribe(page,user){
    await page.goto(base+"realtime-test.html");
    await page.evaluate(async ({url,key,email,password})=>{
      window.sb=supabase.createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
      const login=await sb.auth.signInWithPassword({email,password});
      if(login.error)throw login.error;
      await sb.realtime.setAuth(login.data.session.access_token);
      window.events=[];
      window.channelStatus=[];
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error("Realtime no conectó")),15000);
        sb.channel("test-"+crypto.randomUUID()).on("postgres_changes",{event:"INSERT",schema:"public",table:"ghost_chat_mensajes"},payload=>events.push(payload.new)).subscribe(status=>{
          window.channelStatus.push(status);
          if(status==="SUBSCRIBED"){clearTimeout(timeout);resolve();}
          else if(status==="CHANNEL_ERROR"||status==="TIMED_OUT"){clearTimeout(timeout);reject(Error(status));}
        });
      });
    },{url:URL_LOCAL,key:ANON,email:user.email,password});
  }
  await subscribe(watch,staff);await subscribe(deny,foreign);
  // Confirmar permisos de SELECT antes de diagnosticar WebSocket.
  await success(api("/rest/v1/ghost_chat_conversaciones?select=id&id=eq."+conv,{token:staff.token})).then(rows=>assert.equal(rows.length,1));
  // Realtime puede necesitar inicializar la réplica local tras crear la publicación.
  // Enviar mensajes de prueba distintos hasta recibir un evento real; nunca aprobar por polling.
  let id, delivered=false;
  for(let n=0;n<3;n++){
    id=await success(rpc(customer,"ghost_chat_enviar",{p_conversacion:conv,p_texto:"Hola desde la prueba real "+(n+1),p_foto:null,p_clave:uuid()}));
    try {
      await watch.waitForFunction(id=>events.some(e=>String(e.id)===String(id)),id,{timeout:15000});
      delivered=true;break;
    } catch(error) {
      console.log("Intento Realtime",n+1,await watch.evaluate(()=>({estados:channelStatus,eventos:events.map(e=>({id:e.id,tipo:typeof e.id}))})));
      if(n===2)throw error;
    }
  }
  assert.ok(delivered,"Atemporal debe recibir evento real por WebSocket");
  const foreignId=await success(rpc(other,"ghost_chat_enviar",{p_conversacion:foreignConv,p_texto:"Control positivo Fénix",p_foto:null,p_clave:uuid()}));
  await deny.waitForFunction(id=>events.some(e=>String(e.id)===String(id)),foreignId,{timeout:15000});
  assert.equal(await deny.evaluate(c=>events.some(e=>e.conversacion_id===c),conv),false,"Fénix recibió evento ajeno");
  assert.equal(await watch.evaluate(c=>events.some(e=>e.conversacion_id===c),foreignConv),false,"Atemporal recibió evento de Fénix");
  for(const u of [other,foreign,supervisor]){
    const r=await success(api("/rest/v1/ghost_chat_mensajes?select=id&conversacion_id=eq."+conv,{token:u.token}));
    assert.equal(r.length,0,"Historial privado filtrado por RLS");
  }
  await success(rpc(staff,"ghost_chat_leer",{p_conversacion:conv,p_hasta:id}));
  const bandeja=await success(rpc(customer,"ghost_chat_bandeja",{p_restaurante:"atemporal"}));
  assert.equal(Number(bandeja[0].restaurante_leido),Number(id));
  console.log("WebSocket Realtime y aislamiento RLS: OK");

  const client=await newPage(), staffPage=await newPage(1200);
  await client.goto(base+"ghost-chat.html?restaurante=atemporal");
  await client.locator("#gcEmail").fill(customer.email);await client.locator("#gcPassword").fill(password);
  await client.locator("#gcLoginForm button").click();
  await client.locator("#gcName").getByText("Atemporal Coffee · Ficticio").waitFor({timeout:15000});
  // Iniciar sesión normal del panel para que el aliado use la misma sesión.
  await staffPage.goto(base+"realtime-test.html");
  await staffPage.evaluate(async ({url,key,email,password})=>{
    const login=await supabase.createClient(url,key).auth.signInWithPassword({email,password});
    if(login.error)throw login.error;
  },{url:URL_LOCAL,key:ANON,email:staff.email,password});
  await staffPage.goto(base+"ghost-chat.html?modo=aliado&restaurante=atemporal");
  await staffPage.locator("#gcList").getByText("Cliente A",{exact:true}).click({timeout:15000});
  await staffPage.locator("#gcText").fill("Sí, tenemos café.");
  await staffPage.locator("#gcSend").click();
  await client.locator("#gcMessages").getByText("Sí, tenemos café.",{exact:true}).waitFor({timeout:15000});
  // Foto auténtica: el navegador la recodifica y la función Edge la valida de nuevo.
  const png=await client.evaluate(()=>{const c=document.createElement("canvas");c.width=16;c.height=16;c.getContext("2d").fillRect(0,0,16,16);return c.toDataURL("image/png").split(",")[1]});
  await client.locator("#gcPhoto").setInputFiles({name:"prueba.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  await client.locator("#gcSend").click();
  await staffPage.locator("#gcMessages img").waitFor({timeout:20000});
  await staffPage.waitForFunction(()=>Array.from(document.querySelectorAll("#gcMessages img")).some(i=>i.complete&&i.naturalWidth>0),{},{timeout:15000});
  const messages=await success(api("/rest/v1/ghost_chat_mensajes?select=foto&conversacion_id=eq."+conv+"&foto=not.is.null",{token:staff.token}));
  const photo=messages[0].foto;
  for(const u of [foreign,other,supervisor]) {
    const r=await api("/storage/v1/object/sign/ghost-chat/"+photo,{token:u.token,body:{expiresIn:60}});
    assert.equal(r.ok,false,"URL privada no debe generarse para usuario ajeno");
  }
  const invalidKey=uuid();
  const fake=await api("/functions/v1/ghost-chat-foto",{token:customer.token,body:new Uint8Array([255,216,255,224,1,2,3,4]),headers:{"Content-Type":"image/jpeg","X-Ghost-Chat-Conversacion":conv,"X-Ghost-Chat-Clave":invalidKey}});
  assert.equal(fake.status,400,"Edge debe rechazar JPEG inválido");
  const direct=await api("/storage/v1/object/ghost-chat/"+conv+"/"+customer.id+"/"+uuid()+".jpg",{token:customer.token,body:new Uint8Array([255,216,255,224]),headers:{"Content-Type":"image/jpeg"}});
  assert.equal(direct.ok,false,"No se permiten cargas directas");
  await client.reload();await client.locator("#gcMessages").getByText("Sí, tenemos café.",{exact:true}).waitFor({timeout:15000});
  await client.locator("#gcMessages img").waitFor({timeout:15000});
  console.log("Interfaz real, imágenes Edge/Storage y persistencia tras recargar: OK");
}finally{await browser.close();await new Promise(r=>server.close(r));}
