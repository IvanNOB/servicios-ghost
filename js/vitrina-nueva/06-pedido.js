// Carrito, entrega y resumen: el código del HTML de Ivan tal cual.

function help(){
 return [['¿Cómo hago un pedido?','Abre una carta, agrega productos y revisa el carrito. Al confirmar, guardamos tu pedido y se abre WhatsApp con el mensaje listo para enviarlo al local.'],['¿Puedo combinar locales?','Sí. El carrito separa los productos por local. El domicilio se confirma al coordinar la entrega.'],['¿Cuánto cuesta el domicilio?',tariffText()],['¿Cómo hablo con un local?','En Chat eliges el local y escribes. Si el local aún no tiene Ghost Chat, tu mensaje se abre en WhatsApp.'],['¿Cómo veo un estado?','Toca un círculo en Inicio. Puedes pausar, cambiar de estado, reaccionar o ir a la carta.'],['¿Dónde veo mis pedidos?','En Pedidos ves los pedidos que hiciste desde este teléfono y su estado.']].map(([t,d])=>'<details class=box><summary>'+t+'</summary><p>'+d+'</p></details>').join('')+cta('home','Volver al inicio')
}
function viewSwitch(){
 return '<div class=switcher>'+btn('list',icon('list'),rows?'selected':'','Vista de lista')+btn('grid',icon('grid'),!rows?'selected':'','Vista de cuadrícula')+'</div>'
}
function step(n,key){
 return '<div class=step>'+btn('minus:'+key,icon('minus'),'','Restar unidad')+'<b>'+n+'</b>'+btn('plus:'+key,icon('plus'),'','Sumar unidad')+'</div>'
}
let pickup=false,gps=false,message='',metaOrders=[],adult=false
const count=()=>cart.reduce((n,x)=>n+x.n,0),groups=(list=cart)=>[...new Set(list.map(x=>shop(x.i)))],orderName=(list=cart)=>groups(list).length===1?shops[shop(list[0].i)]:groups(list).length+' locales'
const fee=()=>pickup?0:groups().length>1?null:tariff??null
const opts=i=>items[i][8]
const choicesFor=i=>opts(i).map(g=>g.list.reduce((k,o,j)=>o[1]<g.list[k][1]?j:k,0))
const selected=x=>opts(x.i).map((g,j)=>g.list[x.variant?.[j]??0])
const packing=i=>0
const unit=x=>items[x.i][2]+selected(x).reduce((s,o)=>s+o[1],0)+packing(x.i)
const total=()=>cart.reduce((s,x)=>s+unit(x)*x.n,0),payable=()=>total()+(fee()??0)
const notes=x=>[...selected(x).map(o=>o[0]),x.note,x.message?'Dedicatoria · '+x.message:''].filter(Boolean).join(' · ')
function itemPrice(){return money(unit({i:id,variant:extras})*qty)}
function detail(){
 const [name,,price,,desc,a,key,sect,optsList,sold,ded,restricted]=items[id]
 const options=optsList.map((g,j)=>'<label>'+esc(g.name)+'<select data-choice="'+j+'">'+g.list.map(([name,extra],k)=>'<option value="'+k+'" '+(extras[j]===k?'selected':'')+'>'+esc(name)+(extra?' (+'+money(extra)+')':'')+'</option>').join('')+'</select></label>').join('')
 const add=storeNotes[a]?'<p>'+esc(storeNotes[a])+'</p>':''
 return '<div class=focus><div class="shot '+(items[id][1]?'':'noShot')+'">'+(items[id][1]?img(id):'')+'<div class=row>'+backButton()+badge+'</div></div><div class=source>'+logoPic(a)+shortNames[a]+'<small>'+icon('clock')+timeText(a)+'</small></div>'+(!items[id][1]?'<small>'+esc(sect)+'</small>':'')+'<h1>'+esc(name)+'</h1>'+(desc||items[id][1]?'<p>'+esc(desc||sect)+'</p>':'')+'<div class=base>'+money(price)+' <small>por unidad</small></div>'+add+askItem(id)+(restricted?'<p>Producto para mayores de 18 años.</p>':'')+(sold?'<p>Agotado</p>'+cta('back','Volver a la carta','sub'):options+
 (ded?'<label>Mensaje para vaso o tarjeta<textarea id=ded rows=2 maxlength=60>'+esc(message)+'</textarea></label>':'')+
 '<label class=noteLabel>Indicaciones <small>Opcional</small><textarea rows=2 id=note maxlength=120 placeholder="¿Cómo lo quieres?">'+esc(draft)+'</textarea></label><div class=buy>'+step(qty,'new')+cta('add','<span>'+(editIndex>=0?'Guardar':'Agregar')+'</span><b id=price>'+itemPrice()+'</b>')+'</div>')+'</div>'
}
function bill(){
 return '<div class=bill>'+line('Productos',money(total()))+line(pickup?'Recogida en el local':'Domicilio',fee()===null?'Por confirmar':money(fee()))+line('<b>'+(fee()===null?'Subtotal':'Total')+'</b>','<em><b>'+money(payable())+'</b></em>')+'</div>'+(fee()===null?'<p>'+(groups().length>1?'Te confirmamos por WhatsApp cuánto cuesta el envío.':'El servicio de domicilios empieza a las 8 a. m.')+'</p>':'')
}
function summary(){
 return '<div class=receipt>'+groups().map(a=>'<h3>'+shortNames[a]+'</h3>'+cart.filter(x=>shop(x.i)===a).map(x=>line(x.n+' × '+esc(items[x.i][0])+(notes(x)?'<br><small class=wrap>'+esc(notes(x))+'</small>':''),money(x.n*unit(x)))).join('')).join('')+bill()+'</div>'
}
function cartView(){
 if(!cart.length)return empty('bag','Tu carrito está vacío')
 return groups().map(a=>'<div class=shopLine>'+logoPic(a)+'<h2>'+shortNames[a]+'</h2><small>'+icon('clock')+timeText(a)+'</small></div>'+
 cart.map((x,j)=>shop(x.i)!==a?'':'<div class=entry>'+(items[x.i][1]?img(x.i):'')+'<div class=grow><div class=itemTop><b>'+esc(items[x.i][0])+'</b><strong>'+money(unit(x)*x.n)+'</strong></div>'+(notes(x)?'<small>'+esc(notes(x))+'</small>':'')+btn('edit:'+j,'Editar','editItem')+line(step(x.n,j),btn('remove:'+j,'Quitar','tiny'))+'</div></div>').join('')+btn('menu:'+a,icon('plus')+' Agregar algo más','more')).join('')+bill()+cta('checkout','Continuar '+icon('arrow'))+cta('all','Ver otros locales','sub')
}
function checkout(){
 const hasAlcohol=cart.some(x=>items[x.i][11])
 return '<div class=mode>'+cta('delivery','Domicilio',pickup?'sub':'')+cta('pickup','Recoger',pickup?'':'sub')+'</div>'+
 (pickup?'':'<div class=mode>'+cta('me','Para mí',gift?'sub':'')+cta('gift',icon('gift')+'Es un regalo',gift?'':'sub')+'</div>')+
 '<form novalidate autocomplete=on>'+field('me','Tu nombre')+(gift?field('to','Nombre de quien recibe')+'<label>Dedicatoria (opcional)<textarea name=msg maxlength=120>'+esc(data.msg)+'</textarea></label>':'')+
 (pickup?'':field('address','Dirección en Cartagena del Chairá')+btn('gps',icon('pin')+(gps?' Ubicación añadida · Quitar':' Añadir mi ubicación'),'change'))+field('phone',gift?'Celular de quien recibe':'Celular')+'<label>Pago<select name=pay>'+['Efectivo','Transferencia'].map(x=>'<option '+(x===data.pay?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+(hasAlcohol?'<p>El exceso de alcohol es perjudicial para la salud. Prohibida su venta a menores de edad.</p><label class=addon><input type=checkbox id=adult '+(adult?'checked':'')+'>Confirmo que soy mayor de 18 años</label>':'')+'<button class=cta>Revisar pedido · '+money(payable())+icon('arrow')+'</button></form>'
}
function details(){
 return '<div class="box wrap recipient"><b>'+icon(gift?'gift':'pin')+(gift?'Para '+esc(data.to):esc(data.me))+'</b><p>'+(pickup?'Recogida en el local':esc(data.address)+(gps?' · Con ubicación':''))+'<br>'+esc(data.phone)+'</p>'+(gift?'<p>De '+esc(data.me)+(data.msg.trim()?'<br>'+esc(data.msg):'')+'</p>':'')+icon('card')+esc(data.pay)+'</div>'
}
function info(title,body){
 $('#moreInfo div').innerHTML='<h2>'+esc(title)+'</h2>'+body
 $('#moreInfo').showModal()
}
function field(k,l){
 const phone=k==='phone'
 return '<label>'+l+'<input name="'+k+'" value="'+esc(data[k])+'" required '+(phone?'type=tel inputmode=numeric maxlength=18 placeholder="10 dígitos"':'maxlength=80')+' aria-describedby="error-'+k+'"><small id="error-'+k+'" class=error></small></label>'
}
function content(){
 switch(page){
 case 'home':return '<div class=search>'+icon('search')+'<input type=search enterkeyhint=search aria-label="Buscar platos o locales" placeholder="¿Qué se te antoja?" value="'+esc(q)+'">'+btn('filters',icon('filters'),(cap||sort)?'chosen':'','Filtrar y ordenar')+'</div><div id=results>'+results()+'</div>'
 case 'all':return localsView()
 case 'favorites':return fav.size?[...fav].map(localCard).join(''):empty('fav','Guarda tus locales favoritos')
 case 'menu':return menuView()
 case 'item':return detail()
 case 'help':return help()
 case 'story':return story()
 case 'bulletins':return allStories()
 case 'promos':return promotions()
 case 'chats':return inbox()
 case 'thread':return conversation()
 case 'profile':return profile()
 case 'meals':return meals()
 case 'cart':return cartView()
 case 'checkout':return checkout()
 case 'review':return '<h2>'+(pickup?'Recogida':'Entrega')+'</h2>'+details()+btn('change',icon('edit')+' Editar entrega','change')+summary()+cta('confirm',sending?'Guardando pedido…':'Enviar pedido por WhatsApp')+cta('editCart','Editar carrito','sub')
 case 'done':return tracking(orderIndex)
 case 'orders':return past()
 }
}
