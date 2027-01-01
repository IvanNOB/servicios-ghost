(() => {
'use strict';
if (self!==top) { document.body.replaceChildren(); return; }
const $=id=>document.getElementById(id);
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{
 storageKey:'ghost-central-operacion',persistSession:false,detectSessionInUrl:false,autoRefreshToken:true
}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('pagehide',()=>{document.documentElement.style.visibility='hidden'});
const money=n=>n==null?'Por confirmar':'$'+Number(n).toLocaleString('es-CO');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=ts=>new Date(ts).toLocaleString('es-CO',{timeZone:'America/Bogota',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const geo=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=1.305&&lat<=1.365&&lng>=-74.88&&lng<=-74.81;
let panel,viewer,adminId,mapKey,mapBytes,reading=false,offline=true,mode='nuevos',clock=0,loaded=0,selection=null;
const now=()=>Date.now()+clock;
const note=m=>{$('nota').textContent=m||'';$('nota').hidden=!m};
const token=async()=>{
 const session=(await sb.auth.getSession()).data.session;
 if(!adminId||session?.user.id!==adminId)throw Error('Vuelve a iniciar sesión.');
 return session.access_token;
};
async function call(name,body){
 await token();
 const response=await sb.rpc(name,body).abortSignal(AbortSignal.timeout(12000));
 if(response.error){
   if(response.status===401||name!=='ghost_registrar_pedido'&&(response.error.code==='42501'||response.status===403))lock('Revisa el permiso de administrador.');
   throw response.error;
 }
 return response.data;
}
function lock(msg){
 adminId=null;mapKey=mapBytes=null;draft=[];review=null;panel=null;offline=true;hideMap();$('app').hidden=true;
 $('lista').replaceChildren();$('equipo').replaceChildren();$('entrada').hidden=false;
 $('toma').reset();$('modal').close();$('detalle').close();$('contenido').replaceChildren();$('resumen').textContent='';$('login').hidden=true;$('otra').hidden=false;$('acceso').textContent=msg;
}
async function logout(){
 lock('Cerrando sesión…'); await sb.auth.signOut({scope:'local'}).catch(()=>{});location.reload();
}
$('salir').onclick=$('otra').onclick=logout;
sb.auth.onAuthStateChange((ev,s)=>{if(adminId&&(ev==='SIGNED_OUT'||s?.user.id!==adminId))lock('La sesión cambió. Entra de nuevo.');});
async function enter(s){
 if(!s){$('login').hidden=false;$('acceso').textContent='Acceso exclusivo para administración.';return}
 const key=await sb.from('central_llave').select('llave').eq('id',1).maybeSingle();
 if(key.error||!/^[0-9a-f]{64}$/i.test(key.data?.llave||'')){lock('No se confirmó el acceso de administrador.');return}
 adminId=s.user.id;mapKey=key.data.llave;
 await refresh();
 if(!panel||!adminId){lock('No se pudo abrir la central. Comprueba tu conexión.');return}
 $('entrada').hidden=true;$('app').hidden=false;
}
$('login').onsubmit=async e=>{
 e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;
 try{const r=await sb.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});
 $('password').value='';if(r.error)throw r.error;await enter(r.data.session)}
 catch{$('acceso').textContent='No se pudo entrar. Revisa la conexión y tus datos.'}
 finally{button.disabled=false}
};
function signal(r){
 const t=Date.parse(r?.punto?.hora),age=Math.max(0,Math.floor((now()-t)/1000));
 if(!Number.isFinite(t))return r?.turno?'En turno, sin GPS':'Sin señal';
 return (!offline&&r?.turno&&age<25?'GPS · ':'Última señal · ')+(age<60?'hace '+age+' s':fmt(t));
}
function group(p){
 return p.servicio||p.estado==='en-camino'?'curso':now()-Date.parse(p.fecha)<=7200000?'nuevos':'antes';
}
const labels={recibido:'Recibido',preparando:'En cocina',listo:'Listo',oferta:'En espera',aceptado:'Asignado',recogido:'Recogido',ruta:'En camino','en-camino':'En camino'};
function draw(){
 if(!panel)return;
 let unresolved;
 try{unresolved=JSON.parse(localStorage.getItem(attempt())||'null')}catch{}
 $('pendiente').hidden=!unresolved;
 if(unresolved)$('codigoPendiente').textContent='Pendiente de confirmación · '+unresolved.codigo;
 const crew=panel.equipo,active=crew.filter(r=>r.turno&&r.vinculado),gps=active.filter(v=>now()-Date.parse(v.punto?.hora)<25000);
 $('estado').textContent=offline?'Sin actualizar':'Conectado';
 $('estado').toggleAttribute('data-error',offline);
 $('crear').disabled=offline;
 $('equipo').innerHTML='<div class="equipo"><div><strong>'+active.length+' en turno · '+gps.length+' con GPS reciente</strong><p>'+
 (panel.activo?'Despacho manual':'Ofertas pausadas')+' · '+panel.entregados+' entregados hoy</p></div><button data-team>Equipo y mapa</button></div>';
 $('filtros').innerHTML=[['nuevos','Recientes'],['curso','En curso'],['antes','Anteriores']].map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(mode===k)+'">'+v+' '+panel.pedidos.filter(p=>group(p)===k).length+'</button>').join('');
 const q=$('buscar').value.toLowerCase().trim();
 const list=panel.pedidos.filter(p=>q?[p.codigo,...p.paradas.map(a=>a.nombre)].join(' ').toLowerCase().includes(q):group(p)===mode);
 $('lista').innerHTML=list.map(p=>{
   const r=crew.find(a=>a.id===p.servicio?.repartidor),old=group(p)==='antes';
   const state=labels[p.servicio?.etapa||p.estado]||'Revisar';
   const to=p.destino||{},missing=p.paradas.some(z=>!z.punto);
   return '<article class="tarjeta"><div><b>'+esc(p.codigo)+'</b><small>'+esc(fmt(p.fecha))+'</small></div><h3>'+esc(p.paradas.map(t=>t.nombre).join(' → ')||'Sin recogida')+'</h3>'+
     '<p>'+esc(to.tipo==='recoger'?'Retiro en el local':to.referencia||(to.punto?'Entrega con GPS':'Dirección por confirmar'))+'</p>'+
     (old?'<small class="warn">Más de 2 horas. Confirma si sigue vigente.</small>':'')+
     (missing&&to.tipo!=='recoger'?'<small class="warn">Falta ubicar la recogida.</small>':'')+
     (r?'<p>'+esc(r.nombre)+' · '+esc(signal(r))+'</p>':'')+
     '<div><button class="ver" data-detail="'+esc(p.id)+'">Ver productos y contacto</button></div>'+
     '<div class="final"><div><strong>'+esc(state)+'</strong><br><small>Productos '+esc(money(p.importe))+'</small></div>'+
     '<button data-order="'+esc(p.id)+'" '+(offline?'disabled':'')+'>'+(r?'Seguir':'Revisar')+' →</button></div></article>'
 }).join('')||'<p class="vacio">'+(q?'Sin coincidencias.':mode==='nuevos'?'Sin pedidos de las últimas dos horas.':'Sin pedidos en esta vista.')+'</p>';
}
async function refresh(){
 if(!adminId||reading)return;
 reading=true;
 try{
   const p=await call('sg_despacho',{op:'panel',d:{}});
   if(!adminId)return;
   if(!p||!Array.isArray(p.pedidos)||!Array.isArray(p.equipo)||!Number.isFinite(Date.parse(p.ahora)))throw Error();
   panel=p;offline=false;
   if(selection&&!$('mapa').hidden){
      selection=p.pedidos.find(v=>v.id===selection.id)||null;
      const next=selection?.servicio?.repartidor||null;
      if(next!==selRider){selRider=next;clearTrail();statusGPS(connected)}
   }loaded=Date.now();clock=Date.parse(p.ahora)-loaded;
   if($('nota').dataset.network){delete $('nota').dataset.network;note('')}
 }catch{offline=true;$('nota').dataset.network='1';note('Sin conexión con la tienda. Se conserva la última lectura.')}
 finally{reading=false;draw()}
}
$('buscar').oninput=draw;
$('actualizar').onclick=refresh;
$('filtros').onclick=e=>{if(e.target.dataset.tab){mode=e.target.dataset.tab;$('buscar').value='';draw()}};
let detailId=null;
$('dcerrar').onclick=()=>$('detalle').close();
$('detalle').onclose=()=>{detailId=null;$('contenido').replaceChildren()};
$('dmapa').onclick=()=>{
 const entry=panel?.pedidos.find(p=>p.id===detailId);
 $('detalle').close();if(entry&&!offline)openMap(entry);else note('Actualiza la bandeja para ver el estado de este pedido.')
};
async function detail(order){
 if(!adminId||offline){note('Sin conexión. Vuelve a intentarlo cuando tengas señal.');return}
 const id=detailId=order.id,box=$('contenido');
 $('dtitle').textContent=order.codigo;
 box.textContent='Consultando el pedido…';$('detalle').showModal();
 try{
   const response=await sb.from('pedidos').select('id,cliente,items,total').eq('id',id).abortSignal(AbortSignal.timeout(12000)).maybeSingle();
   if(!adminId||detailId!==id||!$('detalle').open)return;
   const d=response.data;
   if(response.error||d?.id!==id||!Array.isArray(d.items))throw Error();
   const c=d.cliente||{},dst=c.modo==='regalo'?c.destinatario||{}:c;
   const mobile=String(dst.telefono||'').replace(/\D/g,'').replace(/^57(?=3\d{9}$)/,'');
   box.innerHTML='<h3>'+esc(c.modo==='regalo'?'Recibe el regalo':'Cliente')+'</h3><p>'+esc(dst.nombre)+' · '+
    (/^3\d{9}$/.test(mobile)?'<a href="tel:+57'+mobile+'">'+mobile+'</a>':'Celular por verificar')+
    '</p><p>'+esc(order.destino?.referencia||'Ver ubicación en el mapa')+'</p>'+
    d.items.map(l=>'<div class="linea"><div><small>'+esc(l.restaurante)+'</small><br>'+esc(l.cantidad+' × '+l.plato)+
    (l.indicaciones||l.nota?'<br><small>'+esc(l.indicaciones||l.nota)+'</small>':'')+'</div><b>'+esc(money(l.precio_por_confirmar?null:l.subtotal))+'</b></div>').join('')+
    '<p>'+esc(c.notas||'')+'</p><p>'+esc(c.pago||'Pago por confirmar')+' · Domicilio '+esc(money(c.domicilio))+'</p>'+
    '<strong>Total con envío '+esc(money(c.domicilio==null||d.total==null||d.items.some(x=>x.precio_por_confirmar)?null:Number(d.total)+Number(c.domicilio)))+'</strong>'
 }catch{if(detailId===id)box.textContent='No se pudieron cargar los detalles. Comprueba tu conexión y el permiso de administrador.'}
}
$('lista').onclick=e=>{
 const d=e.target.dataset;
 const order=panel?.pedidos.find(p=>p.id===(d.order||d.detail));
 if(order){if(d.detail)detail(order);else if(!offline)openMap(order)}
};
$('equipo').onclick=e=>{if(e.target.closest('[data-team]'))openMap(null)};
window.addEventListener('offline',()=>{offline=true;draw();statusGPS(false)});
window.addEventListener('online',()=>{refresh();pollPosition()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();pollPosition()}});
setInterval(()=>{if(!document.hidden&&($('mapa').hidden||Date.now()-loaded>14000))refresh()},7500);
setInterval(()=>{if(panel&&!offline&&Date.now()-loaded>30000&&$('mapa').hidden){offline=true;draw()}},3000);

