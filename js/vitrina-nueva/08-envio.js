// Lo que en el HTML de Ivan era simulado y aquí es real: guardar el pedido en
// la nube (la base revisa precios y opciones), abrir WhatsApp con el mensaje
// para cada local, seguir el estado con el código y recordar los datos.
function leer(k,def){try{const v=JSON.parse(localStorage.getItem(k));return v??def}catch{return def}}
function escribir(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
function datosGuardados(){
 const c=leer('ghost_cliente_v1',{})||{}
 return {me:c.nombre||'',to:'',address:c.direccion||'',phone:c.telefono||'',msg:'',pay:c.pago==='Transferencia'?'Transferencia':'Efectivo'}
}
function favoritosGuardados(){
 const ids=leer('ghost_favoritos_v1',[])
 return new Set((Array.isArray(ids)?ids:[]).map(x=>storeIds.indexOf(x)).filter(a=>a>=0))
}
function guardarFavoritos(){
 const antes=(leer('ghost_favoritos_v1',[])||[]).filter(x=>storeIds.indexOf(x)<0)
 escribir('ghost_favoritos_v1',antes.concat([...fav].map(a=>storeIds[a])))
}
let ubicacion=null,sending=false
function toggleLocation(){
 if(gps){gps=false;ubicacion=null;reviewValid=false;return draw(false)}
 if(!navigator.geolocation)return toast('Tu teléfono no comparte la ubicación')
 toast('Buscando tu ubicación…')
 navigator.geolocation.getCurrentPosition(p=>{ubicacion={lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy||0)};gps=true;reviewValid=false;draw(false)},()=>toast('No pudimos leer tu ubicación'),{enableHighAccuracy:true,timeout:15000})
}
const hora12=h=>{const [a,b]=h.split(':').map(Number),p=a<12?'a. m.':'p. m.',x=a%12||12;return x+(b?':'+String(b).padStart(2,'0'):'')+' '+p}
function tariffText(){
 if(!tariffs.length)return 'Se confirma por WhatsApp al coordinar la entrega.'
 return tariffs.map((t,k)=>(k?'y de ':'De ')+hora12(t.desde)+' a '+(t.hasta==='00:00'?'medianoche':hora12(t.hasta))+' son '+money(t.p)).join(' ')+'. Fuera de horario queda por confirmar.'
}
// Cada línea como la guarda la página actual: el id y el nombre llevan las
// opciones y adiciones, y el empaque va aparte (la base revisa todo).
const esAtemporal=a=>storeIds[a]==='atemporal'
const barrioTxt=()=>data.barrio&&data.barrio!=='__otro__'?data.barrio:''
const nameOf=x=>{const it=items[x.i],v=selected(x).map(o=>o[0]),ad=adicOf(x).map(a=>a[0]);return it[0]+(v.length?' ('+v.join(', ')+')':'')+(ad.length?' + '+ad.join(' + '):'')}
function lineOf(x){
 const it=items[x.i],a=it[5],pack=packOf(x),base=unit(x)-(pack?.p||0)
 const v=selected(x).map(o=>o[0]),ad=adicOf(x).map(o=>o[0]),m=msgs(x)
 const l={restaurante_id:storeIds[a],restaurante:shops[a],plato_id:it[6],plato:nameOf(x)+(pack?' + Empaque: '+pack.n:''),precio_unit:unit(x),precio_por_confirmar:!(base>0),cantidad:x.n,subtotal:unit(x)*x.n}
 if(it[15])return Object.assign(l,{menu_selecciones:it[15].selecciones,plato:it[0],nota:x.note||undefined})
 if(v.length||ad.length)l.plato_id+='--'+window.GhostComun.slug(v.join(', ')+(ad.length?' mas '+ad.join(' '):''))
 if(pack)l.empaque={id:pack.id,nombre:pack.n,precio_unit:pack.p,cantidad:x.n}
 const nota=[x.note,...(esAtemporal(a)?m.map(t=>'Mensaje para vaso o tarjeta: '+t):[])].filter(Boolean).join(' · ')
 if(nota)l.nota=nota
 if(m.length&&!esAtemporal(a))l.tarjeta=m.map(t=>({para:gift?data.to:'',de:gift?data.me:'',msg:t}))
 return l
}
function clientOf(){
 return {nombre:data.me,telefono:data.phone,direccion:pickup||gift?'':data.address,barrio:pickup||gift?undefined:barrioTxt()||undefined,pago:data.pay,
  notas:pickup?'Para recoger en el establecimiento':undefined,entrega:pickup?'recoger':undefined,domicilio:fee(),
  ubicacion:!pickup&&ubicacion?{lat:ubicacion.lat,lng:ubicacion.lng,precision:ubicacion.acc}:undefined,
  modo:gift?'regalo':'personal',destinatario:gift?{nombre:data.to,telefono:data.phone,referencia:data.address,mensaje:data.msg||undefined}:undefined}
}
const telCol=t=>{const d=String(t||'').replace(/\D/g,''),m=d.match(/(?:57)?(3\d{9})/);return m?m[1]:''}
function transferLines(locs,dom,porConfirmar){
 if(data.pay!=='Transferencia')return []
 if(porConfirmar)return ['No transferir hasta confirmar todos los precios.']
 if(dom==null&&!pickup)return ['Confirma el valor final con el local antes de transferir.']
 const d=locs.filter(a=>D.transfer[a])
 return d.length?['🏦 *DATOS PARA TRANSFERENCIA:*',...d.map(a=>shops[a]+': '+D.transfer[a]+(telCol(D.transfer[a])?'\n*Pagar con Nequi:* https://pay.nequi.com/co/pagar/'+telCol(D.transfer[a]):''))]:[]
}
const mapa=u=>'https://www.google.com/maps?q='+u.lat.toFixed(6)+','+u.lng.toFixed(6)
// Mismo formato de mensaje que la página actual (21-mensaje-whatsapp.js).
function orderMessage(code,list){
 const locs=[...new Set(list.map(x=>shop(x.i)))],atemporal=locs.length===1&&storeIds[locs[0]]==='atemporal'
 const porConfirmar=list.some(x=>!(unit(x)>0)),sub=list.reduce((s,x)=>s+unit(x)*x.n,0),dom=pickup||locs.length<groups().length?null:fee()
 const lugar=gift?data.address:[data.address,barrioTxt()].filter(Boolean).join(' · '),linea='━━━━━━━━━━━━━━━━━━━',out=[]
 const nombre=gift?data.to:data.me
 if(atemporal)out.push('☕ *'+shops[locs[0]]+'*','Código: '+code,'Tipo: '+(gift?'Regalo':'Consumo personal'),'','*Productos*')
 else out.push('👻 *'+locs.map(a=>shops[a]).join(' · ').toUpperCase()+'*',linea,'Código: '+code,'')
 locs.forEach(a=>{
  if(locs.length>1)out.push('*'+shops[a].toUpperCase()+'*')
  list.filter(x=>shop(x.i)===a).forEach(x=>{
   const l=lineOf(x),pack=packOf(x),nombre=items[x.i][15]?items[x.i][0]:nameOf(x)
   out.push(atemporal?'• '+x.n+' × '+nombre:'*'+nombre.toUpperCase()+'* ×'+x.n)
   if(pack)out.push('Empaque: '+pack.n+' ×'+x.n+' · '+money(pack.p*x.n))
   if(l.nota)out.push((atemporal?'_Indicación: ':'_Nota: ')+l.nota+'_')
   ;(l.tarjeta||[]).forEach(t=>{if(gift&&(t.para||t.de))out.push('_'+['Para: '+t.para,'De: '+t.de].join(' · ')+'_');out.push('“'+t.msg+'”')})
  })
  if(locs.length>1)out.push('*Subtotal '+shops[a]+': '+money(list.filter(x=>shop(x.i)===a).reduce((s,x)=>s+unit(x)*x.n,0))+'*')
 })
 const total=sub+(dom??0)
 if(atemporal){
  if(gift&&data.msg)out.push('','💌 *Mensaje en vaso o tarjeta*','“'+data.msg+'”')
  out.push('',pickup?'*Recogida en el local*':gift?'*Entrega del regalo*':'*Entrega*',(gift?'Quien recibe: ':'Nombre: ')+nombre,'Teléfono: '+data.phone)
  if(gift)out.push('Quien pide: '+data.me)
  if(!pickup)out.push('Dirección o referencia: '+(lugar||'Por confirmar'))
  if(!pickup&&ubicacion)out.push('Mapa: '+mapa(ubicacion))
  out.push('','*Pago*','Productos: '+money(sub))
  if(!pickup)out.push('Domicilio: '+(dom==null?'Por confirmar':money(dom)))
  out.push((dom==null&&!pickup?'*Subtotal conocido:* ':'*Total a pagar:* ')+money(total),'Método de pago: '+data.pay,...transferLines(locs,dom,porConfirmar))
  return out.join('\n')
 }
 out.push(linea,'💰 *RESUMEN DE PAGO:*')
 if(dom!=null)out.push('Total Productos: '+money(sub),'Domicilio: '+money(dom))
 out.push('TOTAL A PAGAR: '+money(total)+(pickup?'':dom==null?' (más domicilio)':''),'Método de Pago: '+data.pay,...transferLines(locs,dom,porConfirmar),'')
 out.push((gift?'🎁 ':'🙋 ')+'*TIPO DE PEDIDO:* '+(gift?'REGALO':'CONSUMO PERSONAL'),pickup?'📍 *PARA RECOGER EN EL ESTABLECIMIENTO*':'📍 *ENTREGAR A:*','Nombre: '+nombre,'Teléfono: '+data.phone)
 if(gift)out.push('🙋 *QUIEN PIDE:* '+data.me)
 if(gift&&data.msg)out.push('💌 *DEDICATORIA:* '+data.msg)
 if(!pickup)out.push('📌 *UBICACIÓN:* '+(lugar||(ubicacion?mapa(ubicacion):'Por confirmar')))
 if(!pickup&&lugar&&ubicacion)out.push('🗺️ '+mapa(ubicacion))
 return out.join('\n')
}
// Un mensaje por número: al del local si lo tiene; si no, al de Servicios Ghost.
function destinations(code,list){
 const by=new Map()
 groups(list).forEach(a=>{const n=whatsapp[a];if(!by.has(n))by.set(n,[]);by.get(n).push(a)})
 const order=[...by.keys()].sort((x,y)=>(y==='573232277727')-(x==='573232277727'))
 return order.map(n=>({nombre:n===D.whatsappGhost?'Servicios Ghost':by.get(n).map(a=>shortNames[a]).join(', '),url:'https://wa.me/'+n+'?text='+encodeURIComponent(orderMessage(code,list.filter(x=>by.get(n).includes(shop(x.i)))))}))
}
async function sendOrder(){
 if(!cart.length||page!=='review'||sending)return
 if(window.GhostMaintenance?.canOrder?.()===false)return toast('La tienda no recibe pedidos en este momento')
 if(cart.some(x=>items[x.i][9])||groups().some(a=>statusAt(a)==='Cerrado'))return toast('Revisa: hay un local cerrado o un producto agotado')
 const payload={cliente:clientOf(),items:cart.map(lineOf),total:total()}
 let code
 sending=true;draw(false)
 try{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))
  const huella=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
  const intento=leer('ghost_intento_pedido_v1',null)
  if(intento&&intento.huella!==huella)escribir('ghost_intento_pedido_v1',null)
  code=intento&&intento.huella===huella?intento.codigo:Store.nuevoCodigo()
  escribir('ghost_intento_pedido_v1',{huella,codigo:code})
  await Store.crearPedido(Object.assign({},payload,{codigo:code,huella,reintento:!!(intento&&intento.huella===huella)}))
 }catch(err){
  sending=false;draw(false)
  return info('No pudimos guardar el pedido',err?.rechazado?'<p>'+esc(err.message||'Revisa los datos del pedido.')+'</p>':'<p>Tu carrito sigue guardado. Toca Enviar otra vez sin cambiar nada: se usará el mismo código'+(code?' ('+esc(code)+')':'')+'.</p>')
 }
 escribir('ghost_intento_pedido_v1',null)
 const list=cart.map(x=>({...x})),dest=destinations(code,list)
 const receipt='<h2>'+(pickup?'Recogida':'Entrega')+'</h2>'+details()+summary()
 metaOrders.unshift({pickup,total:payable(),code,estado:'recibido',dest,fecha:new Date().toISOString()});records.unshift(list);trackStep.unshift(0);orders.unshift(receipt)
 escribir('ghost_cliente_v1',Object.assign(leer('ghost_cliente_v1',{})||{},{nombre:data.me,telefono:gift?(leer('ghost_cliente_v1',{})||{}).telefono||'':data.phone,direccion:pickup||gift?(leer('ghost_cliente_v1',{})||{}).direccion||'':data.address,pago:data.pay}))
 escribir('ghost_mis_pedidos_v1',[{codigo:code,fecha:new Date().toISOString(),total:total()}].concat((leer('ghost_mis_pedidos_v1',[])||[]).filter(x=>x.codigo!==code)).slice(0,5))
 cart=[];gift=false;pickup=false;adult=false;gps=false;ubicacion=null;orderIndex=0;revision++;sending=false
 saveOrders()
 openPage('done',()=>{},true)
 if(dest.length===1)location.assign(dest[0].url)
}
function sendWhatsapp(j){
 const d=metaOrders[orderIndex]?.dest||[]
 if(d.length===1)return location.assign(d[0].url)
 info('Enviar por WhatsApp','<p>Tu pedido va en '+d.length+' mensajes, uno por número.</p>'+d.map(x=>'<a class=cta href="'+esc(x.url)+'">'+esc(x.nombre)+'</a>').join(''))
}
// Pedidos de este teléfono: se guardan con el id de cada plato, no su posición.
function saveOrders(){
 escribir('ghost_vitrina_pedidos_v1',records.slice(0,10).map((r,j)=>({...metaOrders[j],receipt:orders[j],step:trackStep[j],lines:r.filter(x=>!items[x.i][15]).map(x=>({r:storeIds[shop(x.i)],k:items[x.i][6],n:x.n,note:x.note||'',variant:x.variant||[],message:x.message||'',adic:x.adic||[],pack:x.pack||''}))})))
}
function loadOrders(){
 (leer('ghost_vitrina_pedidos_v1',[])||[]).forEach(o=>{
  const lines=(o.lines||[]).map(l=>({i:items.findIndex(x=>x[6]===l.k&&storeIds[x[5]]===l.r),n:l.n,note:l.note,variant:l.variant,message:l.message,adic:l.adic||[],pack:l.pack||''})).filter(x=>x.i>=0)
  if(!o.code||!lines.length)return
  records.push(lines);metaOrders.push({pickup:!!o.pickup,total:o.total,code:o.code,estado:o.estado||'recibido',dest:o.dest||[],fecha:o.fecha});trackStep.push(o.step||0);orders.push(o.receipt||'')
 })
}
const stages=['Recibido','En preparación','En camino','Entregado']
const stepOf=e=>({recibido:0,preparando:1,listo:2,'en-camino':2,entregado:3})[e]??0
function tracking(j){
 const m=metaOrders[j];if(!m)return empty('receipt','Sin pedidos todavía')
 const n=trackStep[j],st=m.pickup?['Recibido','En preparación','Para recoger','Recogido']:stages,cancel=m.estado==='cancelado'
 return '<div class=track><span class=eyebrow>PEDIDO · '+esc(m.code)+'</span><h1>'+(cancel?'Cancelado':st[n])+'</h1><div class=journey>'+st.map((t,k)=>'<div class="'+(k<=n&&!cancel?'lit':'')+'"><b>'+(k<n?'✓':k+1)+'</b><small>'+t+'</small></div>').join('')+'</div>'+(m.estado==='entregado'?rateBox(m.code):'')+(n>=3||cancel?cta('repeat','Repetir pedido'):'')+'</div>'+groups(records[j]).map(a=>chatLink(a,true)).join('')+(m.dest.length?cta('whatsapp','Enviar por WhatsApp','sub'):'')+orders[j]+cta('home','Volver al inicio','sub')
}
function past(){
 return records.length?records.map((r,j)=>'<div class=ticket>'+line('<em>'+esc(metaOrders[j].code)+'</em>',metaOrders[j].estado==='cancelado'?'Cancelado':metaOrders[j].pickup?['Recibido','En preparación','Para recoger','Recogido'][trackStep[j]]:stages[trackStep[j]])+'<div class=row>'+img(r[0].i,'thumb')+'<div class=grow><h2>'+orderName(r)+'</h2><small>'+r.reduce((s,x)=>s+x.n,0)+' uds. · '+money(metaOrders[j].total)+'</small></div></div>'+cta('view:'+j,'Seguir mi pedido '+icon('next'),'sub')+'</div>').join(''):empty('receipt','Sin pedidos todavía')
}
// Estado real con el código (función pública de la base, sin datos personales).
let checking=false
async function checkOrders(){
 if(checking||!window.Store?.estadoPedido)return
 checking=true
 try{
  for(const [j,m] of metaOrders.entries()){
   if(j>4||['entregado','cancelado'].includes(m.estado))continue
   const p=await Store.estadoPedido(m.code).catch(()=>null)
   if(!p||p.estado===m.estado)continue
   m.estado=p.estado;trackStep[j]=stepOf(p.estado)
   if(page==='done'&&orderIndex===j||page==='orders')draw(false)
  }
  saveOrders()
 }finally{checking=false}
}
// Calificar el pedido entregado, como en la página actual (suma al promedio del local).
Object.assign(paths,{star:'M12 3l2.7 5.6 6.2.9-4.5 4.3 1 6.2L12 17l-5.5 3 1-6.2L3 9.5l6.2-.9Z'})
const rated=code=>(leer('ghost_calificados_v1',[])||[]).includes(code)
function rateBox(code){
 if(rated(code))return '<p>Gracias por calificar tu pedido.</p>'
 return '<div class=rateOrder><p>¿Cómo estuvo tu pedido?</p><div class=row>'+[1,2,3,4,5].map(n=>btn('rate:'+n,icon('star'),'round','Calificar con '+n+' de 5')).join('')+'</div></div>'
}
async function rateOrder(n){
 const m=metaOrders[orderIndex];if(!m||rated(m.code))return
 document.querySelectorAll('[data-a^="rate:"]').forEach((b,k)=>{b.disabled=true;b.classList.toggle('chosen',k<n)})
 const mark=()=>escribir('ghost_calificados_v1',[m.code].concat((leer('ghost_calificados_v1',[])||[]).filter(c=>c!==m.code)).slice(0,30))
 try{await Store.calificarPedido(m.code,n);mark();toast('Gracias, tu calificación quedó guardada')}
 catch(e){if(/ya fue calificado/i.test(e.message||'')){mark();toast('Este pedido ya estaba calificado')}else toast(e.message||'No se pudo guardar la calificación')}
 draw(false)
}
