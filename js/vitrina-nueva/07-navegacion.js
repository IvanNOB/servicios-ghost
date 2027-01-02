// Navegación, historial y clics: el código del HTML de Ivan tal cual.
const scrollers=['.rail','.menuTabs','.pills','.statusRail','.dealRail','.storiesGrid','.chatShortcuts']
let current=0,seq=0,frames=new Map(),canPush=true,revision=0
const session=Math.random().toString(36).slice(2)
function capture(){
 return {page,cat,q,sort,cap,showAll,slide,localQ,localMode,menuCat,storeId,id,qty,draft,extras,editIndex,storyIndex,limit,message,adicSel,packSel,threadId,inboxQ,unreadOnly,mealType,offerFilter,number:records.length-orderIndex,revision,y:scrollY,left:scrollers.map(k=>$(k)?.scrollLeft||0)}
}
function stamp(push){
 if(!canPush)return
 try{history[push?'pushState':'replaceState']({session,current},'')}catch(e){canPush=false}
}
function remember(){frames.set(current,capture())}
function openPage(to,init=()=>{},replace=false){
 remember()
 if(!replace){current=++seq;stamp(true)}
 init()
 page=to
 draw()
 remember()
}
function restore(f){
 if(f?.page==='done')checkOrders()
 if(f?.page==='review'&&!reviewValid&&f.revision===revision)f={...f,page:'checkout'}
 if(!f)return openPage('home',clearFilters,true)
 if((['checkout','review'].includes(f.page)&&(!cart.length||f.revision!==revision))||(f.page==='item'&&f.editIndex>=0&&f.revision!==revision)){
  page=cart.length?'cart':records.length?'orders':'home'
  draw();remember();return
 }
 ;({page,cat,q,sort,cap,showAll,slide,localQ,localMode,menuCat,storeId,id,qty,draft,extras,editIndex,storyIndex,limit,message,adicSel,packSel,threadId,inboxQ,unreadOnly,mealType,offerFilter}=f)
 orderIndex=Math.max(0,records.length-f.number)
 draw(true,f.left)
 scrollTo(0,f.y)
}
try{history.scrollRestoration='manual'}catch{}
stamp(false)
addEventListener('popstate',event=>{
 const key=event.state
 document.querySelectorAll('dialog[open]').forEach(d=>d.close())
 remember()
 if(key?.session===session){current=key.current;restore(frames.get(current))}
 else{current=++seq;stamp(false);openPage('home',clearFilters,true)}
})
function back(){
 if(page==='done')return openPage('orders',()=>{},true)
 if(current&&canPush&&history.state?.session===session){history.back();return}
 const target={thread:'chats',promos:'home',story:'home',review:'checkout',checkout:'cart',menu:'all',item:editIndex>=0?'cart':'home'}[page]||'home'
 openPage(target,()=>{},true)
}
function dismiss(){
 clearTimeout(toastTimer)
 $('#toast').hidden=true
 pending=null
}
function toast(message,undo=null){
 dismiss()
 $('#live').textContent=message
 pending=undo
 $('#toast').innerHTML=icon('check')+'<span>'+esc(message)+'</span>'+(undo?btn('undo','Deshacer'):'')
 $('#toast').hidden=false
 toastTimer=setTimeout(dismiss,undo?6000:1650)
}
function indicate(){
 for(const b of document.querySelectorAll('.cats button,.menuTabs button,.switcher button,.pills button,.dots button,.mode button,.heart')){
  b.setAttribute('aria-pressed',String(b.matches('.active,.selected,.chosen,.mode button:not(.sub)')))
 }
 const currentTab=$('nav .active')
 if(currentTab)currentTab.setAttribute('aria-current','page')
 document.querySelectorAll('.step').forEach(el=>el.querySelector('button').disabled=+el.querySelector('b').textContent<=1)
}
function draw(top=true,offsets){
 stopStory()
 ;[clock,weekday]=localTime();tariff=tarifaAhora()
 dismiss()
 const y=scrollY
 const left=offsets||scrollers.map(k=>top?0:$(k)?.scrollLeft||0)
 const n=count(),bag=icon('bag')+(n?'<sup>'+n+'</sup>':''),title={bulletins:'Estados',promos:'Promociones',chats:'Ghost Chat',profile:'Mi cuenta',meals:mealType?'Almuerzos':'Desayunos',help:'Ayuda',favorites:'Favoritos',cart:'Tu pedido',checkout:'Entrega',review:'Revisa tu pedido',orders:'Mis pedidos',done:'Seguimiento'}[page]
 document.body.dataset.page=page
 $('main').className=page==='home'?'landing':''
 $('header').innerHTML=!['home','all'].includes(page)?'':topline()
 $('main').innerHTML=(title?'<div class="row title">'+backButton()+'<h1>'+title+'</h1>'+badge+'</div>':'')+content()
 const phase=['cart','checkout','review'].indexOf(page)
 if(phase>=0&&cart.length) $('.title').insertAdjacentHTML('afterend','<div class=progress>'+['Carrito','Entrega','Resumen'].map((t,i)=>'<span class="'+(i<=phase?'on':'')+'" '+(i===phase?'aria-current="step"':'')+'><b>'+(i<phase?'✓':i+1)+'</b> '+t+'</span>').join('')+'</div>')
 const active=phase>=0?'cart':page==='done'?'orders':page==='menu'?'all':page==='favorites'||page==='profile'?'':['promos','meals','bulletins','help'].includes(page)?'home':page
 $('nav').innerHTML=['item','story','thread'].includes(page)?'':['home','all','chats','orders','cart'].map((a,j)=>btn(a,(j===4?bag:j===2?chatBadge():icon(['home','grid','chat','receipt'][j]))+'<span>'+['Inicio','Locales','Chat','Pedidos','Carrito'][j]+'</span>',active===a?'active':'')).join('')
 if(n&&['home','all','menu','favorites','promos','meals'].includes(page))$('main').insertAdjacentHTML('beforeend',cta('cart','<span>'+icon('bag')+' Ver carrito · '+n+'</span><b>'+money(payable())+'<small>'+(pickup?'Recoger':fee()===null?'Sin domicilio':'Con domicilio')+'</small>'+icon('arrow')+'</b>','basket'))
 indicate()
 scrollers.forEach((k,j)=>{if($(k))$(k).scrollLeft=left[j]})
 if(top)$('main').focus({preventScroll:true})
 scrollTo(0,top?0:y)
 if(page==='story') playStory()
 if(page==='thread')setupThread()
}
function clearFilters(){q='';cap=cat=sort=0;showAll=false}
function updateFilters(){
 const n=findItems(+$('#cap').value,$('#sort').selectedIndex).length
 $('[data-a=apply]').textContent=n?'Ver '+n+' producto'+(n===1?'':'s'):'Ver resultados (0)'
}
function itemPage(i,j=-1){
 openPage('item',()=>{
  const x=cart[j]
  id=i;editIndex=j;extras=x?.variant?.slice()||choicesFor(i);message=Array.isArray(x?.message)?x.message.slice():x?.message?[x.message]:[];adicSel=x?.adic?.slice()||[];packSel=x?.pack||'';qty=x?.n||1;draft=x?.note||''
 })
}
function put(){
 const note=draft.trim(),variant=extras.slice(),adic=(items[id][12]||[]).map(a=>a[0]).filter(n=>adicSel.includes(n)),pack=packSel
 message=message.slice(0,qty).map(m=>String(m||'').trim());if(!message.some(Boolean))message=[]
 const same=x=>x.note===note&&JSON.stringify(x.variant||[])===JSON.stringify(variant)&&JSON.stringify(x.adic||[])===JSON.stringify(adic)&&(x.pack||'')===pack
 const x=message.length?null:cart.find((x,j)=>j!==editIndex&&x.i===id&&!msgs(x).length&&same(x))
 if(x){x.n+=qty;if(editIndex>=0)cart.splice(editIndex,1)}
 else if(editIndex>=0)cart[editIndex]={i:id,n:qty,note,variant,message,adic,pack}
 else cart.push({i:id,n:qty,note,variant,message,adic,pack})
 revision++
 if(editIndex>=0&&canPush&&history.state?.session===session){history.back();return}
 openPage('cart',()=>{},true)
}
function repeatCart(){
 const copy=records[orderIndex].map(x=>({...x}))
 openPage('cart',()=>{cart=copy;revision++})
}
function setFilterResults(){limit=20;
 $('#results').innerHTML=results()
 indicate()
 scrollTo(0,0)
}
document.oninput=e=>{
 const t=e.target
 if(extraInput(t))return
 if(t.matches('[data-choice]')){extras=extras.slice();extras[+t.dataset.choice]=+t.value;$('#price').textContent=itemPrice()}
 else if(t.matches('[data-ded]')){message=message.slice();message[+t.dataset.ded]=t.value}
 else if(t.matches('[data-adic]')){const n=items[id][12][+t.dataset.adic][0];adicSel=t.checked?[...adicSel,n]:adicSel.filter(x=>x!==n);$('#price').textContent=itemPrice()}
 else if(t.matches('[data-pack]')){packSel=t.value;$('#price').textContent=itemPrice()}
 else if(t.id==='adult'){adult=t.checked;reviewValid=false}
 else if(t.id==='note')draft=t.value
 else if(t.id==='localQ'){localQ=t.value;$('#directory').innerHTML=directory();indicate()}
 else if(t.type==='search'){q=t.value;setFilterResults()}
 else if(t.name){reviewValid=false;data[t.name]=t.value;t.removeAttribute('aria-invalid');const er=$('#error-'+t.name);if(er)er.textContent=''}
}
document.onchange=e=>{if(e.target.closest('#filters'))updateFilters()}
document.onkeydown=e=>{if(extraKeys(e))return;if(e.key==='Enter'&&e.target.type==='search'){e.preventDefault();e.target.blur()}}
document.onsubmit=e=>{
 e.preventDefault()
 if(e.target.id==='messageForm')return sendChat()
 if(page!=='checkout'||!cart.length)return
 if($('#adult')&&!adult){toast('Confirma tu mayoría de edad');$('#adult').focus();return}
 let first=null
 for(const input of e.target.querySelectorAll('input,select,textarea')){
  const k=input.name;if(!k)continue
  let val=input.value.trim()
  if(k==='phone')val=val.replace(/[\s()-]/g,'').replace(/^\+57/,'')
  const reason=input.required&&!val?'Completa este campo.':k==='phone'&&!/^3\d{9}$/.test(val)?'Escribe 10 dígitos que empiecen por 3.':''
  if(reason){
   first=first||input
   input.setAttribute('aria-invalid','true')
   $('#error-'+k).textContent=reason
  }else data[k]=val
 }
 if(first){first.focus();first.scrollIntoView({block:'center'});return}
 reviewValid=true;openPage('review')
}
document.onclick=e=>{
 const b=e.target.closest('[data-a]')
 if(!b||b.disabled)return
 const [a,v]=b.dataset.a.split(':'),i=+v
 if(extraActions(a,i,b))return
 switch(a){
 case 'moreResults':limit+=20;draw(false);return
 case 'pickup':case 'delivery':pickup=a==='pickup';if(pickup)gift=false;reviewValid=false;draw(false);return
 case 'gps':return toggleLocation()
 case 'breakfast':case 'lunch':return openPage('meals',()=>{mealType=+(a==='lunch');limit=20})
 case 'browse':$('#moreInfo').close();openPage('all');return
 case 'closeInfo':$('#moreInfo').close();return
 case 'contact':location.assign('https://wa.me/'+(page==='menu'?whatsapp[storeId]:D.whatsappGhost)+'?text='+encodeURIComponent('Hola, quisiera consultar la carta de '+(page==='menu'?shops[storeId]:'Servicios Ghost')+'.'));return
 case 'whatsapp':return sendWhatsapp(i)
 case 'filters':$('#cap').value=cap;$('#sort').selectedIndex=sort;updateFilters();$('#filters').showModal();return
 case 'cancel':$('#filters').close();return
 case 'resetFilters':$('#cap').value=0;$('#sort').selectedIndex=0;updateFilters();return
 case 'apply':cap=+$('#cap').value;sort=$('#sort').selectedIndex;$('#filters').close();draw();return
 case 'home':return openPage('home',()=>{clearFilters();limit=20},page==='home')
 case 'catalog':showAll=true;limit=20;draw();return
 case 'clear':clearFilters();draw();return
 case 'slide':slide=i;setFilterResults();return
 case 'cat':cat=i;setFilterResults();return
 case 'fav':{
  if(fav.has(i))fav.delete(i);else fav.add(i)
  guardarFavoritos()
  draw(false)
  toast(fav.has(i)?'Guardado en favoritos':'Eliminado de favoritos')
  return
 }
 case 'mode':localMode=i;draw(false);return
 case 'resetLocal':localMode=0;localQ='';draw();return
 case 'course':{limit=20;
  const y=$('.mast').getBoundingClientRect().bottom+scrollY
  menuCat=i;draw(false);if(scrollY>y)scrollTo(0,y);const tab=$('.menuTabs .selected');if(tab)tab.parentNode.scrollLeft=tab.offsetLeft-35
  return
 }
 case 'list':case 'grid':rows=a==='list';draw(false);return
 case 'menu':return openPage('menu',()=>{storeId=i;menuCat=0;limit=20})
 case 'item':return itemPage(i)
 case 'back':return back()
 case 'more':return openPage('menu',()=>{storeId=shop(cart[0].i);menuCat=0})
 case 'plus':case 'minus':{
  const d=a==='plus'?1:-1
  if(v==='new'){qty=Math.max(1,qty+d);if(items[id][10])return draw(false);$('.step b').textContent=qty;$('#price').textContent=itemPrice();indicate();return}
  cart[i].n=Math.max(1,cart[i].n+d);revision++;draw(false);$('#live').textContent='Total '+money(payable());return
 }
 case 'remove':{
  const removed=cart.splice(i,1)[0]
  revision++;draw(false);toast('Producto eliminado',{removed,i});return
 }
 case 'undo':if(pending){cart.splice(pending.i,0,pending.removed);revision++;draw(false);toast('Producto recuperado')}return
 case 'quick':{
  if(items[i][9]||opts(i).length||packing(i)||items[i][12]?.length||items[i][13]?.length)return itemPage(i)
  const x=cart.find(x=>x.i===i&&!x.note&&!msgs(x).length&&!(x.adic||[]).length&&!x.pack)
  if(x)x.n++;else cart.push({i,n:1,note:''})
  revision++;draw(false);$('#live').textContent=items[i][0]+' en el carrito. '+(fee()===null?'Subtotal ':pickup?'Total ':'Total con domicilio ')+money(payable())
  return
 }
 case 'add':if(!items[id][9])put();return
 case 'edit':return itemPage(cart[i].i,i)
 case 'story':return openPage('story',()=>{storyIndex=i})
 case 'repeat':if(cart.length){$('#overwrite').showModal();return}return repeatCart()
 case 'acceptRepeat':$('#overwrite').close();return repeatCart()
 case 'keep':$('#overwrite').close();return
 case 'gift':case 'me':reviewValid=false;gift=a==='gift';draw(false);return
 case 'change':return back()
 case 'editCart':if(canPush&&current>1&&history.state?.session===session){history.go(-2);return}return openPage('cart',()=>{},true)
 case 'confirm':return sendOrder()
 case 'view':openPage('done',()=>{orderIndex=i});return checkOrders()
 case 'all':case 'favorites':case 'cart':case 'orders':case 'help':case 'checkout':
  if(a===page){scrollTo(0,0);return}
  return openPage(a)
 }
}
let start=null
document.addEventListener('touchstart',e=>{
 start=e.touches.length===1&&e.target.closest('.night')?e.touches[0]:null
},{passive:true})
document.addEventListener('touchend',e=>{
 if(!start||!e.target.closest('.night'))return
 const t=e.changedTouches[0],dx=t.clientX-start.clientX,dy=t.clientY-start.clientY
 start=null
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.35){
  if(e.cancelable)e.preventDefault()
  slide=(slide+(dx<0?1:featured.length-1))%featured.length;setFilterResults()
 }
},{passive:false})
