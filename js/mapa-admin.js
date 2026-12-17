/* Editor privado de sectores de Servicios Ghost. Marco creado en js/admin.js. */
(function(){
'use strict';
const panel=window.frameElement?.mapaGhost;
if(!panel)return;
document.body.innerHTML=`<header>
  <button type="button" id="return" aria-label="Volver al panel" title="Volver al panel"><i data-i="back"></i><span>Panel</span></button>
  <div class="brand"><img src="assets/inicio/ghost.webp" alt=""><span>Servicios <b>Ghost</b></span></div>
  <div class="place"><i data-i="pin"></i><span>Cartagena del Chairá<span class="dept">, Caquetá</span></span></div>
  <div class="actions">
    <button id="draftStatus" title="Estado del mapa">Borrador privado</button>
    <button class="quiet" id="help" aria-label="Cómo usar el mapa" title="Cómo usar el mapa"><i data-i="help"></i><span>Ayuda</span></button>
    <button id="files" aria-expanded="false" aria-controls="filemenu" aria-label="Archivo del mapa"><i data-i="folder"></i><span>Archivo</span><i data-i="down"></i></button>
    <div class="drop" id="filemenu" hidden>
      <button id="savefile"><i data-i="save"></i>Exportar mapa</button>
      <button id="openfile"><i data-i="open"></i>Importar mapa</button>
      <input type="file" accept=".json,.geojson,application/json,application/geo+json" hidden id="file">
      <div class="small" id="saved"></div>
    </div>
  </div>
</header>
<main>
  <aside id="panel">
    <button id="handle" aria-label="Abrir lista de sectores" aria-expanded="false"><span></span></button>
    <section id="browse">
      <div class="top">
        <h1>Mapa de domicilios</h1>
        <div class="schedule" aria-label="Horario de tarifa">
          <button id="day" aria-pressed="true"><i data-i="sun"></i><span>Día<small>08:00 – 22:00</small></span></button>
          <button id="night" aria-pressed="false"><i data-i="moon"></i><span>Noche<small>22:00 – 00:00</small></span></button>
        </div>
      </div>
      <button id="summary" aria-label="Ver todos los sectores"></button>
      <label class="search"><i data-i="search"></i><input type="search" id="find" placeholder="Sector, lugar o coordenadas" aria-label="Buscar sector o lugar" autocomplete="off"></label>
      <div class="listTitle"><span>Sectores <b id="count"></b></span><span>Tarifa (COP)</span></div>
      <div id="results"><div id="list"></div><div id="places"></div></div>
      <div class="createWrap"><button class="primary" id="new"><i data-i="plus"></i>Nuevo sector</button></div>
    </section>
    <form id="editor" hidden autocomplete="off">
      <div class="formHead"><h2 id="editHeading">Editar sector</h2><button type="button" class="icon quiet" id="closeEdit" aria-label="Cancelar edición"><i data-i="close"></i></button></div>
      <div class="fields">
        <label class="namefield">Nombre del sector<input id="name" required maxlength="38" placeholder="Ej. Villa Chairá"></label>
        <div class="timeFields">
          <label><span><i data-i="sun"></i>Día</span><small>08:00 – 22:00</small><span class="money">$<input id="amount0" required type="text" inputmode="numeric" maxlength="10" aria-label="Tarifa de día en pesos"></span></label>
          <label><span><i data-i="moon"></i>Noche</span><small>22:00 – 00:00</small><span class="money">$<input id="amount1" required type="text" inputmode="numeric" maxlength="10" aria-label="Tarifa de noche en pesos"></span></label>
        </div>
        <div class="colorlabel">Color del sector<div id="swatches"></div></div>
        <div class="drawBox"><div><i data-i="draw"></i><strong id="points"></strong><button id="undo" type="button" aria-label="Deshacer cambio de límite" title="Deshacer" class="icon quiet"><i data-i="undo"></i></button></div>
        <p id="drawHint"></p></div>
        <p id="error" role="alert"></p>
      </div>
      <div class="commit"><button type="button" id="delete" aria-label="Eliminar sector" title="Eliminar sector"><i data-i="trash"></i></button><button type="submit" id="commit" class="primary"><i data-i="check"></i>Guardar sector</button></div>
    </form>
  </aside>
  <section aria-label="Mapa interactivo de Cartagena del Chairá" id="map">
    <canvas aria-hidden="true" id="ground"></canvas>
    <canvas id="world" tabindex="0" aria-label="Mapa. Usa las flechas para moverte, más y menos para acercar o alejar y las teclas Q y E para girar."></canvas>
    <div id="tags"></div>
    <div class="switch" role="group" aria-label="Tipo de mapa">
      <button id="model" aria-pressed="true"><i data-i="cube"></i>Mapa 3D</button>
      <button id="street" aria-pressed="false"><i data-i="layers"></i>Calles</button>
      <button id="lessLabels" aria-label="Ocultar precios" title="Ocultar precios" aria-pressed="false"><i data-i="eye"></i></button>
    </div>
    <div class="perspective">
      <label title="Inclinación 3D"><i data-i="incline"></i><input type="range" id="pitch" aria-label="Inclinación 3D" min="15" max="60" value="48"><output id="angle" for="pitch">48°</output></label>
      <button id="buildings" aria-pressed="true" aria-label="Mostrar edificios"><i data-i="city"></i><span>Edificios</span></button>
    </div>
    <button id="compass" aria-label="Orientar al norte" title="Orientar al norte"><span>N</span><svg viewBox="0 0 30 32"><path d="M15 1 25 29 15 23 5 29Z" fill="#fafbfe"/><path d="M15 1 25 29 15 23Z" fill="#98a2b2"/></svg></button>
    <div class="tools">
      <div class="group"><button id="plus" class="icon" title="Acercar" aria-label="Acercar"><i data-i="plus"></i></button><button id="minus" class="icon" aria-label="Alejar" title="Alejar"><i data-i="minus"></i></button></div>
      <button id="rotate" class="icon" aria-label="Girar el mapa" title="Girar el mapa"><i data-i="rotate"></i></button>
      <button id="center" class="icon" aria-label="Ver todos los sectores" title="Centrar el mapa"><i data-i="focus"></i></button>
    </div>
    <div id="mapline"><div id="scale"></div><button id="notice" title="Acerca de los límites"><i data-i="info"></i>Límites aproximados</button></div>
    <a id="credits" rel="noopener" target="_blank" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>
    <div id="mobileHint" hidden></div>
    <button id="retry" hidden>Sin calles · Reintentar</button>
    <div id="quote" hidden role="status">
      <i data-i="pin"></i>
      <div><small id="quoteTitle"></small><b id="quoteZone"></b></div>
      <strong id="quotePrice"></strong>
      <button id="dropPin" class="quiet" aria-label="Quitar punto"><i data-i="close"></i></button>
    </div>
    <div id="toast" role="status" hidden></div>
  </section>
</main>
<dialog id="dialog"><div class="formHead"><h2 id="dialogTitle"></h2><button class="quiet icon" aria-label="Cerrar" id="closeModal"><i data-i="close"></i></button></div><div id="content"></div><div id="dialogButtons"></div></dialog>`;
/* Reference frame in the local drawing. It is a schematic model, not a cadastral layer. */
const districts=[
 ['Centro','#ffce4e',[521,457],[[460,407],[487,391],[503,359],[542,393],[572,440],[589,450],[601,479],[570,500],[518,523],[484,502],[457,478],[445,447]]],
 ['Camilo Torres','#37e1ad',[385,403],[[302,364],[326,351],[359,364],[393,354],[435,368],[471,355],[503,359],[487,391],[460,407],[445,447],[408,457],[347,442],[304,456],[289,414]]],
 ['Comuneros','#ab84ff',[410,313],[[334,250],[383,253],[437,275],[466,307],[503,359],[471,355],[435,368],[393,354],[359,364],[326,351],[345,310],[330,285]]],
 ['15 de Junio','#4db1ff',[279,306],[[204,310],[227,276],[247,242],[279,250],[301,237],[334,250],[330,285],[345,310],[326,351],[302,364],[268,352],[257,336],[226,345]]],
 ['Bellavista','#f672a6',[366,534],[[304,456],[347,442],[408,457],[445,447],[457,478],[446,504],[462,540],[424,571],[399,618],[352,600],[333,577],[308,567],[300,529],[274,503]]],
 ['Primavera','#ff8952',[518,563],[[457,478],[484,502],[518,523],[570,500],[601,479],[617,502],[617,542],[581,590],[554,618],[504,614],[468,635],[399,618],[424,571],[462,540],[446,504]]]
];
const original=()=>districts.map(([name,color,anchor,p],k)=>({name,color,anchor:anchor.slice(),p:p.map(v=>v.slice()),price:[3000,4000],id:k+1}));
const inside=([x,y],p)=>{
 let yes=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const a=p[i],b=p[j];
  if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }
 return yes
};
const TAU=2*Math.PI,rad=Math.PI/180;
function path(ctx,p,closed=true){
 if(!p.length)return;ctx.beginPath();ctx.moveTo(...p[0]);for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);if(closed)ctx.closePath()
}
function poly(ctx,p,fill,stroke,width=1){
 path(ctx,p,!!fill);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke()}
}
function disk(ctx,x,y,r,color){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill()}
const $=s=>document.getElementById(s);
const icons={
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 city:'<path d="M2 21h20M4 21V8h7v13m0-17h9v17M8 11v1m0 3v1m7-9v1m2.5-1v1M15 11v1m2.5-1v1m-2.5 3v1m2.5-1v1"/>',
 eye:'<path d="M2 12c4-9 16-9 20 0-4 9-16 9-20 0Z"/><circle cx="12" cy="12" r="3"/>',
 incline:'<path d="m2 18 18-12v12H2Zm9-6q2 2 2 6"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15.3 15.3 5.7 5.7"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.9"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.9 2.9 0 1 1 4.9 2c-1.3 1-2.1 1.3-2.1 3M12 17.4h.01"/>',
 folder:'<path d="M3 18.5V5a1 1 0 0 1 1-1h5l2.6 3H20a1 1 0 0 1 1 1v10.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5ZM3 10h18"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v2m0 17v2M1.5 12h2m17 0h2M4.5 4.5l1.45 1.45m12.1 12.1 1.45 1.45M4.5 19.5l1.45-1.45m12.1-12.1 1.45-1.45"/>',
 moon:'<path d="M20.9 14.3A9.4 9.4 0 0 1 9.7 3.1 9.2 9.2 0 1 0 20.9 14.3Z"/>',
 edit:'<path d="m15 5 4 4M4 20l4.9-1 11-11a2.8 2.8 0 0 0-4-4l-11 11Z"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 draw:'<rect x="2" y="5" width="5" height="5" rx="1"/><rect x="17" y="2" width="5" height="5" rx="1"/><rect x="6" y="17" width="5" height="5" rx="1"/><rect x="17" y="14" width="5" height="5" rx="1"/><path d="m7 7 10-2m2.5 2v7M17 17l-6 2m-3-2-3-7"/>',
 undo:'<path d="m8 4-5 5 5 5M3 9h11a6 6 0 1 1 0 12h-3"/>',
 trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
 check:'<path d="m4.5 12 5 5 10-10"/>',
 cube:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 20V12m-9-5 9 5 9-5M7.5 4.5l9 5"/>',
 layers:'<path d="m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5"/>',
 focus:'<circle cx="12" cy="12" r="7.25"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
 rotate:'<path d="m3 4 .5 6 6-.5M3.5 10a9 9 0 1 1 1.8 8"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5M12 7.5h.01"/>',
 save:'<path d="M4 14v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5M12 3v12m-5-5 5 5 5-5"/>',
 open:'<path d="M4 14v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5M12 15V3m-5 5 5-5 5 5"/>',
 up:'<path d="m6 14 6-6 6 6"/>'
};
const icon=n=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">'+icons[n]+'</svg>';
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i));
const colors=[...districts.map(d=>d[1]),'#5ce4f5','#c5e760'],colorNames=['Dorado','Verde menta','Violeta','Azul','Rosa','Naranja','Turquesa','Lima'];
const plain=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const fmt=x=>x.toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.'),money=x=>'$'+fmt(x);
const canvas=$('world'),ctx=canvas.getContext('2d'),mobile=matchMedia('(max-width:760px)');
const copy=obj=>JSON.parse(JSON.stringify(obj)),clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const area=p=>p.reduce((s,[x,y],i)=>{let b=p[(i+1)%p.length];return s+x*b[1]-y*b[0]},0)/2;
const limits=p=>[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))];
const shade=(color,a)=>color+Math.round(a*255).toString(16).padStart(2,'0');
const rotatePoint=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
function centerOf(p){
 const [x1,y1,x2,y2]=limits(p),target=mid([x1,y1],[x2,y2]);
 let sum=[0,0],w=0;
 p.forEach(([x,y],i)=>{const [u,v]=p[(i+1)%p.length],f=x*v-u*y;sum[0]+=(x+u)*f;sum[1]+=(y+v)*f;w+=3*f});
 if(w&&inside([sum[0]/w,sum[1]/w],p))return [sum[0]/w,sum[1]/w];
 if(inside(target,p))return target;
 let good=p[0],score=-1;
 for(let y=0;y<18;y++)for(let x=0;x<18;x++){
  const pt=[x1+(x+.5)*(x2-x1)/18,y1+(y+.5)*(y2-y1)/18];
  if(!inside(pt,p))continue;
  const value=Math.min(...p.map(a=>dist(a,pt)))-dist(pt,target)/2;
  if(value>score){good=pt;score=value}
 }
 return good;
}
function invalid(p){
 if(p.length<3)return 'Marca al menos tres puntos en el mapa.';
 if(p.length>240)return 'El límite admite hasta 240 puntos.';
 if(!p.every(a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<4000)))return 'Revisa las coordenadas de los puntos.';
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const n=p.length;
 for(let i=0;i<n;i++){
  const a=p[i],b=p[(i+1)%n];if(dist(a,b)<.05)return 'Separa los puntos que están superpuestos.';
  for(let j=i+2;j<n;j++){
   if(!i&&j===n-1)continue;
   let c=p[j],d=p[(j+1)%n];if(Math.max(a[0],b[0])<Math.min(c[0],d[0])||Math.min(a[0],b[0])>Math.max(c[0],d[0])||Math.max(a[1],b[1])<Math.min(c[1],d[1])||Math.min(a[1],b[1])>Math.max(c[1],d[1]))continue;
   if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return 'Hay líneas cruzadas. Mueve un punto o deshaz el último cambio.';
  }
 }
 if(Math.abs(area(p))<.5)return 'Amplía un poco el área del sector.';
 return '';
}
function validate(z){
 return Array.isArray(z)&&z.length<=80&&z.every((v,i)=>v&&typeof v.name==='string'&&v.name.trim()&&v.name.length<=38&&Number.isSafeInteger(v.id)&&z.findIndex(a=>a.id===v.id)===i&&/^#[\da-f]{6}$/i.test(v.color)&&Array.isArray(v.price)&&v.price.length===2&&v.price.every(n=>Number.isInteger(n)&&n>=0&&n<=9999999)&&Array.isArray(v.p)&&!invalid(v.p))
}
let zones=original(),persisted=true,saving=false;
if(panel.datos!==undefined){
 if(validate(panel.datos))zones=copy(panel.datos);
 else persisted=false
}
function mapState(){
 $('draftStatus').textContent=saving?'Guardando…':!persisted?'Reintentar guardado':panel.conectado?'Borrador privado':'Sin conexión';
 $('draftStatus').disabled=saving;
 $('draftStatus').classList.toggle('warn',!persisted||!panel.conectado)
}
$('draftStatus').onclick=()=>{
 if(!persisted){storeZones('Mapa guardado en el panel');return}
 modal('Mapa de domicilios','<p>Este borrador lo ven los administradores de Servicios Ghost. Cada vez que guardes un sector, se actualizará el mapa del panel.</p><p>Los cobros de los pedidos se mantienen en <b>Administración → Tarifas</b>. Los ajustes de este borrador no cambian el precio del cliente.</p>','Entendido')
};
async function storeZones(message){
 if(saving)return;
 saving=true;mapState();
 try{
  if(!validate(zones))throw Error('datos');
  await panel.guardar(copy(zones));
  persisted=true;panel.conectado=true;toast(message)
 }catch(error){
  persisted=false;
  const conflict=error.message==='conflicto';
  modal('Cambios sin guardar',conflict?
   '<p>Otro administrador guardó una versión más reciente. Exporta tu copia en Archivo y vuelve a abrir el mapa para ver la última versión.</p>':
   '<p>Revisa la conexión y pulsa <b>Reintentar guardado</b>. También puedes exportar el mapa en Archivo antes de salir.</p>','Entendido')
 }finally{saving=false;mapState()}
}
function canClose(){
 if(saving){toast('Espera a que termine de guardarse el mapa.');return false}
 if(!draft&&persisted)return true;
 modal('Salir del mapa','<p>Si sales ahora, perderás los cambios sin guardar.</p>','Salir sin guardar',()=>{
   draft=null;persisted=true;panel.cerrar()
 },true);
 return false
}
$('return').onclick=panel.cerrar;
for(const z of zones)if(!Array.isArray(z.anchor)||!inside(z.anchor,z.p))z.anchor=centerOf(z.p);
let selected=zones[0]?.id,rate=Number(new Date().toLocaleString('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'America/Bogota'}))>=22?1:0;
let draft=null,undos=[],activeHover=null,road=false,W=0,H=0,dpr=1,turn=-.36,sy=.69,q=1,view=[418,434],cam={},pending=0,timer,visibleTags=[],isFresh=false;
const active=()=>zones.find(z=>z.id===selected);
function toast(message,ms=2900){clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,ms)}
function pressed(id,yes){$(id).setAttribute('aria-pressed',String(!!yes))}
function toggleList(on){
 if(!mobile.matches||draft)on=false;
 $('panel').classList.toggle('expanded',on);
 $('handle').setAttribute('aria-expanded',String(on));$('handle').setAttribute('aria-label',on?'Cerrar lista de sectores':'Abrir lista de sectores')
}
$('summary').onclick=()=>toggleList(true);
$('handle').onclick=()=>toggleList(!$('panel').classList.contains('expanded'));
let handleY=0;
$('handle').ontouchstart=e=>handleY=e.touches[0].clientY;
$('handle').ontouchend=e=>{let d=e.changedTouches[0].clientY-handleY;if(Math.abs(d)>15){e.preventDefault();toggleList(d<0)}};
function updateList(){
 pressed('day',rate===0);pressed('night',rate===1);
 $('count').textContent=zones.length;
 const z=active();
 $('summary').style.setProperty('--tint',z?.color||'#ffcd50');
 $('summary').innerHTML=z?'<i class="patch"></i><span>'+plain(z.name)+'</span><b>'+money(z.price[rate])+' COP</b>'+icon('up'):icon('plus')+'Ver sectores';
 $('list').innerHTML=zones.map(d=>'<div class="item '+(d.id===selected?'active':'')+'" style="--tint:'+d.color+'"><button class="select" aria-pressed="'+(d.id===selected)+'" data-select="'+d.id+'"><i class="patch"></i><span class="nm">'+plain(d.name)+'</span><b>'+money(d.price[rate])+'</b></button><button class="edit" data-edit="'+d.id+'" title="Editar '+plain(d.name)+'" aria-label="Editar '+plain(d.name)+'">'+icon('edit')+'</button></div>').join('')||'<p class="small">Pulsa «Nuevo sector» para dibujar tu primera zona.</p>';
 filterList();showQuote();
 $('new').disabled=zones.length>=80;
 $('list').querySelectorAll('button').forEach(btn=>btn.onclick=()=>btn.dataset.edit?edit(Number(btn.dataset.edit)):select(Number(btn.dataset.select),true));
 $('tags').replaceChildren();visibleTags=[];
 if(!draft)for(const d of zones){
  let tag=document.createElement('button');tag.className='tag'+(selected===d.id?' active':'');tag.style.setProperty('--tint',d.color);
  tag.innerHTML='<span>'+plain(d.name)+'</span><b>'+money(d.price[rate])+'</b>';
  tag.title='Acercar a '+d.name+' · '+money(d.price[rate])+' COP';
  tag.setAttribute('aria-label',tag.title);tag.onclick=()=>select(d.id,true);
  tag.onwheel=wheel;$('tags').append(tag);visibleTags.push([d,tag]);
 }
 queue()
}
$('day').onclick=()=>{rate=0;updateList()};$('night').onclick=()=>{rate=1;updateList()};
function select(id,viaList=false){
 if(draft)return;
 hidePin();clearSearch();selected=id;toggleList(false);const z=active();
 if(viaList&&z)frameSector(z);
 updateList();
 if(!mobile.matches&&!viaList){const el=$('list').querySelector('.active');if(el){const r=el.getBoundingClientRect(),box=$('results').getBoundingClientRect();if(r.top<box.top||r.bottom>box.bottom)el.scrollIntoView({block:'nearest'})}}
}
// Oblique pinhole projection. The raster and vector layers share the same camera.
let pitch=mobile.matches?38:48;
const tiltScale=()=>road?1:Math.cos(pitch*rad);
function depthFactor(){
 return road?0:Math.min(.62/Math.max(H,1),Math.tan(pitch*rad)/Math.max(710,2.08*H,1.35*W))
}
function setCamera(){
 const a=q*Math.cos(turn),c=-q*Math.sin(turn),b=-c*sy,d=a*sy;
 const k=depthFactor();
 cam={a,b,c,d,e:W*.5-a*view[0]-c*view[1],f:H*.5-b*view[0]-d*view[1],q,sy,turn,k};
}
function screen([x,y],up=0){
 const dx=cam.a*x+cam.c*y+cam.e-W*.5,dy=cam.b*x+cam.d*y+cam.f-H*.5;
 const f=1/Math.max(.12,1-cam.k*dy);
 return [W*.5+dx*f,H*.5+(dy-up)*f]
}
function offset(pt,up=0){
 const u=pt[0]-W*.5,v=pt[1]-H*.5,k=depthFactor(),dy=(v+up)/(1+v*k);
 return rotatePoint([u*(1-k*dy)/q,dy/(sy*q)],-turn);
}
function earth(pt,up=0){
 const [a,b]=offset(pt,up);return [a+view[0],b+view[1]]
}
function queue(){if(!pending)pending=requestAnimationFrame(render)}
function fit(reset=true){
 if(!W||!H)return;
 hidePin();
 if(reset)turn=road?0:mobile.matches?-.22:-.46;
 sy=tiltScale();
 let pts=zones.flatMap(z=>z.p).concat(draft?.p||[]);if(!pts.length)pts=original().flatMap(z=>z.p);
 const [x,y,u,v]=limits(pts.map(p=>rotatePoint(p,turn)));
 const hmargin=mobile.matches?Math.min(85,H*.20):Math.min(120,H*.19),wmargin=mobile.matches?32:Math.min(140,W*.14);
 q=clamp(Math.min((W-wmargin)/Math.max(u-x,1),(H-hmargin)/Math.max(v-y,1)/sy),.28,12);
 if(!road)q*=mobile.matches?.94:.92;
 view=rotatePoint([(x+u)/2+(mobile.matches?8:19)/q,(y+v)/2+(road?-9:mobile.matches?-6:14)/(q*sy)],-turn);
 // Fit the projected polygon, including the near edge of a steeply tilted map.
 if(!road)for(let i=0;i<4;i++){
  setCamera();const [l,t,r,b]=limits(pts.map(p=>screen(p)));
  if(l>=6&&r<=W-8&&b<=H-46&&t>=60)break;
  q*=.955
 }
 isFresh=true;setCamera();queue()
}
function size(){
 const rect=$('map').getBoundingClientRect(),prevW=W,prevH=H;W=rect.width;H=rect.height;
 if(W<2||H<2)return;
 dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 if(!prevH||isFresh||Math.abs(W-prevW)>120){fit(!prevH||!draft)}else{setCamera();queue()}
}
function zoomAt(by,pt=[W/2,H/2]){
 const a=earth(pt);q=clamp(q*by,.28,22);const b=earth(pt);view[0]+=a[0]-b[0];view[1]+=a[1]-b[1];isFresh=false;setCamera();queue()
}
function rotateBy(delta){turn=(turn+delta)%TAU;isFresh=false;setCamera();queue()}
function wheel(e){e.preventDefault();const r=canvas.getBoundingClientRect();zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-150,150)*.0023),[e.clientX-r.left,e.clientY-r.top])}
$('plus').onclick=()=>zoomAt(1.32);$('minus').onclick=()=>zoomAt(1/1.32);$('rotate').onclick=()=>rotateBy(Math.PI/6);
$('center').onclick=()=>fit();$('compass').onclick=()=>rotateBy(-turn);
function setMode(useRoad){
 if(road===useRoad)return;
 road=useRoad;
 $('map').classList.toggle('road',road);
 pressed('model',!road);pressed('street',road);$('rotate').hidden=road;
 if(isFresh)fit();else{turn=road?0:mobile.matches?-.22:-.46;sy=tiltScale();setCamera();queue()}
 refreshTiles()
}
$('model').onclick=()=>setMode(false);$('street').onclick=()=>setMode(true);
// Local drawing to approximate geographic positions, tied to the town centre and sports grounds.
const origin=[-74.84141,1.33452],meters=3.55;
const asGeo=([x,y])=>[origin[0]+(x-522)*meters/111290,origin[1]-(y-454)*meters/110575];
const fromGeo=([lng,lat])=>[522+(lng-origin[0])*111290/meters,454-(lat-origin[1])*110575/meters];
const tiles=new Map();
let lastCam='',revision=0;

