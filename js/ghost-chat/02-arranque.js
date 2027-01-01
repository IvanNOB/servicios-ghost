  async function bootSession() {
    clearPrivate();status("Comprobando acceso…");
    const result=await sb.auth.getSession();
    let session=result.data?.session;
    if(guest){
      status("Abriendo el chat del restaurante…");
      if(session && await rpc("ghost_chat_lado",{p_restaurante:rest})!=="cliente"){
        if(!await rpc("ghost_chat_acceder_invitado",{p_restaurante:rest}))session=null;
      }
      if(!session)session=await guestSession();
    }
    user=session?.user||null;
    $("gcLogin").hidden=true;
    if(!user) {
      if(independentLogin&&!guest){$("gcLogin").hidden=false;status("Ingresa con tu cuenta de prueba.");}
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
    if(side!==modo){unavailable("Esta cuenta no tiene acceso al chat.");if(independentLogin&&!guest){$("gcLogin").hidden=false;}return;}
    $("gcWorkspace").hidden=false;setWorkspace(true);
    $("gcWorkspace").classList.remove("gc-thread-open");
    $("gcInbox").hidden=modo==="cliente";$("gcNav").hidden=modo==="cliente";$("gcStaffTop").hidden=modo==="cliente";$("gcEmpty").hidden=modo==="cliente";$("gcCustomerActions").hidden=modo!=="cliente";$("gcCustomerBack").hidden=modo!=="cliente";$("gcAdminLinks").hidden=modo!=="restaurante"||!embedded||standaloneStaff;$("gcStaffMenu").hidden=modo!=="restaurante";$("gcOptions").hidden=guest||!independentLogin||modo!=="cliente";
    $("gcWorkspace").classList.toggle("gc-customer",modo==="cliente");
    $("gcStaffMenu").href=menuURL();$("gcMenu").href=menuURL();$("gcOrder").href=menuURL(true);$("gcLoginBack").href=menuURL();
    $("gcSignOut").hidden=!independentLogin;
    $("gcPilotSignOut").hidden=!standaloneStaff;
    if(modo==="cliente") {
      conv=await rpc("ghost_chat_abrir",{p_restaurante:rest});
      const r=await sb.from("restaurantes").select("nombre,logo").eq("id",rest).single();
      if(r.error)throw r.error;
      restaurantName=r.data.nombre;restaurantLogo=safeLogo(r.data.logo);$("gcName").textContent=restaurantName;$("gcLogo").src=restaurantLogo;$("gcLogo").hidden=false;$("gcAvatar").hidden=true;presence($("gcPresence"),false,"Conectando…");
      $("gcMap").href="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(restaurantName+" Cartagena del Chairá Caquetá Colombia");
      $("gcThread").hidden=false;
    }else{const r=await sb.from("restaurantes").select("nombre,logo").eq("id",rest).single();if(!r.error&&r.data){restaurantName=r.data.nombre;restaurantLogo=safeLogo(r.data.logo);$("gcStaffName").textContent=restaurantName;}}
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
  $("gcSearch").addEventListener("input",renderList);$("gcPending").addEventListener("change",renderList);$("gcAll").addEventListener("click",()=>{$("gcPending").checked=false;renderList();});
  $("gcCustomerBack").addEventListener("click",()=>visitMenu());
  $("gcMenu").addEventListener("click",e=>{e.preventDefault();visitMenu();});
  $("gcOrder").addEventListener("click",e=>{e.preventDefault();if(pedidos)pedidos.open();else visitMenu(true);});
  $("gcNavChat").addEventListener("click",()=>{if(conv)$("gcBack").click();else $("gcSearch").focus();});
  document.querySelectorAll("[data-gc-admin]").forEach(b=>b.addEventListener("click",()=>messageParent({type:"admin-tab",tab:b.dataset.gcAdmin})));
  $("gcEmoji").addEventListener("click",()=>{const panel=$("gcEmojiPanel");panel.hidden=!panel.hidden;$("gcEmoji").setAttribute("aria-expanded",String(!panel.hidden));});
  $("gcEmojiPanel").addEventListener("click",e=>{const b=e.target.closest("[data-gc-emoji]");if(!b)return;const input=$("gcText");const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;if(input.value.length-(end-start)+b.dataset.gcEmoji.length<=2000)input.setRangeText(b.dataset.gcEmoji,start,end,"end");$("gcEmojiPanel").hidden=true;$("gcEmoji").setAttribute("aria-expanded","false");input.focus();});
  $("gcBack").addEventListener("click",()=>{pedidos?.reset();$("gcWorkspace").classList.remove("gc-thread-open");$("gcThread").hidden=true;$("gcEmpty").hidden=false;conv=null;messages.clear();rendered="";receipt=0;renderList();});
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
    $("gcLoginIntro").textContent=standaloneStaff?"Gestiona las conversaciones de Atemporal Coffee. Esta cuenta solo tiene acceso al chat de prueba.":"Habla directamente con tu restaurante. Ingresa con tu cuenta de prueba autorizada.";
    $("gcLoginBack").href=menuURL();
    const options=independentLogin?{auth:{storageKey:standaloneStaff?"ghost-chat-aliado-piloto-auth-v1":guest?"ghost-chat-invitado-auth-v1":"ghost-chat-cliente-auth-v1",detectSessionInUrl:false}}:{auth:{detectSessionInUrl:false}};
    sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,options);
    sb.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){user=null;clearPrivate();status("Sesión cerrada.");}});
    messageParent({type:"ready"});
    bootSession().catch(()=>{
      unavailable("No pudimos abrir el chat. Ciérralo y vuelve a intentar.");
      if(guest)messageParent({type:"retry"});
    });
  }catch(_){status("No pudimos conectar Ghost Chat.");}
})();
