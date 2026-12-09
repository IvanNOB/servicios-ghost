/* Adaptador local. Sin cliente Supabase, sin API key, sin writes remotos. */
(function(){
"use strict";
if(window.parent===window){document.body.textContent="Acceso al laboratorio desde el administrador.";return;}
const origin=location.origin;
const clone=v=>JSON.parse(JSON.stringify(v));
function memory(){const m=new Map();return {getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>m.set(String(k),String(v)),removeItem:k=>m.delete(String(k)),clear:()=>m.clear()};}
let snapshot=null,resolveSnapshot;
const ready=new Promise(r=>resolveSnapshot=r),orders=new Map();
function send(type,value){window.parent.postMessage({ghostLab:1,type,value},origin);}
window.addEventListener("message",e=>{
 if(e.source!==window.parent||e.origin!==origin||e.data?.ghostLab!==1||e.data.type!=="snapshot"||snapshot)return;
 if(!Array.isArray(e.data.value?.catalogo)||!e.data.value.catalogo.length)return;
 snapshot=clone(e.data.value);resolveSnapshot(snapshot);
 document.documentElement.dataset.ghostMaintenance="public";
 send("loaded",{locales:snapshot.catalogo.length});
});
const helpers=window.Store||{};
window.Store=Object.freeze({
 supabaseDisponible:()=>true,
 listar:async()=>clone((await ready).catalogo),
 leerAjustes:async()=>clone((await ready).ajustes||{}),
 nuevoCodigo:()=>{let s="";for(let i=0;i<6;i++)s+="23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random()*32)%32];return "GH-TEST"+s;},
 normalizarWhatsapp:helpers.normalizarWhatsapp||function(v){let s=String(v||"").replace(/\D/g,"");return /^3\d{9}$/.test(s)?"57"+s:/^573\d{9}$/.test(s)?s:"";},
 estadosActivos:helpers.estadosActivos||(()=>[]),
 crearPedido:async p=>{
   await ready;
   if(!/^GH-TEST[A-Z0-9]{6}$/.test(p.codigo)||!Array.isArray(p.items)||!p.items.length)throw Error("Pedido de laboratorio inválido.");
   const old=orders.get(p.codigo);
   if(old&&old.huella!==p.huella)throw Error("Código de prueba ya usado.");
   if(!old){const row={codigo:p.codigo,estado:"recibido",total:p.total,items:clone(p.items),creado_en:new Date().toISOString(),actualizado:new Date().toISOString(),huella:p.huella};orders.set(p.codigo,row);send("order",{codigo:row.codigo,total:row.total,items:row.items});}
   return {codigo:p.codigo};
 },
 estadoPedido:async c=>{const row=orders.get(c);return row?clone(row):null;},
 registrarReaccion:async()=>({simulada:true})
});
window.GhostMaintenance={canOrder:()=>!!snapshot,isPreview:()=>true};
window.GhostLab=Object.freeze({
 localStorage:memory(),sessionStorage:memory(),
 geolocation:{getCurrentPosition:ok=>ok({coords:{latitude:1.35,longitude:-74.84,accuracy:25}})},
 volver:()=>send("back",null),
 simular:(destinos,codigo)=>send("message",{codigo,destinos:destinos.map(d=>({nombre:d.nombre,numero:d.numero,texto:new URL(d.url).searchParams.get("text")||""}))})
});
document.documentElement.dataset.ghostMaintenance="public";
const banner=document.getElementById("ghostMaintenancePreview");if(banner){banner.hidden=false;banner.textContent="LABORATORIO · Pedido simulado · Sin envíos reales";}
window.open=(url)=>{send("blocked",{url:String(url||"")});return null;};
try{Object.defineProperty(navigator,"share",{value:async()=>send("blocked",{url:"Compartir desactivado en pruebas"})});}catch(e){}
document.addEventListener("click",e=>{
 const a=e.target.closest?.("a[href]");if(!a)return;
 const h=a.getAttribute("href")||"";
 if(h.startsWith("#"))return;
 e.preventDefault();e.stopImmediatePropagation();send("blocked",{url:h});
},true);
document.addEventListener("submit",e=>{if(e.target.id!=="pedidoForm"){e.preventDefault();e.stopImmediatePropagation();}},true);
send("ready",null);
})();