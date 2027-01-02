loadOrders()
// Enlaces de la página actual: servicioghost.es/#r=atemporal abre esa carta.
const enlace=/^#r=([a-z0-9-]+)/i.exec(location.hash||'')
if(enlace&&storeIds.indexOf(enlace[1])>=0){storeId=storeIds.indexOf(enlace[1]);page='menu'}
else if(/^#pedido=/i.test(location.hash||'')&&records.length)page='orders'
draw()
remember()
checkChats()
setTimeout(readInboxes,1500)
setInterval(readInboxes,60000)
setInterval(()=>{if(!document.hidden&&['done','orders'].includes(page))checkOrders()},20000)
addEventListener('visibilitychange',()=>{if(!document.hidden){readInboxes();checkOrders()}})
checkOrders()
// App instalable: el mismo service worker de siempre (primero la red).
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})
}

  // Arranque: los mismos datos que usa la página actual (Store.listar y los
  // ajustes), con la copia del teléfono si la nube no responde.
  var main = document.querySelector("main");
  function sinConexion() {
    main.innerHTML = '<div class=empty><h2>No pudimos cargar los locales</h2><p>Revisa tu conexión o pide por WhatsApp.</p>' +
      '<a class=cta href="https://wa.me/' + (typeof WHATSAPP === "string" && WHATSAPP ? WHATSAPP : "573214286626") + '">WhatsApp de Servicios Ghost</a></div>';
  }
  async function arrancar() {
    var G = window.GhostComun;
    try {
      var res = await Promise.all([Store.listar({completarCartaPublica: true}), Store.leerAjustes()]);
      var lista = res[0], ajustes = res[1];
      if (Store.llegoDeLaNube && Store.llegoDeLaNube()) G.guardarCopia("locales", lista);
      if (ajustes) G.guardarCopia("ajustes", ajustes);
      else ajustes = G.leerCopia("ajustes", 7) || {};
      if (!(Store.llegoDeLaNube && Store.llegoDeLaNube())) lista = G.leerCopia("locales", 7) || lista;
      var D = window.GhostVitrina.armar(lista, ajustes);
      if (!D.stores.length) return sinConexion();
      document.documentElement.dataset.vitrina = "lista";
      iniciar(D);
    } catch (e) {
      console.error(e);
      sinConexion();
    }
  }
  arrancar();
})();
