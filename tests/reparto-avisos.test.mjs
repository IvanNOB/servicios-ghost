import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {iniciarServidor} from './servidor.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const code=readFileSync(new URL('../reparto/avisos-sw.js',import.meta.url),'utf8');
const job='11111111-2222-3333-4444-555555555555';

test('Aviso privado, sonido del sistema, duplicados, caducidad y apertura de la bandeja',async()=>{
 const handlers={},shown=[],opened=[],requested=[];
 const base='https://example.org/reparto/';
 const self={location:{href:base+'avisos-sw.js'},registration:{
   getNotifications:async()=>shown,showNotification:async(title,opts)=>shown.push({title,...opts})},
   clients:{matchAll:async()=>[{url:'https://example.org/',focus:()=>assert.fail('No debe abrir la tienda')}],
    openWindow:async url=>opened.push(url)},addEventListener:(k,h)=>{handlers[k]=h}};
 vm.runInNewContext(code,{self,URL,fetch:()=>requested.push(true)});
 async function fire(name,event){let wait;handlers[name]({...event,waitUntil:p=>{wait=p}});await wait}
 const push=(until)=>fire('push',{data:{json:()=>({job,until,telefono:'privado',direccion:'domicilio privado'})}});
 await push(Date.now()-10);assert.equal(shown.length,0);
 await push(Date.now()+90000);await push(Date.now()+50000);assert.equal(shown.length,1);
 assert.equal(shown[0].silent,false);assert.ok(shown[0].vibrate.length);
 assert.ok(!JSON.stringify(shown[0]).includes('privado'));assert.deepEqual(requested,[]);
 await fire('notificationclick',{notification:{close(){}}});assert.deepEqual(opened,[base]);
 let focused=false;
 self.clients.matchAll=async()=>[{url:base,focus:()=>{focused=true},postMessage:m=>assert.equal(m.type,'sg-inbox')}];
 await fire('notificationclick',{notification:{close(){}}});assert.equal(focused,true);assert.equal(opened.length,1);
});