function tilePoint([x,y],n){
 return fromGeo([x/n*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad])
}
function getTile(key){
 let tile=tiles.get(key);
 if(!tile){
  tile=new Image();
  tile.onload=tile.onerror=()=>{revision++;queue()};
  tile.referrerPolicy='strict-origin-when-cross-origin';
  tile.src='https://tile.openstreetmap.org/'+key+'.png';
 }else tiles.delete(key);
 tiles.set(key,tile);
 if(tiles.size>180)tiles.delete(tiles.keys().next().value);
 return tile;
}
function refreshTiles(){
 for(const [key,t] of tiles)if(t.complete&&!t.naturalWidth)tiles.delete(key);
 revision++;queue()
}
window.addEventListener('online',refreshTiles);
$('retry').onclick=refreshTiles;
function streets(dest,w,h){
 // The four inverse-projected corners enclose the rotated viewport.
 const z=clamp(Math.round(Math.log2(156543.03*q/meters)),11,19),n=2**z;
 const ext=limits([[0,0],[W,0],[W,H],[0,H]].map(pt=>{
  const [lng,lat]=asGeo(earth(pt));return[(lng+180)/360*n,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*n]
 }));
 let got=0,waiting=0,failed=0;
 const [x,y,u,v]=ext;
 dest.save();
 dest.fillStyle='#d9e0e3';dest.fillRect((W-w)/2,(H-h)/2,w,h);
 dest.transform(cam.a,cam.b,cam.c,cam.d,cam.e,cam.f);
 // Fine coordinate grid while the street tiles load or if there's no connection.
 const gap=(q>3?50:q>.8?100:250)/meters;
 const [l,t]=tilePoint([x,y],n),[r,b]=tilePoint([u,v],n);
 dest.beginPath();
 for(let a=Math.floor(l/gap)*gap;a<r;a+=gap){dest.moveTo(a,t);dest.lineTo(a,b)}
 for(let a=Math.floor(t/gap)*gap;a<b;a+=gap){dest.moveTo(l,a);dest.lineTo(r,a)}
 dest.lineWidth=.75/q;dest.strokeStyle='#bbc7ce';dest.stroke();
 for(let i=Math.floor(x);i<u;i++)for(let j=Math.floor(y);j<v;j++){
  const [x0,y0]=tilePoint([i,j],n),[x1,y1]=tilePoint([i+1,j+1],n);
  const bounds=limits([[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(p=>screen(p)));
  if(bounds[0]>=W||bounds[1]>=H||bounds[2]<=0||bounds[3]<=0)continue;
  const tile=getTile(z+'/'+i+'/'+j);
  if(tile.complete&&tile.naturalWidth){
   dest.drawImage(tile,x0,y0,x1-x0+1.05/q,y1-y0+1.05/q);got++;
  }else if(!tile.complete)waiting++;else failed++;
 }
 dest.restore();
 $('retry').hidden=!failed||!!waiting;
 $('retry').textContent=got?'Faltan calles · Reintentar':'Sin calles · Reintentar';
}
// Decode the geometry stream in the three public Shortbread layers used here.
// Values, labels, properties and all other layers are skipped.
function parseTown(buffer,tx,ty){
 const bytes=new Uint8Array(buffer),decoder=new TextDecoder();
 let pos=0;
 function uint(){
  let v=0,p=1;
  for(let i=0;i<10&&pos<bytes.length;i++){
   const b=bytes[pos++];v+=(b&127)*p;if(b<128)return v;p*=128;
  }
  throw Error('MVT')
 }
 function fields(start,end,fn){
  pos=start;
  while(pos<end){
   const key=uint(),id=key>>>3,wire=key&7;
   if(wire===0)fn(id,uint());
   else if(wire===2){
    const len=uint(),next=pos+len;if(next>end)throw Error('MVT');
    fn(id,pos,next);pos=next
   }else if(wire===1)pos+=8;
   else if(wire===5)pos+=4;
   else throw Error('MVT');
  }
 }
 const out={buildings:[],streets:[],water_polygons:[],street_labels:[]};
 const [x0,y0]=tilePoint([tx,ty],16384),[x1,y1]=tilePoint([tx+1,ty+1],16384);
 function signed(){let n=uint();return (n>>>1)^-(n&1)}
 fields(0,bytes.length,(field,lo,hi)=>{
  if(field!==3)return;
  const features=[],keys=[],values=[];let name='',extent=4096;
  fields(lo,hi,(n,v,end)=>{
   if(n===1)name=decoder.decode(bytes.subarray(v,end));
   else if(n===2)features.push([v,end]);
   else if(n===3)keys.push(decoder.decode(bytes.subarray(v,end)));
   else if(n===4)values.push([v,end]);
   else if(n===5)extent=v
  });
  if(!Object.hasOwn(out,name)||extent<1)return;
  const sx=(x1-x0)/extent,sy=(y1-y0)/extent;
  for(const [start,end] of features){
   let label='';
   if(name==='street_labels'){
    fields(start,end,(id,a,b)=>{
     if(id!==2)return;
     pos=a;
     while(pos<b){
      const key=uint(),val=uint();if(keys[key]!=='name'||!values[val])continue;
      const after=pos;
      fields(...values[val],(tag,x,y)=>{if(tag===1)label=decoder.decode(bytes.subarray(x,y))});
      pos=after;break
     }
    });
    if(!label)continue
   }
   fields(start,end,(id,a,b)=>{
    if(id!==4)return;
    pos=a;let x=0,y=0,part=[];
    function done(){
     if(part.length<2)return;
     if(name==='buildings'){
      if(part.length<3||area(part)<.55)return;
      const [l,t,r,d]=limits(part),cx=(l+r)/2,cy=(t+d)/2;
      if(cx<x0||cy<y0||cx>=x1||cy>=y1)return;
      out.buildings.push({p:part,cx,cy,w:r-l,h:d-t,size:area(part)})
     }else if(name==='street_labels')out[name].push({p:part,name:label});else out[name].push(part)
    }
    while(pos<b){
     const cmd=uint(),count=cmd>>>3,op=cmd&7;
     if(op===7)continue;
     if((op!==1&&op!==2)||count>(b-pos)/2)throw Error('MVT');
     for(let k=0;k<count;k++){
      if(op===1){done();part=[]}
      x+=signed();y+=signed();part.push([x0+sx*x,y0+sy*y])
     }
    }
    done()
   })
  }
 });
 return out;
}
const cityCache=new Map();
let geometryRevision=0,buildingsOn=true;
const source3d='https://vector.openstreetmap.org/shortbread_v1/14/';
function visibleGeometry(){
 const blocks=[],routes=[],water=[],labels=[];
 let loading=0;
 if(q<.6||road||draft||!buildingsOn)return{blocks,routes,water,labels,loading};
 const [l,t,r,b]=limits([[0,0],[W,0],[W,H],[0,H]].map(pt=>{
  const [lng,lat]=asGeo(earth(pt));
  return [(lng+180)/360*16384,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)*8192]
 }));
 if((Math.ceil(b)-Math.floor(t))*(Math.ceil(r)-Math.floor(l))>25)return {blocks,routes,water,labels,loading};
 for(let i=Math.floor(l);i<r;i++)for(let j=Math.floor(t);j<b;j++){
  const rect=limits([[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(p=>screen(tilePoint(p,16384))));
  if(rect[0]>=W||rect[1]>=H||rect[2]<0||rect[3]<0)continue;
  const key=i+'/'+j;
  let tile=cityCache.get(key);
  if(!tile){
   tile={waiting:true};cityCache.set(key,tile);
   if(cityCache.size>40)cityCache.delete(cityCache.keys().next().value);
   fetch(source3d+key+'.mvt',{referrerPolicy:'strict-origin-when-cross-origin',signal:AbortSignal.timeout(12500)})
    .then(r=>{if(!r.ok)throw Error('map');return r.arrayBuffer()})
    .then(data=>{tile.data=parseTown(data,i,j)})
    .catch(()=>{tile.failed=true})
    .finally(()=>{tile.waiting=false;geometryRevision++;queue()})
  }
  if(tile.waiting)loading++;
  if(tile.data){
   for(const a of tile.data.buildings)blocks.push(a);
   for(const a of tile.data.streets)routes.push(a);
   for(const a of tile.data.street_labels)labels.push(a);
   for(const a of tile.data.water_polygons)water.push(a)
  }
 }
 return {blocks,routes,water,labels,loading}
}
function city(g){
 const {blocks,routes,water,labels,loading}=visibleGeometry();
 const info=$('buildings');
 info.hidden=road||!!draft;
 if(info.hidden)return;
 const visible=[];
 for(const b of blocks){
  const [x,y]=screen([b.cx,b.cy]),pad=q*(b.w+b.h)+26;
  if(x< -pad||x>W+pad||y< -pad||y>H+pad)continue;
  visible.push({b,y})
 }
 const n=visible.length;
 info.querySelector('span').textContent=!buildingsOn?'Edificios':n?'Edificios':loading?'Cargando…':'Relieve';
 info.title=n?'Edificios cartografiados · Alturas ilustrativas':loading?'Cargando las construcciones':'Relieve de los sectores';
 info.setAttribute('aria-pressed',String(buildingsOn));
 if(!buildingsOn)return;
 g.save();g.lineJoin='round';g.lineCap='round';
 if(water.length){
  const fill=g.createLinearGradient(0,0,W*.22,H*.88);
  fill.addColorStop(0,'#144a61cc');fill.addColorStop(1,'#0e4059b0');
  g.beginPath();
  for(const line of water)line.forEach((p,k)=>{const [x,y]=screen(p);if(k)g.lineTo(x,y);else g.moveTo(x,y)});
  g.fillStyle=fill;g.fill('nonzero')
 }
 if(routes.length){
  g.beginPath();
  for(const line of routes)line.forEach((p,k)=>{const [x,y]=screen(p);if(k)g.lineTo(x,y);else g.moveTo(x,y)});
  g.lineWidth=clamp(1.65*q,1.4,10);g.strokeStyle='#172531a6';g.stroke();
  g.lineWidth=clamp(.74*q,.9,3);g.strokeStyle='#b7d9df80';g.stroke()
 }
 visible.sort((a,b)=>a.y-b.y);
 const slope=Math.sin(pitch*rad);
 for(const {b} of visible){
  // Uniform scale by footprint class. The tiles have no surveyed heights.
  const h=clamp(q*(b.size<9?1.6:b.size<20?2.1:2.8)*slope,.7,39);
  const top=b.p.map(p=>screen(p,h)),base=b.p.map(p=>screen(p));
  if(q>1.25){
   path(g,base.map(([x,y])=>[x+h*.65,y+h*.48]));g.fillStyle='#04091188';g.fill()
  }
  for(let i=0;i<base.length;i++){
   const j=(i+1)%base.length,dx=base[i][0]-base[j][0];
   if(dx<=0)continue;
   facade(g,base[i],base[j],top[j],top[i],h)
  }
  poly(g,top,b.size>18?'#98afbd':b.size>7?'#8199ac':'#6b8499',q>2.1?'#cedce9a0':null,.6);
 }
 streetNames(g,labels);
 g.restore()
}
function streetNames(g,labels){
 if(q<2.7||!labels.length)return;
 const occupied=[],seen=new Set(),options=[];
 const fs=mobile.matches?11:12;
 g.save();g.font='650 '+fs+'px DM, sans-serif';g.textAlign='center';g.textBaseline='middle';
 for(const road of labels){
  if(!road.name||road.name.length>40)continue;
  const p=road.p.map(v=>screen(v)),width=g.measureText(road.name).width+14;
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],d=dist(a,b);
   if(d<width)continue;
   let theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
   if(theta>Math.PI/2)theta-=Math.PI;if(theta< -Math.PI/2)theta+=Math.PI;
   for(const f of [.5,.25,.75]){
    if(f!==.5&&d<width*2.7)continue;
    const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
    if(x<width*.55||x>W-width*.55||y<45||y>H-52)continue;
    if(x<320&&y<138||x>W-97&&y>H-258)continue;
    options.push({x,y,theta,width,name:road.name,score:Math.min(d,240)-Math.hypot(x-W*.5,y-H*.5)*.26})
   }
  }
 }
 options.sort((a,b)=>b.score-a.score);
 for(const {x,y,theta,width,name}of options){
  if(seen.has(name)||occupied.some(c=>Math.hypot(c.x-x,c.y-y)<(width+c.width)*.66))continue;
  occupied.push({x,y,width});seen.add(name);
  g.save();g.translate(x,y);g.rotate(theta);
  g.lineWidth=3.8;g.strokeStyle='#0b1621f0';g.strokeText(name,0,0);
  g.fillStyle='#edf6fd';g.fillText(name,0,0);g.restore();
  if(seen.size>18)break
 }
 g.restore()
}
function facade(g,a,b,c,d,h){
 const dx=a[0]-b[0],dy=a[1]-b[1];
 if(dx<=0)return;
 const w=Math.hypot(dx,dy);
 const light=dy/w;
 poly(g,[a,b,c,d],light>0?'#253649':light<-.5?'#485f72':'#394c5d');
 if(w<12||h<8||q<4)return;
 const n=Math.min(14,Math.floor(w/5.7)),levels=Math.min(3,Math.floor(h/7));
 g.lineWidth=clamp(h/levels*.28,1.5,3.3);
 g.strokeStyle=light<0?'#1f3044b0':'#132333c2';
 g.beginPath();
 for(let j=0;j<levels;j++)for(let i=0;i<n;i++){
  const t=(i+.5)/n,f=(j+.55)/levels,px=b[0]+dx*t,py=b[1]+dy*t;
  const shift=((b[1]-c[1])*(1-t)+(a[1]-d[1])*t)*f;
  g.moveTo(px,py-shift);g.lineTo(px+dx/w,py-shift+dy/w)
 }
 g.stroke()
}

let lastCity='';
const ground=$('ground'),model=document.createElement('canvas');
function scene(){
 const key=[W,H,dpr,q,turn,sy,...view,road].join(',');
 if(lastCam!==key+','+revision){
  lastCam=key+','+revision;
  const factor=1/(1-H*.5*cam.k),w=W*factor,h=H*factor;
  const res=Math.min(dpr,4096/Math.max(w,h),Math.sqrt(5400000/(w*h)));
  ground.width=Math.ceil(w*res);ground.height=Math.ceil(h*res);
  Object.assign(ground.style,{
   left:(W-w)/2+'px',top:(H-h)/2+'px',width:w+'px',height:h+'px',
   transform:'matrix3d(1,0,0,0, 0,1,0,'+(-cam.k)+', 0,0,1,0, 0,0,0,1)'
  });
  const dest=ground.getContext('2d');dest.scale(ground.width/w,ground.height/h);dest.translate((w-W)/2,(h-H)/2);
  streets(dest,w,h);
 }
 ctx.clearRect(0,0,W,H);
 if(!road){
  const fade=ctx.createLinearGradient(0,0,0,H);
  fade.addColorStop(0,'#132a45ae');fade.addColorStop(.33,'#09182d36');fade.addColorStop(.7,'#06182d1a');fade.addColorStop(1,'#06132978');
  ctx.fillStyle=fade;ctx.fillRect(0,0,W,H)
 }
 const cityKey=[key,geometryRevision,buildingsOn,!!draft].join(',');
 if(lastCity!==cityKey){
  lastCity=cityKey;
  model.width=canvas.width;model.height=canvas.height;
  const g=model.getContext('2d');g.scale(dpr,dpr);city(g);
 }
 if(!road&&!draft)ctx.drawImage(model,0,0,W,H);
 return true
}
function setTilt(value){
 pitch=clamp(+value,15,60);sy=tiltScale();
 $('pitch').value=pitch;$('angle').textContent=pitch+'°';
 if(isFresh)fit(false);else{setCamera();queue()}
}
$('pitch').oninput=e=>setTilt(e.target.value);
$('buildings').onclick=()=>{
 buildingsOn=!buildingsOn;
 if(buildingsOn)for(const [k,tile]of cityCache)if(tile.failed)cityCache.delete(k);
 queue()
};
$('lessLabels').onclick=()=>{
 const off=$('tags').hidden=!$('tags').hidden;
 pressed('lessLabels',off);$('lessLabels').title=off?'Mostrar precios':'Ocultar precios';$('lessLabels').setAttribute('aria-label',$('lessLabels').title);queue()
};
$('pitch').value=pitch;$('angle').textContent=pitch+'°';
const landmarks=[
 ['Alcaldía Municipal',-74.84165,1.33426],
 ['Polideportivo Camilo Torres',-74.84569,1.33686],
 ['Colegio El Chairá José María Córdoba',-74.84035,1.33333],
 ['Instituto Municipal de Cultura',-74.84543,1.33456]
];
let pin=null;
const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function filterList(){
 const term=fold($('find').value);
 let num=0;
 for(const item of $('list').querySelectorAll('.item')){
  item.hidden=!fold(item.querySelector('.nm').textContent).includes(term);
  if(!item.hidden)num++;
 }
 const places=$('places');places.replaceChildren();
 if(term){
  const coords=term.match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if(coords){
   const lat=Number(coords[1]),lng=Number(coords[2]),pt=fromGeo([lng,lat]);
   if(pt.every(v=>Math.abs(v)<4000)){
    const b=document.createElement('button');b.type='button';b.innerHTML=icon('pin')+'Consultar coordenadas';
    b.onclick=()=>{locatePoint(pt);isFresh=false;q=mobile.matches?3.1:5.4;view=pt;setCamera();queue()};
    places.append(b);num++
   }else{places.textContent='Usa latitud y longitud de Cartagena del Chairá.';num++}
  }
  for(const [title,lng,lat] of landmarks){
   if(!fold(title).includes(term))continue;
   const button=document.createElement('button');button.type='button';
   button.innerHTML=icon('pin')+plain(title);
   button.onclick=()=>{
    const pt=fromGeo([lng,lat]);locatePoint(pt,title);
    isFresh=false;q=mobile.matches?3.1:5.4;view=pt;setCamera();queue();
   };
   places.append(button);num++;
  }
  if(!num)places.textContent='No se encontró ese sector o lugar.';
 }
 $('results').scrollTop=0
}
$('find').oninput=filterList;
$('find').onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();($('list').querySelector('.item:not([hidden]) .select')||$('places').querySelector('button'))?.click()}
};
function clearSearch(){
 if($('find').value){$('find').value='';filterList()}
 $('find').blur()
}
function frameSector(z){
 const [x,y,u,v]=limits(z.p.map(p=>rotatePoint(p,turn)));
 q=clamp(Math.min(W*.71/Math.max(u-x,1),H*.66/Math.max(v-y,1)/sy),.28,12);
 view=rotatePoint([(x+u)/2+12/q,(y+v)/2-13/(q*sy)],-turn);
 isFresh=false;setCamera()
}
function hidePin(){
 pin=null;$('quote').hidden=true;queue()
}
function locatePoint(pt,title='Punto de entrega'){
 const found=zones.filter(z=>inside(pt,z.p)),one=found.length===1?found[0]:null;
 select(one?.id);
 isFresh=false;pin={pt,title,zone:one,n:found.length};showQuote();queue()
}
function showQuote(){
 if(!pin)return;
 const box=$('quote'),z=pin.zone;
 box.style.setProperty('--tint',z?.color||'#ffcc58');
 $('quoteTitle').textContent=pin.title;
 $('quoteZone').textContent=z?z.name:pin.n?'Límite compartido':'Fuera de los sectores';
 $('quotePrice').textContent=z?money(z.price[rate])+' COP':'Por confirmar';
 box.hidden=false;
}
$('dropPin').onclick=hidePin;
function drawPin(){
 if(!pin)return;
 const [x,y]=screen(pin.pt,pin.zone?elevation(pin.zone):0),c=pin.zone?.color||'#ffd360';
 const foot=screen(pin.pt);
 poly(ctx,[[x,y],foot],null,'#10151b',4);poly(ctx,[[x,y],foot],null,c,2);
 disk(ctx,...foot,5,'#0c1422');disk(ctx,...foot,3,c);
 ctx.save();ctx.translate(x,y);ctx.fillStyle=c;ctx.strokeStyle='#0b1119';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-4,-6,-14,-15,-14,-23);ctx.arc(0,-23,14,Math.PI,TAU);ctx.bezierCurveTo(14,-15,4,-6,0,0);ctx.fill();ctx.stroke();
 disk(ctx,0,-23,5.2,'#0b1119');ctx.restore();
}
const elevation=z=>road||draft?0:Math.sin(pitch*rad)*(Math.min(24,Math.max(7,q*6))+(z.id===selected?11:0));
function shape(z,hot=false,isDraft=false){
 const active=z.id===selected&&!draft,c=z.color,rise=elevation(z),top=z.p.map(p=>screen(p,rise));
 if(top.length<2)return;
 const base=z.p.map(p=>screen(p)),lw=active||isDraft?2.7:hot?2.35:1.7;
 ctx.save();ctx.lineCap=ctx.lineJoin='round';
 if(rise){
  path(ctx,base);ctx.strokeStyle=shade(c,.56);ctx.lineWidth=1;ctx.stroke();
  for(let i=0;i<top.length;i++){
   let j=(i+1)%top.length;
   if((top[i][0]-top[j][0])*Math.sign(area(z.p))<=0)continue;
   let gradient=ctx.createLinearGradient(top[i][0],top[i][1],base[i][0],base[i][1]);
   gradient.addColorStop(0,shade(c,.7));gradient.addColorStop(1,shade(c,.25));
   poly(ctx,[top[i],top[j],base[j],base[i]],gradient,shade(c,.5),.6)
  }
 }
 const low=draft&&!isDraft,alpha=low?.10:road?active?.26:.16:isDraft?.29:active?.44:hot?.39:.31;
 path(ctx,top,top.length>2);
 if(top.length>2){
  if(!road&&!low){
    ctx.save();ctx.clip();ctx.shadowBlur=active?22:16;ctx.shadowColor=c;ctx.lineWidth=active?9:5;ctx.strokeStyle=shade(c,.54);ctx.stroke();ctx.restore()
  }
  const opacity=draft?alpha*.65:road?alpha:q>2.5?alpha*.44:alpha*.82;
  ctx.fillStyle=shade(c,opacity);ctx.fill();
 }
 if(road){ctx.lineWidth=lw+1.3;ctx.strokeStyle='#0b10287a';ctx.stroke()}
 ctx.shadowColor=c;ctx.shadowBlur=road||draft?0:active?11:6;ctx.lineWidth=lw;ctx.strokeStyle=low?shade(c,.59):c;ctx.stroke();
 if(!low&&!road&&!draft){ctx.shadowBlur=0;ctx.lineWidth=active?1.15:.62;ctx.strokeStyle=active?'#fff8e4':'#ffffffa8';ctx.stroke()}
 ctx.restore()
}
function drawVertices(){
 if(!draft)return;
 const p=draft.p.map(a=>screen(a)),rr=mobile.matches?6.2:5.4;
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length];
  if(dist(a,b)>(mobile.matches?38:27)&&p.length>=3&&!draft.creating){
   const [x,y]=mid(a,b);disk(ctx,x,y,5.4,'#111620');disk(ctx,x,y,4.3,draft.color);
   poly(ctx,[[x-2.3,y],[x+2.3,y]],null,'#14191d',1.3);poly(ctx,[[x,y-2.3],[x,y+2.3]],null,'#14191d',1.3)
  }
 }
 for(let i=0;i<p.length;i++){let [x,y]=p[i];disk(ctx,x,y,rr+2,'#101215');disk(ctx,x,y,rr,'#fff');disk(ctx,x,y,rr-2,draft.color)}
}
function labelLayout(){
 let taken=[];
 if(pin){
  const [x,y]=screen(pin.pt,pin.zone?elevation(pin.zone):0),foot=screen(pin.pt);taken.push([x,(y-38+foot[1])/2,31,foot[1]-y+47]);
  const box=$('quote').getBoundingClientRect(),ref=canvas.getBoundingClientRect();
  taken.push([box.left-ref.left+box.width/2,box.top-ref.top+box.height/2,box.width,box.height]);
 }
 const sorted=visibleTags.slice().sort(([a],[b])=>Number(b.id===selected)-Number(a.id===selected));
 for(let [z,tag]of sorted){
  if(pin?.zone===z){tag.style.visibility='hidden';continue}
  const hot=z.id===selected,w=tag.offsetWidth,h=tag.offsetHeight,rise=elevation(z);
  const p=screen(z.anchor,rise),x=p[0],y=p[1]-(hot?h*.5+(mobile.matches?12:19):3);
  if(x<0||x>W||y<-50||y>H+40){tag.style.visibility='hidden';continue}
  let bx=x,by=y,placed=false;
  const choices=[[0,0],[0,-h*.25],[0,h*.27],[0,-h*.78],[0,h*.85],[-w*.51,0],[w*.51,0],[0,h*1.25],[-w*.53,-h*.86],[w*.53,h*.8],[-w*.73,h*.73],[0,-h*1.5],[w*.8,-h*.6],[0,1.83*h],[0,-2*h],[-w,0],[w,0]];
  for(const [dx,dy] of choices){
   bx=clamp(x+dx,w*.5+5,W-w*.5-5);by=clamp(y+dy,h/2+6,H-h/2-15);
   if(by<h*.5+(mobile.matches?58:78)&&(bx-w/2<(mobile.matches?245:280)||bx+w/2>W-78))continue;
   if(!road&&by<h*.5+(mobile.matches?110:133)&&bx-w/2<(mobile.matches?270:326))continue;
   if(bx+w*.5>W-(mobile.matches?54:75)&&by+h*.5>H-(mobile.matches?216:250))bx=W-(mobile.matches?54:75)-w*.5;
   if(taken.some(([a,b,c,d])=>Math.abs(a-bx)<(w+c)/2+5&&Math.abs(b-by)<(h+d)/2+5))continue;
   placed=true;break
  }
  if(!placed&&(!hot||pin)){tag.style.visibility='hidden';continue}
  tag.style.visibility='visible';tag.style.left=bx+'px';tag.style.top=by+'px';taken.push([bx,by,w,h]);
  if(hot||Math.abs(bx-x)+Math.abs(by-y)>10){
   const d=dist([bx,by],p);
   if(d>h*.46){poly(ctx,[[bx,by],p],null,'#0f161faa',3.6);poly(ctx,[[bx,by],p],null,z.color,1.75)}
   disk(ctx,...p,hot?11:6.5,shade(z.color,.36));disk(ctx,...p,hot?6.7:4.5,'#0d1016');disk(ctx,...p,hot?4.6:3,z.color)
  }
 }
}
function render(){
 pending=0;if(!W||!H)return;
 setCamera();ctx.setTransform(dpr,0,0,dpr,0,0);
 if(!scene())return;
 const z=active();
 for(const o of zones)if(o.id!==selected&&o.id!==draft?.id)shape(o,o.id===activeHover);
 if(z&&z.id!==draft?.id)shape(z,true);
 if(draft){shape(draft,true,true);drawVertices()}else{if(!$('tags').hidden)labelLayout();drawPin()}
 $('compass').style.transform='rotate('+turn+'rad)';
 let units=[5,10,20,50,100,200,500,1000,2000].filter(n=>n*q/meters<=(mobile.matches?67:91)).pop()||5;
 $('scale').style.width=(units*q/meters)+'px';$('scale').textContent=units>=1000?units/1000+' km':units+' m';
 $('plus').disabled=q>=22;$('minus').disabled=q<=.28
}
function drawHelp(){
 const n=draft.p.length;
 $('points').textContent='Contorno · '+n+(n===1?' punto':' puntos');
 $('undo').disabled=!undos.length;
 $('drawHint').textContent=draft.creating?'Toca el mapa siguiendo el borde del sector. Coloca al menos tres puntos. Toca el primero para cerrar el contorno o guarda directamente.':'Arrastra los puntos blancos para mover el borde. Toca un signo + para añadir un punto o un punto blanco para quitarlo.';
 $('mobileHint').textContent=draft.creating?(n<3?'Toca el mapa · Faltan '+(3-n)+(n===2?' punto':' puntos'):n+' puntos · Toca el primero para cerrar'):'Arrastra los puntos blancos para ajustar';
 $('error').textContent=n>=3?invalid(draft.p):'';
 queue()
}
function remember(){undos.push({p:copy(draft.p),creating:draft.creating});if(undos.length>80)undos.shift()}
$('undo').onclick=()=>{if(!draft||!undos.length)return;Object.assign(draft,undos.pop());drawHelp()};
function colorButtons(){
 const palette=colors.includes(draft.color)?colors:[...colors,draft.color];
 $('swatches').innerHTML=palette.map((c,i)=>'<button type="button" class="swatch" aria-pressed="'+(c===draft.color)+'" aria-label="'+(colorNames[i]||'Personalizado')+'" style="background:'+c+'">'+(c===draft.color?icon('check'):'')+'</button>').join('');
 Array.from($('swatches').children).forEach((el,i)=>el.onclick=()=>{draft.color=palette[i];colorButtons();queue()})
}
function edit(id){
 if(saving){toast('Guardando el mapa…');return}
 const base=zones.find(z=>z.id===id);
 hidePin();clearSearch();toggleList(false);undos=[];activeHover=null;
 if(base){selected=id;draft=copy(base)}else{
  draft={id:Math.max(0,...zones.map(z=>z.id))+1,name:'',p:[],color:colors.find(c=>!zones.some(z=>z.color===c))||colors[zones.length%colors.length],price:[3000,4000],creating:true}
 }
 $('browse').hidden=true;$('editor').hidden=false;$('mobileHint').hidden=false;document.body.classList.add('editing');
 $('editHeading').textContent=base?'Editar sector':'Nuevo sector';$('delete').hidden=!base;
 $('name').value=draft.name;$('amount0').value=fmt(draft.price[0]);$('amount1').value=fmt(draft.price[1]);
 document.querySelector('.fields').scrollTop=0;
 canvas.classList.add('drawing');colorButtons();updateList();drawHelp();
 if(base){
  const [x,y,u,v]=limits(base.p.map(p=>rotatePoint(p,turn)));
  const height=$('map').getBoundingClientRect().height;
  q=clamp(Math.min((W-(mobile.matches?92:170))/Math.max(1,u-x),(height-(mobile.matches?128:167))/(Math.max(v-y,1)*sy)),.32,14);
  if(!road)q*=.84;
  view=rotatePoint([(x+u)/2+10/q,(y+v)/2-10/(sy*q)],-turn);isFresh=false;setCamera()
 }
}
$('new').onclick=()=>edit();
function leave(){
 draft=null;undos=[];$('editor').hidden=true;$('mobileHint').hidden=true;$('browse').hidden=false;document.body.classList.remove('editing');canvas.classList.remove('drawing');
 updateList();fit()
}
$('closeEdit').onclick=leave;
for(let i=0;i<2;i++){
 const inp=$('amount'+i);inp.oninput=()=>{const v=inp.value.replace(/\D/g,'').slice(0,7);inp.value=v?fmt(Number(v)):''}
}
$('editor').onsubmit=e=>{
 e.preventDefault();if(!draft)return;
 const name=$('name').value.trim();
 const err=!name?'Escribe el nombre del sector.':zones.some(z=>z.id!==draft.id&&z.name.toLowerCase()===name.toLowerCase())?'Ya hay un sector con ese nombre.':invalid(draft.p);
 if(err){$('error').textContent=err;$('error').scrollIntoView({block:'nearest'});toast(err);return}
 draft.name=name;draft.price=[0,1].map(i=>Number($('amount'+i).value.replace(/\D/g,'')));
 const old=zones.find(z=>z.id===draft.id);
 if(!old||JSON.stringify(old.p)!==JSON.stringify(draft.p))draft.anchor=centerOf(draft.p);
 delete draft.creating;
 if(old)zones=zones.map(z=>z.id===draft.id?draft:z);else zones.push(draft);
 selected=draft.id;leave();storeZones('Sector guardado en el panel')
};
function modal(title,html,label,confirmAction,danger=false){
 $('dialogTitle').textContent=title;$('content').innerHTML=html;
 $('dialogButtons').innerHTML=(confirmAction?'<button id="cancelModal">Cancelar</button>':'')+'<button id="ok" class="primary '+(danger?'danger':'')+'">'+label+'</button>';
 const close=()=>$('dialog').close();$('closeModal').onclick=close;if(confirmAction)$('cancelModal').onclick=close;
 $('ok').onclick=()=>{close();if(confirmAction)confirmAction()};
 $('dialog').showModal()
}
$('delete').onclick=()=>modal('Eliminar sector','<p>¿Quieres quitar <b>'+plain(draft.name)+'</b> y las dos tarifas de este mapa?</p>','Eliminar',()=>{
 zones=zones.filter(z=>z.id!==draft.id);selected=zones[0]?.id;leave();storeZones('Sector eliminado')
},true);
$('help').onclick=()=>modal('Cómo usar el mapa',
 '<p><b>Consulta el domicilio.</b> Elige Día o Noche y toca un punto para ver el sector y la tarifa. El punto al pie del marcador indica la ubicación exacta sobre la calle. Toca el nombre para acercar la vista. También puedes buscar un sector, la Alcaldía, el colegio o el polideportivo. También puedes pegar las coordenadas en formato latitud, longitud. Los precios están en pesos colombianos. De medianoche a las 8 a. m. no hay tarifa configurada. Al abrir el mapa fuera de horario verás la tarifa de día para consultarla.</p>'+
 '<p><b>Ajusta un sector.</b> Pulsa el lápiz junto al nombre en la lista. Puedes cambiar el nombre, el color, el contorno y los dos precios. Cada contorno se edita por separado.</p>'+
 '<p><b>Dibuja en el mapa.</b> Pulsa Nuevo sector y marca tres o más puntos. En el celular, abre la lista con la franja inferior. Usa Calles como referencia y verifica los límites antes de cobrar.</p>'+
 '<p><b>Mueve la vista.</b> Arrastra con un dedo y usa dos para acercar o girar. En computador, gira con el botón derecho. Ajusta la inclinación con el control de grados. Usa el ojo para ocultar precios y la mira para volver a ver todos los sectores.</p>'+
 '<p><b>Conserva una copia.</b> Los cambios se guardan en el mapa privado del panel. Usa Archivo para exportarlos o importarlos en otro dispositivo. El borrador no cambia los cobros de la tienda.</p>','Entendido');
