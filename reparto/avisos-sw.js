'use strict';
// Dedicated scope. No fetch interception, no customer data and no credentials.
const inbox = new URL('./', self.location.href);
const tag = 'sg-reparto-oferta';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function pages(){
 const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 return list.filter(client=>{
  const u=new URL(client.url);
  return u.origin===inbox.origin&&(u.pathname===inbox.pathname||u.pathname===inbox.pathname+'index.html');
 });
}
self.addEventListener('push',event=>{
 event.waitUntil((async()=>{
  let offer;
  try{offer=event.data?.json()}catch{return}
  if(!/^[a-f0-9-]{36}$/.test(offer?.job)||!Number.isFinite(offer?.until)||offer.until<=Date.now())return;
  const old=await self.registration.getNotifications({tag});
  if(old.some(n=>n.data?.job===offer.job))return;
  const opts={
    body:'Toca para abrir tu bandeja y responder a la oferta.',
    icon:new URL('../assets/icon-192.png',inbox).href,
    tag,renotify:true,requireInteraction:true,silent:false,
    vibrate:[280,120,280,120,450],lang:'es-CO',
    data:{job:offer.job,until:offer.until}
  };
  try{await self.registration.showNotification('Nuevo pedido · Servicios Ghost',opts)}
  catch{await self.registration.showNotification('Nuevo pedido · Servicios Ghost',{body:opts.body,icon:opts.icon,tag,data:opts.data})}
  for(const c of await pages())c.postMessage({type:'sg-notified',job:offer.job});
 })());
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const list=await pages();
  for(const c of list){
   try{await c.focus();c.postMessage({type:'sg-inbox'});return}catch{/* A discarded tab can vanish during focus. */}
  }
  await self.clients.openWindow(inbox.href);
 })());
});
