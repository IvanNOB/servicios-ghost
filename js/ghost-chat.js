/* Ghost Chat — mensajería humana, sin relación con carrito o pedidos. */
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const qs = new URLSearchParams(location.search);
  const modo = qs.get("modo") === "aliado" ? "restaurante" : qs.get("modo") === "supervision" ? "supervision" : "cliente";
  const rest = qs.get("restaurante") || "atemporal";
  const standaloneStaff = modo==="restaurante" && qs.get("acceso")==="piloto";
  const independentLogin = modo==="cliente" || standaloneStaff;
  const origin = location.origin;
  const embedded = window.parent !== window;
  let active = !embedded, sb, user, conv, channel, timer, heartbeatAt = 0, present = false, generation = 0;
  let rows = [], messages = new Map(), rendered = "", receipt = 0, lastUnread = 0;
  let refreshing = false, again = false, older = true, sending = false, selectedFile = null, attempt = null;
  const time = new Intl.DateTimeFormat("es-CO", { timeZone:"America/Bogota", hour:"numeric", minute:"2-digit" });
  const date = new Intl.DateTimeFormat("es-CO", { timeZone:"America/Bogota", day:"numeric", month:"short", hour:"numeric", minute:"2-digit" });
  const signed = new Map();
  const status = msg => { if ($("gcStatus").textContent !== msg) $("gcStatus").textContent = msg; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const initials = name => String(name || "Cliente").trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]).join("").toUpperCase();
  const fmt = (value, format=time) => { const d=new Date(value);return value&&!isNaN(+d)?format.format(d):""; };
  const messageParent = data => { if(embedded) parent.postMessage({ghostChat:true,...data},origin); };
  const permitted = () => active && document.visibilityState === "visible";
  const atBottom = () => { const h=$("gcHistory"); return h.scrollHeight-h.clientHeight-h.scrollTop<45; };
  function scrollBottom() { const h=$("gcHistory"); h.scrollTop=h.scrollHeight; }
  function unread(value) {
    lastUnread = value;
    messageParent({type:"unread",count:value});
    document.title = (value ? "("+value+") " : "")+"Ghost Chat · Servicios Ghost";
  }
  async function rpc(name,args={}) {
    const r=await sb.rpc(name,args);
    if(r.error) throw r.error;
    return r.data;
  }
  function clearPrivate() {
    generation++;
    if(timer) clearInterval(timer);
    timer=null;
    if(channel) { sb.removeChannel(channel);channel=null; }
    conv=null;rows=[];messages.clear();signed.clear();rendered="";receipt=0;lastUnread=0;heartbeatAt=0;
    selectedFile=null;attempt=null;
    $("gcMessages").replaceChildren();$("gcList").replaceChildren();$("gcStats").replaceChildren();
    $("gcName").textContent="";$("gcPresence").textContent="";$("gcText").value="";$("gcPhoto").value="";
    $("gcAttachment").hidden=true;$("gcWorkspace").hidden=true;$("gcThread").hidden=true;$("gcSupervision").hidden=true;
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
    list.replaceChildren();
    const visible=rows.filter(r=>String(r.nombre).toLocaleLowerCase("es").includes(search)&&(!only||Number(r.sin_leer)>0));
    if(!visible.length){list.append(el("p","gc-status","No hay conversaciones"+(only?" sin leer":"")+"."));return;}
    for(const r of visible) {
      const b=el("button","gc-conv");b.type="button";b.setAttribute("aria-current",String(conv===r.id));
      b.append(el("span","gc-avatar gc-initials",initials(r.nombre)));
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
    if(!sorted.length)list.append(el("p","gc-status","Empieza la conversación escribiendo un mensaje."));
    const g=generation;
    for(const m of sorted) {
      const mine=m.lado===modo;
      const item=el("article","gc-message"+(mine?" gc-own":""));
      if(m.texto)item.append(el("p","",m.texto));
      if(m.foto) {
        const img=el("img");img.alt="Fotografía adjunta";img.decoding="async";item.append(img);
        // Resolver solo desde el bucket privado; nunca interpretar texto como HTML.
        list.append(item);loadPhoto(m.foto,img,g);
      }
      const label=fmt(m.creado_en,date)+(mine?(Number(m.id)<=own?" · Leído ✓✓":" · Enviado ✓"):"");
      item.append(el("span","gc-message-meta",label));list.append(item);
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
    let q=sb.from("ghost_chat_mensajes").select("id,conversacion_id,lado,texto,foto,creado_en").eq("conversacion_id",target).order("id",{ascending:false}).limit(50);
    if(before!==undefined)q=q.lt("id",before);
    const r=await q;if(r.error)throw r.error;return r.data||[];
  }
  async function getNewMessages(target,after) {
    const result=await sb.from("ghost_chat_mensajes").select("id,conversacion_id,lado,texto,foto,creado_en").eq("conversacion_id",target).gt("id",after).order("id",{ascending:true}).limit(50);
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
      if(side!==modo){unavailable("Acceso al piloto no autorizado o desactivado.");return;}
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
        await markRead();
      }
      if(Date.now()-heartbeatAt>20000) {
        heartbeatAt=Date.now();
        if(document.visibilityState==="visible")present=await rpc("ghost_chat_latido",{p_restaurante:rest});
        if(g!==generation)return;
        if(modo==="cliente")$("gcPresence").textContent=present?"● En línea":"○ No conectado recientemente";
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
    conv=id;messages.clear();rendered="";receipt=0;older=true;selectedFile=null;attempt=null;
    $("gcText").value="";$("gcPhoto").value="";$("gcAttachment").hidden=true;
    const r=rows.find(x=>x.id===id);
    $("gcName").textContent=r.nombre;$("gcLogo").hidden=true;$("gcAvatar").hidden=false;$("gcAvatar").textContent=initials(r.nombre);
    $("gcPresence").textContent="Cliente del piloto";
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
  async function bootSession() {
    clearPrivate();status("Comprobando acceso…");
    const result=await sb.auth.getSession();
    user=result.data?.session?.user||null;
    $("gcLogin").hidden=true;
    if(!user) {
      if(independentLogin){$("gcLogin").hidden=false;status("Ingresa con tu cuenta de prueba.");}
      else status("Inicia sesión en el panel de Servicio Ghost y vuelve a abrir Mensajes.");
      return;
    }
    if(modo==="supervision") {
      const stats=await rpc("ghost_chat_supervision");
      $("gcSupervision").hidden=false;
      $("gcStats").replaceChildren(...(stats||[]).map(r=>el("p","",r.restaurante_id+" · "+(r.activo?"Activo":"Desactivado")+" · "+r.conversaciones+" conversaciones · "+r.mensajes+" mensajes")));
      status("Supervisión técnica · sin acceso a conversaciones");return;
    }
    const side=await rpc("ghost_chat_lado",{p_restaurante:rest});
    if(side!==modo){unavailable("Cuenta sin autorización para este piloto.");if(independentLogin){$("gcLogin").hidden=false;}return;}
    $("gcWorkspace").hidden=false;
    $("gcInbox").hidden=modo==="cliente";
    $("gcWorkspace").classList.toggle("gc-customer",modo==="cliente");
    $("gcSignOut").hidden=!independentLogin;
    $("gcPilotSignOut").hidden=!standaloneStaff;
    if(modo==="cliente") {
      conv=await rpc("ghost_chat_abrir",{p_restaurante:rest});
      const r=await sb.from("restaurantes").select("nombre,logo").eq("id",rest).single();
      if(r.error)throw r.error;
      $("gcName").textContent=r.data.nombre;$("gcLogo").src=safeLogo(r.data.logo);$("gcLogo").hidden=false;$("gcAvatar").hidden=true;
      $("gcThread").hidden=false;
    }
    await startRealtime();await refresh();
  }
  // Validación de tipo real + decodificación + recodificación sin metadatos.
  async function validatePhoto(file) {
    if(!file||file.size<1||file.size>5242880)throw Error("La fotografía debe pesar menos de 5 MB.");
    const header=new Uint8Array(await file.slice(0,16).arrayBuffer());
    const jpeg=header[0]===255&&header[1]===216&&header[2]===255;
    const png=[137,80,78,71,13,10,26,10].every((v,i)=>header[i]===v);
    const webp=String.fromCharCode(...header.slice(0,4))==="RIFF"&&String.fromCharCode(...header.slice(8,12))==="WEBP";
    if(!jpeg&&!png&&!webp)throw Error("Solo se aceptan fotografías JPEG, PNG o WebP válidas.");
    const image=await createImageBitmap(file);
    try {
      if(image.width*image.height>20000000||!image.width||!image.height)throw Error("La imagen es demasiado grande.");
      const scale=Math.min(1,1600/Math.max(image.width,image.height));
      const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
      const ctx=canvas.getContext("2d",{alpha:false});ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.85));
      if(!blob||blob.size>5242880)throw Error("No pudimos preparar la fotografía.");
      return blob;
    }finally{image.close();}
  }
  async function send(e) {
    e.preventDefault();if(sending||!conv)return;
    const text=$("gcText").value.trim();if(!text&&!selectedFile)return;
    const target=conv,g=generation,file=selectedFile;
    if(!attempt||attempt.target!==target||attempt.text!==text||attempt.file!==file)attempt={target,text,file,key:crypto.randomUUID(),path:null,uploaded:false};
    const a=attempt;sending=true;$("gcSend").disabled=true;$("gcPhoto").disabled=true;$("gcText").disabled=true;
    try {
      if(file&&!a.uploaded) {
        const blob=await validatePhoto(file);
        if(g!==generation||target!==conv)return;
        a.path=a.path||target+"/"+user.id+"/"+a.key+".jpg";
        const up=await sb.functions.invoke("ghost-chat-foto",{
          body:blob,headers:{"Content-Type":"image/jpeg","X-Ghost-Chat-Conversacion":target,"X-Ghost-Chat-Clave":a.key}
        });
        if(!up.error && up.data?.path!==a.path)throw Error("El servidor devolvió un adjunto inesperado.");
        if(up.error) {
          // Un timeout puede haber completado la carga; comprobar acceso al objeto antes de reintentar.
          const check=await sb.storage.from("ghost-chat").createSignedUrl(a.path,30);
          if(check.error)throw up.error;
        }
        a.uploaded=true;
      }
      if(g!==generation||target!==conv)return;
      await rpc("ghost_chat_enviar",{p_conversacion:target,p_texto:text,p_foto:a.path,p_clave:a.key});
      if(g!==generation||target!==conv)return;
      attempt=null;selectedFile=null;$("gcText").value="";$("gcPhoto").value="";$("gcAttachment").hidden=true;
      await refresh();scrollBottom();
    }catch(err){status(err instanceof Error?err.message:"No se pudo enviar. Conservamos tu mensaje para reintentar.");}
    finally{sending=false;$("gcSend").disabled=false;$("gcPhoto").disabled=false;$("gcText").disabled=false;}
  }
  $("gcLoginForm").addEventListener("submit",async e=>{
    e.preventDefault();const b=e.target.querySelector("button");b.disabled=true;
    try {const r=await sb.auth.signInWithPassword({email:$("gcEmail").value.trim(),password:$("gcPassword").value});if(r.error)throw r.error;$("gcPassword").value="";await bootSession();}
    catch(_){status("No pudimos iniciar sesión. Revisa tus credenciales y acceso de prueba.");}
    finally{b.disabled=false;}
  });
  async function signOut(){await sb.auth.signOut({scope:"local"});location.reload();}
  $("gcSignOut").addEventListener("click",signOut);
  $("gcPilotSignOut").addEventListener("click",signOut);
  $("gcSearch").addEventListener("input",renderList);$("gcPending").addEventListener("change",renderList);
  $("gcBack").addEventListener("click",()=>{$("gcWorkspace").classList.remove("gc-thread-open");$("gcThread").hidden=true;conv=null;messages.clear();rendered="";receipt=0;renderList();});
  $("gcOlder").addEventListener("click",async()=>{
    const target=conv,g=generation;if(!target||!messages.size)return;
    const before=Math.min(...Array.from(messages.values()).map(m=>Number(m.id)));const h=$("gcHistory"),oldHeight=h.scrollHeight,oldScroll=h.scrollTop;
    try {const result=await getMessages(target,before);if(g!==generation||target!==conv)return;older=result.length===50;for(const m of result)messages.set(m.id,m);renderThread();$("gcOlder").hidden=!older;h.scrollTop=oldScroll+h.scrollHeight-oldHeight;}
    catch(_){status("No se pudo cargar el historial anterior.");}
  });
  $("gcHistory").addEventListener("scroll",markRead);
  $("gcPhoto").addEventListener("change",()=>{selectedFile=$("gcPhoto").files[0]||null;attempt=null;$("gcAttachment").hidden=!selectedFile;$("gcAttachmentName").textContent=selectedFile?selectedFile.name:"";});
  $("gcRemovePhoto").addEventListener("click",()=>{selectedFile=null;attempt=null;$("gcPhoto").value="";$("gcAttachment").hidden=true;});
  $("gcComposer").addEventListener("submit",send);
  addEventListener("message",e=>{if(e.origin===origin&&e.source===parent&&e.data?.ghostChat===true&&e.data.type==="visibility"){active=!!e.data.active;if(active)refresh();}});
  document.addEventListener("visibilitychange",()=>{if(permitted())refresh();});
  addEventListener("online",refresh);
  addEventListener("pagehide",()=>{if(channel)sb.removeChannel(channel);if(timer)clearInterval(timer);});
  try {
    if(!/^[a-z0-9-]{1,80}$/.test(rest)||!window.supabase||typeof SUPABASE_URL!=="string"||typeof SUPABASE_ANON_KEY!=="string")throw Error("Configuración no disponible");
    const options=independentLogin?{auth:{storageKey:standaloneStaff?"ghost-chat-aliado-piloto-auth-v1":"ghost-chat-cliente-auth-v1",detectSessionInUrl:false}}:{auth:{detectSessionInUrl:false}};
    sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,options);
    sb.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){user=null;clearPrivate();status("Sesión cerrada.");}});
    messageParent({type:"ready"});
    bootSession().catch(()=>unavailable("Chat no disponible. Verifica la migración y el acceso del piloto."));
  }catch(_){status("No pudimos conectar Ghost Chat.");}
})();
