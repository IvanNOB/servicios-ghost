/* ARCHIVO GENERADO: no editar. Edita las partes de js/ghost-chat-pedidos/ y ejecuta node scripts/construir.mjs. */
"use strict";
/* Ghost Chat. El servidor entrega la carta del hilo y valida cada acción.
   Las únicas tarjetas accionables vienen de la columna pedido, nunca del texto. */
window.GhostPedidos=function({$,rpc,el,icon,rest,modo,safeLogo,refresh,scrollBottom,thread,isActive}){
  const staff=modo==="restaurante", take=$("gcTomar"), order=$("gcOrder");
  const modal=el("dialog","gp gp-modal"+(staff?"":" gp-dark"));
  modal.setAttribute("aria-labelledby","gpTitle");
  document.body.append(modal);
  const holder=el("div","gp gp-holder"+(staff?"":" gp-dark"));
  $("gcHistory").append(holder);
  const cash=n=>n==null?"Por confirmar":"$"+Number(n).toLocaleString("es-CO");
  const normal=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  const slug=s=>normal(s).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")||"x";
  const list=a=>Array.isArray(a)?a:[];
  const button=(text,fn,cls="gp-btn",glyph="")=>{
    const b=el("button",cls); b.type="button";
    if(glyph)b.append(icon(glyph));
    if(text)b.append(el("span","",text));
    b.addEventListener("click",fn);return b;
  };
  const text=(t,cls="")=>el("span",cls,t);
  function labeled(title,input){const l=el("label","gp-field",title);l.append(input);return l;}
  function input(value="",max=90){
    const f=el("input");f.value=value||"";f.maxLength=max;return f;
  }
  function select(options,initial){
    const f=el("select");
    for(const [value,label] of options)f.add(new Option(label,value));
    if(initial!=null)f.value=initial;
    return f;
  }
  function photo(src){
    if(!src)return icon("menu");
    const img=el("img");img.alt="";img.loading="lazy";img.src=safeLogo(src);
    img.addEventListener("error",()=>img.replaceWith(icon("menu")),{once:true});return img;
  }
  function show(title,body,footer){
    const head=el("div","gp-head"),h=el("h2","",title);h.id="gpTitle";
    const x=button("×",()=>modal.close(),"gp-x");x.setAttribute("aria-label","Cerrar");
    head.append(h,x);body.classList.add("gp-body");
    const bar=el("div","gp-foot");bar.append(footer);
    modal.replaceChildren(head,body,bar);
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  function problem(msg){
    const box=el("div","gp-warning",msg);box.setAttribute("role","alert");
    if(modal.open){
      modal.querySelector(".gp-warning")?.remove();
      modal.querySelector(".gp-foot").prepend(box);
    }else{
      holder.querySelector(".gp-warning")?.remove();holder.append(box);scrollBottom();
    }
  }
  let lastLoad=0;
  let latest=null, draft=null, catalog=null, busy=false, epoch=0, menuState=null;
  const version=()=>Number(latest?.id||0);
  const active=()=>latest?.pedido?.estado!=="confirmado"?latest?.pedido:null;
  function controls(){
    take.hidden=!staff||!thread()||!!draft;
    take.disabled=busy;
    take.replaceChildren(icon("cart"),text(active()?.estado==="propuesto"?"Editar pedido":"Tomar pedido"));
    order.querySelector("span").textContent=draft||active()?"Ver pedido":"Hacer pedido";
    holder.hidden=!holder.childElementCount;
  }
  function reset(){
    ++epoch;busy=false;latest=draft=catalog=menuState=null;
    modal.close();modal.replaceChildren();holder.replaceChildren();take.hidden=true;
    order.querySelector("span").textContent="Hacer pedido";
  }
  function sync(messages){
    const msg=messages.filter(m=>m.pedido).at(-1);
    if(msg&&Number(msg.id)===version()&&holder.querySelector("[data-gp-current]"))holder.replaceChildren();
    if(msg&&Number(msg.id)>version()){
      latest=msg;
      modal.close();holder.replaceChildren();draft=null;
    }
    controls();
  }
  function saved(code,subtotal){
    try{
      const key="ghost_mis_pedidos_v1";
      const prev=list(JSON.parse(localStorage.getItem(key)||"[]")).filter(x=>x.codigo!==code);
      localStorage.setItem(key,JSON.stringify([{codigo:code,fecha:new Date().toISOString(),total:subtotal},...prev].slice(0,5)));
    }catch(_){/* El código también queda en el hilo. */}
  }
  function call(action,data={},previous=version()){
    return rpc("ghost_chat_pedido",{p_conversacion:thread(),p_accion:action,p_anterior:previous,p_datos:data});
  }
  async function send(action,data,previous){
    if(!thread()||busy)return;
    if(previous!==version()){problem("El pedido cambió. Revisa el último mensaje.");return;}
    const token=epoch;
    busy=true;controls();
    const buttons=[...document.querySelectorAll(".gp button:not(:disabled)")];
    for(const b of buttons)b.disabled=true;
    try{
      const result=await call(action,data,previous);
      if(token!==epoch)return;
      if(!result?.id)throw Error();
      if(action==="confirmar"&&result.codigo)saved(result.codigo,latest?.pedido?.subtotal||0);
      modal.close();draft=null;holder.replaceChildren();
      await refresh();if(token===epoch)scrollBottom();
    }catch(e){
      if(token!==epoch)return;
      const msg=e?.code==="22023"?e.message:e?.code==="42501"?"Pedidos no disponibles en este chat.":"No pudimos verificar el pedido. Revisa el chat antes de reintentar.";
      problem(msg);refresh();
    }finally{
      if(token===epoch){busy=false;for(const b of buttons)b.disabled=false;controls();}
    }
  }
  function total(doc){
    const v=doc.entrega;
    const pending=doc.pendiente||(v&&v.domicilio==null);
    const box=el("div","gp-total");
    box.append(text(!v?"Productos":pending?"Subtotal conocido":"Total"),
      el("b","",cash(doc.subtotal+Number(v?.domicilio||0))));
    return box;
  }
  function shipping(v,edit){
    const wrap=el("div","gp-shipping"),row=el("div","gp-row");
    const local=v.entrega==="recoger";
    const info=el("div","gp-grow");
    info.append(el("strong","",local?"Para recoger":"Domicilio"),
      el("small","",[local?"En el local":v.direccion||"Indica la dirección",local?"":v.barrio,v.pago].filter(Boolean).join(" · ")));
    row.append(icon(local?"shop":"pin"),info,el("b","",local?"Sin costo":cash(v.domicilio)));
    if(edit){
      const change=button("",delivery,"gp-change","gear");
      change.setAttribute("aria-label","Editar entrega y pago");row.append(change);
    }
    wrap.append(row);
    if(v.notas)wrap.append(el("p","gp-note",v.notas));
    return wrap;
  }
  function step(value,onChange,name,min=0){
    const bar=el("div","gp-step");
    const minus=button("−",()=>onChange(value-1),"gp-adjust"),plus=button("+",()=>onChange(value+1),"gp-adjust");
    minus.setAttribute("aria-label","Quitar una unidad de "+name);plus.setAttribute("aria-label","Agregar una unidad de "+name);
    minus.disabled=value<=min;plus.disabled=value>=99;
    bar.append(minus,el("b","",value),plus);return bar;
  }
  function ticket(doc,edit=false){
    const s=doc.estado,outer=el("article","gp gp-ticket"+(staff?"":" gp-dark"));
    const title=edit?(staff?"Tomar pedido":"Mi pedido"):s==="confirmado"?"Pedido confirmado":
      s==="cambios"?"Cambios solicitados":s==="solicitado"?"Solicitud de pedido":staff?"Resumen enviado":"Tu pedido";
    const head=el("div","gp-head");head.append(icon("cart"),el("h3","",title),
      text(edit?"Borrador":doc.codigo||({propuesto:"Por confirmar",cambios:"Por ajustar",solicitado:"Por revisar"})[s],"gp-badge"));
    outer.append(head);
    if(doc.cambios)outer.append(el("p","gp-note",doc.cambios));
    if(!doc.items.length)outer.append(el("p","gp-note","Agrega productos de la carta para empezar."));
    for(const [i,item] of doc.items.entries()){
      const row=el("div","gp-row"),block=el("div","gp-grow");
      const id=item.plato_id.split("--")[0];
      block.append(el("strong","",item.plato),el("small","",(edit?"":item.cantidad+" × ")+(item.precio_unit?cash(item.precio_unit):"Precio por confirmar")));
      if(edit){
        const note=button(item.nota||"Añadir nota",()=>editNote(item),"gp-edit-note");
        note.setAttribute("aria-label","Editar nota de "+item.plato);block.append(note);
      }else if(item.nota)block.append(el("small","",item.nota));
      row.append(photo(doc.fotos?.[id]),block);
      if(edit){
        row.append(step(item.cantidad,n=>{
          if(!n)draft.items.splice(i,1);
          else{item.cantidad=n;item.subtotal=n*item.precio_unit;}
          drawDraft();
        },item.plato));
      }else row.append(el("b","",item.precio_unit?cash(item.subtotal):"—"));
      outer.append(row);
    }
    if(edit)outer.append(button("＋ Agregar producto",()=>browse(true),"gp-add"));
    if(doc.entrega)outer.append(shipping(doc.entrega,edit));
    outer.append(total(doc));
    if(doc.pendiente||doc.entrega?.domicilio===null)outer.append(el("p","gp-note","Hay valores por confirmar. Acuérdalos en el chat antes de continuar."));
    return outer;
  }
  function display(m,target){
    if(!m.pedido||version()!==Number(m.id))return false;
    const doc=m.pedido,card=ticket(doc),actions=el("div","gp-actions");
    card.dataset.gpCurrent="1";
    if(!staff&&doc.estado==="propuesto"){
      actions.append(button("Pedir cambios",()=>requestChange(m.id),"gp-btn gp-secondary"),
        button("Confirmar pedido",()=>confirmation(doc,m.id),"gc-primary"));
    }else if(doc.estado==="confirmado"){
      actions.append(text(staff?"Registrado en Pedidos":"El restaurante recibió tu pedido.","gp-note"));
    }else if(!staff)actions.append(text("Espera el resumen del restaurante para confirmar.","gp-note"));
    if(actions.childElementCount)card.append(actions);
    target.append(card);return true;
  }
  function requestChange(id){
    const body=el("div"),field=el("textarea");field.rows=3;field.maxLength=500;
    body.append(labeled("¿Qué quieres cambiar?",field));
    show("Pedir cambios",body,button("Enviar al restaurante",()=>{
      if(!field.value.trim()){field.focus();return;}
      send("cambios",{texto:field.value.trim()},Number(id));
    },"gc-primary","send"));field.focus();
  }
  function confirmation(doc,id){
    let prior={};
    try{prior=JSON.parse(localStorage.getItem("ghost_cliente_v1"))||{};}catch(_){}
    const body=el("div"),name=input(prior.nombre),phone=input(prior.telefono,10);
    name.autocomplete="name";phone.type="tel";phone.inputMode="numeric";phone.autocomplete="tel-national";
    body.append(labeled("Nombre",name),labeled("Celular de 10 dígitos",phone),shipping(doc.entrega),total(doc));
    if(doc.pendiente||doc.entrega.domicilio==null)body.append(el("p","gp-note","El total incluye solo los valores conocidos. Confirma los demás con el restaurante."));
    show("Confirmar pedido",body,button("Confirmar y enviar",()=>{
      const number=phone.value.replace(/\D/g,"");
      if(!name.value.trim()){problem("Escribe tu nombre.");name.focus();return;}
      if(!/^3\d{9}$/.test(number)){problem("Escribe un celular colombiano de 10 dígitos.");phone.focus();return;}
      send("confirmar",{nombre:name.value.trim(),telefono:number},Number(id));
    },"gc-primary","cart"));
  }
  function editNote(item){
    const field=input(item.nota,350),body=el("div");
    body.append(labeled("Observación (opcional)",field));
    show(item.plato,body,button("Guardar nota",()=>{
      item.nota=field.value.trim();modal.close();drawDraft();
    },"gc-primary"));
  }
  function drawDraft(){
    if(!draft)return;
    draft.subtotal=draft.items.reduce((n,i)=>n+i.cantidad*i.precio_unit,0);
    draft.pendiente=draft.items.some(i=>!i.precio_unit);
    const card=ticket(draft,true),actions=el("div","gp-actions");
    const submit=button(staff?"Enviar resumen":"Pedir por chat",()=>{
      if(staff&&draft.entrega.entrega!=="recoger"&&!draft.entrega.direccion.trim())return delivery();
      send(staff?"proponer":"solicitar",{items:draft.items,entrega:draft.entrega},draft.previous);
    },"gc-primary","send");
    submit.disabled=!draft.items.length||busy||!catalog.abierto;
    actions.append(button("Cancelar",()=>{draft=null;holder.replaceChildren();controls();},"gp-btn gp-secondary"),submit);
    card.append(actions);holder.replaceChildren(card);controls();scrollBottom();
  }
  function fee(mode,zone){
    return mode==="recoger"?0:catalog.tarifa??list(catalog.barrios).find(b=>b.n===zone)?.p??null;
  }
  function delivery(){
    const prev=draft.entrega,body=el("div"),mode=select([["domicilio","A domicilio"],["recoger","Para recoger"]],prev.entrega);
    const address=input(prev.entrega==="recoger"?"":prev.direccion,220);
    const zones=list(catalog.barrios),zone=zones.length?select([["","Selecciona el barrio"],...zones.map(b=>[b.n,b.n])],prev.barrio):input(prev.barrio,100);
    const pay=select([["Efectivo","Efectivo"],["Transferencia","Transferencia"]],prev.pago);
    const notes=input(prev.notas,500),charge=el("p","gp-note");
    const place=labeled("Dirección de entrega",address),area=labeled("Barrio",zone);
    const update=()=>{
      place.hidden=area.hidden=mode.value==="recoger";
      charge.textContent=place.hidden?"Recogida sin costo":"Domicilio · "+cash(fee(mode.value,zone.value));
    };
    mode.onchange=zone.onchange=update;update();
    body.append(labeled("Entrega",mode),place,area,charge,labeled("Forma de pago",pay),labeled("Observaciones (opcional)",notes));
    show("Entrega y pago",body,button("Guardar cambios",()=>{
      if(!place.hidden&&address.value.trim().length<3){problem("Indica la dirección de entrega.");address.focus();return;}
      if(!area.hidden&&zones.length&&!zone.value&&catalog.tarifa==null){problem("Selecciona el barrio para calcular el domicilio.");return;}
      draft.entrega={entrega:mode.value,direccion:place.hidden?"":address.value.trim(),barrio:area.hidden?"":zone.value.trim(),
        pago:pay.value,notas:notes.value.trim(),domicilio:fee(mode.value,zone.value)};
      modal.close();drawDraft();
    },"gc-primary"));
  }
  function sections(){
    const all=[];
    for(const key of ["desayuno","almuerzo"]){
      const m=catalog[key];
      if(!m?.activo||m.fecha&&m.fecha!==catalog.fecha)continue;
      const name=m.titulo||(key==="desayuno"?"Desayuno del día":"Almuerzo del día");
      all.push({sec:name,items:[{id:key+"-chat",n:name,p:Number(m.precio)||0,opciones:list(m.grupos),foto:m.foto,menu:true}]});
    }
    return all.concat(list(catalog.carta));
  }
  function options(item,section){
    const body=el("div"),choices=[],adds=[],extra=el("div","gp-options");
    const note=input("",350);note.placeholder="Ej. Sin cebolla";
    const intro=el("div","gp-row");intro.append(photo(item.foto),text(item.d||item.n,"gp-grow"));body.append(intro);
    let qty=1;
    const count=el("div","gp-count"),price=el("b"),add=button("Agregar al pedido",()=>{
      const result=build(true);
      if(!result)return;
      const line={...result,cantidad:qty,subtotal:result.precio_unit*qty,nota:note.value.trim()};
      const old=draft.items.find(i=>i.plato_id===line.plato_id&&i.plato===line.plato&&i.nota===line.nota&&i.precio_unit===line.precio_unit);
      if(old){
        if(old.cantidad+qty>99){problem("El máximo por producto es 99.");return;}
        old.cantidad+=qty;old.subtotal=old.cantidad*old.precio_unit;
      }else{
        if(draft.items.length>=100){problem("El máximo por pedido es 100 líneas.");return;}
        draft.items.push(line);
      }
      if(item.foto)draft.fotos[item.id]=item.foto;
      modal.close();drawDraft();
    },"gc-primary");
    const redraw=()=>{
      count.replaceChildren(step(qty,n=>{qty=n;redraw();},item.n,1),price);
      const chosen=build(false);
      price.textContent=chosen?.precio_unit?cash(chosen.precio_unit*qty):"Por confirmar";
    };
    function option(label,type,name,op){
      const line=el("label","gp-option"),check=el("input");
      check.type=type;check.name=name;check.disabled=!!op.agotado;
      const cost=Number(op.precio)||0;
      line.append(check,text(label,"gp-grow"),el("small","",op.agotado?"Agotado":cost?((item.menu?"":"+ ")+cash(cost)):""));
      check.onchange=redraw;
      return {line,check,op,cost};
    }
    const groups=list(item.opciones);
    groups.forEach((g,i)=>{
      const field=el("fieldset","gp-options");
      const required=!item.menu||g.obligatorio||list(g.opciones).some(o=>Number(o.precio)>0);
      field.append(el("legend","",g.nombre+(required?"":" (opcional)")));
      const opts=list(g.opciones).map(o=>option(o.n,item.menu&&g.tipo==="multiple"?"checkbox":"radio","group"+i,o));
      if(!required&&g.tipo!=="multiple"){
        const skip=option("Sin "+g.nombre.toLowerCase(),"radio","group"+i,{});
        skip.check.checked=true;field.append(skip.line);
      }
      for(const x of opts)field.append(x.line);
      const available=opts.filter(x=>!x.check.disabled);
      if(required&&available.length===1)available[0].check.checked=true;
      choices.push({g,i,opts,field,required});body.append(field);
    });
    for(const ad of list(section.adiciones)){
      const o=option(ad.n,"checkbox","extra",ad);adds.push(o);extra.append(o.line);
    }
    if(adds.length){extra.prepend(el("strong","","Adicionales"));body.append(extra);}
    function build(validate){
      let unit=Number(item.p)||0;
      const names=[],selected=[],values=new Map(),extras=[];
      for(const {g,i,opts,field,required} of choices){
        const cond=g.mostrarSi;
        field.hidden=!!(item.menu&&cond?.grupo&&cond?.valor&&values.get(cond.grupo)!==cond.valor);
        if(field.hidden)continue;
        const picked=opts.filter(x=>x.check.checked&&!x.check.disabled);
        if(!picked.length&&required&&validate){problem("Elige una opción en "+g.nombre+".");field.scrollIntoView({block:"nearest"});return null;}
        const vals=picked.map(x=>x.op.n);
        values.set(g.nombre,vals[0]);
        if(item.menu){
          selected.push({indice:i,grupo:g.nombre,valores:vals});
          names.push(vals.join(", ")||"Sin "+g.nombre.toLowerCase());
          for(const o of picked)if(o.cost>0)unit=o.cost;
        }else for(const o of picked){unit+=o.cost;names.push(o.op.n);}
      }
      for(const a of adds)if(a.check.checked){unit+=a.cost;extras.push(a.op.n);}
      const label=names.join(item.menu?" · ":", ");
      const variant=label+(extras.length?" mas "+extras.join(" "):"");
      return {plato_id:item.id+(!item.menu&&variant?"--"+slug(variant):""),
        plato:item.n+(label?" ("+label+")":"")+(extras.length?" + "+extras.join(" + "):""),
        precio_unit:unit,...(item.menu?{menu_selecciones:selected}:{})};
    }
    body.append(labeled("Observación (opcional)",note),count);
    const footer=el("div","gp-actions");footer.append(button("Volver",()=>browse(false),"gp-btn gp-secondary"),add);
    show(item.n,body,footer);redraw();
  }
  function browse(fresh){
    if(fresh)menuState={q:"",category:-1};
    const secs=sections(),body=el("div"),search=input(menuState.q,100);
    search.type="search";search.setAttribute("aria-label","Buscar producto");search.placeholder="Buscar producto";
    const rail=el("div","gp-categories"),results=el("div","gp-results");
    const filter=()=>{
      const q=normal(search.value.trim());menuState.q=search.value;
      results.replaceChildren();
      for(const [j,b] of [...rail.children].entries())b.setAttribute("aria-pressed",String(j===menuState.category+1));
      for(const [idx,sec] of secs.entries()){
        if(menuState.category>=0&&idx!==menuState.category)continue;
        const entries=list(sec.items).filter(it=>it?.n&&normal([it.n,it.d,sec.sec].join(" ")).includes(q));
        if(!entries.length)continue;
        results.append(el("h3","",sec.sec||"Productos"));
        for(const it of entries){
          const row=button("",()=>options(it,sec),"gp-row gp-product");
          const info=el("div","gp-grow");
          info.append(el("strong","",it.n),el("small","",it.agotado?"Agotado":
            (it.p>0?(it.opciones?.length?"Desde ":"")+cash(it.p):"Precio por confirmar")));
          row.disabled=!!it.agotado||!catalog.abierto;
          row.append(photo(it.foto),info,text(it.agotado?"—":"+","gp-plus"));results.append(row);
        }
      }
      if(!results.childElementCount)results.append(el("p","gp-note",q?"No encontramos ese producto.":"No hay productos disponibles."));
      results.scrollTop=0;
    };
    ["Todas",...secs.map(s=>s.sec||"Productos")].forEach((n,j)=>{
      const b=button(n,()=>{menuState.category=j-1;filter();b.scrollIntoView({block:"nearest",inline:"center"});},"gp-chip");
      rail.append(b);
    });
    search.oninput=()=>{menuState.category=-1;filter();rail.scrollLeft=0;};
    body.classList.add("gp-catalog");body.append(search,rail);
    if(!catalog.abierto)body.append(el("p","gp-note","El establecimiento está cerrado."));
    body.append(results);
    show("Carta · "+catalog.nombre,body,button("Volver al pedido",()=>{modal.close();drawDraft();},"gp-btn gp-secondary"));
    filter();
  }
  async function load(){
    const data=await call("carta");
    if(!data||data.id!==rest)throw Error("Carta no disponible");
    // Las mismas reglas de la carta pública (empaques, sabores y promos del día).
    const day=new Date(data.fecha+"T12:00:00Z").getUTCDay();
    return window.GhostNegocios.prepararCatalogo({...data,carta:list(data.carta),
      promo:{empaques:data.empaques}},day,cash);
  }
  async function open(){
    if(!thread()||busy)return;
    if(draft){holder.scrollIntoView({block:"end"});return;}
    if(!staff&&active()){
      let card=$("gcMessages").querySelector("[data-gp-current]");
      if(!card&&latest){const box=el("div");display(latest,box);card=box.firstChild;holder.replaceChildren(card);controls();}
      card?.scrollIntoView({block:"end"});return;
    }
    const token=epoch,previous=version();
    busy=true;controls();
    try{
      const data=await load();
      if(token!==epoch||previous!==version())return;
      catalog=data;lastLoad=Date.now();
      const doc=active();
      const v=doc?.entrega||{entrega:"domicilio",pago:"Efectivo",direccion:"",barrio:"",notas:""};
      draft={previous,items:list(doc?.items).map(i=>({...i})),fotos:{...doc?.fotos},cambios:doc?.cambios,
        entrega:staff?{...v,domicilio:fee(v.entrega,v.barrio)}:null};
      busy=false;drawDraft();
      if(!draft.items.length)browse(true);
      else if(!data.abierto)problem("El establecimiento está cerrado.");
    }catch(e){
      if(token===epoch){holder.hidden=false;problem("No se pudo abrir la carta. Intenta de nuevo.");}
    }finally{if(token===epoch){busy=false;controls();}}
  }
  // La siguiente selección usa la carta vigente. No recalcular silenciosamente un resumen enviado.
  async function reload(force=false){
    const token=epoch,current=draft;
    if(!current||busy||!isActive()||(!force&&Date.now()-lastLoad<25000))return;
    lastLoad=Date.now();
    try{
      const update=await load();if(token!==epoch||draft!==current||busy)return;
      if(JSON.stringify(catalog)===JSON.stringify(update))return;
      catalog=update;
      if(draft.entrega)draft.entrega.domicilio=fee(draft.entrega.entrega,draft.entrega.barrio);
      if(modal.open)modal.close();
      drawDraft();problem("La carta o la tarifa cambió. Revisa los productos antes de enviar.");
    }catch(_){/* El servidor siempre valida antes de emitir o confirmar. */}
  }
  take.addEventListener("click",open);
  modal.addEventListener("cancel",e=>{if(busy)e.preventDefault();});
  return {reset,sync,display,open,reload,previous:m=>{if(m&&Number(m.id)>version())latest=m;}};
};