$('notice').onclick=()=>modal('Límites aproximados',
 '<p>Los seis sectores iniciales son una propuesta de reparto basada en la ubicación general de los barrios. Los polígonos de color son aproximados. El relieve representa sectores de reparto. La vista 3D usa los contornos de edificios disponibles en OpenStreetMap. Las alturas son ilustrativas. Revisa cada límite en <b>Calles</b> antes de usarlo para cotizar.</p>'+
 '<p>Las tarifas iniciales de Servicios Ghost son <b>$3.000</b> de 08:00 a 22:00 y <b>$4.000</b> de 22:00 a 00:00. Este mapa es una copia editable y no modifica la tienda.</p>'+
 '<p>Referencia urbana del <a target="_blank" rel="noopener" href="https://visionamazonia.minambiente.gov.co/content/uploads/2021/04/1-DTS_DIAGNOSTICO_Cartagena-del-Chaira.pdf#page=121">diagnóstico municipal, figura 30</a>. Las dos vistas usan calles y referencias de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> y requieren conexión.</p>','Cerrar');
function files(on){
 $('filemenu').hidden=!on;$('files').setAttribute('aria-expanded',String(on));$('saved').textContent=persisted?'Los cambios se guardan en el mapa privado del panel.':'Hay cambios pendientes. Exporta una copia antes de salir.';
}
$('files').onclick=()=>files($('filemenu').hidden);
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.actions'))files(false)});
function exportMap(){
 return {type:'FeatureCollection',name:'Servicios Ghost · Cartagena del Chairá',nota:'Sectores editables con límites aproximados. Tarifas en COP para 08:00–22:00 y 22:00–00:00.',features:zones.map(z=>{
  let p=z.p.map(asGeo);if(area(p)<0)p.reverse();
  return {type:'Feature',properties:{nombre:z.name,color:z.color,dia:z.price[0],noche:z.price[1],etiqueta:asGeo(z.anchor)},geometry:{type:'Polygon',coordinates:[[...p,p[0]]]}}
 })}
}
$('savefile').onclick=()=>{
 files(false);const a=document.createElement('a');a.download='Sectores-Ghost.geojson';a.href=URL.createObjectURL(new Blob([JSON.stringify(exportMap(),null,2)],{type:'application/geo+json'}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
};
$('openfile').onclick=()=>{files(false);if(saving)return;if(draft){toast('Guarda o cierra la edición antes de importar.');return}$('file').click()};
function importMap(json){
 if(json.type!=='FeatureCollection'||!Array.isArray(json.features)||json.features.length>80)throw Error();
 let incoming=json.features.map((f,i)=>{
  if(f.type!=='Feature'||f.geometry?.type!=='Polygon'||f.geometry.coordinates.length!==1)throw Error();
  const p=f.geometry.coordinates[0].map(fromGeo);if(p.length<4||p.length>241||dist(p[0],p.at(-1))>.01)throw Error();
  p.pop();if(area(p)<0)p.reverse();
  if(invalid(p))throw Error();
  const {nombre,color,dia,noche,etiqueta}=f.properties;
  return {id:i+1,name:nombre,color,price:[dia,noche],p,anchor:Array.isArray(etiqueta)&&inside(fromGeo(etiqueta),p)?fromGeo(etiqueta):centerOf(p)}
 });
 if(!validate(incoming))throw Error();return incoming
}
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>3000000)throw Error();
  const incoming=importMap(JSON.parse(await f.text()));
  modal('Importar mapa','<p>Esta copia tiene <b>'+incoming.length+' sectores</b>. Al importarla, reemplazarás los sectores y precios del borrador del panel.</p>','Importar',()=>{zones=incoming;selected=zones[0]?.id;toggleList(false);leave();storeZones('Mapa importado')})
 }catch{modal('No se pudo importar','<p>Elige un archivo GeoJSON válido exportado por este mapa. Conservamos tus sectores actuales.</p>','Entendido')}
};
const touches=new Map();
let action=null;
function pointOf(e){const r=canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function hit(point){
 const z=active();if(z&&inside(earth(point),z.p))return z;
 return zones.slice().reverse().find(z=>inside(earth(point),z.p))
}
function vertex(point){
 if(!draft)return null;
 const pts=draft.p.map(a=>screen(a)),near=mobile.matches?13:9;
 let idx=-1,best=near;
 for(let i=0;i<pts.length;i++){const d=dist(pts[i],point);if(d<best){idx=i;best=d}}
 if(idx!==-1)return {index:idx,insert:false};
 if(!draft.creating)for(let i=0;i<pts.length;i++){
  const a=pts[i],b=pts[(i+1)%pts.length];
  if(dist(a,b)>(mobile.matches?38:27)&&dist(mid(a,b),point)<near)return {index:i+1,insert:true}
 }
 return null
}
function nearby(p){
 const raw=earth(p);let min=mobile.matches?9:6,pt=raw;
 for(let z of zones)if(z.id!==draft.id)for(let v of z.p){let d=dist(screen(v),p);if(d<min){min=d;pt=v.slice()}}
 return pt
}
canvas.onwheel=wheel;canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(e.button!==0&&e.button!==2)return;
 if($('panel').classList.contains('expanded')){toggleList(false);return}
 const p=pointOf(e);canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,p);
 if(touches.size>1){
  const [a,b]=[...touches.values()];
  action={pinch:true,len:Math.max(dist(a,b),6),angle:Math.atan2(b[1]-a[1],b[0]-a[0]),anchor:earth(mid(a,b)),turn,q};return
 }
 const spin=!road&&(e.button===2||e.shiftKey);
 action={start:p,view:view.slice(),turn,q,spin,pitch,moved:false,handle:spin?null:vertex(p)};
 if(!draft)canvas.classList.add('dragging')
};
canvas.onpointermove=e=>{
 const p=pointOf(e);
 if(!action){
  if(e.pointerType==='mouse'){
   const id=draft?null:hit(p)?.id;
   if(id!==activeHover){activeHover=id;queue()}
   canvas.style.cursor=draft?(vertex(p)?'pointer':'crosshair'):id?'pointer':'grab'
  }
  return
 }
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,p);
 if(action.pinch){
  if(touches.size!==2)return;
  const [a,b]=[...touches.values()];
  q=clamp(action.q*dist(a,b)/action.len,.28,22);
  if(!road)turn=action.turn+Math.atan2(b[1]-a[1],b[0]-a[0])-action.angle;
  const diff=earth(mid(a,b));view=[view[0]+action.anchor[0]-diff[0],view[1]+action.anchor[1]-diff[1]];isFresh=false;setCamera();queue();return
 }
 if(!action.moved&&dist(p,action.start)<(e.pointerType==='touch'?7:3))return;
 const {handle,start}=action;
 if(handle&&draft){
  if(!action.moved){remember();if(handle.insert)draft.p.splice(handle.index,0,earth(p))}
  draft.p[handle.index]=nearby(p);queue()
 }else if(action.spin&&!road){turn=action.turn+(p[0]-start[0])*.007;isFresh=false;setTilt(Math.round(action.pitch+(start[1]-p[1])*.18))}
 else{
  const a=offset(start),b=offset(p);view=[action.view[0]+a[0]-b[0],action.view[1]+a[1]-b[1]];isFresh=false;setCamera();queue()
 }
 action.moved=true
};
function release(e){
 touches.delete(e.pointerId);const old=action;
 if(!touches.size){action=null;canvas.classList.remove('dragging');canvas.style.cursor=''}
 if(!old||old.pinch||old.spin||e.type==='pointercancel')return;
 if(old.moved){if(draft)drawHelp();return}
 const pt=pointOf(e);
 if(draft){
  const h=old.handle;
  if(h){
   if(draft.creating&&h.index===0&&draft.p.length>=3){
    let issue=invalid(draft.p);
    if(issue){toast(issue);return}
    remember();draft.creating=false;drawHelp();return
   }
   if(!h.insert&&!draft.creating&&draft.p.length<=3){toast('El contorno necesita al menos tres puntos.');return}
   remember();
   if(h.insert)draft.p.splice(h.index,0,mid(draft.p[h.index-1],draft.p[h.index%draft.p.length]));else draft.p.splice(h.index,1)
  }else if(draft.creating){
   if(draft.p.length>=240){toast('Máximo de 240 puntos por sector.');return}
   remember();draft.p.push(nearby(pt))
  }else{toast('Mueve un punto blanco o toca un signo + del borde.');return}
  drawHelp()
 }else{locatePoint(earth(pt))}
}
canvas.onpointerup=canvas.onpointercancel=release;
canvas.onpointerleave=()=>{activeHover=null;queue()};
window.addEventListener('keydown',e=>{
 if($('dialog').open)return;
 if(e.key==='Escape'){e.preventDefault();if(!$('filemenu').hidden)files(false);else if(draft)leave();else if(pin)hidePin();else if($('panel').classList.contains('expanded'))toggleList(false);else panel.cerrar();return}
 if(e.target.tagName==='INPUT')return;
 if(e.key==='+'||e.key==='=')zoomAt(1.25);else if(e.key==='-')zoomAt(.8);
 else if(e.key==='Home')fit();else if(!road&&['q','e'].includes(e.key.toLowerCase()))rotateBy(e.key.toLowerCase()==='q'?-.2:.2);
 else if(e.key.includes('Arrow')&&e.target===canvas){
  e.preventDefault();const [x,y]=rotatePoint([({ArrowRight:30,ArrowLeft:-30}[e.key]||0)/q,({ArrowDown:30,ArrowUp:-30}[e.key]||0)/(q*sy)],-turn);
  view=[view[0]+x,view[1]+y];isFresh=false;setCamera();queue()
 }
});
new ResizeObserver(size).observe($('map'));
mobile.addEventListener('change',()=>{toggleList(false);fit()});
document.fonts.ready.then(()=>{lastCam='';queue()});
size();updateList();mapState();panel.listo(canClose);
if(!panel.conectado)toast('No se pudo leer el mapa guardado. Mostramos los sectores iniciales.',6000);

})();
