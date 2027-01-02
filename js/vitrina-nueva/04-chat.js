// Ghost Chat con la cara del diseño de Ivan. Los locales con Ghost Chat
// activo hablan por el chat real (mismas funciones que ghost-chat.html);
// los demás mandan el mensaje por WhatsApp al número del local.
let threadId=0,inboxQ='',unreadOnly=false
const conversations=locals.map(()=>[]),unreads=locals.map(()=>0),draftChats=locals.map(()=>({text:'',photo:'',file:null,product:null})),waiting=locals.map(()=>0)
const exampleItem=suggested
const stampText=t=>new Date(t).toLocaleTimeString('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).replace(/\s+/g,' ')
const unreadCount=()=>unreads.reduce((a,b)=>a+b,0)
const chatOn=locals.map(()=>false),chatConv=locals.map(()=>null),chatMax=locals.map(()=>0),chatPhotos=new Map()
const CHAT_KEY='ghost-chat-invitado-auth-v1'
let chatClient=null,chatTimer=0,chatBusy=false
function chatSb(){
 if(!chatClient&&window.supabase&&typeof SUPABASE_URL==='string')chatClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{storageKey:CHAT_KEY,detectSessionInUrl:false,autoRefreshToken:false}})
 return chatClient
}
const hasGuest=()=>{try{return !!localStorage.getItem(CHAT_KEY)}catch{return false}}
async function rpcChat(name,args){const r=await chatSb().rpc(name,args);if(r.error)throw r.error;return r.data}
// ¿Qué locales tienen Ghost Chat? No crea cuentas: solo pregunta.
function checkChats(){
 locals.forEach(a=>fetch(SUPABASE_URL+'/rest/v1/rpc/ghost_chat_disponible',{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_restaurante:storeIds[a]}),cache:'no-store'})
  .then(r=>r.ok?r.json():false).then(on=>{if(on===true&&!chatOn[a]){chatOn[a]=true;updateMessages(a)}}).catch(()=>{}))
}
// Sin leer: solo si esta persona ya abrió un chat antes en este teléfono.
async function readInboxes(){
 if(!hasGuest()||!chatSb())return
 for(const a of locals){
  if(!chatOn[a])continue
  try{
   const rows=await rpcChat('ghost_chat_bandeja',{p_restaurante:storeIds[a]})||[]
   const r=rows[0]
   if(!r)continue
   chatConv[a]=r.id
   const n=page==='thread'&&threadId===a?0:Number(r.sin_leer)||0
   const prev=unreads[a]
   unreads[a]=n
   if(!conversations[a].length&&r.ultimo)conversations[a]=[{text:r.ultimo,me:r.ultimo_lado==='cliente',when:Date.parse(r.ultimo_en)||Date.now(),product:null,preview:true}]
   if(prev!==n||page==='chats')updateMessages(a)
  }catch{}
 }
}
async function ensureConversation(a){
 const sb=chatSb(),rest=storeIds[a]
 let session=(await sb.auth.getSession()).data?.session
 if(session&&await rpcChat('ghost_chat_lado',{p_restaurante:rest})!=='cliente'){
  if(!await rpcChat('ghost_chat_acceder_invitado',{p_restaurante:rest}))session=null
 }
 if(!session){
  const r=await fetch(SUPABASE_URL+'/functions/v1/ghost-chat-invitado?restaurante='+encodeURIComponent(rest),{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+SUPABASE_ANON_KEY,'X-Ghost-Chat-Key':SUPABASE_ANON_KEY},cache:'no-store'})
  if(!r.ok)throw Error('No pudimos abrir el chat.')
  const login=await sb.auth.setSession(await r.json())
  if(login.error)throw login.error
 }
 chatConv[a]=chatConv[a]||await rpcChat('ghost_chat_abrir',{p_restaurante:rest})
 return chatConv[a]
}
async function syncThread(a){
 if(chatBusy||!chatOn[a])return
 chatBusy=true
 try{
  const conv=await ensureConversation(a)
  const r=await chatSb().from('ghost_chat_mensajes').select('id,lado,texto,foto,creado_en').eq('conversacion_id',conv).gt('id',chatMax[a]).order('id',{ascending:true}).limit(50)
  if(r.error)throw r.error
  if(chatMax[a]===0)conversations[a]=[]
  for(const m of r.data||[]){
   conversations[a].push({id:m.id,text:m.texto||'',photoPath:m.foto||'',me:m.lado==='cliente',when:Date.parse(m.creado_en)||Date.now(),product:null})
   chatMax[a]=Math.max(chatMax[a],Number(m.id))
  }
  const theirs=conversations[a].filter(m=>!m.me&&m.id).map(m=>Number(m.id))
  if(theirs.length)rpcChat('ghost_chat_leer',{p_conversacion:conv,p_hasta:Math.max(...theirs)}).catch(()=>{})
  unreads[a]=0
  if((r.data||[]).length)updateMessages(a)
 }catch{if(page==='thread'&&threadId===a)$('#live').textContent='No pudimos conectar el chat. Reintentando.'}
 finally{chatBusy=false}
}
async function photoUrl(path){
 const hit=chatPhotos.get(path)
 if(hit&&hit.until>Date.now()+10000)return hit.url
 const r=await chatSb().storage.from('ghost-chat').createSignedUrl(path,60)
 if(r.error)throw r.error
 chatPhotos.set(path,{url:r.data.signedUrl,until:Date.now()+60000})
 return r.data.signedUrl
}
function fillPhotos(){
 document.querySelectorAll('.room img[data-path]').forEach(img=>photoUrl(img.dataset.path).then(u=>{img.src=u}).catch(()=>{img.alt='Foto no disponible'}))
}
const chatBadge=()=>icon('chat')+(unreadCount()?'<sup>'+unreadCount()+'</sup>':'')
const chatLink=(a,order=false)=>btn('thread:'+a,icon('chat')+'<span>'+(order?'Hablar con '+shortNames[a]:'Hablar con el restaurante')+'</span>'+(unreads[a]?'<b>'+unreads[a]+'</b>':'')+icon('next'),'chatLink')
const askItem=i=>btn('ask:'+i,icon('chat')+' Preguntar por este producto','askItem')
function openThread(a,i=null){
 openPage('thread',()=>{threadId=a;unreads[a]=0;if(i!==null)draftChats[a].product=i})
 if(chatOn[a]){clearInterval(chatTimer);syncThread(a);chatTimer=setInterval(()=>{if(page==='thread'&&threadId===a&&!document.hidden)syncThread(a)},5000)}
}
function chatRows(){
 const order=locals.slice().sort((a,b)=>(conversations[b].at(-1)?.when||0)-(conversations[a].at(-1)?.when||0))
 const filtered=order.filter(a=>(!unreadOnly||unreads[a])&&matchWords(inboxQ,norm(shops[a]+' '+tags[a])))
 return filtered.map(a=>{
  const last=conversations[a].at(-1),n=unreads[a],typing=waiting[a]
  const line=typing?'Enviando…':last?(last.me?'Tú · ':'')+(last.text||(last.photoPath||last.photo?'Foto':'')):chatOn[a]?'Iniciar conversación':'Escribir por WhatsApp'
  return btn('thread:'+a,logoPic(a)+'<div><span><b>'+esc(shortNames[a])+'</b>'+(last?'<time>'+stampText(last.when)+'</time>':'')+'</span><span><small>'+esc(line)+'</small>'+(n?'<strong>'+n+'</strong>':'')+'</span></div>','conversationRow'+(n?' unseen':''),'Hablar con '+shortNames[a]+(n?', '+n+' sin leer':''))
 }).join('')||'<div class=empty><h2>'+(inboxQ?'Sin coincidencias':'Estás al día')+'</h2>'+cta('inboxAll','Ver todos los locales','sub')+'</div>'
}
function inbox(){
 return '<div class=search>'+icon('search')+'<input type=search id=inboxQ placeholder="Buscar un local" aria-label="Buscar conversación" value="'+esc(inboxQ)+'"></div><div class="pills chatFilters">'+btn('inboxAll','Todos',unreadOnly?'':'chosen')+btn('unread','Sin leer'+(unreadCount()?' · '+unreadCount():''),unreadOnly?'chosen':'')+'</div><div id=chatList>'+chatRows()+'</div>'
}
function chatCard(i){
 const a=shop(i),price=unit({i,variant:choicesFor(i)})
 return '<div class=chatProduct>'+btn('item:'+i,(items[i][1]?img(i):logoPic(a))+'<span><b>'+esc(items[i][0])+'</b><strong>'+money(price)+'</strong></span>','cardBody')+btn('item:'+i,'Pedir este producto '+icon('arrow'),'cardOrder')+'</div>'
}
function conversationMessages(){
 const a=threadId,ms=conversations[a]
 return '<small class=dayMark>Hoy</small>'+(!ms.length?'<div class=newChat>'+logoPic(a)+'<h2>'+shortNames[a]+'</h2><p>'+(chatOn[a]?'Consulta por un plato o elige un producto de la carta.':'Tu mensaje se abre en WhatsApp para enviarlo al local.')+'</p>'+(exampleItem[a]>=0?btn('askRecommended','Ver sugerencia '+icon('arrow'),'askItem'):'')+'</div>':'')+ms.map(m=>'<div class="chatLine '+(m.me?'sent':'received')+'"><div class=balloon>'+(m.photoPath?'<img class=attached data-path="'+esc(m.photoPath)+'" alt="Foto adjunta">':m.photo?'<img class=attached src="'+m.photo+'" alt="Foto adjunta">':'')+(m.text?'<div class=messageText>'+esc(m.text)+'</div>':'')+(m.product!=null?chatCard(m.product):'')+'<time>'+stampText(m.when)+(m.me?icon('seen'):'')+'</time></div></div>').join('')+(waiting[a]?'<div class="chatLine received"><small class=writing>Enviando…</small></div>':'')
}
function previewAttachment(){
 const d=draftChats[threadId],i=d.product
 if(i===null&&!d.photo)return ''
 return '<div class=attachment>'+(d.photo?'<img src="'+d.photo+'" alt=""><b>Foto adjunta</b>':(items[i][1]?img(i):logoPic(threadId))+'<div><small>Consulta sobre</small><b>'+esc(items[i][0])+'</b></div>')+btn('detach',icon('close'),'chatKey','Quitar adjunto')+'</div>'
}
function conversation(){
 const a=threadId,d=draftChats[a];unreads[a]=0
 const viaChat=chatOn[a]
 return '<div class=thread><div class=chatTop>'+backButton()+btn('menu:'+a,logoPic(a)+'<span><b>'+shortNames[a]+'</b><small><i></i> '+(viaChat?'Ghost Chat':'Por WhatsApp')+'</small></span>','openShop')+btn('menu:'+a,'Ver carta','chatMenu')+'</div><div class=room role=log aria-label="Mensajes">'+conversationMessages()+'</div><div class=chatCompose><div id=attachment>'+previewAttachment()+'</div><div class=chatShortcuts>'+btn('chooseDish',icon('menu')+' Compartir plato')+(viaChat?btn('pickPhoto',icon('pic')+' Foto'):'')+btn('locationChat',icon('pin')+' Ubicación')+'</div><form id=messageForm autocomplete=off><div class=fieldChat>'+btn('emotes',icon('smile'),'chatKey','Emojis')+'<textarea rows=1 maxlength=500 id=chatInput enterkeyhint=send placeholder="Escribe un mensaje" aria-label="Mensaje">'+esc(d.text)+'</textarea></div><button type=submit class=send aria-label="Enviar mensaje">'+icon('send')+'</button></form><div id=emotes hidden>'+['😊','👍','❤️','🍔','☕','🙏','😋'].map((e,i)=>btn('emoji:'+i,e)).join('')+'</div><small class=chatNote>'+(viaChat?'Conversación privada con el local':'Se abre WhatsApp con tu mensaje para '+esc(shortNames[a]))+'</small></div></div>'
}
function sizeRoom(){
 if(page!=='thread')return
 const vv=window.visualViewport
 document.body.style.setProperty('--vhChat',(vv?.height||innerHeight)+'px')
 document.body.style.setProperty('--offsetChat',(vv?.offsetTop||0)+'px')
 const box=$('.room');if(box)box.scrollTop=box.scrollHeight
}
window.visualViewport?.addEventListener('resize',sizeRoom)
window.visualViewport?.addEventListener('scroll',sizeRoom)
function setupThread(){
 sizeRoom();typeDraft();requestAnimationFrame(sizeRoom);fillPhotos()
 document.querySelectorAll('.room img').forEach(x=>x.addEventListener('load',sizeRoom,{once:true}))
}
function typeDraft(){
 const t=$('#chatInput'),d=draftChats[threadId];d.text=t.value;t.style.height='auto';t.style.height=Math.max(28,Math.min(95,t.scrollHeight))+'px'
 $('.send').disabled=!t.value.trim()&&!d.photo&&d.product===null
}
function renderRoom(){
 if(page!=='thread')return
 $('.room').innerHTML=conversationMessages()
 $('#attachment').innerHTML=previewAttachment()
 $('#chatInput').value=draftChats[threadId].text
 setupThread()
}
function updateMessages(a){
 if(page==='thread'&&threadId===a){unreads[a]=0;return renderRoom()}
 const chatTab=$('nav [data-a=chats]')
 if(chatTab)chatTab.innerHTML=chatBadge()+'<span>Chat</span>'
 if(page==='chats'){
  $('#chatList').innerHTML=chatRows()
  $('[data-a=unread]').textContent='Sin leer'+(unreadCount()?' · '+unreadCount():'')
 }
 if(page==='menu'&&storeId===a)document.querySelectorAll('.chatLink').forEach(b=>b.outerHTML=chatLink(a))
}
// El texto que recibe el local: lo escrito y, si hay, el plato compartido.
function chatText(d){
 const i=d.product
 return [d.text.trim(),i!==null?'Consulta sobre: '+items[i][0]+' · '+money(unit({i,variant:choicesFor(i)})):''].filter(Boolean).join('\n')
}
async function sendChat(){
 if(page!=='thread')return
 const a=threadId,d=draftChats[a],text=chatText(d)
 if(!text&&!d.file)return
 if(!chatOn[a]){
  location.assign('https://wa.me/'+whatsapp[a]+'?text='+encodeURIComponent(text));return
 }
 const m={text,me:true,when:Date.now(),product:null,photo:d.photo}
 conversations[a].push(m);draftChats[a]={text:'',product:null,photo:'',file:null}
 $('#emotes').hidden=true;waiting[a]++;renderRoom()
 try{
  const conv=await ensureConversation(a),key=crypto.randomUUID()
  let path=null
  if(d.file){
   const blob=await prepararFoto(d.file)
   path=conv+'/'+(await chatSb().auth.getUser()).data.user.id+'/'+key+'.jpg'
   const up=await chatSb().functions.invoke('ghost-chat-foto',{body:blob,headers:{'Content-Type':'image/jpeg','X-Ghost-Chat-Conversacion':conv,'X-Ghost-Chat-Clave':key}})
   if(up.error)throw up.error
  }
  await rpcChat('ghost_chat_enviar',{p_conversacion:conv,p_texto:text,p_foto:path,p_clave:key})
  conversations[a].splice(conversations[a].indexOf(m),1)
  waiting[a]--;await syncThread(a);renderRoom()
 }catch{
  waiting[a]--;conversations[a].splice(conversations[a].indexOf(m),1)
  draftChats[a]={text:d.text,product:d.product,photo:d.photo,file:d.file};renderRoom()
  toast('No se pudo enviar. Tu mensaje sigue escrito.')
 }
}
