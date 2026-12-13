/* Solo administración: copia temporal del catálogo y pedidos simulados. */
(function(){
"use strict";
let panel,frame,base,draft,settings,active=false,version=0,orders=[],messages=[];
const clone=v=>JSON.parse(JSON.stringify(v));
const q=s=>panel?.querySelector(s);
const money=n=>new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n||0);
function node(tag,text){const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;}
function status(t){if(q("[data-lab-status]"))q("[data-lab-status]").textContent=t;}
function render(){
 panel.innerHTML='<div class="lab-head"><div><p class="lab-kicker">ENTORNO AISLADO · SOLO ADMIN</p><h1>Laboratorio de pruebas</h1><p>Prueba la tienda y su proceso de compra con datos de ejemplo. Ningún pedido se envía a un local o repartidor.</p></div><span class="lab-tag">SIMULACIÓN</span></div>'+
 '<div class="lab-tools"><button type="button" data-lab="load">Cargar copia actual</button><button type="button" data-lab="reset">Reiniciar vista</button><button type="button" data-lab="clear">Limpiar resultados</button><label class="lab-size">Pantalla <select data-lab-size><option value="390">Móvil · 390 px</option><option value="430">Móvil · 430 px</option><option value="768">Tablet · 768 px</option><option value="1280">PC · 1280 px</option></select></label></div>'+
 '<p class="lab-status" role="status" data-lab-status>Preparando entorno…</p>'+
 '<details class="lab-draft"><summary>Editar borrador de catálogo (no se publica)</summary><div class="lab-form"><label>Establecimiento<select data-lab-rest></select></label><label>Producto<select data-lab-product></select></label><label>Nombre<input data-lab-name maxlength="150"></label><label>Precio COP<input data-lab-price type="number" min="0" max="100000000" step="1"></label><label class="lab-check"><input type="checkbox" data-lab-available> Disponible</label><label class="lab-check"><input type="checkbox" data-lab-open> Simular locales abiertos</label><button type="button" data-lab="apply">Aplicar solo al laboratorio</button><button type="button" data-lab="discard">Descartar borrador</button></div></details>'+
 '<div class="lab-grid"><div class="lab-preview"><h2>Vista de cliente</h2><p>Usa datos ficticios. Ejemplo: nombre Prueba Ghost, celular 3000000000.</p><div class="lab-viewport" data-lab-frame></div></div><aside class="lab-results"><h2>Pedidos de prueba <span data-lab-count>0</span></h2><p>Solo permanecen en esta sesión del panel.</p><div data-lab-orders></div><h2>WhatsApp simulado</h2><p>Revisa el destinatario y el texto exacto generado, sin abrir WhatsApp.</p><div data-lab-messages></div></aside></div>';
 panel.onclick=e=>{const b=e.target.closest("[data-lab]");if(!b||!active)return;const a=b.dataset.lab;
  if(a==="load")load();
  else if(a==="reset")launch();
  else if(a==="clear"){orders=[];messages=[];results();status("Resultados eliminados solo del laboratorio.");}
  else if(a==="discard"&&base){draft=clone(base);q("[data-lab-open]").checked=false;fillRestaurants();launch();}
  else if(a==="apply")apply();
 };
 panel.onchange=e=>{if(e.target.matches("[data-lab-rest]"))fillProducts();if(e.target.matches("[data-lab-product]"))fillFields();if(e.target.matches("[data-lab-size]"))resize();};
 results();
}
function fillRestaurants(){const s=q("[data-lab-rest]");s.replaceChildren();(draft||[]).forEach(r=>{const o=node("option",r.nombre);o.value=r.id;s.append(o);});fillProducts();}
function rest(){return draft?.find(r=>r.id===q("[data-lab-rest]")?.value);}
function items(){return (rest()?.carta||[]).flatMap(s=>Array.isArray(s.items)?s.items:[]);}
function fillProducts(){const s=q("[data-lab-product]");s.replaceChildren();items().forEach((it,i)=>{const o=node("option",it.n);o.value=String(i);s.append(o);});fillFields();}
function selected(){return items()[Number(q("[data-lab-product]")?.value)];}
function fillFields(){const it=selected();q("[data-lab-name]").value=it?.n||"";q("[data-lab-price]").value=it?.p??0;q("[data-lab-available]").checked=!!it&&!it.agotado;}
function apply(){if(!draft)return;const it=selected(),n=q("[data-lab-name]").value.trim(),p=Number(q("[data-lab-price]").value);if(it){if(!n||!Number.isSafeInteger(p)||p<0||p>100000000){status("Revisa nombre y precio.");return;}it.n=n;it.p=p;it.agotado=!q("[data-lab-available]").checked;}launch();status("Borrador aplicado únicamente a la vista de prueba.");}
async function load(){const seq=++version;status("Leyendo copia del catálogo (sin modificar producción)…");
 try{
 const session=await window.Store.sesionActual(),profile=await window.Store.miPerfil();
 if(!session||profile?.rol!=="admin"||profile.legado)throw Error("Solo el administrador puede usar este apartado.");
 const [list,aj]=await Promise.all([window.Store.listar({completarCartaPublica:true}),window.Store.leerAjustes(true)]);
 if(!active||seq!==version)return;
 if(!Array.isArray(list)||!list.length||!aj)throw Error("No se pudo obtener una copia actual del catálogo y ajustes.");
 base=clone(list);draft=clone(base);settings=clone(aj);fillRestaurants();launch();
 }catch(e){if(active&&seq===version)status("No se pudo iniciar: "+e.message);}
}
function resize(){if(!frame)return;const width=Number(q("[data-lab-size]").value)||390;frame.style.width=width+"px";frame.style.height=width>768?"760px":"780px";}
function launch(){if(!active||!draft)return;const holder=q("[data-lab-frame]");holder.replaceChildren();frame=document.createElement("iframe");frame.title="Vista aislada de la tienda de pruebas";frame.setAttribute("sandbox","allow-scripts allow-forms");frame.setAttribute("referrerpolicy","no-referrer");frame.setAttribute("allow","geolocation 'none'; camera 'none'; microphone 'none'; payment 'none'; web-share 'none'");frame.src="laboratorio-vista.html?v=31fdeaa6d0&instancia="+Date.now();holder.append(frame);resize();status("Cargando vista aislada…");}
function results(){if(!panel)return;const list=q("[data-lab-orders]"),msg=q("[data-lab-messages]");if(!list||!msg)return;list.replaceChildren();msg.replaceChildren();q("[data-lab-count]").textContent=String(orders.length);
 if(!orders.length)list.append(node("p","Aún no hay pedidos simulados."));
 for(const o of [...orders].reverse()){const d=node("article");d.className="lab-card";d.append(node("strong",o.codigo+" · "+money(o.total)));for(const it of o.items||[])d.append(node("p",(it.cantidad||1)+" × "+String(it.plato||"Producto")+" · "+String(it.restaurante||"")));list.append(d);}
 if(!messages.length)msg.append(node("p","Aquí aparecerá el mensaje de cada pedido de prueba."));
 for(const m of [...messages].reverse()){for(const dest of m.destinos||[]){const d=node("article");d.className="lab-card";d.append(node("strong",m.codigo+" · "+dest.nombre),node("p","Destino simulado: "+dest.numero),node("pre",dest.texto));msg.append(d);}}
}
window.addEventListener("message",e=>{
 if(!active||!frame||e.source!==frame.contentWindow||e.origin!=="null"||e.data?.ghostLab!==1)return;
 const {type,value}=e.data;
 if(type==="ready"&&draft){const catalogo=clone(draft);const ajustes=clone(settings||{});if(q("[data-lab-open]")?.checked){catalogo.forEach(r=>{r.abierto=true;r.horario=null;r.visible=true;});if(ajustes.vitrina)ajustes.vitrina={...ajustes.vitrina,activo:false};}frame.contentWindow.postMessage({ghostLab:1,type:"snapshot",value:{catalogo,ajustes}},"*");}
 if(type==="loaded")status("Vista lista · "+value.locales+" establecimientos · sin conexión de escritura.");
 if(type==="order"&&value?.codigo){if(!orders.some(o=>o.codigo===value.codigo))orders.push(value);results();}
 if(type==="message"&&value?.codigo){messages.push(value);results();status("Pedido simulado: "+value.codigo+". Ningún WhatsApp real enviado.");}
 if(type==="blocked")status("Enlace externo bloqueado por el laboratorio.");
 if(type==="back")status("La vista permanece dentro del panel.");
});
window.GhostLabAdmin={abrir(p){if(active&&panel===p)return;panel=p;active=true;render();if(draft){fillRestaurants();launch();}else load();},cerrar(){active=false;version++;if(frame){frame.remove();frame=null;}}};
})();