// Inicio, locales y carta: el código del HTML de Ivan tal cual. Solo cambia de
// dónde salen las listas (D, armado con la nube en 01-datos.js).
function iniciar(D){
const {stores,items,assets,popular,tariffs,storeIds,shortNames,shortLabels,storeClass,covers,hero,breakfast,lunch,suggested,whatsapp}=D,storeNotes=D.notes
const paths={
 list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
 minus:'M5 12h14', close:'M6 6l12 12M18 6 6 18',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 card:'M2 5h20v14H2ZM2 10h20M6 15h4',
 edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
 
 filters:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 bag:'M4 7h16l1 14H3L4 7ZM9 10V5a3 3 0 0 1 6 0v5',
 fav:'M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z',
 pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 arrow:'M4 12h16m-6-6 6 6-6 6',next:'M9 6l6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',plus:'M5 12h14M12 5v14',
 grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
 burger:'M3 10a9 7 0 0 1 18 0ZM2 13l5 1 4-1 5 1 6-1M3 17h18q0 4-4 4H7q-4 0-4-4M9 7h.5M14 6h.5',
 pizza:'M3 6Q12 0 21 6l-9 16ZM5 9q7-4 14 0M10 11h.4M14 13h.4M11 16h.4',
 drink:'M5 7h14l-2 15H7ZM3 7h18M12 7l2-5h4M6 12q3-2 6 0t6 0',
 cake:'M3 12h18v8H3ZM3 12l11-7q6 1 7 7M3 16h18M13 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 receipt:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2ZM9 10h6M9 14h4',
 gift:'M3 8h18v5H3ZM5 13v8h14v-8M12 8v13M12 8C1 8 6-4 12 8c6-12 11 0 0 0',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7'}
const icon=k=>`<svg aria-hidden="true" class="ico-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`,
$=s=>document.querySelector(s),money=x=>'$'+x.toLocaleString('es-CO'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),
btn=(act,label,cls='',name='')=>`<button type=button class="${cls}" data-a="${act}" ${name?'aria-label="'+name+'"':''}>${label}</button>`;
const line=(a,b)=>`<div class=line><span>${a}</span><span>${b}</span></div>`,cta=(a,l,c='')=>btn(a,l,'cta '+c),
empty=(k,t)=>`<div class=empty>${icon(k)}<h2>${t}</h2>${cta('all','Explorar locales')}</div>`
let page='home',cat=0,q='',slide=0,storeId=0,id=0,qty=1,cart=[],fav=favoritosGuardados(),orders=[],gift=false,previous='home',origin='home',data=datosGuardados(),orderIndex=0
function heart(i){return btn('fav:'+i,icon('fav'),'heart '+(fav.has(i)?'active':''),(fav.has(i)?'Quitar de':'Añadir a')+' favoritos '+shops[i])}
const grid=(list,f)=>'<div class=grid>'+list.map(f).join('')+'</div>',section=(s,b='')=>'<div class=section><h2>'+s+'</h2>'+b+'</div>'
let localQ="", localMode=0,menuCat=0;
function localsView(){return '<div class=listing><div class=search>'+icon('search')+'<input type=search id=localQ placeholder="Busca un local o un plato" value="'+esc(localQ)+'" aria-label="Buscar locales"></div><div class=pills>'+['Todos','Más rápidos','Favoritos'].map((x,j)=>btn('mode:'+j,x,j===localMode?'chosen':'')).join('')+'</div><div id=directory>'+directory()+'</div></div>'}
let extras=[],editIndex=-1,storyIndex=0,records=[],trackStep=[],reviewValid=false
let cap=0,sort=0,showAll=false,rows=true,draft='',pending=null,toastTimer
const shops=stores.map(x=>x[0]),times=stores.map(x=>x[1]),tags=stores.map(x=>x[2]),locals=stores.map((_,j)=>j)
const ids=items.map((_,i)=>i),shop=i=>items[i][5],perShop=locals.map(a=>ids.filter(i=>shop(i)===a))
const lookup=key=>items.findIndex(x=>x[6]===key)
const featured=hero.map(h=>h.i)
const shopCover=a=>assets[covers[a]<0?stores[a][3]:items[covers[a]][1]]
const img=(i,c='')=>'<img class="'+c+(items[i][1]?'':' noPhoto')+'" src="'+assets[items[i][1]||stores[shop(i)][3]]+'" alt="'+esc(items[i][1]?items[i][0]:'Logo de '+shops[shop(i)])+'">'
const cats=['Todo','Rápida','Parrilla','Mexicana','Postres','Café'],fullCats=['Todo','Comida rápida','Parrilla','Mexicana','Helados y postres','Café']
const filters=[/.*/,/hamburgues|alitas|antoj|perros|arepas|doriloco|patacon|rapida|salchipapa|sushi|choripap|mazorcad|sandwich|tender/,/parrilla|asado|pechuga|carnes|picada|al barril/,/mexican|birria|taco|quesadilla|enchilad|burrito|chimis|totopo|chimichanga/,/postre|helado|oblea|dulce|merengon|paleta|mangonada|fresada|cuchareable|granizado|smoothie|frappe|frutas|gomitas/,/cafe|panader|panini|capuchin|capuccin|croasan/]
const textIndex=items.map((x,i)=>norm([x[0],shops[shop(i)],x[7],x[4],tags[shop(i)]].join(' ')))
const matchWords=(query,text)=>norm(query.trim()).split(/\s+/).every(w=>text.includes(w))
const backButton=()=>btn('back',icon('back'),'round','Volver'),badge=''
Object.assign(paths,{grill:'M3 10h18a9 8 0 0 1-18 0ZM9 18l-2 4M15 18l2 4M7 7Q4 5 7 2M12 7Q9 5 12 2M17 7Q14 5 17 2',taco:'M2 17Q2 6 12 6Q22 6 22 17ZM3 13Q1 11 4 9Q3 6 7 6Q10 2 13 5Q18 3 19 8M7 13h.3M12 10h.4M15 14h.4',coffee:'M3 8h14v5a7 6 0 0 1-14 0ZM17 9h2a3 3 0 0 1 0 6h-2M4 22h15M7 5V2M12 5V2',chat:'M21 11a9 9 0 0 1-13 8l-6 2 2-6A9 9 0 1 1 21 11ZM8 11h.1M12 11h.1M16 11h.1'})
const filterIcons=['grid','burger','grill','taco','cake','coffee']
function localTime(){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date())
 const val=k=>parts.find(x=>x.type===k).value
 return [val('hour')+':'+val('minute'),{Sun:'dom',Mon:'lun',Tue:'mar',Wed:'mie',Thu:'jue',Fri:'vie',Sat:'sab'}[val('weekday')]]
}
let [clock,weekday]=localTime()
const tarifaAhora=()=>tariffs.find(x=>x.desde<=x.hasta?clock>=x.desde&&clock<=x.hasta:clock>=x.desde||clock<=x.hasta)?.p
let tariff=tarifaAhora()
const statusAt=a=>{
 const h=stores[a][5]?.[weekday]
 if(!tariff||D.rests[a].abierto===false)return 'Cerrado'
 if(h?.abre&&h?.cierra&&(clock<h.abre||clock>=h.cierra))return 'Cerrado'
 return 'Ver carta'
}
const timeText=a=>/confirmar/i.test(times[a])?'Por confirmar':times[a]
function directory(){
 const list=locals.filter(a=>(localMode!==2||fav.has(a))&&perShop[a].some(i=>matchWords(localQ,textIndex[i])))
 if(localMode===1)list.sort((a,b)=>(parseInt(times[a])||999)-(parseInt(times[b])||999))
 return list.map(localCard).join('')||'<div class=empty><h2>'+(localMode===2?'Sin favoritos que coincidan':'Sin coincidencias')+'</h2>'+cta('resetLocal','Mostrar todos')+'</div>'
}
function logoPic(a,style=''){
 return '<img src="'+assets[stores[a][3]]+'" class="shopLogo '+style+'" alt="">'
}
function shopStatus(a){
 return '<div class=meta>'+icon('clock')+timeText(a)+(statusAt(a)==='Cerrado'?'<span class=closed>Cerrado</span>':'')+'</div>'
}
function restaurant(a){
 const picture='<img src="'+shopCover(a)+'" alt="">'
 return '<article class="card place '+storeClass[a]+'">'+btn('menu:'+a,'<div class=pic>'+picture+'</div><div class=info><b>'+shortNames[a]+'</b>'+shopStatus(a)+'</div>','','Ver carta de '+shops[a])+heart(a)+'</article>'
}
// Locales como en el video de Ivan: foto a la derecha, categoría, nombre con la
// última palabra en cursiva dorada, número de platos, tiempo y "Ver carta".
function nameHTML(a){
 const w=shortNames[a].split(' ');if(w.length<2)return esc(shortNames[a])
 const k=w.length>2&&/^(de|del|la|y)$/i.test(w[w.length-2])?w.length-2:w.length-1
 return esc(w.slice(0,k).join(' '))+' <em>'+esc(w.slice(k).join(' '))+'</em>'
}
function localCard(a){
 const foto=D.localPhotos[a]||shopCover(a),logo=!D.localPhotos[a]&&covers[a]<0
 return '<article class="localCard '+storeClass[a]+'">'+'<img class="localPhoto'+(logo?' isLogo':'')+'" src="'+foto+'" alt="" loading=lazy>'+
  '<div class=localInfo><small class=localTag>'+esc(tags[a])+'</small><h3>'+nameHTML(a)+'</h3><div class=meta>'+icon('receipt')+'<b>'+perShop[a].length+'</b>'+icon('clock')+timeText(a)+'</div>'+
  btn('menu:'+a,'Ver carta'+icon('arrow'),'seeCarta','Ver carta de '+shops[a])+'</div>'+heart(a)+'</article>'
}
function promo(){
 if(!featured.length)return ''
 const i=featured[slide],a=shop(i)
 const label=hero[slide].label,detail=hero[slide].detail
 return '<div class="night '+hero[slide].cls+'">'+img(i)+btn('item:'+i,'<span class=fromShop>'+logoPic(a)+shortNames[a]+'</span><span class=big>'+label+'</span><span class=tagline>'+detail+'</span><span class=cta>'+money(items[i][2])+icon('arrow')+'</span>','spot','Ver '+esc(items[i][0])+' por '+money(items[i][2]))+'<div class=dots>'+featured.map((_,j)=>btn('slide:'+j,'<i></i>',slide===j?'active':'','Promoción '+(j+1))).join('')+'</div></div>'
}
function menuView(){
 const a=storeId,available=perShop[a],sections=['Todo',...stores[a][4]]
 const hero='<div class="mast '+storeClass[a]+(covers[a]<0?' brandOnly':'')+'">'+(covers[a]<0?'':'<img src="'+shopCover(a)+'" alt="">')+'<div class=controls>'+backButton()+badge+heart(a)+'</div><div class=restaurantName>'+logoPic(a)+'<div><h1>'+shortNames[a]+'</h1><small>'+tags[a]+'</small></div></div><div class=timing>'+icon('clock')+timeText(a)+'<span></span>'+(tariff?'Domicilio '+money(tariff):'Domicilio por confirmar')+'</div></div>'
 const tabs=sections.map((t,j)=>btn('course:'+j,esc(t.split(' (')[0]),j===menuCat?'selected':'')).join('')
 const grouped=available.every(j=>!items[j][1])
 const choices=available.filter(j=>!menuCat||items[j][3]===menuCat)
 return '<div class=themenu>'+hero+chatLink(a)+'<div class=menuTabs>'+tabs+'</div>'+section(menuCat?esc(sections[menuCat].split(' (')[0]):grouped?esc(sections[1]):'La carta',viewSwitch())+(storeNotes[a]?'<p>'+esc(storeNotes[a])+'</p>':'')+products(choices,rows,grouped)+chatLink(a)+'</div>'
}
let limit=20
function pick(i,grouped=false){
 const [name,src,price,,desc,a,key,sect,opts,sold]=items[i],n=cart.reduce((s,x)=>s+(x.i===i?x.n:0),0)
 const displayName=grouped&&name.startsWith(sect.split(' (')[0]+' · ')?name.split(' · ')[1]:grouped&&sect.startsWith('Hamburguesas')&&name.startsWith('Hamburguesa ')?name[12].toUpperCase()+name.slice(13):name
 const category=grouped?'':page!=='menu'?'<small>'+shortNames[a]+'</small>':(!menuCat&&!name.toLowerCase().includes(sect.toLowerCase())&&(!src||name.length<10)?'<small>'+esc(sect.split(' (')[0])+'</small>':'')
 const caption='<span class=caption>'+category+'<b>'+esc(displayName)+'</b>'+(desc?'<span class=desc>'+esc(desc)+'</span>':'')+'<em>'+money(price)+'</em></span>'
 return '<article class="pick '+(storeIds[a]==='atemporal'?'shop0':'')+(sold?' sold':'')+(!src?' textOnly':'')+'">'+btn('item:'+i,(src?img(i):'')+caption,'look','Ver '+esc(name)+' por '+money(price))+(n?btn('cart',n+' en carrito','inBag','Ver carrito'):'')+(sold?'<span class=stock>Agotado</span>':btn('quick:'+i,icon('plus'),'fast','Agregar '+esc(name)))+'</article>'
}
function products(list,mode=rows,grouped=false){
 const heading=(i,pos)=>grouped&&pos&&items[i][3]!==items[list[pos-1]][3]?'<h2 class=nextCourse>'+esc(items[i][7])+'</h2>':''
 return '<div class="picks '+(mode?'rows':'grid')+'">'+list.slice(0,limit).map((i,pos)=>heading(i,pos)+pick(i,grouped)).join('')+'</div>'+(list.length>limit?cta('moreResults','Ver más productos · '+(list.length-limit)+' restantes','sub'):'')
}
function findItems(max=cap,order=sort){
 const list=ids.filter(i=>(!max||items[i][2]<=max)&&(!cat||filters[cat].test(norm(items[i][0]+' '+items[i][7]+' '+(storeIds[shop(i)]==='que-chingon'?'mexicana':''))))&&matchWords(q,textIndex[i]))
 if(order)list.sort((a,b)=>(order===1?1:-1)*(items[a][2]-items[b][2]))
 return list
}
function rail(list){return '<div class=rail>'+list.map(restaurant).join('')+'</div>'}
function results(){
 const filtered=!!(cap||sort||cat||q.trim()||showAll),match=findItems()
 const tabs='<div class=cats>'+cats.map((x,i)=>btn('cat:'+i,icon(filterIcons[i])+'<span>'+x+'</span>',cat===i?'active':'',fullCats[i])).join('')+'</div>'
 if(!filtered)return promo()+tabs+(posts.length?storyStrip():'')+(offers.length?promoStrip():'')+section('Locales destacados',btn('all','Ver los '+locals.length+' '+icon('next')))+rail(locals)+section('Lo más pedido',btn('catalog','Ver todo '+icon('next')))+products(popular,false)+section('Desayunos y almuerzos')+'<div class=mode>'+cta('breakfast','Desayunos','sub')+cta('lunch','Almuerzos','sub')+'</div>'+news()
 const criteria=[cap?'Hasta '+money(cap):'',sort?['','Menor precio','Mayor precio'][sort]:''].filter(Boolean).join(' · ')
 return tabs+'<div class=filterBar><small>'+(criteria||fullCats[cat])+'</small>'+btn('clear','Limpiar '+icon('close'))+'</div>'+(match.length?section(match.length+' producto'+(match.length===1?'':'s'),viewSwitch())+products(match)+section('Locales')+rail([...new Set(match.map(shop))]):'<div class=empty>'+icon('search')+'<h2>Sin resultados</h2>'+cta('clear','Limpiar búsqueda y filtros')+'</div>')
}