test('Reparto a 360 px, permiso voluntario, alta, reapertura y fin de turno con API simulada',async t=>{
 const server=await iniciarServidor(),browser=await chromium.launch();
 t.after(async()=>{await browser.close();await server.cerrar()});
 const context=await browser.newContext({viewport:{width:360,height:760},permissions:['geolocation'],geolocation:{latitude:1.3355,longitude:-74.8445,accuracy:20}});
 let device='',consent=false,subscribed=false;
 const state={nombre:'Moto local',turno:false,avisos:false,pedido:null,ahora:new Date().toISOString(),vence:new Date(Date.now()+600000).toISOString()};
 const observed=[],errors=[];
 await context.addInitScript(()=>{
  const fake={permission:'default',requestPermission:async()=>fake.permission=window.permitir?'granted':'denied'};
  Object.defineProperty(window,'Notification',{value:fake});
  if(!window.PushManager)Object.defineProperty(window,'PushManager',{value:function(){}});
  const sub={unsubscribe:async()=>true,toJSON:()=>({endpoint:'https://example.invalid/only-local',keys:{}})};
  const reg={scope:new URL('./',location.href).href,active:{},getNotifications:async()=>[],pushManager:{
   getSubscription:async()=>null,subscribe:async opts=>{if(!opts.userVisibleOnly)throw Error('consent');return sub}
  }};
  Object.defineProperty(navigator,'serviceWorker',{value:{register:async()=>reg,getRegistration:async()=>reg,addEventListener(){}}});
 });
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===new URL(server.url).origin)return route.continue();
  if(!url.pathname.startsWith('/rest/v1/rpc/sg_'))return route.abort();
  const reqBody=req.postDataJSON(),{op,d,token}=reqBody;observed.push(op);
  if(op==='vincular')device=d.device;
  else if(!device||token!==device)errors.push('Credencial de turno incorrecta');
  if(op==='entrar')state.turno=true;
  if(op==='salir')state.turno=state.avisos=false;
  if(op==='activar'){subscribed=!!d.endpoint&&!!d.publicKey;state.avisos=true}
  if(op==='apagar')state.avisos=false;
  if(op==='abrir'||op==='lote'){
   assert.equal(url.pathname,'/rest/v1/rpc/sg_gps_turno');
   assert.equal(state.turno,true);
   const turno='4b5d57a2-47ac-4fbc-b84b-d45f77e34560',ms=Date.now();
   if(op==='abrir')return route.fulfill({json:{turno,ms,inicio:ms-10000,vence:ms+600000}});
   assert.equal(d.turno,turno);
   assert.deepEqual(d.puntos[0].slice(1),[1.3355,-74.8445,20]);
   assert.ok(Number.isSafeInteger(d.puntos[0][0]));
   return route.fulfill({json:{ok:true,turno,recibidos:d.puntos.length,ultimo:d.puntos.at(-1)[0]}});
  }
  const reply=op==='config'?{publicKey:'B'+'A'.repeat(86)}:op==='activar'?{activo:true}:state;
  return route.fulfill({json:reply});
 });
 const p=await context.newPage();p.setDefaultTimeout(6000);
 p.on('pageerror',err=>errors.push(err.message));
 const url=server.url+'reparto/index.html';
 await p.goto(url+'#alta='+'a'.repeat(64));
 for(const op of ['vincular','entrar'])await p.locator('[data-op='+op+']').click();
 await p.locator('#alerts').waitFor();
 await p.getByText(/Posición confirmada/).waitFor();
 assert.ok(observed.includes('abrir')&&observed.includes('lote'));assert.ok(!observed.includes('gps'));assert.ok(await p.locator('#gps').isHidden(),'sin botón para detener la ubicación en turno');
 assert.ok(!observed.includes('config'));assert.ok(!subscribed);
 await p.locator('#alerts').click();await p.getByText(/Permiso bloqueado/).waitFor();
 assert.ok(!observed.includes('activar'));
 await p.evaluate(()=>{window.permitir=true;Notification.permission='default'});
 await p.locator('#alerts').click();await p.getByText(/Avisos activos en este/).waitFor();
 consent=await p.evaluate(()=>Notification.permission==='granted');
 assert.equal(consent,true);assert.equal(subscribed,true);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.ok(!p.url().includes('alta='));
 await p.close();
 await context.addInitScript(()=>{Notification.permission='granted'});
 const q=await context.newPage();q.setDefaultTimeout(6000);
 await q.goto(url);await q.getByText('Disponible',{exact:true}).waitFor();
 await q.locator('#alerts').click();await q.getByText('Activar avisos con sonido',{exact:true}).waitFor();
 assert.equal(observed.filter(o=>o==='apagar').length,1);
 await q.locator('#out').click();await q.locator('[data-op=entrar]').waitFor();
 assert.equal(state.turno,false);assert.equal(state.avisos,false);
 assert.equal(await q.evaluate(()=>localStorage.getItem('sg.reparto.avisos.v1')),null);
 assert.deepEqual(errors,[]);
});

test('Sin permiso de ubicación no se entra en turno',async t=>{
 const server=await iniciarServidor(),browser=await chromium.launch();
 t.after(async()=>{await browser.close();await server.cerrar()});
 const context=await browser.newContext({viewport:{width:360,height:760}});
 const state={nombre:'Moto local',turno:false,avisos:false,pedido:null,ahora:new Date().toISOString(),vence:new Date(Date.now()+600000).toISOString()};
 const observed=[];
 await context.addInitScript(()=>{
  navigator.geolocation.getCurrentPosition=(ok,no)=>setTimeout(()=>no({code:1,PERMISSION_DENIED:1}),10);
 });
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===new URL(server.url).origin)return route.continue();
  if(!url.pathname.startsWith('/rest/v1/rpc/sg_'))return route.abort();
  const {op}=req.postDataJSON();observed.push(op);
  if(op==='entrar')state.turno=true;
  return route.fulfill({json:op==='config'?{publicKey:'B'+'A'.repeat(86)}:state});
 });
 const p=await context.newPage();p.setDefaultTimeout(6000);
 await p.goto(server.url+'reparto/index.html#alta='+'a'.repeat(64));
 await p.locator('[data-op=vincular]').click();
 await p.locator('[data-op=entrar]').click();
 await p.getByText(/Para entrar en turno activa la ubicación/).waitFor();
 assert.ok(!observed.includes('entrar'));assert.equal(state.turno,false);
});
