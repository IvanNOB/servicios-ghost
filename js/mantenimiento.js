/* Control de mantenimiento de la tienda. El rol se comprueba en Supabase. */
(function () {
  "use strict";
  var root=document.documentElement, screen=document.getElementById("ghostMaintenance"), banner=document.getElementById("ghostMaintenancePreview");
  var mode="checking", busy=false, known=false, active=false;
  window.GhostMaintenance={canOrder:function(){return mode==="public";},isPreview:function(){return mode==="preview";}};
  function show(next,msg){
    mode=next;root.dataset.ghostMaintenance=next;
    screen.hidden=next!=="blocked"&&next!=="error";
    screen.querySelector(".gm-kicker").hidden=next!=="blocked";
    banner.hidden=next!=="preview";
    screen.querySelector("[data-maint-title]").textContent=next==="checking"?"Preparando Servicios Ghost":next==="error"?"No pudimos conectar con la tienda":"Estamos mejorando para ti";
    screen.querySelector("[data-maint-message]").textContent=msg;
    screen.querySelector("[data-maint-retry]").hidden=next==="checking";
    // Si la tienda no abre (caída o mantenimiento), siempre queda WhatsApp.
    screen.querySelector("[data-maint-whatsapp]").hidden=next==="checking";
  }
  async function check(){
    if(busy)return;busy=true;
    try {
      var controller=new AbortController(), timer=setTimeout(function(){controller.abort();},8000);
      var response;
      try {response=await fetch(SUPABASE_URL+"/rest/v1/ajustes?select=valor&clave=eq.vitrina",{headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY},cache:"no-store",signal:controller.signal});}
      finally{clearTimeout(timer);}
      if(!response.ok)throw Error("No se pudo leer la configuración");
      var rows=await response.json();if(!Array.isArray(rows))throw Error("Configuración inválida");
      var cfg=rows[0]?.valor?.mantenimiento||{};
      known=true;active=cfg.activo===true;
      window.GhostComun.guardarCopia("abierta",!active);
      if(!active){show("public","");return;}
      var autorizado=false;
      try{
        var sesion=await window.Store.sesionActual();
        if(sesion){
          var perfil=await window.Store.miPerfil();
          autorizado=!!(perfil&&!perfil.legado&&(perfil.rol==="admin"||(perfil.rol==="aliado"&&perfil.restaurante_id)));
        }
      }catch(e){/* sin comprobación válida, no se abre la tienda */}
      show(autorizado?"preview":"blocked",cfg.mensaje||"Estamos realizando algunas modificaciones para ofrecerte una mejor experiencia. Volveremos pronto.");
    }catch(e){
      if(!known||active)show("error","No fue posible comprobar la disponibilidad. Intenta nuevamente en unos instantes.");
      // Si la última lectura confirmó tienda abierta, conserva el funcionamiento ante una caída puntual.
    }finally{busy=false;}
  }
  screen.querySelector("[data-maint-retry]").addEventListener("click",check);
  // Si hace poco estaba abierta, se entra de una vez y se comprueba por detrás.
  if(window.GhostComun.leerCopia("abierta",1)===true){known=true;show("public","");}
  else show("checking","Estamos comprobando la disponibilidad de la tienda.");
  check();setInterval(function(){if(!document.hidden)check();},60000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)check();});
})();
