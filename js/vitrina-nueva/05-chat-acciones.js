function chooseProduct(){
 info('Compartir un plato','<div class=search>'+icon('search')+'<input id=dishQ type=search placeholder="Buscar en la carta" aria-label="Buscar producto"></div><div id=dishResults></div>')
 matchingDishes('')
}
function matchingDishes(query){
 $('#dishResults').innerHTML=perShop[threadId].filter(i=>!items[i][9]&&matchWords(query,textIndex[i])).map(i=>btn('attach:'+i,(items[i][1]?img(i):'')+'<b>'+esc(items[i][0])+'</b><small>'+money(unit({i,variant:choicesFor(i)}))+'</small>','dishResult')).join('')||'<p>Sin resultados</p>'
}
function attachToChat(i){
 const d=draftChats[threadId]
 if(d.photo)URL.revokeObjectURL(d.photo)
 d.photo='';d.file=null;d.product=i;renderRoom()
}
// Igual que ghost-chat.html: se revisa que sea una foto de verdad y se vuelve a
// guardar como JPG, sin datos ocultos (ubicación de la cámara, etc.).
async function prepararFoto(file){
 const head=new Uint8Array(await file.slice(0,16).arrayBuffer())
 const jpeg=head[0]===255&&head[1]===216&&head[2]===255
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>head[i]===v)
 const webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP'
 if(!jpeg&&!png&&!webp)throw Error('Solo fotos JPG, PNG o WebP.')
 const image=await createImageBitmap(file)
 try{
  const scale=Math.min(1,1600/Math.max(image.width,image.height))
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale))
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height)
  const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.85))
  if(!blob||blob.size>5242880)throw Error('No pudimos preparar la foto.')
  return blob
 }finally{image.close()}
}
$('#photoInput').addEventListener('change',e=>{
 const f=e.target.files?.[0];e.target.value=''
 if(!f||page!=='thread')return
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>8*1024*1024)return info('Elige otra foto','<p>Elige un JPG, PNG o WebP de hasta 8 MB.</p>')
 attachToChat(null);draftChats[threadId].photo=URL.createObjectURL(f);draftChats[threadId].file=f;renderRoom()
})
function extraInput(t){
 if(menuInput(t))return true
 if(t.id==='chatInput'){typeDraft();return true}
 if(t.id==='inboxQ'){inboxQ=t.value;$('#chatList').innerHTML=chatRows();return true}
 if(t.id==='dishQ'){matchingDishes(t.value);return true}
 return false
}
function extraKeys(e){
 if(e.target.id==='chatInput'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendChat();return true}
 if(page!=='story')return false
 if(e.key==='Escape')back()
 else if(e.key==='ArrowLeft')storyMove(-1)
 else if(e.key==='ArrowRight')storyMove(1)
 else if(e.key===' '&&!e.target.closest('button')){e.preventDefault();pauseStatus()}
 else return false
 return true
}
function shareLocation(){
 const t=$('#chatInput'),put=txt=>{t.value+=(t.value?' ':'')+txt;typeDraft()}
 if(!navigator.geolocation)return toast('Tu teléfono no comparte la ubicación')
 navigator.geolocation.getCurrentPosition(p=>put('Mi ubicación: https://www.google.com/maps?q='+p.coords.latitude.toFixed(6)+','+p.coords.longitude.toFixed(6)),()=>toast('No pudimos leer tu ubicación'),{enableHighAccuracy:true,timeout:15000})
}
function extraActions(a,i,b){
 switch(a){
 case 'profile':case 'chats':case 'promos':case 'bulletins':
  if(page===a)scrollTo(0,0);else openPage(a,()=>{if(a==='chats'){unreadOnly=false;inboxQ=''}if(a==='promos')offerFilter=-1})
  if(a==='chats')readInboxes()
  break
 case 'offerFilter':offerFilter=i-1;draw();break
 case 'prevStory':storyMove(-1);break
 case 'nextStory':storyMove(1);break
 case 'pauseStory':pauseStatus();break
 case 'react':
  reactions[storyIndex]=reactions[storyIndex]===i?null:i
  document.querySelectorAll('[data-a^="react:"]').forEach((x,k)=>{const on=reactions[storyIndex]===k;x.classList.toggle('reacted',on);x.setAttribute('aria-pressed',String(on))})
  $('#live').textContent=reactions[storyIndex]===null?'Reacción eliminada':'Reacción guardada'
  sendReaction(storyIndex)
  break
 case 'thread':openThread(i);break
 case 'ask':if(draftChats[shop(i)].photo)URL.revokeObjectURL(draftChats[shop(i)].photo);draftChats[shop(i)].photo='';draftChats[shop(i)].file=null;openThread(shop(i),i);break
 case 'askStore':openThread(i);break
 case 'inboxAll':inboxQ='';unreadOnly=false;draw();break
 case 'unread':unreadOnly=true;draw();break
 case 'emotes':$('#emotes').hidden=!$('#emotes').hidden;sizeRoom();break
 case 'emoji':$('#chatInput').value+=b.textContent;typeDraft();break
 case 'detach':attachToChat(null);break
 case 'pickPhoto':$('#photoInput').click();break
 case 'askRecommended':itemPage(exampleItem[threadId]);break
 case 'chooseDish':chooseProduct();break
 case 'attach':$('#moreInfo').close();attachToChat(i);break
 case 'locationChat':shareLocation();break
 case 'rate':rateOrder(i);break
 case 'menuAdd':{const [,x,t]=b.dataset.a.split(':');addMenu(+x,t);break}
 case 'install':installApp();break
 default:return false
 }
 return true
}