// Solo se dibuja entre muestras medidas. Los huecos y saltos grandes no forman rutas.
const byRider=new Map();
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const metres=(a,b)=>Math.hypot((a[1]-b[1])*110575,(a[2]-b[2])*111290);
function joinable(a,b){
 const gap=b[0]-a[0];
 return gap>0&&gap<=18000&&Math.max(a[3],b[3])<=75&&metres(a,b)<=gap*.027+Math.min(30,a[3]+b[3]);
}
function sample(arr){return Array.isArray(arr)&&arr.length===4&&Number.isSafeInteger(arr[0])&&geo(arr[1],arr[2])&&arr[3]>=0&&arr[3]<=250}
function at(s,t){
 if(!s)return null;
 let a=s.path[0],b=s.to;
 const k0=s.duration?Math.min(1,Math.max(0,(t-s.start)/s.duration)):1;
 if(k0===1)return b;
 const t0=a[0]+(b[0]-a[0])*k0;
 for(let i=1;i<s.path.length;i++){b=s.path[i];if(b[0]>=t0)break;a=b}
 const k=Math.max(0,Math.min(1,(t0-a[0])/Math.max(1,b[0]-a[0])));
 return [t0,a[1]+k*(b[1]-a[1]),a[2]+k*(b[2]-a[2]),b[3]];
}
function ingest(id,p,ts){
 const prev=byRider.get(id);
 if(!sample(p)||prev&&p[0]<=prev.to[0]||p[0]>now()+5000)return;
 const move=prev&&!reduce.matches&&joinable(prev.to,p)&&now()-p[0]<25000;
 const path=move?(prev.start===ts?[...prev.path,p]:[at(prev,ts),...prev.path.filter(x=>x[0]>at(prev,ts)[0]),p]):[p];
 const duration=move?Math.min(5000,Math.max(500,(p[0]-path[0][0])*.94)):0;
 byRider.set(id,{to:p,path,start:ts,duration});
}
let geodata=[],trail=[],selRider=null,seq=0,running=false,lastGPS=0,redraw=null,raf=0,connected=false,patched=false;
const frame=$('vista');
function animate(){
 cancelAnimationFrame(raf);
 const step=t=>{
   if(!redraw||document.hidden)return;
   redraw();
   if([...byRider.values()].some(x=>x.start+x.duration>t))raf=requestAnimationFrame(step)
 };
 raf=requestAnimationFrame(step)
}
function position(name){
 const names=panel?.equipo.filter(r=>r.id===name||r.nombre===name)||[];
 if(names.length!==1)return lastGPS?{ended:true}:null;
 const u=names[0],pt=at(byRider.get(u.id),performance.now());
 if(!pt)return lastGPS?{ended:true}:null;
 return {lat:pt[1],lng:pt[2],old:!connected||now()-pt[0]>25000||Date.now()-lastGPS>14000};
}
function statusGPS(good){
 connected=good;
 if($('mapa').hidden)return;
 const row=geodata.find(r=>r.id===selRider);
 const age=Math.max(0,Math.floor((now()-Date.parse(row?.punto?.hora))/1000));
 const title=selection?selection.codigo:'Equipo';
 const text=!patched?'Mapa original':!good?'Sin conexión · última lectura':row?.punto?
 (age<25?'GPS hace '+age+' s':'Último GPS '+fmt(row.punto.hora)):(selRider?'Sin GPS':geodata.filter(a=>a.punto&&now()-Date.parse(a.punto.hora)<25000).length+' GPS recientes');
 $('ruta').textContent=title+' · '+text;
 $('trazo').hidden=!selRider||!patched||!row?.turno;
}
async function pollPosition(){
 if(!adminId||$('mapa').hidden||!patched||running||document.hidden)return;
 const run=seq;running=true;
 try{
   const msg=await call('sg_posiciones',{d:{}});
   if(run!==seq)return;
   const t=performance.now();clock=Date.parse(msg.ahora)-Date.now();lastGPS=Date.now();
   for(const r of msg.equipo){
     const prev=geodata.find(e=>e.id===r.id);
     if(prev?.turno!==r.turno||!r.punto)byRider.delete(r.id);
     if(!r.punto)continue;
     const end=[Date.parse(r.punto.hora),r.punto.lat,r.punto.lng,r.punto.precision];
     const points=byRider.has(r.id)?[...(r.tramo||[]).filter(v=>v[0]<end[0]),end]:[end];
     for(const p of points)ingest(r.id,p,t)
   }
   for(const id of byRider.keys())if(!msg.equipo.some(r=>r.id===id&&r.punto))byRider.delete(id);
   if(msg.equipo.find(e=>e.id===selRider)?.turno!==geodata.find(e=>e.id===selRider)?.turno)clearTrail();
   geodata=msg.equipo;statusGPS(true);animate();
 }catch{if(run===seq){statusGPS(false);redraw?.()}}
 finally{if(run===seq)running=false}
}
setInterval(pollPosition,3200);
setInterval(()=>{if(lastGPS&&Date.now()-lastGPS>14000&&connected){statusGPS(false);redraw?.()}},2000);
function drawTrail(ctx,project){
 if(!trail.length)return;
 ctx.save();ctx.beginPath();ctx.lineWidth=3;ctx.strokeStyle='#68e4cf';ctx.lineJoin='round';
 let p;for(const v of trail){const [x,y]=project(v[1],v[2]);if(p&&joinable(p,v))ctx.lineTo(x,y);else ctx.moveTo(x,y);p=v}
 ctx.stroke();ctx.restore();
}
function clearTrail(){trail=[];$('trazo').textContent='Historial GPS';redraw?.()}
$('trazo').onclick=async()=>{
 if(trail.length){clearTrail();return}
 if(!selRider)return;
 const k=seq,id=selRider,turno=geodata.find(e=>e.id===id)?.turno;
 try{
   const h=await call('sg_posiciones',{d:{rider:id}});
   if(k!==seq||selRider!==id||!turno||turno!==geodata.find(e=>e.id===id)?.turno)return;
   trail=h.puntos.filter(sample);
   $('trazo').textContent=trail.length?'Ocultar · '+trail.length:'Sin puntos';
   redraw?.();
 }catch{statusGPS(false)}
};

