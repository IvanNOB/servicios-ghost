'use strict';
// A shift is remembered on this browser only after its owner opts into alerts.
const AvisosTurno=(()=>{
 const saved='sg.reparto.avisos.v1';
 const el=id=>document.getElementById(id);
 const supported=()=>window.isSecureContext&&'serviceWorker' in navigator&&'Notification' in window&&'PushManager' in window;
 const scope=new URL('./',location.href).href;
 const current=()=>{
  try{
   const entry=JSON.parse(localStorage.getItem(saved));
   if(entry&&entry.until>Date.now()&&/^[a-f0-9]{64}$/.test(entry.device))return entry;
   if(entry)localStorage.removeItem(saved);
  }catch{}
  return null;
 };
 const remove=key=>{try{if(current()?.device===key)localStorage.removeItem(saved)}catch{}};
 async function existing(){
  if(!('serviceWorker'in navigator))return null;
  const reg=await navigator.serviceWorker.getRegistration(scope);
  return reg?.scope===scope?reg:null;
 }
 async function worker(){
  const reg=await navigator.serviceWorker.register('./avisos-sw.js',{scope:'./',updateViaCache:'none'});
  if(reg.scope!==scope)throw Error('scope');
  for(let n=0;n<65&&!reg.active;n++)await new Promise(resolve=>setTimeout(resolve,100));
  if(!reg.active)throw Error('install');
  return reg;
 }
 const decode=raw=>Uint8Array.from(atob(raw.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-raw.length%4)%4)),c=>c.charCodeAt(0));
 async function clear(key,unsubscribe){
  if(!key||current()?.device!==key)return;
  remove(key);
  try{
   const reg=await existing();
   if(!reg||current())return;
   for(const n of await reg.getNotifications({tag:'sg-reparto-oferta'}))n.close();
   if(unsubscribe){const sub=await reg.pushManager.getSubscription();if(sub&&!current())await sub.unsubscribe()}
  }catch{}
 }
 function setup({getKey,getState,call,update,beep}){
  const button=el('alerts'),info=el('alertText'),help=el('alertHelp');
  let pending=false,notice='',lastJob=null,fallback=0,seen='',previous='',checking=false;
  const active=()=>!!(getState()?.avisos&&supported()&&Notification.permission==='granted'&&current()?.device===getKey());
  function draw(){
   const state=getState(),on=active();
   button.disabled=pending||!supported();
   button.textContent=pending?'Configurando…':on?'Desactivar avisos':'Activar avisos con sonido';
   button.classList.toggle('secondary',on);
   info.textContent=notice||(!supported()?'Abre el enlace en Chrome de Android. En iPhone, instala esta página en Inicio y ábrela desde allí.':
    Notification.permission==='denied'?'Permiso bloqueado. En la configuración de este sitio, permite las notificaciones y vuelve a activar.':
    on?'Avisos activos en este celular. Revisa que las notificaciones tengan sonido y aparezcan en la pantalla bloqueada.':
    'Activa los avisos para recibir ofertas con la pantalla bloqueada. En tu propio celular, el navegador recordará el turno hasta que salgas o venza el acceso.');
   help.textContent=on?'Pulsa Salir del turno al terminar. El modo silencioso o No molestar puede impedir el sonido.':
    'Con los avisos apagados, mantén esta página visible para recibir ofertas.';
   if(!state?.turno)notice='';
  }
  button.onclick=async()=>{
   if(pending||!getState()?.turno||!supported())return;
   const key=getKey(),off=active();let remembered=false;
   pending=true;notice='';draw();
   try{
    if(off){
     await call('apagar',{},key);await clear(key,true);
     if(key===getKey())getState().avisos=false;
    }else{
     const permit=await Notification.requestPermission();
     if(permit!=='granted'){
      if(permit==='default')notice='No se activaron los avisos. Puedes volver a intentarlo.';
      return;
     }
     const reg=await worker();
     const {publicKey}=await call('config',{},key);
     const applicationServerKey=decode(publicKey);
     let sub=await reg.pushManager.getSubscription();
     if(sub){
      const bytes=new Uint8Array(sub.options?.applicationServerKey||[]);
      const other=current()?.device;
      if((other&&other!==key)||bytes.length!==applicationServerKey.length||!bytes.every((v,i)=>v===applicationServerKey[i])){
       await sub.unsubscribe();sub=null;
      }
     }
     if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey});
     if(getKey()!==key||!getState()?.turno)throw Error('changed');
     const until=Date.parse(getState().vence);
     if(!Number.isFinite(until)||until<=Date.now())throw Error('expired');
     localStorage.setItem(saved,JSON.stringify({device:key,until}));remembered=true;
     const result=await call('activar',{...sub.toJSON(),publicKey},key);
     if(!result.activo||getKey()!==key||!getState()?.turno)throw Error('changed');
     getState().avisos=true;
    }
   }catch{
    if(remembered){remove(key);try{await call('apagar',{},key)}catch{}}
    notice=off?'No se confirmó la desactivación. Comprueba tu conexión y vuelve a intentarlo.':
     'No se confirmaron los avisos. Usa Chrome o Firefox fuera de WhatsApp, comprueba el permiso y vuelve a intentarlo.';
   }finally{pending=false;draw();update()}
  };
  function sync(){
   const state=getState(),key=getKey();
   if(!state?.turno){clearTimeout(fallback);lastJob=null;previous='';if(!pending)clear(key,true);return}
   const id=state.pedido?.etapa==='oferta'?state.pedido.id:'';
   if(previous!==id){
    clearTimeout(fallback);previous=id;
    if(current()?.device===key)existing().then(async reg=>{
     if(reg)for(const n of await reg.getNotifications({tag:'sg-reparto-oferta'}))if(n.data?.job!==id)n.close();
    }).catch(()=>{});
   }
   if(!pending&&state.avisos&&current()?.device===key&&supported()&&Notification.permission!=='granted'&&!checking){
    checking=true;
    call('apagar',{},key).then(()=>clear(key,true)).catch(()=>{}).finally(()=>{checking=false});
   }else if(!pending&&!state.avisos&&current()?.device===key)clear(key,true);
   if(!pending&&state.avisos&&active())notice='';
   if(!id)lastJob=null;
   draw();
  }
  function alert(job){
   if(job===lastJob)return;
   lastJob=job;
   if(seen===job)return;
   if(!active()){beep();return}
   clearTimeout(fallback);
   fallback=setTimeout(()=>{
    const j=getState()?.pedido;
    if(!document.hidden&&seen!==job&&j?.id===job&&j.etapa==='oferta'&&Date.parse(j.vence)>Date.now())beep();
   },9000);
  }
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',event=>{
   if(event.source?.scriptURL!==scope+'avisos-sw.js')return;
   if(event.data?.type==='sg-notified'){
    seen=event.data.job;
    if(lastJob===seen)clearTimeout(fallback);
    if(!document.hidden)update();
   }else if(event.data?.type==='sg-inbox')update();
  });
  return {sync,alert};
 }
 return {restore:()=>current()?.device,clear,setup};
})();
