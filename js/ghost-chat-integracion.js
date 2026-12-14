/* Ghost Chat: enlaces de piloto, sin interceptar navegación ni pedidos. */
(function () {
  "use strict";
  const query=new URLSearchParams(location.search);
  if(query.get("ghost-chat")!=="piloto"||window.parent!==window)return;
  const isAdmin=/\/admin\.html$/.test(location.pathname);
  let launch,dialog,frame,activeRest,mode,unread=0,checking=false;
  const make=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;};
  function badge() {
    if(!launch)return;
    const label=isAdmin?(mode==="supervision"?"Supervisión Ghost Chat":"Mensajes"):"💬 Hablar con el restaurante";
    launch.textContent=label+(unread?" ("+unread+")":"");
  }
  function tell() {
    if(frame?.contentWindow)frame.contentWindow.postMessage({ghostChat:true,type:"visibility",active:!!dialog.open},location.origin);
  }
  function createDialog() {
    dialog=make("dialog","gc-launch-dialog");
    dialog.setAttribute("aria-label","Ghost Chat");
    const bar=make("div","gc-launch-bar");bar.append(make("span","","Ghost Chat"));
    const close=make("button","","Cerrar ×");close.type="button";close.addEventListener("click",()=>dialog.close());bar.append(close);
    frame=make("iframe");frame.title="Conversaciones de Ghost Chat";frame.referrerPolicy="same-origin";frame.addEventListener("load",tell);
    dialog.append(bar,frame);document.body.append(dialog);
    dialog.addEventListener("close",tell);
    addEventListener("message",event=>{
      if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.ghostChat!==true)return;
      if(event.data.type==="ready")tell();
      if(event.data.type==="unread"){unread=Math.max(0,Number(event.data.count)||0);badge();}
    });
  }
  function openChat() {
    if(!dialog)createDialog();
    if(!frame.getAttribute("src")) {
      const url=new URL("ghost-chat.html",location.href);
      url.searchParams.set("restaurante",activeRest);
      if(isAdmin)url.searchParams.set("modo",mode==="supervision"?"supervision":"aliado");
      frame.src=url.href;
    }
    if(!dialog.open)dialog.showModal();tell();
  }
  function resetFrame() {if(dialog?.open)dialog.close();if(frame)frame.removeAttribute("src");unread=0;badge();}
  function mountCustomer() {
    const root=document.getElementById("vistaCarta");if(!root)return;
    const onChange=()=>{
      const route=location.hash.match(/^#r=([^&]+)/i);
      const id=route?.[1]||"";
      const head=root.querySelector(".rest-head.carta-rest-head");
      if(id!=="atemporal"||root.hidden||!head){
        if(launch?.isConnected)launch.remove();
        if(activeRest){activeRest=null;resetFrame();}return;
      }
      activeRest="atemporal";mode="cliente";
      if(launch&&head.contains(launch))return;
      launch=make("button","gc-launch");launch.type="button";badge();
      launch.addEventListener("click",openChat);
      const host=head.querySelector(".rest-head__meta")||head;host.append(launch);
    };
    new MutationObserver(onChange).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden"]});
    addEventListener("hashchange",onChange);onChange();
  }
  async function panelAccess() {
    const panel=document.getElementById("vistaPanel");
    if(!panel||panel.hidden){if(launch?.isConnected)launch.remove();resetFrame();return;}
    if(checking)return;checking=true;
    try {
      const session=await window.Store.sesionActual();
      const profile=await window.Store.miPerfil();
      if(!session||!profile||profile.legado){if(launch?.isConnected)launch.remove();resetFrame();return;}
      let side;
      if(profile.rol==="admin")side="supervision";
      else if(profile.rol==="aliado"&&profile.restaurante_id==="atemporal") {
        const response=await fetch(SUPABASE_URL+"/rest/v1/rpc/ghost_chat_lado",{
          method:"POST",headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+session.access_token,"Content-Type":"application/json"},
          body:JSON.stringify({p_restaurante:"atemporal"}),cache:"no-store"
        });
        if(!response.ok)throw Error("Piloto no disponible");
        side=await response.json();
      }
      if(side!=="restaurante"&&side!=="supervision"){if(launch?.isConnected)launch.remove();resetFrame();return;}
      if(panel.hidden)return;
      if(mode!==side){resetFrame();mode=side;}
      activeRest="atemporal";
      if(launch?.isConnected)return;
      const anchor=document.querySelector('[data-tab="pedidos"]');
      if(!anchor)return;
      launch=make("button","tab gc-launch");launch.type="button";launch.setAttribute("aria-label",side==="supervision"?"Supervisión Ghost Chat":"Mensajes de Ghost Chat");
      badge();launch.addEventListener("click",openChat);anchor.after(launch);
    }catch(_){if(launch?.isConnected)launch.remove();resetFrame();}
    finally{checking=false;}
  }
  function init() {
    if(!isAdmin){mountCustomer();return;}
    const panel=document.getElementById("vistaPanel");if(!panel||!window.Store)return;
    new MutationObserver(panelAccess).observe(panel,{attributes:true,attributeFilter:["hidden"]});
    document.getElementById("btnSalir")?.addEventListener("click",resetFrame);
    panelAccess();
    setInterval(panelAccess,30000);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