// El mapa se abre localmente tras verificar al administrador. No se sube el plano descifrado.
async function adapt(out){
 const original=new TextDecoder().decode(out);
 const res=await fetch('mapa-version.json',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(14000)});
 if(!res.ok)throw Error('Versión del mapa no disponible.');
 const v=await res.json(),digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 if(await digest(out)!==v.base)throw Error('Cambió el mapa.');
 let i=0,s='';
 for(const [a,b,part] of v.pasos){if(a<i||b<a||b>original.length)throw Error();s+=original.slice(i,a)+part;i=b}
 s+=original.slice(i);
 if(await digest(new TextEncoder().encode(s))!==v.final)throw Error('Revisa la versión del mapa.');
 return s;
}
function prepareMap(html){
 const pins='model.pins.push({p,key,el});',xy='const [x,y]=screen(pin.p);';
 if(html.split(pins).length!==2||html.split(xy).length!==2)return html;
 patched=true;
 // El servidor solo entrega punto durante un turno autorizado. A los 75 s sin
 // conexión se bloquean las ofertas, pero el último GPS aún sirve como referencia.
 return html.replace('const pos=a.turno&&a.vinculado&&valido(a.punto)?a.punto:null;',
                     'const pos=a.vinculado&&valido(a.punto)&&Number.isFinite(Date.parse(a.punto.hora))?a.punto:null;')
   .replace('const vivo=!!pos&&edad>=0&&edad<=90000;', 'const vivo=!!pos&&!!a.turno&&edad>=0&&edad<25000;')
   .replace('id:num(a.id),name:a.nombre,lat:pos','id:num(a.id),ghostId:a.id,name:a.nombre,lat:pos')
   .replace("d.on||d.status==='busy'?senal(d)","d.on||d.lastSeen||d.status==='busy'?senal(d)")
   .replace('const min=Math.max(1,Math.round((state.now-d.lastSeen)/60000));',
            "if(state.now-d.lastSeen<60000)return 'Última señal hace '+Math.max(0,Math.floor((state.now-d.lastSeen)/1000))+' s';$&")
   .replace('function addPin(p,key,name,label,sign,driverId)', 'function addPin(p,key,name,label,sign,driverId,ghostId)')
   .replace("addPin(p,'alt',d.name,d.name,icon('ride'),d.id);","addPin(p,'alt',d.name,d.name,icon('ride'),d.id,d.location?.ghostId);")
   .replace("if(data.chosen)addPin(data.chosen,'rider'",
            "if(!data.chosen&&data.driver?.lastSeen&&toPoint(data.driver))addPin(toPoint(data.driver),'rider',data.driver.name,data.driver.name+' · Última señal',icon('ride'));$&")
   .replace(pins,"model.pins.push({p,key,el,id:key==='rider'?model.driver?.ghostId:ghostId,label});")
   .replace(xy,"const actual=pin.id&&window.ghostMotion.position(pin.id);"+
      "if(actual?.ended){pin.el.hidden=true;continue}"+
      "const [x,y]=screen(actual?fromGeo([actual.lng,actual.lat]):pin.p);"+
      "if(pin.id&&actual){const last=actual.old,cap=pin.el.querySelector('span');"+
      "const base=String(pin.label).replace(/ · Última señal$/,'');const text=last?base.replace(/ · Llegó$/,'')+' · Última señal':base;"+
      "if(cap&&cap.textContent!==text)cap.textContent=text;pin.el.style.opacity=last?'.64':'1';pin.el.title=last?'Última ubicación conocida':'';}")
   .replace('for(const pin of model.pins) {',"window.ghostMotion.drawTrail(g,(lat,lng)=>screen(fromGeo([lng,lat])));for(const pin of model.pins) {")
   .replace('window.syncOps=()=>{refreshPlan();heatList();refreshDraft()};',"window.ghostMotion.bind(()=>queue());$&");
}
function hideMap(){
 seq++;byRider.clear();geodata=[];trail=[];selection=selRider=null;
 running=connected=patched=false;lastGPS=0;redraw=null;cancelAnimationFrame(raf);
 $('mapa').hidden=true;document.body.classList.remove('enmapa');$('bandeja').hidden=false;
 frame.removeAttribute('srcdoc');frame.src='about:blank';$('trazo').hidden=true;$('trazo').textContent='Historial GPS';
}
$('volver').onclick=()=>{hideMap();refresh()};
async function openMap(order){
 if(!adminId||!mapKey||!$('mapa').hidden)return;
 if(order&&group(order)==='antes'&&!confirm('El pedido '+order.codigo+' lleva más de dos horas. Verifica con el local antes de ofrecerlo. ¿Abrir para revisión?'))return;
 const k=++seq;
 selection=order;selRider=order?.servicio?.repartidor||null;
 $('bandeja').hidden=true;$('mapa').hidden=false;document.body.classList.add('enmapa');
 $('ruta').textContent='Abriendo mapa 3D…';
 try{
   let buf=mapBytes;
   if(!buf){
     const res=await fetch('central.enc',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(80000)});
     if(!res.ok)throw Error();
     buf=new Uint8Array(await res.arrayBuffer());
   }
   if(k!==seq)return;
   const bytes=Uint8Array.from(mapKey.match(/../g),b=>parseInt(b,16));
   const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);bytes.fill(0);
   const out=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12));
   if(k!==seq)return;
   const html=prepareMap(await adapt(out));
   if(k!==seq||!adminId)return;
   mapBytes=buf;
   const w=frame.contentWindow,doc=w.document;
   doc.open();
   w.ghostCentral=Object.freeze({url:SUPABASE_URL,anon:SUPABASE_ANON_KEY,token,cerrar:logout,salir:logout,permitirAuto:false,demo:false,cada:15000});
   w.ghostMotion=Object.freeze({position,drawTrail,bind:fn=>{if(k===seq)redraw=fn}});
   doc.write(html);doc.close();
   
   let ok=false;
   for(let i=0;i<100&&k===seq;i++){
     const team=doc.querySelector('[data-lab="equipo"]');
     if(!order&&team){team.click();ok=true;break}
     const picker=doc.getElementById('labOrder');
     if(order&&picker){
       const opt=Array.from(picker.options).find(opt=>opt.textContent.trim().split(' · ')[0]===order.codigo);
       if(opt){picker.value=opt.value;picker.dispatchEvent(new w.Event('change',{bubbles:true}));ok=true;break}
     }
     await new Promise(r=>setTimeout(r,120));
   }
   if(k!==seq)return;
   if(!ok)throw Error();
   if(!redraw)patched=false;
   doc.addEventListener('change',e=>{
     if(e.target.id==='labOrder'){
       const code=e.target.selectedOptions[0]?.textContent.trim().split(' · ')[0];
       selection=panel.pedidos.find(p=>p.codigo===code)||null;
       selRider=selection?.servicio?.repartidor||null;clearTrail();statusGPS(connected)
     }
   });
   doc.addEventListener('click',e=>{
     if(e.target.closest('[data-lab]')&&selection){setTimeout(()=>{if(k===seq&&adminId)refresh()},1550)}
     if(e.target.closest('[data-lab="equipo"]')){selection=null;selRider=null;clearTrail();statusGPS(connected)}
   },true);
   statusGPS(true);pollPosition();
 }catch{if(k===seq){hideMap();note('No se pudo abrir esa vista. Actualiza los pedidos o usa la central original al pie de la página.')}}
}
function bogota(){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Bogota',hourCycle:'h23',weekday:'short',hour:'2-digit',minute:'2-digit'}).formatToParts(now()).map(p=>[p.type,p.value]));
 return {day:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(parts.weekday),min:+parts.hour*60+(+parts.minute)};
}
function mins(s){const m=/^(\d{1,2}):(\d{2})$/.exec(s);return m?+m[1]*60+(+m[2]):NaN}
function fee(){
 const {min:t}=bogota();
 for(const h of schedule?.horarios||[]){
  const a=mins(h.desde),b=mins(h.hasta);
  if(b>=a?t>=a&&t<=b:t>=a||t<=b)return Number(h.p);
 }
 return null;
}
function openShop(r){
 if(!r?.abierto||r.visible===false||!Array.isArray(r.carta))return false;
 const {day,min}=bogota(),days=['dom','lun','mar','mie','jue','vie','sab'];
 if(!days.some(d=>r.horario?.[d]))return !schedule?.horarios?.length||fee()!=null;
 const t=r.horario[days[day]],y=r.horario[days[(day+6)%7]];
 return !!(y&&mins(y.cierra)<=mins(y.abre)&&min<mins(y.cierra)||t&&min>=mins(t.abre)&&(mins(t.cierra)<=mins(t.abre)||min<mins(t.cierra)));
}
let catalog=[],items=[],draft=[],schedule,review=null,saving=false,pending=false;
const selectedShop=()=>catalog.find(r=>r.id===$('shop').value);
const selectedItem=()=>items.find(i=>i.id===$('item').value);
function message(m){$('aviso').textContent=m}
function option(v,t){return new Option(t,v)}
function products(){
 const r=selectedShop();
 items=(r?.carta||[]).flatMap(s=>s.items||[]).filter(i=>typeof i.id==='string'&&i.id&&i.n&&!i.agotado&&Number.isInteger(+i.p)&&+i.p>0&&!i.id.includes('--')&&!r?.promo?.empaques?.ids?.includes(i.id)&&!(r.id==='granizados-dbarrio'&&/^gd-(8|12|16|fruta|gomas)$/.test(i.id)));
 $('item').replaceChildren(...items.map(i=>option(i.id,i.n+' · '+money(i.p))));
 if(!items.length)$('item').append(option('','Sin productos de precio fijo'));
 $('agregar').disabled=!items.length;options()
}
function options(){
 $('opciones').replaceChildren();
 for(const group of selectedItem()?.opciones||[]){
   const label=document.createElement('label'),select=document.createElement('select');
   label.textContent=group.nombre;select.append(option('','Seleccionar'));
   (group.opciones||[]).forEach((o,i)=>{if(!o.agotado&&o.n)select.append(option(String(i),o.n+(+o.precio?' + '+money(o.precio):'')))});
   label.append(select);$('opciones').append(label)
 }
}
function lines(){
 $('shop').disabled=draft.length>0;
 $('lineas').innerHTML=draft.map((l,i)=>'<div class="linea"><div>'+esc(l.cantidad+' × '+l.plato)+'<br><small>'+money(l.subtotal)+'</small></div><button type="button" data-remove="'+i+'">Quitar</button></div>').join('');
}
$('lineas').onclick=e=>{if(e.target.hasAttribute('data-remove')){draft.splice(+e.target.dataset.remove,1);lines()}};
$('shop').onchange=products;$('item').onchange=options;
$('agregar').onclick=()=>{
 const r=selectedShop(),i=selectedItem(),q=$('qty').valueAsNumber;
 if(!i||!r||!openShop(r)||!Number.isInteger(q)||q<1||q>99||draft.length>=100){message('Revisa el horario, el producto y la cantidad.');return}
 const names=[],selects=[...$('opciones').querySelectorAll('select')];let price=+i.p;
 for(const [n,s] of selects.entries()){
   if(!s.value){message('Elige todas las opciones del producto.');s.focus();return}
   const o=i.opciones[n].opciones[Number(s.value)];names.push(o.n);price+=Number(o.precio||0)
 }
 const suffix=names.join(', '),slug=suffix.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 draft.push({restaurante_id:r.id,restaurante:r.nombre,plato_id:i.id+(suffix?'--'+slug:''),plato:i.n+(suffix?' ('+suffix+')':''),precio_unit:price,precio_por_confirmar:false,cantidad:q,subtotal:q*price});
 $('qty').value=1;message('');lines();
};
function edit(){
 review=null;$('edicion').hidden=false;$('resumen').hidden=$('editar').hidden=true;
 $('guardar').textContent='Revisar pedido';message('')
}
$('editar').onclick=edit;
$('cerrar').onclick=()=>{if(!saving){$('modal').close();draw()}};
$('modal').oncancel=e=>{if(saving)e.preventDefault();else draw()};
$('comprobar').onclick=async()=>{
 if(!adminId||offline||saving)return;
 const a=attempt();
 $('comprobar').disabled=true;
 try{
   const orig=localStorage.getItem(a),prev=JSON.parse(orig);
   if(!prev||!/^GH-[A-Z0-9]{10}$/.test(prev.codigo))return;
   const found=await sb.from('pedidos').select('codigo,ghost_huella').eq('codigo',prev.codigo).maybeSingle();
   if(found.error||!adminId||localStorage.getItem(a)!==orig)throw Error();
   if(found.data?.ghost_huella===prev.huella){
     localStorage.removeItem(a);note('Registro confirmado · '+prev.codigo);await refresh();
   }else if(found.data){note('El código aparece con otros datos. Comprueba la tienda antes de continuar.')}
   else if(now()-Number(prev.desde)<60000){note('Esperando confirmación. Revisa de nuevo en un minuto.')}
   else if(confirm('No aparece '+prev.codigo+'. Verifica el código en la tienda antes de continuar. ¿Confirmas que no está registrado y quieres liberar el formulario?')){
     localStorage.removeItem(a);note('Formulario disponible. No se envió ningún pedido.');draw()
   }
 }catch{note('No se pudo verificar el registro. Conservamos el mismo código.')}
 finally{$('comprobar').disabled=false}
};
$('crear').onclick=async()=>{
 if(offline||!adminId||saving)return;
 $('crear').disabled=true;
 try{
   const [a,b]=await Promise.all([sb.from('restaurantes').select('id,nombre,abierto,visible,horario,carta,promo').eq('abierto',true).order('nombre'),sb.from('ajustes').select('valor').eq('clave','domicilios').single()]);
   if(a.error||b.error||!adminId)throw Error();
   schedule=b.data.valor;catalog=a.data.filter(openShop);draft=[];pending=false;
   $('toma').reset();edit();lines();
   $('shop').replaceChildren(...catalog.map(r=>option(r.id,r.nombre)));
   if(!catalog.length)$('shop').append(option('','Sin locales disponibles a esta hora'));
   products();$('guardar').disabled=!catalog.length;$('modal').showModal()
 }catch{note('No se pudo consultar la carta. Actualiza la bandeja e intenta de nuevo.')}
 finally{$('crear').disabled=offline}
};
function payload(){
 const r=selectedShop(),nombre=$('nombre').value.trim(),telefono=$('cel').value.replace(/\D/g,'').replace(/^57(?=3\d{9}$)/,''),direccion=$('direccion').value.trim();
 if(!openShop(r)||!draft.length||draft.some(l=>l.restaurante_id!==r.id))throw Error('Elige un establecimiento abierto y añade al menos un producto.');
 if(nombre.length<2||!/^3\d{9}$/.test(telefono)||direccion.length<4)throw Error('Comprueba el nombre, el celular y la dirección.');
 const cliente={nombre,telefono,direccion,barrio:'',pago:$('pago').value,notas:$('notas').value.trim(),modo:'personal',domicilio:fee()};
 const c=$('coords').value.trim();
 if(c){
   const m=/(?:^|[?&](?:q|query|ll)=|@)(1\.\d{3,})\s*,\s*(-74\.\d{3,})(?:$|[,&\s])/.exec(c.replace(/%2C/ig,','));
   if(!m||!geo(+m[1],+m[2]))throw Error('Faltan coordenadas de Cartagena del Chairá. Puedes usar solo la dirección.');
   cliente.ubicacion={lat:+m[1],lng:+m[2]};
 }
 return {cliente,items:draft.slice(),total:draft.reduce((s,i)=>s+i.subtotal,0)}
}
function code(){
 const alpha='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
 return 'GH-'+Array.from(crypto.getRandomValues(new Uint8Array(10)),v=>alpha[v%32]).join('');
}
async function hash(x){
 const sum=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x)));
 return Array.from(new Uint8Array(sum),v=>v.toString(16).padStart(2,'0')).join('');
}
const attempt=()=> 'ghost.toma.pendiente.'+adminId;
$('toma').onsubmit=async event=>{
 event.preventDefault();
 if(saving||!adminId)return;
 if(!review){
   try{
     review=payload();
     const c=review.cliente;
     $('resumen').textContent=review.items[0].restaurante+'\n'+review.items.map(l=>l.cantidad+' × '+l.plato+' · '+money(l.subtotal)).join('\n')+
       '\n\n'+c.nombre+' · '+c.telefono+'\n'+c.direccion+(c.ubicacion?' · con GPS':'')+'\n'+c.pago+(c.notas?'\n'+c.notas:'')+
       '\n\nProductos '+money(review.total)+'\nDomicilio '+money(c.domicilio)+(c.domicilio==null?'':'\nTotal con envío '+money(review.total+c.domicilio));
     $('edicion').hidden=true;$('resumen').hidden=$('editar').hidden=false;
     $('guardar').textContent='Confirmar y registrar';message('Se guardará en la tienda. La oferta al repartidor se hace después de forma manual.');
   }catch(e){review=null;message(e.message)}
   return
 }
 if(offline||!navigator.onLine){message('Sin conexión. El pedido no se envió.');return}
 if(!pending&&(!openShop(selectedShop())||review.cliente.domicilio!==fee())){edit();message('Cambió el horario o la tarifa. Revisa el pedido.');return}
 saving=true;$('guardar').disabled=$('editar').disabled=true;
 let intent;
 try{
   const digest=await hash(review);
   const prev=JSON.parse(localStorage.getItem(attempt())||'null');
   if(prev&&digest!==prev.huella){message('Revisa el pedido pendiente '+prev.codigo+' antes de registrar otro.');return}
   intent=prev||{codigo:code(),huella:digest,desde:now()};
   localStorage.setItem(attempt(),JSON.stringify(intent));
   pending=true;
   const got=await call('ghost_registrar_pedido',{p_codigo:intent.codigo,p_cliente:review.cliente,p_items:review.items,p_total:review.total,p_huella:digest});
   if(got!==intent.codigo)throw Error();
   localStorage.removeItem(attempt());pending=false;$('modal').close();mode='nuevos';$('buscar').value='';
   note('Registrado '+got+'. Comprueba la preparación antes de ofrecerlo.');await refresh()
 }catch(e){
   if(!intent){message('Habilita el almacenamiento del navegador para evitar duplicados.');return}
   if(['22023','23514','P0001','42501'].includes(e.code)){
     pending=false;localStorage.removeItem(attempt());edit();message('La tienda rechazó los datos. Revisa la carta y la tarifa antes de volver a confirmar.');return
   }
   message('No se confirmó '+intent.codigo+'. Verifica el código en la tienda. Reintentar conserva el mismo pedido.');
   $('guardar').textContent='Verificar con el mismo código'
 }finally{saving=false;$('guardar').disabled=false;$('editar').disabled=pending}
};
sb.auth.getSession().then(x=>enter(x.data.session)).catch(()=>lock('No se pudo revisar la sesión.'));
})();
