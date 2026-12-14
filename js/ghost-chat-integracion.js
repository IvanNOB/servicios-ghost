/* Ghost Chat: carta y panel de Atemporal Coffee. */
(function () {
  "use strict";
  const query=new URLSearchParams(location.search);
  if(window.parent!==window)return;
  const pilot=query.get("ghost-chat")==="piloto";
  const isAdmin=/\/admin\.html$/.test(location.pathname);
  let launch,dialog,frame,activeRest,mode,unread=0,checking=false,retry=false;
  let pendingOrder=query.get("ghost-pedido")==="1";
  const make=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label)n.textContent=label;return n;};
  function badge() {
    if(!launch)return;
    const label=isAdmin?(mode==="supervision"?"Supervisión Ghost Chat":"Mensajes"):"💬 Hablar con el restaurante";
    launch.replaceChildren();if(!isAdmin){const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("class","gc-svg");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.8");svg.setAttribute("aria-hidden","true");p.setAttribute("d","M20 11a8 8 0 0 1-8 8 9 9 0 0 1-3-.5L4 20l1-4a8 8 0 1 1 15-5ZM8 11h1m3 0h1m3 0h1");svg.append(p);launch.append(svg,make("span","","Hablar con el restaurante"+(unread?" ("+unread+")":"")));}else launch.textContent=label+(unread?" ("+unread+")":"");
  }
  function tell() {
    if(frame?.contentWindow)frame.contentWindow.postMessage({ghostChat:true,type:"visibility",active:!!dialog.open},location.origin);
  }
  function createDialog() {
    dialog=make("dialog","gc-launch-dialog"+(isAdmin?"":" gc-dialog-customer"));
    dialog.setAttribute("aria-label","Ghost Chat");
    const bar=make("div","gc-launch-bar");bar.append(make("span","","Ghost Chat"));
    const close=make("button","","Cerrar ×");close.type="button";close.addEventListener("click",()=>dialog.close());bar.append(close);
    frame=make("iframe");frame.title="Conversaciones de Ghost Chat";frame.referrerPolicy="same-origin";frame.addEventListener("load",tell);
    dialog.append(bar,frame);document.body.append(dialog);
    dialog.addEventListener("close",()=>{
      tell();
      if(retry){retry=false;frame.removeAttribute("src");}
    });
    addEventListener("message",event=>{
      if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.ghostChat!==true)return;
      if(event.data.type==="ready")tell();
      if(!isAdmin&&event.data.type==="retry")retry=true;
      if(event.data.type==="unread"){unread=Math.max(0,Number(event.data.count)||0);badge();}
      if(!isAdmin&&event.data.type==="action"&&["pedido","carta"].includes(event.data.action)){dialog.close();goToExistingOrder(event.data.action==="pedido");}
      if(isAdmin&&event.data.type==="admin-tab"&&["pedidos","almuerzos","restaurantes","ajustes"].includes(event.data.tab)){const tab=document.querySelector(`[data-tab="${event.data.tab}"]`);if(tab&&!tab.hidden&&tab.getClientRects().length){dialog.close();tab.click();}}
    });
  }
  function openChat() {
    if(!dialog)createDialog();
    if(!frame.getAttribute("src")) {
      const url=new URL("ghost-chat.html",location.href);
      url.searchParams.set("restaurante",activeRest);
      if(isAdmin)url.searchParams.set("modo",mode==="supervision"?"supervision":"aliado");
      else if(!pilot)url.searchParams.set("acceso","invitado");
      frame.src=url.href;
    }
    if(!dialog.open)dialog.showModal();tell();
  }
  function resetFrame() {if(dialog?.open)dialog.close();if(frame)frame.removeAttribute("src");unread=0;badge();}
  function goToExistingOrder(order){const root=document.getElementById("vistaCarta");if(!root||root.hidden)return;const cart=document.getElementById("cartBar");if(order&&cart&&!cart.hidden&&cart.getClientRects().length){cart.click();return;}root.querySelector(".rest-head")?.scrollIntoView({block:"start",behavior:"smooth"});}
  function mountCustomer() {
    const root=document.getElementById("vistaCarta");if(!root)return;
    const onChange=()=>{
      const route=location.hash.match(/^#r=([^&]+)/i);
      const id=route?.[1]||"";
      const head=root.querySelector(".rest-head.carta-rest-head");
      if(id!=="atemporal"||root.hidden||!head){
        document.body.classList.remove("gc-pilot-carta");if(launch?.isConnected)launch.remove();
        if(activeRest){activeRest=null;resetFrame();}return;
      }
      activeRest="atemporal";mode="cliente";document.body.classList.add("gc-pilot-carta");
      if(pendingOrder){pendingOrder=false;const u=new URL(location.href);u.searchParams.delete("ghost-pedido");history.replaceState(history.state,"",u.href);requestAnimationFrame(()=>goToExistingOrder(true));}
      if(launch?.isConnected&&head.nextElementSibling===launch)return;
      launch=make("button","gc-launch gc-carta-launch");launch.type="button";badge();
      launch.addEventListener("click",openChat);
      head.after(launch);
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
      if(profile.rol==="admin"&&pilot)side="supervision";
      else if(profile.rol==="aliado"&&profile.restaurante_id==="atemporal") {
        const response=await fetch(SUPABASE_URL+"/rest/v1/rpc/ghost_chat_lado",{
          method:"POST",headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+session.access_token,"Content-Type":"application/json"},
          body:JSON.stringify({p_restaurante:"atemporal"}),cache:"no-store"
        });
        if(!response.ok)throw Error("Chat no disponible");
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
