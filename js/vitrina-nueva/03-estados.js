// Estados, promociones y cuenta: el código del HTML de Ivan con los estados reales.
Object.assign(paths,{
 bell:'M4 17h16c-2.5-3-2-5-2-7a6 6 0 1 0-12 0c0 2 .5 4-2 7ZM10 20a2.5 2.5 0 0 0 4 0M12 2v2',
 profile:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 18a7 7 0 0 1 12 0',
 pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8Z',
 send:'M21 3 2 10l8 3 3 8 8-18ZM10 13 21 3',
 seen:'m2 13 4 4 10-11M10 15l2 2L22 6',
 pic:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM3 16l5-5 3 3 4-5 6 7M10 7a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 menu:'M12 6c-3-2-6-2-10-1v14q6-2 10 0 4-2 10 0V5c-4-1-7-1-10 1Zm0 0v13',
 offer:'M3 3h9l9 9-9 9-9-9V3Zm6 5a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 more:'M5 12h.1m6.9 0h.1m6.9 0h.1', left:'M15 5l-7 7 7 7',smile:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0ZM9 9h.1M15 9h.1M8 14q4 5 8 0',
 compose:'M4 4h8M4 4v16h16v-8M9 15l1-4 9-9 3 3-9 9-4 1Z'
})
let mealType=0,offerFilter=-1,offersSeen=false
const seenStories=new Set(),reactions={}
// Estados: primero los que el local publica en el panel; después, platos de la carta.
const posts=D.stories,offers=[]
const agoText=t=>{const m=Math.max(1,Math.round((Date.now()-Date.parse(t))/60000));return !Number.isFinite(m)?'':m<60?m+' min':m<1440?Math.round(m/60)+' h':Math.round(m/1440)+' d'}
const esVideo=u=>/\.(mp4|webm)(\?|$)/i.test(u||'')
const postMedia=(p,c)=>p.dish?(items[p.i][1]?img(p.i,c):logoPic(p.a,'noScene')):esVideo(p.foto)?'<video class="'+c+'" src="'+esc(p.foto)+'" muted playsinline autoplay loop></video>':'<img class="'+c+'" src="'+esc(p.foto)+'" alt="Estado de '+esc(shortNames[p.a])+'">'
const postLoc=j=>posts[j].a,firstPosts=posts.map((_,j)=>j).filter((j,k)=>!posts.slice(0,k).some(p=>p.a===postLoc(j)))
function topline(){
 return btn('home','<img src="'+assets.ghost+'" alt="Inicio">','logo')+'<div class=wordmark><div class=brand>Servicios <em>Ghost</em></div><div class=city>'+icon('pin')+' Cartagena del Chairá</div></div>'+badge+(offers.length?btn('promos',icon('bell')+(offersSeen?'':'<i></i>'),'headKey','Promociones'):'')+btn('favorites',icon('fav'),'headKey','Ver favoritos')+btn('profile',icon('profile'),'headKey','Mi cuenta')
}
function profile(){
 return '<div class=profileCard><img src="'+assets.ghost+'" alt=""><div><h2>'+esc(data.me||'Mi cuenta')+'</h2><small>Cartagena del Chairá</small></div></div>'+[['orders','receipt','Mis pedidos'],['favorites','fav','Mis favoritos'],['chats','chat','Ghost Chat'],...(offers.length?[['promos','offer','Promociones']]:[]),...(posts.length?[['bulletins','play','Estados de los locales']]:[]),['help','menu','Cómo hacer un pedido'],['install','download','Instalar la app']].map(([k,ic,name])=>btn(k,icon(ic)+name+icon('next'),'accountRow')).join('')+'<a class=accountRow href="admin.html">'+icon('profile')+'Entrar a mi negocio'+icon('next')+'</a><a class=accountRow href="negocios/">'+icon('offer')+'Para negocios'+icon('next')+'</a><a class=accountRow href="restaurantes/">'+icon('grid')+'Todos los restaurantes'+icon('next')+'</a><p>Tus datos de entrega se guardan solo en este teléfono.</p>'
}
function meals(){
 const list=mealType?lunch:breakfast
 return menusHTML(mealType?'almuerzo':'desayuno')+'<p class=outlineNote>Una selección de la carta. El menú del día se confirma con cada local.</p>'+products(list,true)
}
const moreLink=(a,l)=>btn(a,l+' '+icon('next'))
function news(){return '<div class=footLinks>'+btn('help',icon('menu')+' Cómo hacer un pedido'+icon('next'),'accountRow')+btn('contact',icon('chat')+' WhatsApp de Servicios Ghost'+icon('next'),'accountRow')+btn('install',icon('download')+' Instalar la app'+icon('next'),'accountRow')+'</div>'}
function storyStrip(){
 return section('Estados',moreLink('bulletins','Ver todos'))+'<div class=statusRail>'+firstPosts.map(j=>{
 const a=postLoc(j),seen=posts.every((x,k)=>x.a!==a||seenStories.has(k)),unseen=posts.findIndex((x,k)=>x.a===a&&!seenStories.has(k))
 return btn('story:'+(unseen<0?j:unseen),'<span>'+logoPic(a)+'</span><small>'+shortLabels[a]+'</small>',seen?'readStory':'','Estados de '+shortNames[a])
 }).join('')+'</div>'
}
function allStories(){
 return '<div class=storiesGrid>'+posts.map((p,j)=>btn('story:'+j,postMedia(p,'')+'<div class=postBy>'+logoPic(p.a)+'<small>'+(p.dish?'De la carta':agoText(p.creado))+'</small></div><div class=postLabel><b>'+shortNames[p.a]+'</b><small>'+esc(p.texto)+'</small></div>',seenStories.has(j)?'readStory':'')).join('')+'</div>'
}
function offerCard(j,wide=false){
 const [i,t,d]=offers[j],a=shop(i)
 if(!wide)return btn('item:'+i,img(i)+'<span>'+logoPic(a)+shortNames[a]+'</span><b>'+t+'</b><strong>'+money(items[i][2])+' '+icon('arrow')+'</strong>','dealSmall deal'+j)
 return '<article class="dealFull deal'+j+'">'+btn('item:'+i,img(i)+'<span>'+logoPic(a)+shortNames[a]+'</span>','dealImage','Ver '+t)+'<div class=dealText><h2>'+t+'</h2><p>'+d+'</p><div class=row>'+btn('item:'+i,money(items[i][2])+' '+icon('arrow'),'dealBuy','Pedir '+t+' por '+money(items[i][2]))+btn('ask:'+i,icon('chat')+' Consultar','dealAsk','Preguntar por '+t)+'</div></div></article>'
}
function promoStrip(){
 return section('Promociones',moreLink('promos','Ver todas'))+'<div class=dealRail>'+offers.map((_,j)=>offerCard(j)).join('')+'</div>'
}
function promotions(){
 offersSeen=true
 return '<div class="pills offerTabs">'+[-1,0,6].map(a=>btn('offerFilter:'+(a+1),a<0?'Todas':shortNames[a],offerFilter===a?'chosen':'')).join('')+'</div><p class=outlineNote>Combos de ejemplo con precios de la carta.</p>'+offers.map(([i],j)=>offerFilter===-1||shop(i)===offerFilter?offerCard(j,true):'').join('')
}
const feeling=['❤️','👍','🔥','👏','😍'],feelingNames=['Me encanta','Me gusta','Genial','Bravo','Me fascina']
function story(){
 const p=posts[storyIndex],a=p.a
 seenStories.add(storyIndex)
 if(p.dish){
  const i=p.i,price=unit({i,variant:choicesFor(i)}),photo=items[i][1]
  return '<div class="storyFrame'+(photo?'':' branded')+'">'+(photo?img(i,'statusPhoto'):'<div class=wall>'+logoPic(a)+'</div>')+'<div class=storyTop><div class=segments>'+posts.map((x,k)=>'<span class="'+(k===storyIndex?'playing':k<storyIndex?'passed':'')+'"><i></i></span>').join('')+'</div><div class=storyHead>'+btn('menu:'+a,logoPic(a)+'<span><b>'+shortNames[a]+'</b><small>De la carta</small></span>','storyAuthor')+btn('pauseStory',icon('pause'),'storyKey','Pausar')+btn('back',icon('close'),'storyKey','Cerrar estado')+'</div></div>'+
  '<div class=storySides>'+btn('prevStory',icon('left'),'','Anterior')+btn('nextStory',icon('next'),'','Siguiente')+'</div><div class=storyFooter><h1>'+esc(p.texto)+'</h1><p>'+esc(p.caption)+'</p><div class=reactRow>'+feeling.map((r,k)=>btn('react:'+k,r,reactions[storyIndex]===k?'reacted':'',feelingNames[k])).join('')+btn('ask:'+i,icon('chat'),'respond','Responder al estado')+'</div><div class=storyActions>'+btn('menu:'+a,'Ver carta','seeMenu')+btn('item:'+i,'Pedir · '+money(price)+icon('arrow'),'orderNow')+'</div></div></div>'
 }
 return '<div class="storyFrame">'+postMedia(p,'statusPhoto')+'<div class=storyTop><div class=segments>'+posts.map((x,k)=>'<span class="'+(k===storyIndex?'playing':k<storyIndex?'passed':'')+'"><i></i></span>').join('')+'</div><div class=storyHead>'+btn('menu:'+a,logoPic(a)+'<span><b>'+shortNames[a]+'</b><small>Hace '+agoText(p.creado)+'</small></span>','storyAuthor')+btn('pauseStory',icon('pause'),'storyKey','Pausar')+btn('back',icon('close'),'storyKey','Cerrar estado')+'</div></div>'+
 '<div class=storySides>'+btn('prevStory',icon('left'),'','Anterior')+btn('nextStory',icon('next'),'','Siguiente')+'</div><div class=storyFooter>'+(p.texto?'<h1>'+esc(p.texto)+'</h1>':'')+'<div class=reactRow>'+feeling.map((r,k)=>btn('react:'+k,r,reactions[storyIndex]===k?'reacted':'',feelingNames[k])).join('')+btn('askStore:'+a,icon('chat'),'respond','Responder al estado')+'</div><div class=storyActions>'+btn('menu:'+a,'Ver carta','seeMenu')+btn('askStore:'+a,'Hablar con el local'+icon('arrow'),'orderNow')+'</div></div></div>'
}
// Reacción real, como en la página actual (un dispositivo = una reacción).
function sendReaction(j){
 const p=posts[j];if(!p||p.dish||!window.Store?.registrarReaccion||window.GhostMaintenance?.canOrder?.()===false)return
 let dev=null;try{dev=localStorage.getItem('ghost_story_device_v1');dev=dev&&JSON.parse(dev)}catch{}
 if(!dev){dev=crypto.randomUUID();try{localStorage.setItem('ghost_story_device_v1',JSON.stringify(dev))}catch{}}
 Store.registrarReaccion(storeIds[p.a],p.id,dev,reactions[j]==null?null:feeling[reactions[j]]).catch(()=>{})
}
let storyPaused=false,storyHandle=0,touchAnchor=null,storyElapsed=0,lastFrame=0,holdId=0,held=false
function stopStory(){cancelAnimationFrame(storyHandle);clearTimeout(holdId);touchAnchor=null}
function playStory(){
 storyPaused=false;storyElapsed=0;lastFrame=performance.now()
 const fill=$('.playing i')
 document.querySelectorAll('[data-a^="react:"]').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('reacted'))))
 const tick=now=>{
  if(page!=='story'||!fill?.isConnected)return
  if(!storyPaused&&!held&&!document.hidden)storyElapsed+=Math.min(150,now-lastFrame)
  lastFrame=now;fill.style.transform='scaleX('+Math.min(1,storyElapsed/(posts[storyIndex]?.duracion||10500))+')'
  if(storyElapsed>=(posts[storyIndex]?.duracion||10500))return storyMove(1)
  storyHandle=requestAnimationFrame(tick)
 }
 held=false;storyHandle=requestAnimationFrame(tick)
}
function storyMove(n){
 if(storyIndex+n>=posts.length)return back()
 storyIndex=Math.max(0,storyIndex+n);draw()
}
function pauseStatus(){
 storyPaused=!storyPaused
 const b=$('[data-a=pauseStory]');b.innerHTML=icon(storyPaused?'play':'pause');b.setAttribute('aria-label',storyPaused?'Reproducir':'Pausar')
}
document.addEventListener('touchstart',e=>{
 if(page!=='story'||e.touches.length!==1||e.target.closest('.storyFooter,.storyTop'))return
 touchAnchor=e.touches[0];holdId=setTimeout(()=>{held=true},230)
},{passive:true})
document.addEventListener('touchend',e=>{
 if(!touchAnchor)return
 clearTimeout(holdId)
 const dx=e.changedTouches[0].clientX-touchAnchor.clientX,dy=e.changedTouches[0].clientY-touchAnchor.clientY
 touchAnchor=null
 if((held||Math.abs(dx)>40||dy>80)&&e.cancelable)e.preventDefault()
 held=false
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))storyMove(dx<0?1:-1)
 else if(dy>80)back()
},{passive:false})
document.addEventListener('touchcancel',()=>{held=false;touchAnchor=null;clearTimeout(holdId)})
