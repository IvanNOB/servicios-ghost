// Aislada por dispositivo y turno. Datos pendientes cifrados en esta pestaña.
(() => {
 'use strict';
 const store='sg.ruta.pendiente.v2',encoder=new TextEncoder();
 const to64=bytes=>{let s='';for(let j=0;j<bytes.length;j+=8192)s+=String.fromCharCode(...bytes.slice(j,j+8192));return btoa(s)};
 const from64=x=>Uint8Array.from(atob(x),v=>v.charCodeAt(0));
 const pointOk=p=>Array.isArray(p)&&p.length===4&&Number.isSafeInteger(p[0])&&p.every(Number.isFinite)&&p[1]>=1.305&&p[1]<=1.365&&p[2]>=-74.88&&p[2]<=-74.81&&p[3]>=.1&&p[3]<=250;
 async function secret(token,id){
   const material=await crypto.subtle.importKey('raw',encoder.encode(token),'HKDF',false,['deriveKey']);
   return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:encoder.encode(id),info:encoder.encode('sg-gps-2')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 function clear(){try{sessionStorage.removeItem(store)}catch{}}
 function start({token,send,show,denied,expire,alive}){
   let info,key,offset,stopped=false,flight=false,pending=[],fix=null,prev=0,due=0,fails=0,version=0,signal=0,okDisk=true,shutdown;
   const valid=()=>!stopped&&alive();
   const clock=()=>Math.floor(performance.now()+offset);
   function status(text){if(valid())show(text+(pending.length?' · '+pending.length+' pendientes':'')+(okDisk?'':' · Solo en memoria, mantén abierta esta pestaña'))}
   async function save(){
     const rev=++version;
     if(!pending.length){clear();return}
     try{
       const iv=crypto.getRandomValues(new Uint8Array(12));
       const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(pending)));
       if(valid()&&rev===version){sessionStorage.setItem(store,JSON.stringify([to64(iv),to64(new Uint8Array(cipher))]));okDisk=true}
     }catch{okDisk=false}
   }
   function add(p){
     if(!valid()||!Number.isFinite(p.at)||!pointOk([Math.floor(p.at),p.lat,p.lng,p.precision]))return;
     if(!info){fix=p;return}
     const age=Date.now()-p.at;
     if(age< -1000||age>25000||clock()>=info.vence)return;
     const pt=[clock()-Math.max(0,Math.round(age)),p.lat,p.lng,p.precision];
     if(pt[0]<info.inicio||pt[0]-prev<2500)return;
     if(pending.length>=24000){status('Memoria de turno llena. Recupera la conexión.');return}
     prev=pt[0];pending.push(pt);void save();
     status(navigator.onLine?'GPS registrado':'Sin Internet · guardando recorrido');void flush()
   }
   async function flush(){
     if(!valid()||flight||Date.now()<due||navigator.onLine===false)return;
     flight=true;
     try{
       if(!info){
         const opened=await send('abrir',{});if(!valid())return;
         if(!opened?.turno||!Number.isSafeInteger(opened.ms)||!(opened.vence>opened.ms))throw Error('turno');
         const localKey=await secret(token,opened.turno);
         if(!valid())return;
         let restored=[];
         try{
           const raw=sessionStorage.getItem(store);
           if(raw){
             const [i,b]=JSON.parse(raw);
             const json=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(i)},localKey,from64(b));
             restored=JSON.parse(new TextDecoder().decode(json)).filter(p=>pointOk(p)&&p[0]>=opened.inicio&&p[0]<opened.vence&&p[0]<=opened.ms+5000);
           }
         }catch{if(valid())clear()}
         if(!valid())return;
         key=localKey;offset=opened.ms-performance.now();info=opened;
         pending=restored;prev=pending.at(-1)?.[0]||0;
         shutdown=setTimeout(()=>{if(valid())expire()},Math.min(57600000,opened.vence-opened.ms));
         if(fix){add(fix);fix=null}
       }
       if(!pending.length)return;
       // La muestra más nueva viaja primero junto a las más antiguas de la cola.
       const lot=pending.length>90?[...pending.slice(0,89),pending.at(-1)]:pending.slice();
       const res=await send('lote',{turno:info.turno,puntos:lot});
       if(!valid())return;
       if(res?.ok!==true||res.turno!==info.turno||res.recibidos!==lot.length)throw Error('acuse');
       const ack=new Set(lot.map(p=>p[0]));pending=pending.filter(p=>!ack.has(p[0]));void save();
       signal=res.ultimo;fails=0;due=Date.now()+(pending.length?400:2300);
       status(clock()-signal<25000?'Posición confirmada · ±'+Math.round(lot.at(-1)[3])+' m':'Recorrido guardado · esperando GPS');
     }catch(e){
       if(!valid())return;
       if(e.denied){denied(e);return}
       due=Date.now()+Math.min(30000,2000*2**Math.min(fails++,4));
       status(info?'Sin confirmar · guardando en el celular':'Esperando conexión para abrir el GPS')
     }finally{flight=false}
   }
   const resume=()=>{due=0;void flush()};
   const ticker=setInterval(()=>{
     if(!valid())return;
     if(info&&clock()>=info.vence){expire();return}
     if(info&&signal&&clock()-signal>25000)status('Última señal de hace '+Math.floor((clock()-signal)/1000)+' s');
     if(!info||pending.length)void flush();
   },1000);
   addEventListener('online',resume);resume();
   return {add,stop(){stopped=true;version++;clearInterval(ticker);clearTimeout(shutdown);removeEventListener('online',resume);pending=[];fix=null;clear()}};
 }
 window.GhostRuta=Object.freeze({start,clear});
})();
