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
