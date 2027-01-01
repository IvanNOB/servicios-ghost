// A single shift is bound to the browser that exchanges the invitation.
(() => {
'use strict';
if(window.top!==window.self){document.body.replaceChildren();return}
const el=id=>document.getElementById(id);
const sessionKey='sg.turno.v1';
// En la app Android el acceso se guarda en el celular para que no se pierda si Android cierra la app.
const nativo=!!window.RepartoNativo?.activo;
const guardado=()=>nativo?localStorage:sessionStorage;
let invite=new URLSearchParams(location.hash.slice(1)).get('alta');
if(location.hash)history.replaceState(null,'',location.pathname);
const valid=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const esc=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const cash=v=>Number.isFinite(v)?'$'+v.toLocaleString('es-CO'):'Por confirmar';
const btn=(k,title,secondary=false)=>`<button data-op="${k}" class="${secondary?'secondary':''}">${title}</button>`;
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const readKey=()=>{try{return guardado().getItem(sessionKey)}catch{return null}};
let key=readKey()||AvisosTurno.restore(),session=null,busy=false,epoch=0,timer=null,watch=null,lastFix=0,audio=null,lastAlert='',clock=0;
let ruta=null,pausaLocal=false;
let linking=valid(invite),gpsSerial=0,signature='',retry=false,gpsFallo=false,lock=null;
// En turno la pantalla queda encendida para que la ubicación siga llegando a la central.
async function despierto(on){
  try{
    if(on&&!lock&&navigator.wakeLock&&!document.hidden){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}
    if(!on&&lock){const l=lock;lock=null;await l.release()}
  }catch{}
}
// En la app Android el permiso lo pide el servicio de ubicación al empezar el turno.
const permisoGps=()=>nativo?Promise.resolve():new Promise((ok,no)=>{
  if(!navigator.geolocation)return no(Error('Este celular no comparte ubicación.'));
  navigator.geolocation.getCurrentPosition(ok,()=>no(Error('Para entrar en turno activa la ubicación del celular y permite que la página la use.')),{enableHighAccuracy:true,timeout:20000,maximumAge:30000});
});
function say(message=''){
  el('notice').hidden=!message;
  el('notice').textContent=message;
}
function wipe(){
  GhostRuta.clear();AvisosTurno.clear(key,true);
  key=null;session=null;signature='';epoch++;
  stopGps(false);
  try{guardado().removeItem(sessionKey)}catch{}
  el('view').replaceChildren();
  el('controls').hidden=true;
  el('connection').textContent='Reparto';
}
async function rpc(op,d={},token=key,method='sg_reparto'){
  if(!valid(token))throw Error('Abre una invitación de la central.');
  const response=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+method,{
    method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json',apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+SUPABASE_ANON_KEY},
    body:JSON.stringify({op,d,token}),signal:AbortSignal.timeout(12000)
  });
  const result=await response.json();
  if(!response.ok){
    const denied=result.code==='42501'||response.status===401||response.status===403;
    const msg=['P0001','42501'].includes(result.code)?result.message:'No se pudo verificar el estado. Actualiza tu bandeja.';
    const err=Error(msg);err.denied=denied;throw err;
  }
  return result;
}
function route(p,label){
  if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lng)||p.lat<1.305||p.lat>1.365||p.lng< -74.88||p.lng> -74.81)return '';
  return `<a rel="noopener noreferrer" target="_blank" href="https://www.google.com/maps/dir/?api=1&amp;travelmode=driving&amp;destination=${p.lat},${p.lng}">${label}</a>`;
}
function sound(){
  if(!audio)return;
  for(const pause of [0,.22]){
    const tone=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime+pause;
    tone.frequency.value=pause?880:660;vol.gain.setValueAtTime(.085,t);vol.gain.exponentialRampToValueAtTime(.001,t+.19);
    tone.connect(vol);vol.connect(audio.destination);tone.start(t);tone.stop(t+.2);
  }
}
function tick(){
  const j=session?.pedido;
  if(!j||j.etapa!=='oferta')return;
  const n=Math.max(0,Math.ceil((Date.parse(j.vence)-Date.now()-clock)/1000));
  if(el('code'))el('code').textContent=n?n+' s':'Vencida';
  if(!n)document.querySelectorAll('[data-op=aceptar],[data-op=devolver]').forEach(b=>b.disabled=true);
}
function order(j){
  const offering=j.etapa==='oferta';
  const labels={oferta:'Nueva oferta',aceptado:'Recogida',recogido:'Pedido recogido',ruta:'En camino'};
  const pickup=j.paradas.map((s,i)=>`<div class="${i<j.recogidas?'done':''}">${i<j.recogidas?'Recogido · ':''}${esc(s.nombre)}</div>
    ${!offering&&i===j.recogidas?route(s.punto,'Ir al local'):''}`).join('');
  let html=`<div class="row">${esc(j.codigo)}<span id="code"></span></div><h1>${labels[j.etapa]}</h1>
    <article><small>Recoger en</small>${pickup}`;
  if(offering)return html+'</article><p>Al aceptar verás el destino de este pedido.</p><div class="pair">'+btn('devolver','Devolver',true)+btn('aceptar','Aceptar')+'</div>';
  const tel=String(j.telefono||'').replace(/^\+?57/,'');
  const dst=j.destino;
  html+=`<hr><small>${dst.tipo==='regalo'?'Destinatario del regalo':'Entregar en'}</small>
    <strong>${esc(dst.referencia||'Ubicación enviada por el cliente')}</strong>
    ${route(dst.punto,'Ir a la entrega')}
    ${/^3\d{9}$/.test(tel)?`<a href="tel:+57${tel}">Llamar a quien recibe</a>`:''}
    <hr><small>Productos · ${cash(j.importe)}</small><small>Domicilio · ${cash(j.domicilio)}</small>
    <small>Pago indicado · ${esc(j.pago||'Por confirmar')}</small></article>`;
  return html+(j.etapa==='aceptado'?btn('recoger','Confirmar recogida'+(j.paradas.length>1?' '+(j.recogidas+1):'')):
    j.etapa==='recogido'?btn('salida','Iniciar entrega'):btn('entrega','Confirmar entrega'));
}
const alerts=AvisosTurno.setup({getKey:()=>key,getState:()=>session,call:(op,d,k)=>rpc(op,d,k,'sg_alertas'),update:refresh,beep:sound});
function paint(){
  const v=el('view');
  el('controls').hidden=true;
  if(linking){
    v.innerHTML='<span class="tag">Invitación privada</span><h1>Vincula este celular</h1><p>Solo si recibiste el enlace directamente de la central. El acceso dura 16 horas. Conserva esta pestaña durante el turno.</p>'+btn('vincular','Vincular mi celular');
    return;
  }
  if(!session){
    v.innerHTML='<h1>Mi reparto</h1><p>Abre el enlace privado que te entrega la central de Servicios Ghost. Cada invitación funciona una sola vez.</p>'+(valid(key)?btn('reintentar','Abrir bandeja'):'')+
      (nativo?'<p>En la app: copia el enlace que te mandó la central y pégalo aquí.</p><input id="enlace" type="url" inputmode="url" autocomplete="off" aria-label="Enlace de invitación" placeholder="Pega el enlace de invitación">'+btn('pegar','Usar enlace'):'');
    return;
  }
  const j=session.pedido;
  if(!session.turno)pausaLocal=false;
  if(session.turno&&watch===null&&!gpsFallo&&!pausaLocal)startGps();
  if(!session.turno&&watch!==null)stopGps(false);
  el('connection').textContent=session.turno?'En turno':'Sin turno';
  el('controls').hidden=!session.turno;
  alerts.sync();
  const next=JSON.stringify([session.nombre,session.turno,j]);
  if(signature===next)return;
  signature=next;
  const left=new Date(session.vence).toLocaleTimeString('es-CO',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit'});
  v.innerHTML=`<p class="tag">${esc(session.nombre)} · Acceso hasta las ${esc(left)}</p>`+
    (!session.turno?'<h1>Mi turno</h1><p>Al entrar, activa los avisos si quieres recibir ofertas con la pantalla bloqueada. Con tu permiso se comparte el recorrido durante el turno. Si pierdes Internet, los puntos se guardan cifrados en esta pestaña hasta sincronizar o salir.</p>'+btn('entrar','Entrar en turno'):
      j?order(j):'<h1>Disponible</h1><p>Esperando la próxima oferta de la central.</p>');
  if(j?.etapa==='oferta'&&lastAlert!==j.id){
    alerts.alert(j.id);lastAlert=j.id;
    if(nativo&&document.hidden)RepartoNativo.avisar('Nueva oferta','Abre Ghost Reparto para aceptarla antes de que venza.');
  }
  tick();
}
function failure(err){
  if(err.denied){wipe();linking=false;paint()}
  else if(session?.turno){
    signature='';retry=true;
    el('connection').textContent='Sin actualizar';
    el('view').innerHTML='<h1>Actualizando la bandeja</h1><p>Confirma el estado antes de continuar.</p>';
  }
  say(err.denied||err.message&&/^(El |Sesión|Termina|La |Invitación|Acceso|Dispositivo|Abre |GPS |Para entrar|Este celular)/.test(err.message)?err.message:'No se confirmó la operación. Revisa tu conexión y actualiza la bandeja.');
}
async function refresh(){
  if(busy||linking||!valid(key)||(document.hidden&&!nativo))return;
  const current=++epoch;
  try{
    const state=await rpc('bandeja');
    if(current!==epoch)return;
    session=state;clock=Date.parse(state.ahora)-Date.now();
    if(retry){retry=false;say('Bandeja actualizada.')}
    paint();
  }catch(e){if(current===epoch)failure(e)}
}
function stopGps(notify=true){
  gpsSerial++;ruta?.stop();ruta=null;
  if(watch==='app')RepartoNativo.detener();
  else if(watch!==null)navigator.geolocation.clearWatch(watch);
  watch=null;lastFix=0;GhostRuta.clear();
  el('gps').hidden=true;
  el('gpsText').textContent='Tu ubicación se comparte con la central solo mientras estás en turno.';
  despierto(false);
  if(notify&&valid(key))rpc('sin_gps').catch(()=>{});
}
function enviarPunto(seq,p){
  if(seq!==gpsSerial||!ruta)return;
  ruta.add({...p,at:p.at??Date.now()});
  if(nativo&&document.hidden&&Date.now()-lastFix>7500){lastFix=Date.now();refresh()}
}
function sinUbicacion(texto){
  ruta?.stop();ruta=null;gpsFallo=true;
  el('gps').hidden=false;el('gps').textContent=nativo?'Abrir ajustes de ubicación':'Activar ubicación';
  el('gpsText').textContent='La central no está recibiendo tu ubicación.';
  say(texto);
}
function startGps(){
  if(watch!==null||!session?.turno)return;
  if(!nativo&&!navigator.geolocation){gpsFallo=true;say('Este celular no comparte ubicación.');return}
  const seq=++gpsSerial;gpsFallo=false;
  el('gps').hidden=true;el('gpsText').textContent='Buscando señal…';
  despierto(true);
  const device=key;
  ruta=GhostRuta.start({token:device,alive:()=>seq===gpsSerial&&session?.turno&&device===key,
    send:(op,d)=>rpc(op,d,device,'sg_gps_turno'),
    show:msg=>{el('gpsText').textContent=msg},
    denied:failure,expire:()=>{wipe();paint();say('Acceso vencido. Pide otro enlace.')}
  });
  if(nativo){
    watch='app';
    RepartoNativo.iniciar(p=>enviarPunto(seq,p),motivo=>{
      if(seq!==gpsSerial)return;
      RepartoNativo.detener();watch=null;
      sinUbicacion(motivo==='permiso'?'En Ajustes, pon la ubicación de Ghost Reparto en "Permitir todo el tiempo".':'Activa la ubicación del celular. La central necesita verte mientras estás en turno.');
    }).catch(()=>{if(seq===gpsSerial){watch=null;sinUbicacion('No se pudo iniciar la ubicación. Abre los ajustes de la app.')}});
    return;
  }
  watch=navigator.geolocation.watchPosition(pos=>enviarPunto(seq,{lat:pos.coords.latitude,lng:pos.coords.longitude,precision:pos.coords.accuracy,at:pos.timestamp}),err=>{
    if(seq!==gpsSerial)return;
    if(err.code!==err.PERMISSION_DENIED){el('gpsText').textContent='Buscando señal del GPS. Los puntos pendientes se conservan.';return}
    navigator.geolocation.clearWatch(watch);watch=null;
    sinUbicacion('Activa la ubicación del celular. La central necesita verte mientras estás en turno.');
  },{enableHighAccuracy:true,maximumAge:0,timeout:24000});
}
el('gps').onclick=()=>{pausaLocal=false;if(nativo&&gpsFallo){RepartoNativo.ajustes();gpsFallo=false;return}startGps()};
if(nativo){
  el('bateria').hidden=false;el('bateria').onclick=()=>RepartoNativo.ajustes();
  el('gpsAyuda').textContent='La app sigue mandando tu ubicación aunque bloquees el celular. Si el celular cierra la app, toca Ajustes de batería y ubicación: pon la ubicación en "Permitir todo el tiempo" y la batería sin restricciones. No uses el celular mientras manejas.';
}
async function run(op){
  if(busy)return;
  const j=session?.pedido;
  if(op==='entrega'&&!confirm('¿Ya entregaste el pedido '+j.codigo+' a quien lo recibe?'))return;
  if(op==='reintentar'){await refresh();return}
  if(op==='pegar'){
    const alta=/[#&]alta=([a-f0-9]{64})\b/.exec(el('enlace')?.value||'')?.[1];
    if(!alta){say('Ese no es un enlace de invitación. Pídele uno nuevo a la central.');return}
    invite=alta;linking=true;say();paint();return;
  }
  if(op==='salir'){
    pausaLocal=true;stopGps(false);el('gps').hidden=false;el('gps').textContent='Reanudar GPS';
  }
  busy=true;epoch++;say();
  document.querySelectorAll('button[data-op]').forEach(b=>b.disabled=true);
  try{
    if(op==='vincular'){
      const device=random();
      guardado().setItem(sessionKey,device);
      await rpc(op,{device},invite);
      linking=false;key=device;
    }else{
      if(op==='entrar'){await permisoGps();pausaLocal=false;try{audio=audio||new AudioContext();await audio.resume()}catch{}}
      const result=await rpc(op,j?{job:j.id,stop:j.recogidas+1}:{});
      if(op==='salir'){stopGps(false);await AvisosTurno.clear(key,true)}
      if(result.etapa==='entregado')say('Entrega registrada.');
    }
  }catch(e){failure(e);if(op==='salir'&&session?.turno)say('GPS detenido en este celular. La central no confirmó el cierre. Reintenta salir al tener señal o termina el pedido pendiente.')}
  finally{busy=false;signature='';if(linking)paint();else await refresh()}
}
el('sync').onclick=refresh;
el('out').onclick=()=>run('salir');
window.addEventListener('online',()=>refresh());
el('view').onclick=e=>{const b=e.target.closest('[data-op]');if(b)run(b.dataset.op)};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){epoch++;signature='';if(session?.pedido)el('view').replaceChildren()}
 else{refresh();if(session?.turno)despierto(true)}
});
window.addEventListener('pageshow',()=>refresh());
setInterval(()=>{if(session?.turno||retry)refresh()},7500);
timer=setInterval(tick,500);
paint();
})();
