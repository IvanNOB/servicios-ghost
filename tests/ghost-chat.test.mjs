/* Prueba de interfaz: API simulada, dos personas, sin tocar Supabase real. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { iniciarServidor } from "./servidor.mjs";
import { abrirTienda, cerrarComunicado } from "./ayuda.mjs";
const ID="c0000000-0000-0000-0000-000000000001";
const mock=`window.supabase={createClient(){
 const options=new URLSearchParams(location.search);
 const side=options.get("modo")==="aliado"?"restaurante":"cliente";
 const session={access_token:"mock-token",user:{id:side==="cliente"?"10000000-0000-0000-0000-000000000001":"10000000-0000-0000-0000-000000000003"}};
 let active=options.get("acceso")==="invitado"?null:session;
 const req=async(action,args={})=>{const r=await fetch("/__ghost-chat-mock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({side,action,args})});return r.json()};
 const builder=(table)=>{const args={table};const q={
 select(){return q},eq(k,v){args[k]=v;return q},gt(k,v){args.gt=v;return q},lt(k,v){args.lt=v;return q},
 order(k,o){args.asc=o.ascending;return q},limit(n){args.limit=n;return q},single(){return req("select",args)},
 then(ok,bad){return req("select",args).then(ok,bad)}
 };return q};
 const channel={on(){return channel},subscribe(){return channel}};
 return {rpc:(name,args)=>req(name,args),from:builder,channel:()=>channel,removeChannel:async()=>{},realtime:{setAuth:async()=>{}},
 auth:{getSession:async()=>({data:{session:active}}),setSession:async()=>({data:{session:active=session}}),onAuthStateChange:()=>{},signOut:async()=>({})},
 functions:{invoke:async(name,o)=>{const uid=side==="cliente"?"10000000-0000-0000-0000-000000000001":"10000000-0000-0000-0000-000000000003";
 const path=o.headers["X-Ghost-Chat-Conversacion"]+"/"+uid+"/"+o.headers["X-Ghost-Chat-Clave"]+".jpg";
 return req("upload",{path,size:o.body.size,type:o.body.type});}},
 storage:{from:()=>({createSignedUrl:async(path)=>req("photo",{path})})}};
}};`;
test("Ghost Chat: cliente y aliado conversan, lectura, foto y búsqueda sin recargar y pedido confirmado", {timeout:110000}, async()=>{
 const s=await iniciarServidor();const browser=await chromium.launch();const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
 let altas=0,ventas=0;
 const rows=[];const reads={cliente:0,restaurante:0};const files=new Set();const errors=[];
 await context.route("**/js/vendor/supabase-js.js",r=>r.fulfill({contentType:"application/javascript",body:mock}));
 await context.route("**/__ghost-chat-mock",async route=>{
   const {side,action,args}=route.request().postDataJSON();let data=null;let error=null;
   switch(action){
    case "ghost_chat_lado":data=side;break;
    case "ghost_chat_abrir":data=ID;break;
    case "ghost_chat_latido":data=true;break;
    case "ghost_chat_bandeja":{
      const last=rows.at(-1);data=[{id:ID,nombre:"Cliente de prueba",ultimo:last?.texto||"",ultimo_en:last?.creado_en||null,cliente_leido:reads.cliente,restaurante_leido:reads.restaurante,sin_leer:rows.filter(x=>x.lado!==side&&x.id>reads[side]).length}];break;
    }
    case "ghost_chat_pedido":{
      assert.equal(args.p_conversacion,ID);
      if(args.p_accion==="carta"){
        data={id:"antojo-house",nombre:"Antojo House",abierto:true,tarifa:3000,barrios:[],carta:[
          {sec:"Salados",items:[{n:"Panini",id:"pan",p:12000,opciones:[{nombre:"Tamaño",opciones:[{n:"Sencillo"},{n:"Doble",precio:6500}]}]},
            {n:"Agotado",id:"fuera",p:3000,agotado:true}],adiciones:[{n:"Queso extra",precio:2500}]},
          {sec:"Postres",items:[{n:"Torta",id:"torta",p:7500}]}
        ]}; break;
      }
      const previous=rows.filter(m=>m.pedido).at(-1);
      assert.equal(args.p_anterior,previous?.id||0);
      const req=args.p_datos;
      let pedido=previous?.pedido;
      if(["solicitar","proponer"].includes(args.p_accion)){
        const staffAction=args.p_accion==="proponer";
        assert.equal(side,staffAction?"restaurante":"cliente");
        pedido={estado:staffAction?"propuesto":"solicitado",items:req.items,entrega:req.entrega,subtotal:req.items.reduce((n,x)=>n+x.subtotal,0)};
      }else if(args.p_accion==="cambios")pedido={...pedido,estado:"cambios",cambios:req.texto};
      else if(args.p_accion==="confirmar"){
        assert.equal(side,"cliente");assert.deepEqual(Object.keys(req).sort(),["nombre","telefono"]);
        assert.equal(pedido.estado,"propuesto");assert.equal(pedido.subtotal,14500);
        assert.equal(pedido.entrega.domicilio,3000);assert.equal(pedido.items[0].nota,"Sin salsa");
        assert.equal(pedido.items[0].plato_id,"pan--sencillo-mas-queso-extra");
        pedido={...pedido,estado:"confirmado",codigo:"GH-ABCDEFGHJK"};ventas++;
      }else throw Error("Acción de pedido inesperada");
      data={id:rows.length+1,codigo:pedido.codigo};
      rows.push({id:data.id,conversacion_id:ID,lado:side,texto:args.p_accion,pedido,creado_en:new Date().toISOString()});break;
    }
    case "ghost_chat_enviar":
      if(args.p_foto&&!files.has(args.p_foto)){error={code:"22023"};break;}
      data=rows.length+1;rows.push({id:data,conversacion_id:ID,lado:side,texto:args.p_texto,foto:args.p_foto,creado_en:new Date().toISOString()});break;
    case "ghost_chat_leer":reads[side]=Math.max(reads[side],args.p_hasta);break;
    case "select":
      data=args.table==="restaurantes"?{nombre:"Antojo House",logo:"assets/inicio/ghost.webp"}:rows.filter(x=>(args.lt===undefined||x.id<args.lt)&&(args.gt===undefined||x.id>args.gt)).sort((a,b)=>args.asc?a.id-b.id:b.id-a.id).slice(0,args.limit||50);break;
    case "upload":assert.equal(args.type,"image/jpeg");files.add(args.path);data={path:args.path};break;
    case "photo":data={signedUrl:s.url+"assets/inicio/ghost.webp"};break;
    default:error={message:"RPC no prevista: "+action};
   }
   await route.fulfill({contentType:"application/json",body:JSON.stringify({data,error})});
 });
 await context.route(/\/functions\/v1\/ghost-chat-invitado(?:\?|$)/, async route=>{
   altas++;
   assert.equal(new URL(route.request().url()).searchParams.get("restaurante"),"antojo-house");
   await route.fulfill({json:{access_token:"mock-token",refresh_token:"mock-refresh"},headers:{"Access-Control-Allow-Origin":"*"}});
 });
 const client=await context.newPage();const staff=await context.newPage();
 for(const p of [client,staff])p.on("pageerror",e=>errors.push(e.message));
 try{
   await client.goto(s.url+"ghost-chat.html?restaurante=antojo-house&acceso=invitado");
   await staff.goto(s.url+"ghost-chat.html?modo=aliado&restaurante=antojo-house");
   await client.bringToFront();
   await client.locator("#gcCustomerActions").waitFor({state:"visible"});
   assert.equal(altas,1);
   assert.equal(await client.locator("#gcLogin").isVisible(),false);
   assert.equal(await client.locator("#gcOrder").getAttribute("href").then(h=>new URL(h).searchParams.get("ghost-pedido")),"1");
   const menu=new URL(await client.locator("#gcMenu").getAttribute("href"));
   assert.equal(menu.hash,"#r=antojo-house");
   assert.equal(menu.search,"");
   assert.equal(await client.locator("#gcMap").getAttribute("href").then(h=>new URL(h).hostname),"www.google.com");
   await client.locator("#gcEmoji").click();await client.locator("[data-gc-emoji='☕']").click();assert.equal(await client.locator("#gcText").inputValue(),"☕");
   await client.locator("#gcText").fill("¿Tienen café helado? <script>prueba</script>");
   await client.locator("#gcSend").click();
   await client.getByText("¿Tienen café helado? <script>prueba</script>",{exact:true}).waitFor();
   await staff.bringToFront();
   await staff.locator("#gcList").getByText("¿Tienen café helado? <script>prueba</script>",{exact:true}).waitFor({timeout:12000});
   await staff.locator("#gcSearch").fill("no existe");assert.equal(await staff.locator(".gc-conv").count(),0);
   await staff.locator("#gcSearch").fill("cliente");await staff.locator(".gc-conv").click();
   await staff.locator("#gcMessages").getByText("¿Tienen café helado? <script>prueba</script>",{exact:true}).waitFor();
   await staff.locator("#gcText").fill("Sí, tenemos café helado.");
   await staff.locator("#gcSend").click();
   await client.bringToFront();
   await client.getByText("Sí, tenemos café helado.",{exact:true}).waitFor({timeout:12000});
   const photo=await client.evaluate(async()=>{const c=document.createElement("canvas");c.width=10;c.height=10;const ctx=c.getContext("2d");ctx.fillStyle="#ff0";ctx.fillRect(0,0,10,10);return c.toDataURL("image/png").split(",")[1]});
   await client.locator("#gcPhoto").setInputFiles({name:"prueba.png",mimeType:"image/png",buffer:Buffer.from(photo,"base64")});
   await client.locator("#gcSend").click();
   await client.locator("#gcMessages img").waitFor();
   await staff.bringToFront();await staff.locator("#gcMessages img").waitFor({timeout:12000});
   assert.equal(rows.length,3);assert.equal(files.size,1);
   assert.equal(await client.locator("#gcMessages script").count(),0);
   assert.ok(reads.restaurante>=1);
   await staff.setViewportSize({width:1200,height:800});
   assert.equal(await staff.locator("#gcInbox").isVisible(),true);
   assert.equal(await staff.locator("#gcNav").isVisible(),true);assert.equal(await staff.locator("#gcStaffTop").isVisible(),true);
   assert.equal(await client.locator(".gc-message.gc-own").first().isVisible(),true);
   assert.equal(await client.locator(".gc-message-row").count(),3);
   assert.equal(await client.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   // La solicitud no sale del chat. Solo la confirmación final registra la venta.
   const btn=(p,name)=>p.getByRole("button",{name,exact:typeof name==="string"});
   await client.bringToFront();await client.locator("#gcOrder").click();
   assert.equal(await btn(client,/Agotado/).isDisabled(),true);
   await btn(client,"Postres").click();assert.equal(await btn(client,/Panini/).count(),0);
   await client.getByRole("searchbox",{name:"Buscar producto"}).fill("panini");
   await btn(client,/Panini/).click();await client.getByRole("radio",{name:"Sencillo"}).check();
   await client.getByRole("checkbox",{name:/Queso extra/}).check();
   await client.getByPlaceholder("Ej. Sin cebolla").fill("Sin salsa");
   await btn(client,"Agregar una unidad de Panini").click();await btn(client,"Agregar al pedido").click();
   await btn(client,"Pedir por chat").click();
   await staff.bringToFront();await staff.getByText("Solicitud de pedido",{exact:true}).waitFor({timeout:12000});
   await btn(staff,"Tomar pedido").click();await btn(staff,"Editar entrega y pago").click();
   await staff.getByLabel("Dirección de entrega").fill("Parque principal");await btn(staff,"Guardar cambios").click();
   await btn(staff,"Enviar resumen").click();
   await client.bringToFront();await btn(client,"Pedir cambios").click({timeout:12000});
   await client.getByLabel("¿Qué quieres cambiar?").fill("Solo uno");await btn(client,"Enviar al restaurante").click();
   await staff.bringToFront();await staff.getByText("Solo uno",{exact:true}).waitFor({timeout:12000});
   assert.equal(ventas,0);await btn(staff,"Tomar pedido").click();
   await btn(staff,/Quitar una unidad/).click();await btn(staff,"Enviar resumen").click();
   await client.bringToFront();await btn(client,"Confirmar pedido").click({timeout:12000});
   await client.getByRole("dialog").getByLabel("Nombre").fill("Cliente de prueba");
   await client.getByLabel("Celular de 10 dígitos").fill("3000000000");await btn(client,"Confirmar y enviar").click();
   await client.getByText("GH-ABCDEFGHJK",{exact:true}).waitFor({timeout:12000});
   assert.equal(ventas,1);assert.equal(await btn(client,"Confirmar pedido").count(),0);
   assert.deepEqual(errors,[]);
 }finally{await browser.close();await s.cerrar();}
});

test("Ghost Chat: la carta normal muestra el acceso del aliado correspondiente", {timeout:20000}, async()=>{
 const tienda=await abrirTienda({supabase:{
   ghost_chat_disponible:(ruta,{p_restaurante})=>ruta.fulfill({json:p_restaurante==="antojo-house"})
 }});
 const {pagina,url}=tienda;
 try{
   await pagina.goto(url+"#r=antojo-house");
   await cerrarComunicado(pagina);
   const chat=pagina.getByRole("button",{name:"Hablar con el restaurante"});
   await chat.click();
   const frame=new URL(await pagina.locator("iframe[title='Conversaciones de Ghost Chat']").getAttribute("src"));
   assert.equal(frame.searchParams.get("restaurante"),"antojo-house");
   assert.equal(frame.searchParams.get("acceso"),"invitado");
   await pagina.getByRole("button",{name:"Cerrar ×"}).click();
   await pagina.evaluate(()=>location.hash="r=tricarne");
   await pagina.getByRole("heading",{name:"Tricarne",level:1}).waitFor();
   await chat.waitFor({state:"detached"});
 }finally{await tienda.cerrar();}
});
