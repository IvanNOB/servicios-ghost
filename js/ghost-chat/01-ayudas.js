/* Ghost Chat — mensajería y pedidos entre el cliente y su restaurante. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const modo = qs.get("modo") === "aliado" ? "restaurante" : qs.get("modo") === "supervision" ? "supervision" : "cliente";
  const rest = qs.get("restaurante") || "atemporal";
  const standaloneStaff = modo==="restaurante" && qs.get("acceso")==="piloto";
  const guest=modo==="cliente" && qs.get("acceso")==="invitado";
  const independentLogin = modo==="cliente" || standaloneStaff;
  const origin = location.origin;
  const embedded = window.parent !== window;
  let active = !embedded, sb, user, conv, channel, timer, heartbeatAt = 0, present = false, generation = 0;
  let rows = [], messages = new Map(), rendered = "", receipt = 0, lastUnread = 0;
  let refreshing = false, again = false, older = true, sending = false, selectedFile = null, attempt = null;
  const time = new Intl.DateTimeFormat("es-CO", { timeZone:"America/Bogota", hour:"numeric", minute:"2-digit" });
  const date = new Intl.DateTimeFormat("es-CO", { timeZone:"America/Bogota", day:"numeric", month:"short", hour:"numeric", minute:"2-digit" });
  const signed = new Map();
  const status = msg => { const n=$("gcStatus"); if(n.textContent!==msg)n.textContent=msg;n.dataset.normal=String(msg==="Conectado · mensajes privados"); };
  const icon = name => { const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),u=document.createElementNS(ns,"use");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("class","gc-svg");s.setAttribute("fill","none");s.setAttribute("stroke","currentColor");s.setAttribute("stroke-width","1.8");s.setAttribute("stroke-linecap","round");s.setAttribute("stroke-linejoin","round");s.setAttribute("aria-hidden","true");u.setAttribute("href","#gc-i-"+name);s.append(u);return s; };
  let restaurantName="Restaurante", restaurantLogo="assets/inicio/ghost.webp";
  const presence = (node,on,text) => {node.dataset.online=String(on);node.textContent=text;};
  function menuURL(order=false){const u=new URL("index.html",location.href);if(!guest&&(modo==="cliente"||standaloneStaff))u.searchParams.set("ghost-chat","piloto");if(order)u.searchParams.set("ghost-pedido","1");u.hash="r="+rest;return u.href;}
  function visitMenu(order=false){if(embedded){messageParent({type:"action",action:order?"pedido":"carta"});}else location.assign(menuURL(order));}
  function avatar(side,mine=false){const a=el("span","gc-avatar gc-initials gc-message-avatar"+(side==="restaurante"?" gc-coffee-avatar":""));a.setAttribute("aria-hidden","true");a.append(icon(side==="restaurante"?"coffee":"user"));return a;}
  function setWorkspace(ready){document.body.classList.toggle("gc-ready",ready);}
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const initials = name => String(name || "Cliente").trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join("").toUpperCase();
  const fmt = (value, format=time) => { const d=new Date(value);return value&&!isNaN(+d)?format.format(d):""; };
  const messageParent = data => { if(embedded) parent.postMessage({ghostChat:true,...data},origin); };
  const permitted = () => active && document.visibilityState === "visible";
  const atBottom = () => { const h=$("gcHistory"); return h.scrollHeight-h.clientHeight-h.scrollTop<45; };
  function scrollBottom() { const h=$("gcHistory"); h.scrollTop=h.scrollHeight; }
  function unread(value) {
    lastUnread = value;
    $("gcNavUnread").hidden=value===0;$("gcNavUnread").textContent=String(value);
    messageParent({type:"unread",count:value});
    document.title = (value ? "("+value+") " : "")+"Ghost Chat · Servicios Ghost";
  }
  async function rpc(name,args={}) {
    const r=await sb.rpc(name,args);
    if(r.error) throw r.error;
    return r.data;
  }
  const pedidos = (guest || (modo==="restaurante" && !standaloneStaff)) && window.GhostPedidos
    ? window.GhostPedidos({$, rpc, el, icon, rest, modo, safeLogo, refresh, scrollBottom, thread:()=>conv,
        isActive:permitted}) : null;
  function clearPrivate() {
    pedidos?.reset();
    generation++;
    if(timer) clearInterval(timer);
    timer=null;
    if(channel) { sb.removeChannel(channel);channel=null; }
    conv=null;rows=[];messages.clear();signed.clear();rendered="";receipt=0;lastUnread=0;heartbeatAt=0;
    selectedFile=null;attempt=null;
    $("gcMessages").replaceChildren();$("gcList").replaceChildren();$("gcStats").replaceChildren();
    $("gcName").textContent="";$("gcPresence").textContent="";$("gcText").value="";$("gcPhoto").value="";
    $("gcAttachment").hidden=true;$("gcWorkspace").hidden=true;$("gcThread").hidden=true;$("gcSupervision").hidden=true;$("gcEmpty").hidden=true;$("gcEmojiPanel").hidden=true;setWorkspace(false);
    unread(0);
  }
  function unavailable(msg) { clearPrivate();status(msg); }
  function safeLogo(value) {
    try { if(!value)return "assets/inicio/ghost.webp";const u=new URL(value,location.href);return u.origin===origin || u.origin===new URL(SUPABASE_URL).origin?u.href:"assets/inicio/ghost.webp"; }
    catch (_) { return "assets/inicio/ghost.webp"; }
  }
  function renderList() {
    const search=$("gcSearch").value.trim().toLocaleLowerCase("es");
    const only=$("gcPending").checked;
    const list=$("gcList");
    $("gcInboxCount").textContent=String(rows.length);$("gcPendingCount").textContent=String(rows.filter(r=>Number(r.sin_leer)>0).length);$("gcAll").setAttribute("aria-pressed",String(!only));
    list.replaceChildren();
    const visible=rows.filter(r=>String(r.nombre).toLocaleLowerCase("es").includes(search)&&(!only||Number(r.sin_leer)>0));
    if(!visible.length){list.append(el("p","gc-status","No hay conversaciones"+(only?" sin leer":"")+"."));return;}
    for(const r of visible) {
      const b=el("button","gc-conv");b.type="button";b.setAttribute("aria-current",String(conv===r.id));
      const face=el("span","gc-avatar gc-initials");face.append(icon("user"));face.setAttribute("aria-hidden","true");b.append(face);
      const body=el("span","gc-conv-body");body.append(el("strong","",r.nombre),el("small","",r.ultimo||"Conversación nueva"));
      const meta=el("span","gc-conv-meta");meta.append(el("span","",fmt(r.ultimo_en,date)));
      if(Number(r.sin_leer)>0)meta.append(el("span","gc-badge",String(r.sin_leer)));
      b.append(body,meta);b.addEventListener("click",()=>selectThread(r.id));list.append(b);
    }
  }
  async function loadPhoto(path,img,threadGeneration) {
    try {
      let url=signed.get(path);
      if(!url||url.until<Date.now()+10000) {
        const result=await sb.storage.from("ghost-chat").createSignedUrl(path,60);
        if(result.error)throw result.error;
        url={url:result.data.signedUrl,until:Date.now()+60000};
        if(threadGeneration!==generation)return;
        signed.set(path,url);
      }
      if(threadGeneration===generation&&img.isConnected)img.src=url.url;
    }catch(_){if(img.isConnected)img.alt="Fotografía no disponible. Recarga el chat.";}
  }
  function renderThread(forceBottom=false) {
    const r=rows.find(x=>x.id===conv);if(!r)return;
    const own=modo==="cliente"?Number(r.restaurante_leido):Number(r.cliente_leido);
    const sorted=Array.from(messages.values()).sort((a,b)=>Number(a.id)-Number(b.id));
    const signature=JSON.stringify([own,sorted.map(m=>[m.id,m.texto,m.foto])]);
    const list=$("gcMessages");
    if(signature===rendered)return;
    const h=$("gcHistory");const bottom=forceBottom||atBottom(),previous=h.scrollTop;
    rendered=signature;list.replaceChildren();
    if(!sorted.length)list.append(el("p","gc-thread-empty","Envía tu primer mensaje. Estás en una conversación privada con el restaurante."));
    const g=generation;let lastDay="";const dayFormat=new Intl.DateTimeFormat("es-CO",{timeZone:"America/Bogota",day:"numeric",month:"long",year:"numeric"});
    pedidos?.sync(sorted);
    for(const m of sorted) {
      const mine=m.lado===modo;
      const day=fmt(m.creado_en,dayFormat);if(day&&day!==lastDay){list.append(el("div","gc-date-chip",day));lastDay=day;}
      if(pedidos?.display(m,list))continue;
      const row=el("div","gc-message-row"+(mine?" gc-row-own":""));row.append(avatar(m.lado,mine));
      const item=el("article","gc-message"+(mine?" gc-own":""));row.append(item);list.append(row);
      if(m.texto)item.append(el("p","",m.texto));
      if(m.foto) {
        const img=el("img");img.alt="Fotografía adjunta";img.decoding="async";item.append(img);
        // Resolver solo desde el bucket privado; nunca interpretar texto como HTML.
        loadPhoto(m.foto,img,g);
      }
      const meta=el("span","gc-message-meta",fmt(m.creado_en,time));
      if(mine){const read=Number(m.id)<=own;const mark=el("span","gc-receipt",read?"✓✓":"✓");mark.dataset.read=String(read);mark.setAttribute("aria-label",read?"Leído":"Enviado");mark.title=read?"Leído":"Enviado";meta.append(mark);}item.append(meta);
    }
    $("gcOlder").hidden=!older||!sorted.length;
    if(bottom)scrollBottom();else h.scrollTop=previous;
  }
  async function markRead() {
    if(!conv||!permitted()||$("gcThread").hidden||!atBottom()||!rows.some(r=>r.id===conv))return;
    const id=Math.max(0,...Array.from(messages.values()).filter(m=>m.lado!==modo).map(m=>Number(m.id)));
    if(id<=receipt)return;
    const target=conv,g=generation;
    try {await rpc("ghost_chat_leer",{p_conversacion:target,p_hasta:id});if(g===generation&&conv===target)receipt=Math.max(receipt,id);}
    catch(_){/* La próxima actualización reintenta. */}
  }
  async function getMessages(target,before) {
    let q=sb.from("ghost_chat_mensajes").select("id,conversacion_id,lado,texto,foto,creado_en,pedido").eq("conversacion_id",target).order("id",{ascending:false}).limit(50);
    if(before!==undefined)q=q.lt("id",before);
    const r=await q;if(r.error)throw r.error;return r.data||[];
  }
  async function getNewMessages(target,after) {
    const result=await sb.from("ghost_chat_mensajes").select("id,conversacion_id,lado,texto,foto,creado_en,pedido").eq("conversacion_id",target).gt("id",after).order("id",{ascending:true}).limit(50);
    if(result.error)throw result.error;return result.data||[];
  }
  async function refresh() {
    if(!user||modo==="supervision")return;
    if(refreshing){again=true;return;}
    refreshing=true;
    const g=generation;
    try {
      const side=await rpc("ghost_chat_lado",{p_restaurante:rest});
      if(g!==generation)return;
      if(side!==modo){unavailable("El acceso al chat ya no está disponible.");return;}
      const inbox=await rpc("ghost_chat_bandeja",{p_restaurante:rest});
      if(g!==generation)return;
      rows=inbox||[];
      const sum=rows.reduce((n,r)=>n+Number(r.sin_leer||0),0);
      if(sum>lastUnread&&!permitted())status("Tienes mensajes nuevos.");
      unread(sum);
      if(modo==="restaurante")renderList();
      if(conv && !rows.some(r=>r.id===conv)) {unavailable("Esta conversación ya no está disponible.");return;}
      if(conv) {
        const target=conv;
        if(!messages.size) {
          const latest=await getMessages(target);
          if(g!==generation||target!==conv)return;
          older=latest.length===50;
          for(const m of latest)messages.set(m.id,m);
          if(pedidos && older && !latest.some(m=>m.pedido)){
            const prev=await sb.from("ghost_chat_mensajes").select("id,conversacion_id,lado,texto,creado_en,pedido")
              .eq("conversacion_id",target).not("pedido","is",null).order("id",{ascending:false}).limit(1);
            if(g!==generation||target!==conv)return;
            if(prev.error){messages.clear();throw prev.error;}
            pedidos.previous(prev.data?.[0]);
          }
        } else {
          // No perder mensajes aunque lleguen más de cincuenta entre dos sincronizaciones.
          for(let page=0;page<10;page++) {
            const cursor=Math.max(...Array.from(messages.keys()).map(Number));
            const latest=await getNewMessages(target,cursor);
            if(g!==generation||target!==conv)return;
            for(const m of latest)messages.set(m.id,m);
            if(latest.length<50)break;
          }
        }
        renderThread();
        pedidos?.reload();
        await markRead();
      }
      if(Date.now()-heartbeatAt>20000) {
        heartbeatAt=Date.now();
        if(document.visibilityState==="visible")present=await rpc("ghost_chat_latido",{p_restaurante:rest});
        if(g!==generation)return;
        if(modo==="cliente")presence($("gcPresence"),present,present?"En línea":"No conectado recientemente");
        else presence($("gcStaffPresence"),present,present?"En línea":"Conectando…");
      }
      if(g===generation)status(navigator.onLine?"Conectado · mensajes privados":"Sin conexión");
    } catch(err) {
      if(g!==generation)return;
      if(String(err?.code)==="42501"){unavailable("Acceso al chat no autorizado.");return;}
      status("No pudimos sincronizar. Se reintentará al recuperar la conexión.");
    } finally {
      refreshing=false;
      if(again){again=false;queueMicrotask(refresh);}
    }
  }
  function selectThread(id) {
    if(!rows.some(r=>r.id===id))return;
    pedidos?.reset();conv=id;messages.clear();rendered="";receipt=0;older=true;selectedFile=null;attempt=null;
    $("gcText").value="";$("gcPhoto").value="";$("gcAttachment").hidden=true;
    const r=rows.find(x=>x.id===id);
    $("gcName").textContent=r.nombre;$("gcLogo").hidden=true;$("gcAvatar").hidden=false;$("gcAvatar").replaceChildren(icon("user"));
    $("gcEmpty").hidden=true;presence($("gcPresence"),false,"Cliente · conversación privada");
    $("gcThread").hidden=false;$("gcWorkspace").classList.add("gc-thread-open");$("gcBack").hidden=false;
    $("gcMessages").replaceChildren();renderList();refresh();
  }
  async function startRealtime() {
    const g=generation;
    try {
      const session=await sb.auth.getSession();
      if(session.error)throw session.error;
      if(!session.data?.session?.access_token)throw Error("Sesión no disponible");
      await sb.realtime.setAuth(session.data.session.access_token);
    } catch (_) {
      if(g===generation)status("Sin conexión en tiempo real; sincronizando mensajes.");
    }
    if(g!==generation)return;
    channel=sb.channel("ghost-chat-"+crypto.randomUUID())
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"ghost_chat_mensajes"},refresh)
      .on("postgres_changes",{event:"UPDATE",schema:"public",table:"ghost_chat_conversaciones"},refresh)
      .subscribe();
    timer=setInterval(refresh,5000);
  }
  async function guestSession() {
    const response=await fetch(SUPABASE_URL+"/functions/v1/ghost-chat-invitado?restaurante="+encodeURIComponent(rest),{
      method:"POST",headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY,"X-Ghost-Chat-Key":SUPABASE_ANON_KEY},cache:"no-store"
    });
    if(!response.ok)throw Error("No pudimos abrir el chat. Intenta de nuevo en un momento.");
    const tokens=await response.json();
    const login=await sb.auth.setSession(tokens);
    if(login.error)throw login.error;
    return login.data.session;
  }
