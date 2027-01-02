/* ARCHIVO GENERADO: no editar. Edita las partes de js/vitrina-nueva/ y ejecuta node scripts/construir.mjs. */
/* =====================================================================
   Interfaz de Ivan (Servicios-Ghost-Vitrina.html) con los datos reales.
   ---------------------------------------------------------------------
   Las partes 02… son el código de su HTML tal cual; aquí solo se arman,
   desde la nube, las mismas listas que su HTML traía de muestra:
   stores, items, assets, popular y tariffs.
   ===================================================================== */
(function () {
  var G = window.GhostComun, N = window.GhostNegocios;
  var LOGO_GHOST = "assets/inicio/ghost.webp";
  var WHATSAPP_GHOST = typeof WHATSAPP === "string" && WHATSAPP ? WHATSAPP : "573214286626";
  var WHATSAPP_ATEMPORAL = "573232277727";

  // Elecciones del diseño de Ivan para cada local (nombre corto, foto de portada…).
  var NOMBRES_CORTOS = {"atemporal":"Atemporal Coffee","tricarne":"Tricarne","granizados-dbarrio":"Granizados D’Barrio","lucarnes":"Lucarnes","ricuras-de-nana":"Las Ricuras de Nana","croasan-bloom":"Croasan Bloom","doble-capricho":"Doble Capricho","zz-chicken-wings":"ZZ Chicken Wings","que-chingon":"Bien Chingón"};
  var ETIQUETAS = {"atemporal":"Atemporal","tricarne":"Tricarne","granizados-dbarrio":"D’Barrio","lucarnes":"Lucarnes","ricuras-de-nana":"Las Ricuras","croasan-bloom":"Croasan","doble-capricho":"Doble Capricho","zz-chicken-wings":"ZZ Wings","que-chingon":"Bien Chingón"};
  var PORTADAS = {"atemporal":"coleccion-acid-love-cdfv","granizados-dbarrio":"gd-mango-biche","lucarnes":"lu-papa-loca","croasan-bloom":"cb-jamon-queso","doble-capricho":"dc-bi-birriamen"};
  var CLASES = {"atemporal":"r0","tricarne":"r1"};
  var PORTADA_GRANDE = [
    {key:"dc-qb-familiar", label:"Combo<br>familiar", detail:"7 quesabirrias con consomé"},
    {key:"cb-jamon-queso", label:"Croasan de<br>jamón y queso", detail:"Con vegetales frescos"},
    {key:"lu-papa-loca", label:"Papa<br>loca", detail:"Carne, pollo y guacamole"},
    {key:"et-iced-manzana-ginger-dofv", label:"Manzana<br>Ginger", detail:"Manzana verde · 600 ml"},
  ];
  var DESAYUNOS = ["desayuno-h2xd","desayuno-cafe-2il6","morning-orange-oi9v","et-iced-naranja-ginger-panini-de-pollo-sencillo-bj66","panini-de-bbq-sencillo-coca-cola-x-650ml-vaso-rhwk","cb-jamon-queso","cb-sandwich-pollo"];
  var ALMUERZOS = ["lu-pechuga-gratinada","lu-tacos","lu-papa-loca","dc-bi-birriamen","dc-bu-burrito","tc-car-filete-pollo-haw","rn-ar-burguer","zz-al-4"];
  // Estados hechos con platos de la carta (texto del diseño de Ivan). Salen
  // después de los estados que el local publica en el panel.
  var ESTADOS_CARTA = [
    ["dc-bi-birriamen", "Birriamen", "Birria desmechada, cilantro, cebolla y un toque de limón."],
    ["dc-qb-familiar", "Combo familiar", "Siete quesabirrias, consomé de birria y salsa para compartir."],
    ["lu-ham-de-la-casa", "De la casa", "Carne y chorizo ahumados con maíz, tocineta y papas."],
    ["frappe-de-chocolate-1i8j", "Frappé de chocolate", "Café, crema chantilly y trocitos de brownie."],
    ["cb-jamon-queso", "Jamón y queso", "Nuestro croasan con jamón, queso y vegetales frescos."],
    ["gd-mango-biche", "Mango biche", "Granizado sin alcohol en tres tamaños."],
    ["tc-ham-sencilla", "Hamburguesa sencilla", "En pan o en plátano. ¿Cómo la prefieres?"],
    ["rn-ar-burguer", "Arepa burguer", "Con carne de hamburguesa, queso y huevo de codorniz."],
    ["zz-al-6", "Seis alitas", "Con papas a la francesa. Elige tu salsa en la carta."],
    ["qc-te-azteca", "Taco Azteca", "Carne desmechada, queso, tocineta doble y guacamole."],
  ];
  // Foto de cada local en la lista de Locales (diseño de Ivan); si no hay, su portada o su logo.
  var FOTOS_LOCALES = {"atemporal":"desayuno-h2xd","granizados-dbarrio":"gd-fresa-sandia"};
  var SUGERIDOS = {"atemporal":"panini-bbq-q9r5","tricarne":"tc-ham-sencilla","granizados-dbarrio":"gd-mango-biche","lucarnes":"lu-papa-loca","ricuras-de-nana":"rn-ar-burguer","croasan-bloom":"cb-jamon-queso","doble-capricho":"dc-qb-familiar","zz-chicken-wings":"zz-al-4","que-chingon":"qc-te-azteca"};

  function nombreCorto(r) { return NOMBRES_CORTOS[r.id] || String(r.nombre || "").replace(/^(Restaurante|Piqueteadero)\s+/i, ""); }
  function guiones(t) { return String(t || "").replace(/(\d)\s*-\s*(\d)/g, "$1–$2"); }
  function logoLiviano(url) {
    var nombre = (/\/fotos\/(?:.*\/)?([\w-]+)\.(?:jpe?g|png|webp)$/i.exec(url || "") || [])[1];
    return nombre && (window.LOGOS_LIVIANOS || []).indexOf(nombre) !== -1 ? "assets/logos/" + nombre + ".webp" : url;
  }
  function vitrinaActiva(a) {
    var v = a && a.vitrina;
    if (!v || !v.activo || !Array.isArray(v.ids) || !v.ids.length) return null;
    var ahora = Date.now();
    if (v.desde && ahora < Date.parse(v.desde)) return null;
    if ((!v.hasta && !v.gestionarCartas) || (v.hasta && !(ahora < Date.parse(v.hasta)))) return null;
    return v;
  }
  function diaColombia() {
    var d = new Intl.DateTimeFormat("en-US", {timeZone:"America/Bogota", weekday:"short"}).format(new Date());
    return ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(d);
  }

  // Locales que se ven hoy, en el orden de la vitrina (igual que la página actual).
  function localesVisibles(lista, ajustes) {
    var v = vitrinaActiva(ajustes), dia = diaColombia();
    var todos = lista.map(function (r) { return N.prepararCatalogo(r, dia, G.money); });
    var visibles = todos.filter(function (r) { return v ? v.ids.indexOf(r.id) !== -1 : r.visible !== false; });
    var orden = ajustes && ajustes.vitrina && ajustes.vitrina.orden;
    if (Array.isArray(orden) && orden.length) {
      var pos = new Map(orden.map(function (id, i) { return [id, i]; }));
      visibles.sort(function (a, b) { return (pos.has(a.id) ? pos.get(a.id) : orden.length) - (pos.has(b.id) ? pos.get(b.id) : orden.length); });
    }
    return visibles.filter(function (r) { return (r.carta || []).some(function (s) { return (s.items || []).length; }); });
  }

  // Empaques que el local cobra aparte (mismo criterio que la página actual y la base).
  function empaquesDe(r, it) {
    var c = r.promo && r.promo.empaques;
    if (r.id === "atemporal" || r.id === "granizados-dbarrio" || !c || !c.activo || (c.ids || []).indexOf(it.id) !== -1) return [];
    var propia = Object.prototype.hasOwnProperty.call(c.porProducto || {}, it.id);
    if (!propia && Array.isArray(c.productos) && c.productos.indexOf(it.id) === -1) return [];
    var permitidos = propia ? c.porProducto[it.id] : c.ids;
    return (r.carta || []).flatMap(function (s) { return s.items || []; }).filter(function (p) {
      return c.ids.indexOf(p.id) !== -1 && permitidos.indexOf(p.id) !== -1 && !p.agotado && Number(p.p) >= 0;
    }).map(function (p) { return {id: p.id, n: p.n, p: Number(p.p)}; });
  }

  function armar(lista, ajustes) {
    ajustes = ajustes || {};
    var locales = localesVisibles(lista, ajustes);
    var assets = {ghost: LOGO_GHOST}, stores = [], items = [], rests = [];
    locales.forEach(function (r, a) {
      var logo = logoLiviano(r.logo) || LOGO_GHOST;
      assets[logo] = logo;
      var secciones = (r.carta || []).filter(function (s) { return (s.items || []).length; });
      stores.push([r.nombre, guiones(r.tiempo || "Por confirmar"), r.cat || "", logo, secciones.map(function (s) { return s.sec; }), r.horario || null, r.desc || r.descripcion || ""]);
      rests.push(r);
      secciones.forEach(function (s, si) {
        s.items.forEach(function (it) {
          var foto = it.foto || "";
          if (foto) assets[foto] = foto;
          var opciones = (it.opciones || []).filter(function (g) { return g && (g.opciones || []).some(function (o) { return o.n && !o.agotado; }); }).map(function (g) {
            return {name: g.nombre, list: g.opciones.filter(function (o) { return o.n && !o.agotado; }).map(function (o) { return [o.n, Number(o.precio) || 0]; })};
          });
          var adiciones = r.id === "granizados-dbarrio" ? [] : (s.adiciones || []).filter(function (x) { return x && x.n && !x.agotado && !/^empaques?(?:$|:)/i.test(x.n); }).map(function (x) { return [x.n, Number(x.precio) || 0]; });
          var dedMax = it.ded && Number(it.ded.max) > 0 ? Math.min(500, Math.round(Number(it.ded.max))) : 0;
          items.push([it.n, foto, Number(it.p) || 0, si + 1, it.d || "", a, it.id, s.sec, opciones, !!it.agotado, dedMax > 0, N.llevaLicor(s.sec, it), adiciones, empaquesDe(r, it), dedMax]);
        });
      });
    });
    var indice = function (clave, rest) {
      return items.findIndex(function (x) { return x[6] === clave && (!rest || rests[x[5]].id === rest); });
    };
    var conFoto = function (i) { return i >= 0 && items[i][1] && !items[i][9]; };
    var populares = (Array.isArray(ajustes.populares) ? ajustes.populares : []).slice()
      .sort(function (a, b) { return (Number(b.veces) || 0) - (Number(a.veces) || 0); })
      .map(function (p) { return indice(p.item, p.rest); }).filter(conFoto)
      .filter(function (i, k, l) { return l.indexOf(i) === k; }).slice(0, 4);
    var horarios = ajustes.domicilios && Array.isArray(ajustes.domicilios.horarios) ? ajustes.domicilios.horarios : [];
    return {
      stores: stores, items: items, assets: assets, rests: rests,
      storeIds: rests.map(function (r) { return r.id; }),
      popular: populares,
      tariffs: horarios.filter(function (h) { return h && h.desde && h.hasta; }).map(function (h) { return {p: Number(h.p) || 0, desde: h.desde, hasta: h.hasta}; }),
      shortNames: rests.map(nombreCorto),
      shortLabels: rests.map(function (r) { return ETIQUETAS[r.id] || nombreCorto(r); }),
      storeClass: rests.map(function (r) { return CLASES[r.id] || ""; }),
      covers: rests.map(function (r) { var i = PORTADAS[r.id] ? indice(PORTADAS[r.id], r.id) : -1; return conFoto(i) ? i : -1; }),
      hero: PORTADA_GRANDE.map(function (h, k) { return {i: indice(h.key), label: h.label, detail: h.detail, cls: "slide" + k}; }).filter(function (h) { return conFoto(h.i); }),
      breakfast: DESAYUNOS.map(function (k) { return indice(k); }).filter(function (i) { return i >= 0; }),
      lunch: ALMUERZOS.map(function (k) { return indice(k); }).filter(function (i) { return i >= 0; }),
      suggested: rests.map(function (r) {
        var i = SUGERIDOS[r.id] ? indice(SUGERIDOS[r.id], r.id) : -1;
        return i >= 0 && !items[i][9] ? i : items.findIndex(function (x) { return x[5] === rests.indexOf(r) && !x[9]; });
      }),
      notes: rests.map(function (r) { return (N.NOTAS_CARTA || {})[r.id] || ""; }),
      whatsapp: rests.map(function (r) {
        if (r.id === "atemporal") return WHATSAPP_ATEMPORAL;
        return (window.Store && Store.normalizarWhatsapp ? Store.normalizarWhatsapp(r.whatsapp) : "") || WHATSAPP_GHOST;
      }),
      whatsappGhost: WHATSAPP_GHOST,
      barrios: (ajustes.domicilios && Array.isArray(ajustes.domicilios.barrios) ? ajustes.domicilios.barrios : []).filter(function (b) { return b && b.n; }).map(function (b) { return {n: String(b.n), p: Number(b.p) || 0}; }),
      transfer: rests.map(function (r) { return String(r.transferencia || "").trim(); }),
      stories: historias(rests).concat(ESTADOS_CARTA.map(function (e) {
        var i = indice(e[0]);
        return i >= 0 && !items[i][9] ? {a: items[i][5], i: i, dish: true, id: "carta-" + e[0], texto: e[1], caption: e[2], duracion: 10500} : null;
      }).filter(Boolean)),
      localPhotos: rests.map(function (r) { var i = FOTOS_LOCALES[r.id] ? indice(FOTOS_LOCALES[r.id], r.id) : -1; return conFoto(i) ? items[i][1] : ""; }),
    };
  }

  // Estados reales de cada local (los que el panel tiene activos ahora).
  function historias(rests) {
    var lista = [];
    rests.forEach(function (r, a) {
      (window.Store && Store.estadosActivos ? Store.estadosActivos(r.promo) : []).forEach(function (e) {
        lista.push({a: a, id: e.id, foto: e.foto, texto: e.texto || "", creado: e.creado || e.desde || "", duracion: (Number(e.duracion) || 5) * 1000});
      });
    });
    return lista;
  }

  window.GhostVitrina = {armar: armar};
// Inicio, locales y carta: el código del HTML de Ivan tal cual. Solo cambia de
// dónde salen las listas (D, armado con la nube en 01-datos.js).
function iniciar(D){
const {stores,items,assets,popular,tariffs,storeIds,shortNames,shortLabels,storeClass,covers,hero,breakfast,lunch,suggested,whatsapp}=D,storeNotes=D.notes
const paths={
 list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
 minus:'M5 12h14', close:'M6 6l12 12M18 6 6 18',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 card:'M2 5h20v14H2ZM2 10h20M6 15h4',
 edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
 
 filters:'M3 7h5m4 0h9M3 17h10m4 0h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
 search:'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 bag:'M4 7h16l1 14H3L4 7ZM9 10V5a3 3 0 0 1 6 0v5',
 fav:'M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z',
 pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 arrow:'M4 12h16m-6-6 6 6-6 6',next:'M9 6l6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',plus:'M5 12h14M12 5v14',
 grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
 burger:'M3 10a9 7 0 0 1 18 0ZM2 13l5 1 4-1 5 1 6-1M3 17h18q0 4-4 4H7q-4 0-4-4M9 7h.5M14 6h.5',
 pizza:'M3 6Q12 0 21 6l-9 16ZM5 9q7-4 14 0M10 11h.4M14 13h.4M11 16h.4',
 drink:'M5 7h14l-2 15H7ZM3 7h18M12 7l2-5h4M6 12q3-2 6 0t6 0',
 cake:'M3 12h18v8H3ZM3 12l11-7q6 1 7 7M3 16h18M13 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 receipt:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2ZM9 10h6M9 14h4',
 gift:'M3 8h18v5H3ZM5 13v8h14v-8M12 8v13M12 8C1 8 6-4 12 8c6-12 11 0 0 0',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7'}
const icon=k=>`<svg aria-hidden="true" class="ico-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`,
$=s=>document.querySelector(s),money=x=>'$'+x.toLocaleString('es-CO'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),
btn=(act,label,cls='',name='')=>`<button type=button class="${cls}" data-a="${act}" ${name?'aria-label="'+name+'"':''}>${label}</button>`;
const line=(a,b)=>`<div class=line><span>${a}</span><span>${b}</span></div>`,cta=(a,l,c='')=>btn(a,l,'cta '+c),
empty=(k,t)=>`<div class=empty>${icon(k)}<h2>${t}</h2>${cta('all','Explorar locales')}</div>`
let page='home',cat=0,q='',slide=0,storeId=0,id=0,qty=1,cart=[],fav=favoritosGuardados(),orders=[],gift=false,previous='home',origin='home',data=datosGuardados(),orderIndex=0
function heart(i){return btn('fav:'+i,icon('fav'),'heart '+(fav.has(i)?'active':''),(fav.has(i)?'Quitar de':'Añadir a')+' favoritos '+shops[i])}
const grid=(list,f)=>'<div class=grid>'+list.map(f).join('')+'</div>',section=(s,b='')=>'<div class=section><h2>'+s+'</h2>'+b+'</div>'
let localQ="", localMode=0,menuCat=0;
function localsView(){return '<div class=listing><div class=search>'+icon('search')+'<input type=search id=localQ placeholder="Busca un local o un plato" value="'+esc(localQ)+'" aria-label="Buscar locales"></div><div class=pills>'+['Todos','Más rápidos','Favoritos'].map((x,j)=>btn('mode:'+j,x,j===localMode?'chosen':'')).join('')+'</div><div id=directory>'+directory()+'</div></div>'}
let extras=[],editIndex=-1,storyIndex=0,records=[],trackStep=[],reviewValid=false
let cap=0,sort=0,showAll=false,rows=true,draft='',pending=null,toastTimer
const shops=stores.map(x=>x[0]),times=stores.map(x=>x[1]),tags=stores.map(x=>x[2]),locals=stores.map((_,j)=>j)
const ids=items.map((_,i)=>i),shop=i=>items[i][5],perShop=locals.map(a=>ids.filter(i=>shop(i)===a))
const lookup=key=>items.findIndex(x=>x[6]===key)
const featured=hero.map(h=>h.i)
const shopCover=a=>assets[covers[a]<0?stores[a][3]:items[covers[a]][1]]
const img=(i,c='')=>'<img class="'+c+(items[i][1]?'':' noPhoto')+'" src="'+assets[items[i][1]||stores[shop(i)][3]]+'" alt="'+esc(items[i][1]?items[i][0]:'Logo de '+shops[shop(i)])+'">'
const cats=['Todo','Rápida','Parrilla','Mexicana','Postres','Café'],fullCats=['Todo','Comida rápida','Parrilla','Mexicana','Helados y postres','Café']
const filters=[/.*/,/hamburgues|alitas|antoj|perros|arepas|doriloco|patacon|rapida|salchipapa|sushi|choripap|mazorcad|sandwich|tender/,/parrilla|asado|pechuga|carnes|picada|al barril/,/mexican|birria|taco|quesadilla|enchilad|burrito|chimis|totopo|chimichanga/,/postre|helado|oblea|dulce|merengon|paleta|mangonada|fresada|cuchareable|granizado|smoothie|frappe|frutas|gomitas/,/cafe|panader|panini|capuchin|capuccin|croasan/]
const textIndex=items.map((x,i)=>norm([x[0],shops[shop(i)],x[7],x[4],tags[shop(i)]].join(' ')))
const matchWords=(query,text)=>norm(query.trim()).split(/\s+/).every(w=>text.includes(w))
const backButton=()=>btn('back',icon('back'),'round','Volver'),badge=''
Object.assign(paths,{grill:'M3 10h18a9 8 0 0 1-18 0ZM9 18l-2 4M15 18l2 4M7 7Q4 5 7 2M12 7Q9 5 12 2M17 7Q14 5 17 2',taco:'M2 17Q2 6 12 6Q22 6 22 17ZM3 13Q1 11 4 9Q3 6 7 6Q10 2 13 5Q18 3 19 8M7 13h.3M12 10h.4M15 14h.4',coffee:'M3 8h14v5a7 6 0 0 1-14 0ZM17 9h2a3 3 0 0 1 0 6h-2M4 22h15M7 5V2M12 5V2',chat:'M21 11a9 9 0 0 1-13 8l-6 2 2-6A9 9 0 1 1 21 11ZM8 11h.1M12 11h.1M16 11h.1'})
const filterIcons=['grid','burger','grill','taco','cake','coffee']
function localTime(){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date())
 const val=k=>parts.find(x=>x.type===k).value
 return [val('hour')+':'+val('minute'),{Sun:'dom',Mon:'lun',Tue:'mar',Wed:'mie',Thu:'jue',Fri:'vie',Sat:'sab'}[val('weekday')]]
}
let [clock,weekday]=localTime()
const tarifaAhora=()=>tariffs.find(x=>x.desde<=x.hasta?clock>=x.desde&&clock<=x.hasta:clock>=x.desde||clock<=x.hasta)?.p
let tariff=tarifaAhora()
const statusAt=a=>{
 const h=stores[a][5]?.[weekday]
 if(!tariff||D.rests[a].abierto===false)return 'Cerrado'
 if(h?.abre&&h?.cierra&&(clock<h.abre||clock>=h.cierra))return 'Cerrado'
 return 'Ver carta'
}
const timeText=a=>/confirmar/i.test(times[a])?'Por confirmar':times[a]
function directory(){
 const list=locals.filter(a=>(localMode!==2||fav.has(a))&&perShop[a].some(i=>matchWords(localQ,textIndex[i])))
 if(localMode===1)list.sort((a,b)=>(parseInt(times[a])||999)-(parseInt(times[b])||999))
 return list.map(localCard).join('')||'<div class=empty><h2>'+(localMode===2?'Sin favoritos que coincidan':'Sin coincidencias')+'</h2>'+cta('resetLocal','Mostrar todos')+'</div>'
}
function logoPic(a,style=''){
 return '<img src="'+assets[stores[a][3]]+'" class="shopLogo '+style+'" alt="">'
}
function shopStatus(a){
 return '<div class=meta>'+icon('clock')+timeText(a)+(statusAt(a)==='Cerrado'?'<span class=closed>Cerrado</span>':'')+'</div>'
}
function restaurant(a){
 const picture='<img src="'+shopCover(a)+'" alt="">'
 return '<article class="card place '+storeClass[a]+'">'+btn('menu:'+a,'<div class=pic>'+picture+'</div><div class=info><b>'+shortNames[a]+'</b>'+shopStatus(a)+'</div>','','Ver carta de '+shops[a])+heart(a)+'</article>'
}
// Locales como en el video de Ivan: foto a la derecha, categoría, nombre con la
// última palabra en cursiva dorada, número de platos, tiempo y "Ver carta".
function nameHTML(a){
 const w=shortNames[a].split(' ');if(w.length<2)return esc(shortNames[a])
 const k=w.length>2&&/^(de|del|la|y)$/i.test(w[w.length-2])?w.length-2:w.length-1
 return esc(w.slice(0,k).join(' '))+' <em>'+esc(w.slice(k).join(' '))+'</em>'
}
function localCard(a){
 const foto=D.localPhotos[a]||shopCover(a),logo=!D.localPhotos[a]&&covers[a]<0
 return '<article class="localCard '+storeClass[a]+'">'+'<img class="localPhoto'+(logo?' isLogo':'')+'" src="'+foto+'" alt="" loading=lazy>'+
  '<div class=localInfo><small class=localTag>'+esc(tags[a])+'</small><h3>'+nameHTML(a)+'</h3><div class=meta>'+icon('receipt')+'<b>'+perShop[a].length+'</b>'+icon('clock')+timeText(a)+'</div>'+
  btn('menu:'+a,'Ver carta'+icon('arrow'),'seeCarta','Ver carta de '+shops[a])+'</div>'+heart(a)+'</article>'
}
function promo(){
 if(!featured.length)return ''
 const i=featured[slide],a=shop(i)
 const label=hero[slide].label,detail=hero[slide].detail
 return '<div class="night '+hero[slide].cls+'">'+img(i)+btn('item:'+i,'<span class=fromShop>'+logoPic(a)+shortNames[a]+'</span><span class=big>'+label+'</span><span class=tagline>'+detail+'</span><span class=cta>'+money(items[i][2])+icon('arrow')+'</span>','spot','Ver '+esc(items[i][0])+' por '+money(items[i][2]))+'<div class=dots>'+featured.map((_,j)=>btn('slide:'+j,'<i></i>',slide===j?'active':'','Promoción '+(j+1))).join('')+'</div></div>'
}
function menuView(){
 const a=storeId,available=perShop[a],sections=['Todo',...stores[a][4]]
 const hero='<div class="mast '+storeClass[a]+(covers[a]<0?' brandOnly':'')+'">'+(covers[a]<0?'':'<img src="'+shopCover(a)+'" alt="">')+'<div class=controls>'+backButton()+badge+heart(a)+'</div><div class=restaurantName>'+logoPic(a)+'<div><h1>'+shortNames[a]+'</h1><small>'+tags[a]+'</small></div></div><div class=timing>'+icon('clock')+timeText(a)+'<span></span>'+(tariff?'Domicilio '+money(tariff):'Domicilio por confirmar')+'</div></div>'
 const tabs=sections.map((t,j)=>btn('course:'+j,esc(t.split(' (')[0]),j===menuCat?'selected':'')).join('')
 const grouped=available.every(j=>!items[j][1])
 const choices=available.filter(j=>!menuCat||items[j][3]===menuCat)
 return '<div class=themenu>'+hero+chatLink(a)+'<div class=menuTabs>'+tabs+'</div>'+section(menuCat?esc(sections[menuCat].split(' (')[0]):grouped?esc(sections[1]):'La carta',viewSwitch())+(storeNotes[a]?'<p>'+esc(storeNotes[a])+'</p>':'')+products(choices,rows,grouped)+chatLink(a)+'</div>'
}
let limit=20
function pick(i,grouped=false){
 const [name,src,price,,desc,a,key,sect,opts,sold]=items[i],n=cart.reduce((s,x)=>s+(x.i===i?x.n:0),0)
 const displayName=grouped&&name.startsWith(sect.split(' (')[0]+' · ')?name.split(' · ')[1]:grouped&&sect.startsWith('Hamburguesas')&&name.startsWith('Hamburguesa ')?name[12].toUpperCase()+name.slice(13):name
 const category=grouped?'':page!=='menu'?'<small>'+shortNames[a]+'</small>':(!menuCat&&!name.toLowerCase().includes(sect.toLowerCase())&&(!src||name.length<10)?'<small>'+esc(sect.split(' (')[0])+'</small>':'')
 const caption='<span class=caption>'+category+'<b>'+esc(displayName)+'</b>'+(desc?'<span class=desc>'+esc(desc)+'</span>':'')+'<em>'+money(price)+'</em></span>'
 return '<article class="pick '+(storeIds[a]==='atemporal'?'shop0':'')+(sold?' sold':'')+(!src?' textOnly':'')+'">'+btn('item:'+i,(src?img(i):'')+caption,'look','Ver '+esc(name)+' por '+money(price))+(n?btn('cart',n+' en carrito','inBag','Ver carrito'):'')+(sold?'<span class=stock>Agotado</span>':btn('quick:'+i,icon('plus'),'fast','Agregar '+esc(name)))+'</article>'
}
function products(list,mode=rows,grouped=false){
 const heading=(i,pos)=>grouped&&pos&&items[i][3]!==items[list[pos-1]][3]?'<h2 class=nextCourse>'+esc(items[i][7])+'</h2>':''
 return '<div class="picks '+(mode?'rows':'grid')+'">'+list.slice(0,limit).map((i,pos)=>heading(i,pos)+pick(i,grouped)).join('')+'</div>'+(list.length>limit?cta('moreResults','Ver más productos · '+(list.length-limit)+' restantes','sub'):'')
}
function findItems(max=cap,order=sort){
 const list=ids.filter(i=>(!max||items[i][2]<=max)&&(!cat||filters[cat].test(norm(items[i][0]+' '+items[i][7]+' '+(storeIds[shop(i)]==='que-chingon'?'mexicana':''))))&&matchWords(q,textIndex[i]))
 if(order)list.sort((a,b)=>(order===1?1:-1)*(items[a][2]-items[b][2]))
 return list
}
function rail(list){return '<div class=rail>'+list.map(restaurant).join('')+'</div>'}
function results(){
 const filtered=!!(cap||sort||cat||q.trim()||showAll),match=findItems()
 const tabs='<div class=cats>'+cats.map((x,i)=>btn('cat:'+i,icon(filterIcons[i])+'<span>'+x+'</span>',cat===i?'active':'',fullCats[i])).join('')+'</div>'
 if(!filtered)return promo()+tabs+(posts.length?storyStrip():'')+(offers.length?promoStrip():'')+section('Locales destacados',btn('all','Ver los '+locals.length+' '+icon('next')))+rail(locals)+section('Lo más pedido',btn('catalog','Ver todo '+icon('next')))+products(popular,false)+section('Desayunos y almuerzos')+'<div class=mode>'+cta('breakfast','Desayunos','sub')+cta('lunch','Almuerzos','sub')+'</div>'+news()
 const criteria=[cap?'Hasta '+money(cap):'',sort?['','Menor precio','Mayor precio'][sort]:''].filter(Boolean).join(' · ')
 return tabs+'<div class=filterBar><small>'+(criteria||fullCats[cat])+'</small>'+btn('clear','Limpiar '+icon('close'))+'</div>'+(match.length?section(match.length+' producto'+(match.length===1?'':'s'),viewSwitch())+products(match)+section('Locales')+rail([...new Set(match.map(shop))]):'<div class=empty>'+icon('search')+'<h2>Sin resultados</h2>'+cta('clear','Limpiar búsqueda y filtros')+'</div>')
}
// Estados, promociones y cuenta: el código del HTML de Ivan con los estados reales.
Object.assign(paths,{
 bell:'M4 17h16c-2.5-3-2-5-2-7a6 6 0 1 0-12 0c0 2 .5 4-2 7ZM10 20a2.5 2.5 0 0 0 4 0M12 2v2',
 profile:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 18a7 7 0 0 1 12 0',
 pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8Z',
 send:'M21 3 2 10l8 3 3 8 8-18ZM10 13 21 3',
 seen:'m2 13 4 4 10-11M10 15l2 2L22 6',
 pic:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM3 16l5-5 3 3 4-5 6 7M10 7a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 menu:'M12 6c-3-2-6-2-10-1v14q6-2 10 0 4-2 10 0V5c-4-1-7-1-10 1Zm0 0v13',
 offer:'M3 3h9l9 9-9 9-9-9V3Zm6 5a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 more:'M5 12h.1m6.9 0h.1m6.9 0h.1', left:'M15 5l-7 7 7 7',smile:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0ZM9 9h.1M15 9h.1M8 14q4 5 8 0',
 compose:'M4 4h8M4 4v16h16v-8M9 15l1-4 9-9 3 3-9 9-4 1Z'
})
let mealType=0,offerFilter=-1,offersSeen=false
const seenStories=new Set(),reactions={}
// Estados: primero los que el local publica en el panel; después, platos de la carta.
const posts=D.stories,offers=[]
const agoText=t=>{const m=Math.max(1,Math.round((Date.now()-Date.parse(t))/60000));return !Number.isFinite(m)?'':m<60?m+' min':m<1440?Math.round(m/60)+' h':Math.round(m/1440)+' d'}
const esVideo=u=>/\.(mp4|webm)(\?|$)/i.test(u||'')
const postMedia=(p,c)=>p.dish?(items[p.i][1]?img(p.i,c):logoPic(p.a,'noScene')):esVideo(p.foto)?'<video class="'+c+'" src="'+esc(p.foto)+'" muted playsinline autoplay loop></video>':'<img class="'+c+'" src="'+esc(p.foto)+'" alt="Estado de '+esc(shortNames[p.a])+'">'
const postLoc=j=>posts[j].a,firstPosts=posts.map((_,j)=>j).filter((j,k)=>!posts.slice(0,k).some(p=>p.a===postLoc(j)))
function topline(){
 return btn('home','<img src="'+assets.ghost+'" alt="Inicio">','logo')+'<div class=wordmark><div class=brand>Servicios <em>Ghost</em></div><div class=city>'+icon('pin')+' Cartagena del Chairá</div></div>'+badge+(offers.length?btn('promos',icon('bell')+(offersSeen?'':'<i></i>'),'headKey','Promociones'):'')+btn('favorites',icon('fav'),'headKey','Ver favoritos')+btn('profile',icon('profile'),'headKey','Mi cuenta')
}
function profile(){
 return '<div class=profileCard><img src="'+assets.ghost+'" alt=""><div><h2>'+esc(data.me||'Mi cuenta')+'</h2><small>Cartagena del Chairá</small></div></div>'+[['orders','receipt','Mis pedidos'],['favorites','fav','Mis favoritos'],['chats','chat','Ghost Chat'],...(offers.length?[['promos','offer','Promociones']]:[]),...(posts.length?[['bulletins','play','Estados de los locales']]:[]),['help','menu','Cómo hacer un pedido'],['install','download','Instalar la app']].map(([k,ic,name])=>btn(k,icon(ic)+name+icon('next'),'accountRow')).join('')+'<a class=accountRow href="admin.html">'+icon('profile')+'Entrar a mi negocio'+icon('next')+'</a><a class=accountRow href="negocios/">'+icon('offer')+'Para negocios'+icon('next')+'</a><a class=accountRow href="restaurantes/">'+icon('grid')+'Todos los restaurantes'+icon('next')+'</a><p>Tus datos de entrega se guardan solo en este teléfono.</p>'
}
function meals(){
 const list=mealType?lunch:breakfast
 return menusHTML(mealType?'almuerzo':'desayuno')+'<p class=outlineNote>Una selección de la carta. El menú del día se confirma con cada local.</p>'+products(list,true)
}
const moreLink=(a,l)=>btn(a,l+' '+icon('next'))
function news(){return '<div class=footLinks>'+btn('help',icon('menu')+' Cómo hacer un pedido'+icon('next'),'accountRow')+btn('contact',icon('chat')+' WhatsApp de Servicios Ghost'+icon('next'),'accountRow')+btn('install',icon('download')+' Instalar la app'+icon('next'),'accountRow')+'</div>'}
function storyStrip(){
 return section('Estados',moreLink('bulletins','Ver todos'))+'<div class=statusRail>'+firstPosts.map(j=>{
 const a=postLoc(j),seen=posts.every((x,k)=>x.a!==a||seenStories.has(k)),unseen=posts.findIndex((x,k)=>x.a===a&&!seenStories.has(k))
 return btn('story:'+(unseen<0?j:unseen),'<span>'+logoPic(a)+'</span><small>'+shortLabels[a]+'</small>',seen?'readStory':'','Estados de '+shortNames[a])
 }).join('')+'</div>'
}
function allStories(){
 return '<div class=storiesGrid>'+posts.map((p,j)=>btn('story:'+j,postMedia(p,'')+'<div class=postBy>'+logoPic(p.a)+'<small>'+(p.dish?'De la carta':agoText(p.creado))+'</small></div><div class=postLabel><b>'+shortNames[p.a]+'</b><small>'+esc(p.texto)+'</small></div>',seenStories.has(j)?'readStory':'')).join('')+'</div>'
}
function offerCard(j,wide=false){
 const [i,t,d]=offers[j],a=shop(i)
 if(!wide)return btn('item:'+i,img(i)+'<span>'+logoPic(a)+shortNames[a]+'</span><b>'+t+'</b><strong>'+money(items[i][2])+' '+icon('arrow')+'</strong>','dealSmall deal'+j)
 return '<article class="dealFull deal'+j+'">'+btn('item:'+i,img(i)+'<span>'+logoPic(a)+shortNames[a]+'</span>','dealImage','Ver '+t)+'<div class=dealText><h2>'+t+'</h2><p>'+d+'</p><div class=row>'+btn('item:'+i,money(items[i][2])+' '+icon('arrow'),'dealBuy','Pedir '+t+' por '+money(items[i][2]))+btn('ask:'+i,icon('chat')+' Consultar','dealAsk','Preguntar por '+t)+'</div></div></article>'
}
function promoStrip(){
 return section('Promociones',moreLink('promos','Ver todas'))+'<div class=dealRail>'+offers.map((_,j)=>offerCard(j)).join('')+'</div>'
}
function promotions(){
 offersSeen=true
 return '<div class="pills offerTabs">'+[-1,0,6].map(a=>btn('offerFilter:'+(a+1),a<0?'Todas':shortNames[a],offerFilter===a?'chosen':'')).join('')+'</div><p class=outlineNote>Combos de ejemplo con precios de la carta.</p>'+offers.map(([i],j)=>offerFilter===-1||shop(i)===offerFilter?offerCard(j,true):'').join('')
}
const feeling=['❤️','👍','🔥','👏','😍'],feelingNames=['Me encanta','Me gusta','Genial','Bravo','Me fascina']
function story(){
 const p=posts[storyIndex],a=p.a
 seenStories.add(storyIndex)
 if(p.dish){
  const i=p.i,price=unit({i,variant:choicesFor(i)}),photo=items[i][1]
  return '<div class="storyFrame'+(photo?'':' branded')+'">'+(photo?img(i,'statusPhoto'):'<div class=wall>'+logoPic(a)+'</div>')+'<div class=storyTop><div class=segments>'+posts.map((x,k)=>'<span class="'+(k===storyIndex?'playing':k<storyIndex?'passed':'')+'"><i></i></span>').join('')+'</div><div class=storyHead>'+btn('menu:'+a,logoPic(a)+'<span><b>'+shortNames[a]+'</b><small>De la carta</small></span>','storyAuthor')+btn('pauseStory',icon('pause'),'storyKey','Pausar')+btn('back',icon('close'),'storyKey','Cerrar estado')+'</div></div>'+
  '<div class=storySides>'+btn('prevStory',icon('left'),'','Anterior')+btn('nextStory',icon('next'),'','Siguiente')+'</div><div class=storyFooter><h1>'+esc(p.texto)+'</h1><p>'+esc(p.caption)+'</p><div class=reactRow>'+feeling.map((r,k)=>btn('react:'+k,r,reactions[storyIndex]===k?'reacted':'',feelingNames[k])).join('')+btn('ask:'+i,icon('chat'),'respond','Responder al estado')+'</div><div class=storyActions>'+btn('menu:'+a,'Ver carta','seeMenu')+btn('item:'+i,'Pedir · '+money(price)+icon('arrow'),'orderNow')+'</div></div></div>'
 }
 return '<div class="storyFrame">'+postMedia(p,'statusPhoto')+'<div class=storyTop><div class=segments>'+posts.map((x,k)=>'<span class="'+(k===storyIndex?'playing':k<storyIndex?'passed':'')+'"><i></i></span>').join('')+'</div><div class=storyHead>'+btn('menu:'+a,logoPic(a)+'<span><b>'+shortNames[a]+'</b><small>Hace '+agoText(p.creado)+'</small></span>','storyAuthor')+btn('pauseStory',icon('pause'),'storyKey','Pausar')+btn('back',icon('close'),'storyKey','Cerrar estado')+'</div></div>'+
 '<div class=storySides>'+btn('prevStory',icon('left'),'','Anterior')+btn('nextStory',icon('next'),'','Siguiente')+'</div><div class=storyFooter>'+(p.texto?'<h1>'+esc(p.texto)+'</h1>':'')+'<div class=reactRow>'+feeling.map((r,k)=>btn('react:'+k,r,reactions[storyIndex]===k?'reacted':'',feelingNames[k])).join('')+btn('askStore:'+a,icon('chat'),'respond','Responder al estado')+'</div><div class=storyActions>'+btn('menu:'+a,'Ver carta','seeMenu')+btn('askStore:'+a,'Hablar con el local'+icon('arrow'),'orderNow')+'</div></div></div>'
}
// Reacción real, como en la página actual (un dispositivo = una reacción).
function sendReaction(j){
 const p=posts[j];if(!p||p.dish||!window.Store?.registrarReaccion||window.GhostMaintenance?.canOrder?.()===false)return
 let dev=null;try{dev=localStorage.getItem('ghost_story_device_v1');dev=dev&&JSON.parse(dev)}catch{}
 if(!dev){dev=crypto.randomUUID();try{localStorage.setItem('ghost_story_device_v1',JSON.stringify(dev))}catch{}}
 Store.registrarReaccion(storeIds[p.a],p.id,dev,reactions[j]==null?null:feeling[reactions[j]]).catch(()=>{})
}
let storyPaused=false,storyHandle=0,touchAnchor=null,storyElapsed=0,lastFrame=0,holdId=0,held=false
function stopStory(){cancelAnimationFrame(storyHandle);clearTimeout(holdId);touchAnchor=null}
function playStory(){
 storyPaused=false;storyElapsed=0;lastFrame=performance.now()
 const fill=$('.playing i')
 document.querySelectorAll('[data-a^="react:"]').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.contains('reacted'))))
 const tick=now=>{
  if(page!=='story'||!fill?.isConnected)return
  if(!storyPaused&&!held&&!document.hidden)storyElapsed+=Math.min(150,now-lastFrame)
  lastFrame=now;fill.style.transform='scaleX('+Math.min(1,storyElapsed/(posts[storyIndex]?.duracion||10500))+')'
  if(storyElapsed>=(posts[storyIndex]?.duracion||10500))return storyMove(1)
  storyHandle=requestAnimationFrame(tick)
 }
 held=false;storyHandle=requestAnimationFrame(tick)
}
function storyMove(n){
 if(storyIndex+n>=posts.length)return back()
 storyIndex=Math.max(0,storyIndex+n);draw()
}
function pauseStatus(){
 storyPaused=!storyPaused
 const b=$('[data-a=pauseStory]');b.innerHTML=icon(storyPaused?'play':'pause');b.setAttribute('aria-label',storyPaused?'Reproducir':'Pausar')
}
document.addEventListener('touchstart',e=>{
 if(page!=='story'||e.touches.length!==1||e.target.closest('.storyFooter,.storyTop'))return
 touchAnchor=e.touches[0];holdId=setTimeout(()=>{held=true},230)
},{passive:true})
document.addEventListener('touchend',e=>{
 if(!touchAnchor)return
 clearTimeout(holdId)
 const dx=e.changedTouches[0].clientX-touchAnchor.clientX,dy=e.changedTouches[0].clientY-touchAnchor.clientY
 touchAnchor=null
 if((held||Math.abs(dx)>40||dy>80)&&e.cancelable)e.preventDefault()
 held=false
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))storyMove(dx<0?1:-1)
 else if(dy>80)back()
},{passive:false})
document.addEventListener('touchcancel',()=>{held=false;touchAnchor=null;clearTimeout(holdId)})
// Ghost Chat con la cara del diseño de Ivan. Los locales con Ghost Chat
// activo hablan por el chat real (mismas funciones que ghost-chat.html);
// los demás mandan el mensaje por WhatsApp al número del local.
let threadId=0,inboxQ='',unreadOnly=false
const conversations=locals.map(()=>[]),unreads=locals.map(()=>0),draftChats=locals.map(()=>({text:'',photo:'',file:null,product:null})),waiting=locals.map(()=>0)
const exampleItem=suggested
const stampText=t=>new Date(t).toLocaleTimeString('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true}).replace(/\s+/g,' ')
const unreadCount=()=>unreads.reduce((a,b)=>a+b,0)
const chatOn=locals.map(()=>false),chatConv=locals.map(()=>null),chatMax=locals.map(()=>0),chatPhotos=new Map()
const CHAT_KEY='ghost-chat-invitado-auth-v1'
let chatClient=null,chatTimer=0,chatBusy=false
function chatSb(){
 if(!chatClient&&window.supabase&&typeof SUPABASE_URL==='string')chatClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{storageKey:CHAT_KEY,detectSessionInUrl:false,autoRefreshToken:false}})
 return chatClient
}
const hasGuest=()=>{try{return !!localStorage.getItem(CHAT_KEY)}catch{return false}}
async function rpcChat(name,args){const r=await chatSb().rpc(name,args);if(r.error)throw r.error;return r.data}
// ¿Qué locales tienen Ghost Chat? No crea cuentas: solo pregunta.
function checkChats(){
 locals.forEach(a=>fetch(SUPABASE_URL+'/rest/v1/rpc/ghost_chat_disponible',{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_restaurante:storeIds[a]}),cache:'no-store'})
  .then(r=>r.ok?r.json():false).then(on=>{if(on===true&&!chatOn[a]){chatOn[a]=true;updateMessages(a)}}).catch(()=>{}))
}
// Sin leer: solo si esta persona ya abrió un chat antes en este teléfono.
async function readInboxes(){
 if(!hasGuest()||!chatSb())return
 for(const a of locals){
  if(!chatOn[a])continue
  try{
   const rows=await rpcChat('ghost_chat_bandeja',{p_restaurante:storeIds[a]})||[]
   const r=rows[0]
   if(!r)continue
   chatConv[a]=r.id
   const n=page==='thread'&&threadId===a?0:Number(r.sin_leer)||0
   const prev=unreads[a]
   unreads[a]=n
   if(!conversations[a].length&&r.ultimo)conversations[a]=[{text:r.ultimo,me:r.ultimo_lado==='cliente',when:Date.parse(r.ultimo_en)||Date.now(),product:null,preview:true}]
   if(prev!==n||page==='chats')updateMessages(a)
  }catch{}
 }
}
async function ensureConversation(a){
 const sb=chatSb(),rest=storeIds[a]
 let session=(await sb.auth.getSession()).data?.session
 if(session&&await rpcChat('ghost_chat_lado',{p_restaurante:rest})!=='cliente'){
  if(!await rpcChat('ghost_chat_acceder_invitado',{p_restaurante:rest}))session=null
 }
 if(!session){
  const r=await fetch(SUPABASE_URL+'/functions/v1/ghost-chat-invitado?restaurante='+encodeURIComponent(rest),{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+SUPABASE_ANON_KEY,'X-Ghost-Chat-Key':SUPABASE_ANON_KEY},cache:'no-store'})
  if(!r.ok)throw Error('No pudimos abrir el chat.')
  const login=await sb.auth.setSession(await r.json())
  if(login.error)throw login.error
 }
 chatConv[a]=chatConv[a]||await rpcChat('ghost_chat_abrir',{p_restaurante:rest})
 return chatConv[a]
}
async function syncThread(a){
 if(chatBusy||!chatOn[a])return
 chatBusy=true
 try{
  const conv=await ensureConversation(a)
  const r=await chatSb().from('ghost_chat_mensajes').select('id,lado,texto,foto,creado_en').eq('conversacion_id',conv).gt('id',chatMax[a]).order('id',{ascending:true}).limit(50)
  if(r.error)throw r.error
  if(chatMax[a]===0)conversations[a]=[]
  for(const m of r.data||[]){
   conversations[a].push({id:m.id,text:m.texto||'',photoPath:m.foto||'',me:m.lado==='cliente',when:Date.parse(m.creado_en)||Date.now(),product:null})
   chatMax[a]=Math.max(chatMax[a],Number(m.id))
  }
  const theirs=conversations[a].filter(m=>!m.me&&m.id).map(m=>Number(m.id))
  if(theirs.length)rpcChat('ghost_chat_leer',{p_conversacion:conv,p_hasta:Math.max(...theirs)}).catch(()=>{})
  unreads[a]=0
  if((r.data||[]).length)updateMessages(a)
 }catch{if(page==='thread'&&threadId===a)$('#live').textContent='No pudimos conectar el chat. Reintentando.'}
 finally{chatBusy=false}
}
async function photoUrl(path){
 const hit=chatPhotos.get(path)
 if(hit&&hit.until>Date.now()+10000)return hit.url
 const r=await chatSb().storage.from('ghost-chat').createSignedUrl(path,60)
 if(r.error)throw r.error
 chatPhotos.set(path,{url:r.data.signedUrl,until:Date.now()+60000})
 return r.data.signedUrl
}
function fillPhotos(){
 document.querySelectorAll('.room img[data-path]').forEach(img=>photoUrl(img.dataset.path).then(u=>{img.src=u}).catch(()=>{img.alt='Foto no disponible'}))
}
const chatBadge=()=>icon('chat')+(unreadCount()?'<sup>'+unreadCount()+'</sup>':'')
const chatLink=(a,order=false)=>btn('thread:'+a,icon('chat')+'<span>'+(order?'Hablar con '+shortNames[a]:'Hablar con el restaurante')+'</span>'+(unreads[a]?'<b>'+unreads[a]+'</b>':'')+icon('next'),'chatLink')
const askItem=i=>btn('ask:'+i,icon('chat')+' Preguntar por este producto','askItem')
function openThread(a,i=null){
 openPage('thread',()=>{threadId=a;unreads[a]=0;if(i!==null)draftChats[a].product=i})
 if(chatOn[a]){clearInterval(chatTimer);syncThread(a);chatTimer=setInterval(()=>{if(page==='thread'&&threadId===a&&!document.hidden)syncThread(a)},5000)}
}
function chatRows(){
 const order=locals.slice().sort((a,b)=>(conversations[b].at(-1)?.when||0)-(conversations[a].at(-1)?.when||0))
 const filtered=order.filter(a=>(!unreadOnly||unreads[a])&&matchWords(inboxQ,norm(shops[a]+' '+tags[a])))
 return filtered.map(a=>{
  const last=conversations[a].at(-1),n=unreads[a],typing=waiting[a]
  const line=typing?'Enviando…':last?(last.me?'Tú · ':'')+(last.text||(last.photoPath||last.photo?'Foto':'')):chatOn[a]?'Iniciar conversación':'Escribir por WhatsApp'
  return btn('thread:'+a,logoPic(a)+'<div><span><b>'+esc(shortNames[a])+'</b>'+(last?'<time>'+stampText(last.when)+'</time>':'')+'</span><span><small>'+esc(line)+'</small>'+(n?'<strong>'+n+'</strong>':'')+'</span></div>','conversationRow'+(n?' unseen':''),'Hablar con '+shortNames[a]+(n?', '+n+' sin leer':''))
 }).join('')||'<div class=empty><h2>'+(inboxQ?'Sin coincidencias':'Estás al día')+'</h2>'+cta('inboxAll','Ver todos los locales','sub')+'</div>'
}
function inbox(){
 return '<div class=search>'+icon('search')+'<input type=search id=inboxQ placeholder="Buscar un local" aria-label="Buscar conversación" value="'+esc(inboxQ)+'"></div><div class="pills chatFilters">'+btn('inboxAll','Todos',unreadOnly?'':'chosen')+btn('unread','Sin leer'+(unreadCount()?' · '+unreadCount():''),unreadOnly?'chosen':'')+'</div><div id=chatList>'+chatRows()+'</div>'
}
function chatCard(i){
 const a=shop(i),price=unit({i,variant:choicesFor(i)})
 return '<div class=chatProduct>'+btn('item:'+i,(items[i][1]?img(i):logoPic(a))+'<span><b>'+esc(items[i][0])+'</b><strong>'+money(price)+'</strong></span>','cardBody')+btn('item:'+i,'Pedir este producto '+icon('arrow'),'cardOrder')+'</div>'
}
function conversationMessages(){
 const a=threadId,ms=conversations[a]
 return '<small class=dayMark>Hoy</small>'+(!ms.length?'<div class=newChat>'+logoPic(a)+'<h2>'+shortNames[a]+'</h2><p>'+(chatOn[a]?'Consulta por un plato o elige un producto de la carta.':'Tu mensaje se abre en WhatsApp para enviarlo al local.')+'</p>'+(exampleItem[a]>=0?btn('askRecommended','Ver sugerencia '+icon('arrow'),'askItem'):'')+'</div>':'')+ms.map(m=>'<div class="chatLine '+(m.me?'sent':'received')+'"><div class=balloon>'+(m.photoPath?'<img class=attached data-path="'+esc(m.photoPath)+'" alt="Foto adjunta">':m.photo?'<img class=attached src="'+m.photo+'" alt="Foto adjunta">':'')+(m.text?'<div class=messageText>'+esc(m.text)+'</div>':'')+(m.product!=null?chatCard(m.product):'')+'<time>'+stampText(m.when)+(m.me?icon('seen'):'')+'</time></div></div>').join('')+(waiting[a]?'<div class="chatLine received"><small class=writing>Enviando…</small></div>':'')
}
function previewAttachment(){
 const d=draftChats[threadId],i=d.product
 if(i===null&&!d.photo)return ''
 return '<div class=attachment>'+(d.photo?'<img src="'+d.photo+'" alt=""><b>Foto adjunta</b>':(items[i][1]?img(i):logoPic(threadId))+'<div><small>Consulta sobre</small><b>'+esc(items[i][0])+'</b></div>')+btn('detach',icon('close'),'chatKey','Quitar adjunto')+'</div>'
}
function conversation(){
 const a=threadId,d=draftChats[a];unreads[a]=0
 const viaChat=chatOn[a]
 return '<div class=thread><div class=chatTop>'+backButton()+btn('menu:'+a,logoPic(a)+'<span><b>'+shortNames[a]+'</b><small><i></i> '+(viaChat?'Ghost Chat':'Por WhatsApp')+'</small></span>','openShop')+btn('menu:'+a,'Ver carta','chatMenu')+'</div><div class=room role=log aria-label="Mensajes">'+conversationMessages()+'</div><div class=chatCompose><div id=attachment>'+previewAttachment()+'</div><div class=chatShortcuts>'+btn('chooseDish',icon('menu')+' Compartir plato')+(viaChat?btn('pickPhoto',icon('pic')+' Foto'):'')+btn('locationChat',icon('pin')+' Ubicación')+'</div><form id=messageForm autocomplete=off><div class=fieldChat>'+btn('emotes',icon('smile'),'chatKey','Emojis')+'<textarea rows=1 maxlength=500 id=chatInput enterkeyhint=send placeholder="Escribe un mensaje" aria-label="Mensaje">'+esc(d.text)+'</textarea></div><button type=submit class=send aria-label="Enviar mensaje">'+icon('send')+'</button></form><div id=emotes hidden>'+['😊','👍','❤️','🍔','☕','🙏','😋'].map((e,i)=>btn('emoji:'+i,e)).join('')+'</div><small class=chatNote>'+(viaChat?'Conversación privada con el local':'Se abre WhatsApp con tu mensaje para '+esc(shortNames[a]))+'</small></div></div>'
}
function sizeRoom(){
 if(page!=='thread')return
 const vv=window.visualViewport
 document.body.style.setProperty('--vhChat',(vv?.height||innerHeight)+'px')
 document.body.style.setProperty('--offsetChat',(vv?.offsetTop||0)+'px')
 const box=$('.room');if(box)box.scrollTop=box.scrollHeight
}
window.visualViewport?.addEventListener('resize',sizeRoom)
window.visualViewport?.addEventListener('scroll',sizeRoom)
function setupThread(){
 sizeRoom();typeDraft();requestAnimationFrame(sizeRoom);fillPhotos()
 document.querySelectorAll('.room img').forEach(x=>x.addEventListener('load',sizeRoom,{once:true}))
}
function typeDraft(){
 const t=$('#chatInput'),d=draftChats[threadId];d.text=t.value;t.style.height='auto';t.style.height=Math.max(28,Math.min(95,t.scrollHeight))+'px'
 $('.send').disabled=!t.value.trim()&&!d.photo&&d.product===null
}
function renderRoom(){
 if(page!=='thread')return
 $('.room').innerHTML=conversationMessages()
 $('#attachment').innerHTML=previewAttachment()
 $('#chatInput').value=draftChats[threadId].text
 setupThread()
}
function updateMessages(a){
 if(page==='thread'&&threadId===a){unreads[a]=0;return renderRoom()}
 const chatTab=$('nav [data-a=chats]')
 if(chatTab)chatTab.innerHTML=chatBadge()+'<span>Chat</span>'
 if(page==='chats'){
  $('#chatList').innerHTML=chatRows()
  $('[data-a=unread]').textContent='Sin leer'+(unreadCount()?' · '+unreadCount():'')
 }
 if(page==='menu'&&storeId===a)document.querySelectorAll('.chatLink').forEach(b=>b.outerHTML=chatLink(a))
}
// El texto que recibe el local: lo escrito y, si hay, el plato compartido.
function chatText(d){
 const i=d.product
 return [d.text.trim(),i!==null?'Consulta sobre: '+items[i][0]+' · '+money(unit({i,variant:choicesFor(i)})):''].filter(Boolean).join('\n')
}
async function sendChat(){
 if(page!=='thread')return
 const a=threadId,d=draftChats[a],text=chatText(d)
 if(!text&&!d.file)return
 if(!chatOn[a]){
  location.assign('https://wa.me/'+whatsapp[a]+'?text='+encodeURIComponent(text));return
 }
 const m={text,me:true,when:Date.now(),product:null,photo:d.photo}
 conversations[a].push(m);draftChats[a]={text:'',product:null,photo:'',file:null}
 $('#emotes').hidden=true;waiting[a]++;renderRoom()
 try{
  const conv=await ensureConversation(a),key=crypto.randomUUID()
  let path=null
  if(d.file){
   const blob=await prepararFoto(d.file)
   path=conv+'/'+(await chatSb().auth.getUser()).data.user.id+'/'+key+'.jpg'
   const up=await chatSb().functions.invoke('ghost-chat-foto',{body:blob,headers:{'Content-Type':'image/jpeg','X-Ghost-Chat-Conversacion':conv,'X-Ghost-Chat-Clave':key}})
   if(up.error)throw up.error
  }
  await rpcChat('ghost_chat_enviar',{p_conversacion:conv,p_texto:text,p_foto:path,p_clave:key})
  conversations[a].splice(conversations[a].indexOf(m),1)
  waiting[a]--;await syncThread(a);renderRoom()
 }catch{
  waiting[a]--;conversations[a].splice(conversations[a].indexOf(m),1)
  draftChats[a]={text:d.text,product:d.product,photo:d.photo,file:d.file};renderRoom()
  toast('No se pudo enviar. Tu mensaje sigue escrito.')
 }
}
function chooseProduct(){
 info('Compartir un plato','<div class=search>'+icon('search')+'<input id=dishQ type=search placeholder="Buscar en la carta" aria-label="Buscar producto"></div><div id=dishResults></div>')
 matchingDishes('')
}
function matchingDishes(query){
 $('#dishResults').innerHTML=perShop[threadId].filter(i=>!items[i][9]&&matchWords(query,textIndex[i])).map(i=>btn('attach:'+i,(items[i][1]?img(i):'')+'<b>'+esc(items[i][0])+'</b><small>'+money(unit({i,variant:choicesFor(i)}))+'</small>','dishResult')).join('')||'<p>Sin resultados</p>'
}
function attachToChat(i){
 const d=draftChats[threadId]
 if(d.photo)URL.revokeObjectURL(d.photo)
 d.photo='';d.file=null;d.product=i;renderRoom()
}
// Igual que ghost-chat.html: se revisa que sea una foto de verdad y se vuelve a
// guardar como JPG, sin datos ocultos (ubicación de la cámara, etc.).
async function prepararFoto(file){
 const head=new Uint8Array(await file.slice(0,16).arrayBuffer())
 const jpeg=head[0]===255&&head[1]===216&&head[2]===255
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>head[i]===v)
 const webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8,12))==='WEBP'
 if(!jpeg&&!png&&!webp)throw Error('Solo fotos JPG, PNG o WebP.')
 const image=await createImageBitmap(file)
 try{
  const scale=Math.min(1,1600/Math.max(image.width,image.height))
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale))
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height)
  const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.85))
  if(!blob||blob.size>5242880)throw Error('No pudimos preparar la foto.')
  return blob
 }finally{image.close()}
}
$('#photoInput').addEventListener('change',e=>{
 const f=e.target.files?.[0];e.target.value=''
 if(!f||page!=='thread')return
 if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>8*1024*1024)return info('Elige otra foto','<p>Elige un JPG, PNG o WebP de hasta 8 MB.</p>')
 attachToChat(null);draftChats[threadId].photo=URL.createObjectURL(f);draftChats[threadId].file=f;renderRoom()
})
function extraInput(t){
 if(menuInput(t))return true
 if(t.id==='chatInput'){typeDraft();return true}
 if(t.id==='inboxQ'){inboxQ=t.value;$('#chatList').innerHTML=chatRows();return true}
 if(t.id==='dishQ'){matchingDishes(t.value);return true}
 return false
}
function extraKeys(e){
 if(e.target.id==='chatInput'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();sendChat();return true}
 if(page!=='story')return false
 if(e.key==='Escape')back()
 else if(e.key==='ArrowLeft')storyMove(-1)
 else if(e.key==='ArrowRight')storyMove(1)
 else if(e.key===' '&&!e.target.closest('button')){e.preventDefault();pauseStatus()}
 else return false
 return true
}
function shareLocation(){
 const t=$('#chatInput'),put=txt=>{t.value+=(t.value?' ':'')+txt;typeDraft()}
 if(!navigator.geolocation)return toast('Tu teléfono no comparte la ubicación')
 navigator.geolocation.getCurrentPosition(p=>put('Mi ubicación: https://www.google.com/maps?q='+p.coords.latitude.toFixed(6)+','+p.coords.longitude.toFixed(6)),()=>toast('No pudimos leer tu ubicación'),{enableHighAccuracy:true,timeout:15000})
}
function extraActions(a,i,b){
 switch(a){
 case 'profile':case 'chats':case 'promos':case 'bulletins':
  if(page===a)scrollTo(0,0);else openPage(a,()=>{if(a==='chats'){unreadOnly=false;inboxQ=''}if(a==='promos')offerFilter=-1})
  if(a==='chats')readInboxes()
  break
 case 'offerFilter':offerFilter=i-1;draw();break
 case 'prevStory':storyMove(-1);break
 case 'nextStory':storyMove(1);break
 case 'pauseStory':pauseStatus();break
 case 'react':
  reactions[storyIndex]=reactions[storyIndex]===i?null:i
  document.querySelectorAll('[data-a^="react:"]').forEach((x,k)=>{const on=reactions[storyIndex]===k;x.classList.toggle('reacted',on);x.setAttribute('aria-pressed',String(on))})
  $('#live').textContent=reactions[storyIndex]===null?'Reacción eliminada':'Reacción guardada'
  sendReaction(storyIndex)
  break
 case 'thread':openThread(i);break
 case 'ask':if(draftChats[shop(i)].photo)URL.revokeObjectURL(draftChats[shop(i)].photo);draftChats[shop(i)].photo='';draftChats[shop(i)].file=null;openThread(shop(i),i);break
 case 'askStore':openThread(i);break
 case 'inboxAll':inboxQ='';unreadOnly=false;draw();break
 case 'unread':unreadOnly=true;draw();break
 case 'emotes':$('#emotes').hidden=!$('#emotes').hidden;sizeRoom();break
 case 'emoji':$('#chatInput').value+=b.textContent;typeDraft();break
 case 'detach':attachToChat(null);break
 case 'pickPhoto':$('#photoInput').click();break
 case 'askRecommended':itemPage(exampleItem[threadId]);break
 case 'chooseDish':chooseProduct();break
 case 'attach':$('#moreInfo').close();attachToChat(i);break
 case 'locationChat':shareLocation();break
 case 'rate':rateOrder(i);break
 case 'menuAdd':{const [,x,t]=b.dataset.a.split(':');addMenu(+x,t);break}
 case 'install':installApp();break
 default:return false
 }
 return true
}
// Carrito, entrega y resumen: el código del HTML de Ivan tal cual.

function help(){
 return [['¿Cómo hago un pedido?','Abre una carta, agrega productos y revisa el carrito. Al confirmar, guardamos tu pedido y se abre WhatsApp con el mensaje listo para enviarlo al local.'],['¿Puedo combinar locales?','Sí. El carrito separa los productos por local. El domicilio se confirma al coordinar la entrega.'],['¿Cuánto cuesta el domicilio?',tariffText()],['¿Cómo hablo con un local?','En Chat eliges el local y escribes. Si el local aún no tiene Ghost Chat, tu mensaje se abre en WhatsApp.'],['¿Cómo veo un estado?','Toca un círculo en Inicio. Puedes pausar, cambiar de estado, reaccionar o ir a la carta.'],['¿Dónde veo mis pedidos?','En Pedidos ves los pedidos que hiciste desde este teléfono y su estado.']].map(([t,d])=>'<details class=box><summary>'+t+'</summary><p>'+d+'</p></details>').join('')+cta('home','Volver al inicio')
}
function viewSwitch(){
 return '<div class=switcher>'+btn('list',icon('list'),rows?'selected':'','Vista de lista')+btn('grid',icon('grid'),!rows?'selected':'','Vista de cuadrícula')+'</div>'
}
function step(n,key){
 return '<div class=step>'+btn('minus:'+key,icon('minus'),'','Restar unidad')+'<b>'+n+'</b>'+btn('plus:'+key,icon('plus'),'','Sumar unidad')+'</div>'
}
let pickup=false,gps=false,message=[],adicSel=[],packSel='',metaOrders=[],adult=false
const count=()=>cart.reduce((n,x)=>n+x.n,0),groups=(list=cart)=>[...new Set(list.map(x=>shop(x.i)))],orderName=(list=cart)=>groups(list).length===1?shops[shop(list[0].i)]:groups(list).length+' locales'
const tarifaBarrio=()=>D.barrios.find(b=>b.n===data.barrio)?.p??null
const fee=()=>pickup?0:groups().length>1?null:tariff??tarifaBarrio()
const opts=i=>items[i][8]
const choicesFor=i=>opts(i).map(g=>g.list.reduce((k,o,j)=>o[1]<g.list[k][1]?j:k,0))
const selected=x=>opts(x.i).map((g,j)=>g.list[x.variant?.[j]??0])
const packing=i=>0
// Adiciones (varias) y empaque (uno) de la página actual, en la misma cuenta.
const adicOf=x=>(x.adic||[]).map(n=>(items[x.i][12]||[]).find(a=>a[0]===n)).filter(Boolean)
const packOf=x=>x.pack?(items[x.i][13]||[]).find(p=>p.id===x.pack)||null:null
const unit=x=>items[x.i][2]+selected(x).reduce((s,o)=>s+o[1],0)+adicOf(x).reduce((s,a)=>s+a[1],0)+(packOf(x)?.p||0)+packing(x.i)
const total=()=>cart.reduce((s,x)=>s+unit(x)*x.n,0),payable=()=>total()+(fee()??0)
const msgs=x=>(Array.isArray(x.message)?x.message:[x.message]).filter(Boolean)
const notes=x=>[...selected(x).map(o=>o[0]),...adicOf(x).map(a=>'+ '+a[0]),packOf(x)?'Empaque: '+packOf(x).n:'',x.note,...msgs(x).map(m=>'Mensaje · '+m)].filter(Boolean).join(' · ')
function itemPrice(){return money(unit({i:id,variant:extras,adic:adicSel,pack:packSel})*qty)}
function detail(){
 const [name,,price,,desc,a,key,sect,optsList,sold,ded,restricted]=items[id]
 const options=optsList.map((g,j)=>'<label>'+esc(g.name)+'<select data-choice="'+j+'">'+g.list.map(([name,extra],k)=>'<option value="'+k+'" '+(extras[j]===k?'selected':'')+'>'+esc(name)+(extra?' (+'+money(extra)+')':'')+'</option>').join('')+'</select></label>').join('')
 const add=storeNotes[a]?'<p>'+esc(storeNotes[a])+'</p>':''
 const adics=(items[id][12]||[]).map(([n,p],k)=>'<label class=addon><input type=checkbox data-adic="'+k+'" '+(adicSel.includes(n)?'checked':'')+'>'+esc(n)+' ('+(p?'+'+money(p):'gratis')+')</label>').join('')
 const packs=(items[id][13]||[]).length?'<label>Empaque<select data-pack>'+[{id:'',n:'Sin empaque adicional',p:0},...items[id][13]].map(o=>'<option value="'+esc(o.id)+'" '+(o.id===packSel?'selected':'')+'>'+esc(o.n)+(o.p?' (+'+money(o.p)+')':'')+'</option>').join('')+'</select></label>':''
 const tarjetas=ded?Array.from({length:qty},(_,k)=>'<label>Mensaje para vaso o tarjeta'+(qty>1?' <small>'+(k+1)+' de '+qty+'</small>':'')+'<textarea data-ded="'+k+'" rows=2 maxlength='+items[id][14]+' placeholder="Opcional">'+esc(message[k]||'')+'</textarea></label>').join(''):''
 return '<div class=focus><div class="shot '+(items[id][1]?'':'noShot')+'">'+(items[id][1]?img(id):'')+'<div class=row>'+backButton()+badge+'</div></div><div class=source>'+logoPic(a)+shortNames[a]+'<small>'+icon('clock')+timeText(a)+'</small></div>'+(!items[id][1]?'<small>'+esc(sect)+'</small>':'')+'<h1>'+esc(name)+'</h1>'+(desc||items[id][1]?'<p>'+esc(desc||sect)+'</p>':'')+'<div class=base>'+money(price)+' <small>por unidad</small></div>'+add+askItem(id)+(restricted?'<p>Producto para mayores de 18 años.</p>':'')+(sold?'<p>Agotado</p>'+cta('back','Volver a la carta','sub'):options+
 (adics?'<div class=adics>'+adics+'</div>':'')+packs+tarjetas+
 '<label class=noteLabel>Indicaciones <small>Opcional</small><textarea rows=2 id=note maxlength=120 placeholder="¿Cómo lo quieres?">'+esc(draft)+'</textarea></label><div class=buy>'+step(qty,'new')+cta('add','<span>'+(editIndex>=0?'Guardar':'Agregar')+'</span><b id=price>'+itemPrice()+'</b>')+'</div>')+'</div>'
}
function bill(){
 return '<div class=bill>'+line('Productos',money(total()))+line(pickup?'Recogida en el local':'Domicilio',fee()===null?'Por confirmar':money(fee()))+line('<b>'+(fee()===null?'Subtotal':'Total')+'</b>','<em><b>'+money(payable())+'</b></em>')+'</div>'+(fee()===null?'<p>'+(groups().length>1?'Te confirmamos por WhatsApp cuánto cuesta el envío.':'El servicio de domicilios empieza a las 8 a. m.')+'</p>':'')
}
function summary(){
 return '<div class=receipt>'+groups().map(a=>'<h3>'+shortNames[a]+'</h3>'+cart.filter(x=>shop(x.i)===a).map(x=>line(x.n+' × '+esc(items[x.i][0])+(notes(x)?'<br><small class=wrap>'+esc(notes(x))+'</small>':''),money(x.n*unit(x)))).join('')).join('')+bill()+'</div>'
}
function cartView(){
 if(!cart.length)return empty('bag','Tu carrito está vacío')
 return groups().map(a=>'<div class=shopLine>'+logoPic(a)+'<h2>'+shortNames[a]+'</h2><small>'+icon('clock')+timeText(a)+'</small></div>'+
 cart.map((x,j)=>shop(x.i)!==a?'':'<div class=entry>'+(items[x.i][1]?img(x.i):'')+'<div class=grow><div class=itemTop><b>'+esc(items[x.i][0])+'</b><strong>'+money(unit(x)*x.n)+'</strong></div>'+(notes(x)?'<small>'+esc(notes(x))+'</small>':'')+btn('edit:'+j,'Editar','editItem')+line(step(x.n,j),btn('remove:'+j,'Quitar','tiny'))+'</div></div>').join('')+btn('menu:'+a,icon('plus')+' Agregar algo más','more')).join('')+bill()+cta('checkout','Continuar '+icon('arrow'))+cta('all','Ver otros locales','sub')
}
function checkout(){
 const hasAlcohol=cart.some(x=>items[x.i][11])
 return '<div class=mode>'+cta('delivery','Domicilio',pickup?'sub':'')+cta('pickup','Recoger',pickup?'':'sub')+'</div>'+
 (pickup?'':'<div class=mode>'+cta('me','Para mí',gift?'sub':'')+cta('gift',icon('gift')+'Es un regalo',gift?'':'sub')+'</div>')+
 '<form novalidate autocomplete=on>'+field('me','Tu nombre')+(gift?field('to','Nombre de quien recibe')+'<label>Dedicatoria (opcional)<textarea name=msg maxlength=120>'+esc(data.msg)+'</textarea></label>':'')+
 (pickup?'':field('address','Dirección en Cartagena del Chairá')+(D.barrios.length?'<label>Barrio<select name=barrio><option value="">Elige tu barrio</option>'+D.barrios.map(b=>'<option '+(b.n===data.barrio?'selected':'')+'>'+esc(b.n)+'</option>').join('')+'<option value="__otro__" '+(data.barrio==='__otro__'?'selected':'')+'>Otro barrio (se confirma)</option></select></label>':'')+btn('gps',icon('pin')+(gps?' Ubicación añadida · Quitar':' Añadir mi ubicación'),'change'))+field('phone',gift?'Celular de quien recibe':'Celular')+'<label>Pago<select name=pay>'+['Efectivo','Transferencia'].map(x=>'<option '+(x===data.pay?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'+(hasAlcohol?'<p>El exceso de alcohol es perjudicial para la salud. Prohibida su venta a menores de edad.</p><label class=addon><input type=checkbox id=adult '+(adult?'checked':'')+'>Confirmo que soy mayor de 18 años</label>':'')+'<button class=cta>Revisar pedido · '+money(payable())+icon('arrow')+'</button></form>'
}
function details(){
 return '<div class="box wrap recipient"><b>'+icon(gift?'gift':'pin')+(gift?'Para '+esc(data.to):esc(data.me))+'</b><p>'+(pickup?'Recogida en el local':esc(data.address)+(gps?' · Con ubicación':''))+'<br>'+esc(data.phone)+'</p>'+(gift?'<p>De '+esc(data.me)+(data.msg.trim()?'<br>'+esc(data.msg):'')+'</p>':'')+icon('card')+esc(data.pay)+'</div>'
}
function info(title,body){
 $('#moreInfo div').innerHTML='<h2>'+esc(title)+'</h2>'+body
 $('#moreInfo').showModal()
}
function field(k,l){
 const phone=k==='phone'
 return '<label>'+l+'<input name="'+k+'" value="'+esc(data[k])+'" required '+(phone?'type=tel inputmode=numeric maxlength=18 placeholder="10 dígitos"':'maxlength=80')+' aria-describedby="error-'+k+'"><small id="error-'+k+'" class=error></small></label>'
}
function content(){
 switch(page){
 case 'home':return '<div class=search>'+icon('search')+'<input type=search enterkeyhint=search aria-label="Buscar platos o locales" placeholder="¿Qué se te antoja?" value="'+esc(q)+'">'+btn('filters',icon('filters'),(cap||sort)?'chosen':'','Filtrar y ordenar')+'</div><div id=results>'+results()+'</div>'
 case 'all':return localsView()
 case 'favorites':return fav.size?[...fav].map(localCard).join(''):empty('fav','Guarda tus locales favoritos')
 case 'menu':return menuView()
 case 'item':return detail()
 case 'help':return help()
 case 'story':return story()
 case 'bulletins':return allStories()
 case 'promos':return promotions()
 case 'chats':return inbox()
 case 'thread':return conversation()
 case 'profile':return profile()
 case 'meals':return meals()
 case 'cart':return cartView()
 case 'checkout':return checkout()
 case 'review':return '<h2>'+(pickup?'Recogida':'Entrega')+'</h2>'+details()+btn('change',icon('edit')+' Editar entrega','change')+summary()+cta('confirm',sending?'Guardando pedido…':'Enviar pedido por WhatsApp')+cta('editCart','Editar carrito','sub')
 case 'done':return tracking(orderIndex)
 case 'orders':return past()
 }
}
// Navegación, historial y clics: el código del HTML de Ivan tal cual.
const scrollers=['.rail','.menuTabs','.pills','.statusRail','.dealRail','.storiesGrid','.chatShortcuts']
let current=0,seq=0,frames=new Map(),canPush=true,revision=0
const session=Math.random().toString(36).slice(2)
function capture(){
 return {page,cat,q,sort,cap,showAll,slide,localQ,localMode,menuCat,storeId,id,qty,draft,extras,editIndex,storyIndex,limit,message,adicSel,packSel,threadId,inboxQ,unreadOnly,mealType,offerFilter,number:records.length-orderIndex,revision,y:scrollY,left:scrollers.map(k=>$(k)?.scrollLeft||0)}
}
function stamp(push){
 if(!canPush)return
 try{history[push?'pushState':'replaceState']({session,current},'')}catch(e){canPush=false}
}
function remember(){frames.set(current,capture())}
function openPage(to,init=()=>{},replace=false){
 remember()
 if(!replace){current=++seq;stamp(true)}
 init()
 page=to
 draw()
 remember()
}
function restore(f){
 if(f?.page==='done')checkOrders()
 if(f?.page==='review'&&!reviewValid&&f.revision===revision)f={...f,page:'checkout'}
 if(!f)return openPage('home',clearFilters,true)
 if((['checkout','review'].includes(f.page)&&(!cart.length||f.revision!==revision))||(f.page==='item'&&f.editIndex>=0&&f.revision!==revision)){
  page=cart.length?'cart':records.length?'orders':'home'
  draw();remember();return
 }
 ;({page,cat,q,sort,cap,showAll,slide,localQ,localMode,menuCat,storeId,id,qty,draft,extras,editIndex,storyIndex,limit,message,adicSel,packSel,threadId,inboxQ,unreadOnly,mealType,offerFilter}=f)
 orderIndex=Math.max(0,records.length-f.number)
 draw(true,f.left)
 scrollTo(0,f.y)
}
try{history.scrollRestoration='manual'}catch{}
stamp(false)
addEventListener('popstate',event=>{
 const key=event.state
 document.querySelectorAll('dialog[open]').forEach(d=>d.close())
 remember()
 if(key?.session===session){current=key.current;restore(frames.get(current))}
 else{current=++seq;stamp(false);openPage('home',clearFilters,true)}
})
function back(){
 if(page==='done')return openPage('orders',()=>{},true)
 if(current&&canPush&&history.state?.session===session){history.back();return}
 const target={thread:'chats',promos:'home',story:'home',review:'checkout',checkout:'cart',menu:'all',item:editIndex>=0?'cart':'home'}[page]||'home'
 openPage(target,()=>{},true)
}
function dismiss(){
 clearTimeout(toastTimer)
 $('#toast').hidden=true
 pending=null
}
function toast(message,undo=null){
 dismiss()
 $('#live').textContent=message
 pending=undo
 $('#toast').innerHTML=icon('check')+'<span>'+esc(message)+'</span>'+(undo?btn('undo','Deshacer'):'')
 $('#toast').hidden=false
 toastTimer=setTimeout(dismiss,undo?6000:1650)
}
function indicate(){
 for(const b of document.querySelectorAll('.cats button,.menuTabs button,.switcher button,.pills button,.dots button,.mode button,.heart')){
  b.setAttribute('aria-pressed',String(b.matches('.active,.selected,.chosen,.mode button:not(.sub)')))
 }
 const currentTab=$('nav .active')
 if(currentTab)currentTab.setAttribute('aria-current','page')
 document.querySelectorAll('.step').forEach(el=>el.querySelector('button').disabled=+el.querySelector('b').textContent<=1)
}
function draw(top=true,offsets){
 stopStory()
 ;[clock,weekday]=localTime();tariff=tarifaAhora()
 dismiss()
 const y=scrollY
 const left=offsets||scrollers.map(k=>top?0:$(k)?.scrollLeft||0)
 const n=count(),bag=icon('bag')+(n?'<sup>'+n+'</sup>':''),title={bulletins:'Estados',promos:'Promociones',chats:'Ghost Chat',profile:'Mi cuenta',meals:mealType?'Almuerzos':'Desayunos',help:'Ayuda',favorites:'Favoritos',cart:'Tu pedido',checkout:'Entrega',review:'Revisa tu pedido',orders:'Mis pedidos',done:'Seguimiento'}[page]
 document.body.dataset.page=page
 $('main').className=page==='home'?'landing':''
 $('header').innerHTML=!['home','all'].includes(page)?'':topline()
 $('main').innerHTML=(title?'<div class="row title">'+backButton()+'<h1>'+title+'</h1>'+badge+'</div>':'')+content()
 const phase=['cart','checkout','review'].indexOf(page)
 if(phase>=0&&cart.length) $('.title').insertAdjacentHTML('afterend','<div class=progress>'+['Carrito','Entrega','Resumen'].map((t,i)=>'<span class="'+(i<=phase?'on':'')+'" '+(i===phase?'aria-current="step"':'')+'><b>'+(i<phase?'✓':i+1)+'</b> '+t+'</span>').join('')+'</div>')
 const active=phase>=0?'cart':page==='done'?'orders':page==='menu'?'all':page==='favorites'||page==='profile'?'':['promos','meals','bulletins','help'].includes(page)?'home':page
 $('nav').innerHTML=['item','story','thread'].includes(page)?'':['home','all','chats','orders','cart'].map((a,j)=>btn(a,(j===4?bag:j===2?chatBadge():icon(['home','grid','chat','receipt'][j]))+'<span>'+['Inicio','Locales','Chat','Pedidos','Carrito'][j]+'</span>',active===a?'active':'')).join('')
 if(n&&['home','all','menu','favorites','promos','meals'].includes(page))$('main').insertAdjacentHTML('beforeend',cta('cart','<span>'+icon('bag')+' Ver carrito · '+n+'</span><b>'+money(payable())+'<small>'+(pickup?'Recoger':fee()===null?'Sin domicilio':'Con domicilio')+'</small>'+icon('arrow')+'</b>','basket'))
 indicate()
 scrollers.forEach((k,j)=>{if($(k))$(k).scrollLeft=left[j]})
 if(top)$('main').focus({preventScroll:true})
 scrollTo(0,top?0:y)
 if(page==='story') playStory()
 if(page==='thread')setupThread()
}
function clearFilters(){q='';cap=cat=sort=0;showAll=false}
function updateFilters(){
 const n=findItems(+$('#cap').value,$('#sort').selectedIndex).length
 $('[data-a=apply]').textContent=n?'Ver '+n+' producto'+(n===1?'':'s'):'Ver resultados (0)'
}
function itemPage(i,j=-1){
 openPage('item',()=>{
  const x=cart[j]
  id=i;editIndex=j;extras=x?.variant?.slice()||choicesFor(i);message=Array.isArray(x?.message)?x.message.slice():x?.message?[x.message]:[];adicSel=x?.adic?.slice()||[];packSel=x?.pack||'';qty=x?.n||1;draft=x?.note||''
 })
}
function put(){
 const note=draft.trim(),variant=extras.slice(),adic=(items[id][12]||[]).map(a=>a[0]).filter(n=>adicSel.includes(n)),pack=packSel
 message=message.slice(0,qty).map(m=>String(m||'').trim());if(!message.some(Boolean))message=[]
 const same=x=>x.note===note&&JSON.stringify(x.variant||[])===JSON.stringify(variant)&&JSON.stringify(x.adic||[])===JSON.stringify(adic)&&(x.pack||'')===pack
 const x=message.length?null:cart.find((x,j)=>j!==editIndex&&x.i===id&&!msgs(x).length&&same(x))
 if(x){x.n+=qty;if(editIndex>=0)cart.splice(editIndex,1)}
 else if(editIndex>=0)cart[editIndex]={i:id,n:qty,note,variant,message,adic,pack}
 else cart.push({i:id,n:qty,note,variant,message,adic,pack})
 revision++
 if(editIndex>=0&&canPush&&history.state?.session===session){history.back();return}
 openPage('cart',()=>{},true)
}
function repeatCart(){
 const copy=records[orderIndex].map(x=>({...x}))
 openPage('cart',()=>{cart=copy;revision++})
}
function setFilterResults(){limit=20;
 $('#results').innerHTML=results()
 indicate()
 scrollTo(0,0)
}
document.oninput=e=>{
 const t=e.target
 if(extraInput(t))return
 if(t.matches('[data-choice]')){extras=extras.slice();extras[+t.dataset.choice]=+t.value;$('#price').textContent=itemPrice()}
 else if(t.matches('[data-ded]')){message=message.slice();message[+t.dataset.ded]=t.value}
 else if(t.matches('[data-adic]')){const n=items[id][12][+t.dataset.adic][0];adicSel=t.checked?[...adicSel,n]:adicSel.filter(x=>x!==n);$('#price').textContent=itemPrice()}
 else if(t.matches('[data-pack]')){packSel=t.value;$('#price').textContent=itemPrice()}
 else if(t.id==='adult'){adult=t.checked;reviewValid=false}
 else if(t.id==='note')draft=t.value
 else if(t.id==='localQ'){localQ=t.value;$('#directory').innerHTML=directory();indicate()}
 else if(t.type==='search'){q=t.value;setFilterResults()}
 else if(t.name){reviewValid=false;data[t.name]=t.value;t.removeAttribute('aria-invalid');const er=$('#error-'+t.name);if(er)er.textContent=''}
}
document.onchange=e=>{if(e.target.closest('#filters'))updateFilters()}
document.onkeydown=e=>{if(extraKeys(e))return;if(e.key==='Enter'&&e.target.type==='search'){e.preventDefault();e.target.blur()}}
document.onsubmit=e=>{
 e.preventDefault()
 if(e.target.id==='messageForm')return sendChat()
 if(page!=='checkout'||!cart.length)return
 if($('#adult')&&!adult){toast('Confirma tu mayoría de edad');$('#adult').focus();return}
 let first=null
 for(const input of e.target.querySelectorAll('input,select,textarea')){
  const k=input.name;if(!k)continue
  let val=input.value.trim()
  if(k==='phone')val=val.replace(/[\s()-]/g,'').replace(/^\+57/,'')
  const reason=input.required&&!val?'Completa este campo.':k==='phone'&&!/^3\d{9}$/.test(val)?'Escribe 10 dígitos que empiecen por 3.':''
  if(reason){
   first=first||input
   input.setAttribute('aria-invalid','true')
   $('#error-'+k).textContent=reason
  }else data[k]=val
 }
 if(first){first.focus();first.scrollIntoView({block:'center'});return}
 reviewValid=true;openPage('review')
}
document.onclick=e=>{
 const b=e.target.closest('[data-a]')
 if(!b||b.disabled)return
 const [a,v]=b.dataset.a.split(':'),i=+v
 if(extraActions(a,i,b))return
 switch(a){
 case 'moreResults':limit+=20;draw(false);return
 case 'pickup':case 'delivery':pickup=a==='pickup';if(pickup)gift=false;reviewValid=false;draw(false);return
 case 'gps':return toggleLocation()
 case 'breakfast':case 'lunch':return openPage('meals',()=>{mealType=+(a==='lunch');limit=20})
 case 'browse':$('#moreInfo').close();openPage('all');return
 case 'closeInfo':$('#moreInfo').close();return
 case 'contact':location.assign('https://wa.me/'+(page==='menu'?whatsapp[storeId]:D.whatsappGhost)+'?text='+encodeURIComponent('Hola, quisiera consultar la carta de '+(page==='menu'?shops[storeId]:'Servicios Ghost')+'.'));return
 case 'whatsapp':return sendWhatsapp(i)
 case 'filters':$('#cap').value=cap;$('#sort').selectedIndex=sort;updateFilters();$('#filters').showModal();return
 case 'cancel':$('#filters').close();return
 case 'resetFilters':$('#cap').value=0;$('#sort').selectedIndex=0;updateFilters();return
 case 'apply':cap=+$('#cap').value;sort=$('#sort').selectedIndex;$('#filters').close();draw();return
 case 'home':return openPage('home',()=>{clearFilters();limit=20},page==='home')
 case 'catalog':showAll=true;limit=20;draw();return
 case 'clear':clearFilters();draw();return
 case 'slide':slide=i;setFilterResults();return
 case 'cat':cat=i;setFilterResults();return
 case 'fav':{
  if(fav.has(i))fav.delete(i);else fav.add(i)
  guardarFavoritos()
  draw(false)
  toast(fav.has(i)?'Guardado en favoritos':'Eliminado de favoritos')
  return
 }
 case 'mode':localMode=i;draw(false);return
 case 'resetLocal':localMode=0;localQ='';draw();return
 case 'course':{limit=20;
  const y=$('.mast').getBoundingClientRect().bottom+scrollY
  menuCat=i;draw(false);if(scrollY>y)scrollTo(0,y);const tab=$('.menuTabs .selected');if(tab)tab.parentNode.scrollLeft=tab.offsetLeft-35
  return
 }
 case 'list':case 'grid':rows=a==='list';draw(false);return
 case 'menu':return openPage('menu',()=>{storeId=i;menuCat=0;limit=20})
 case 'item':return itemPage(i)
 case 'back':return back()
 case 'more':return openPage('menu',()=>{storeId=shop(cart[0].i);menuCat=0})
 case 'plus':case 'minus':{
  const d=a==='plus'?1:-1
  if(v==='new'){qty=Math.max(1,qty+d);if(items[id][10])return draw(false);$('.step b').textContent=qty;$('#price').textContent=itemPrice();indicate();return}
  cart[i].n=Math.max(1,cart[i].n+d);revision++;draw(false);$('#live').textContent='Total '+money(payable());return
 }
 case 'remove':{
  const removed=cart.splice(i,1)[0]
  revision++;draw(false);toast('Producto eliminado',{removed,i});return
 }
 case 'undo':if(pending){cart.splice(pending.i,0,pending.removed);revision++;draw(false);toast('Producto recuperado')}return
 case 'quick':{
  if(items[i][9]||opts(i).length||packing(i)||items[i][12]?.length||items[i][13]?.length)return itemPage(i)
  const x=cart.find(x=>x.i===i&&!x.note&&!msgs(x).length&&!(x.adic||[]).length&&!x.pack)
  if(x)x.n++;else cart.push({i,n:1,note:''})
  revision++;draw(false);$('#live').textContent=items[i][0]+' en el carrito. '+(fee()===null?'Subtotal ':pickup?'Total ':'Total con domicilio ')+money(payable())
  return
 }
 case 'add':if(!items[id][9])put();return
 case 'edit':return itemPage(cart[i].i,i)
 case 'story':return openPage('story',()=>{storyIndex=i})
 case 'repeat':if(cart.length){$('#overwrite').showModal();return}return repeatCart()
 case 'acceptRepeat':$('#overwrite').close();return repeatCart()
 case 'keep':$('#overwrite').close();return
 case 'gift':case 'me':reviewValid=false;gift=a==='gift';draw(false);return
 case 'change':return back()
 case 'editCart':if(canPush&&current>1&&history.state?.session===session){history.go(-2);return}return openPage('cart',()=>{},true)
 case 'confirm':return sendOrder()
 case 'view':openPage('done',()=>{orderIndex=i});return checkOrders()
 case 'all':case 'favorites':case 'cart':case 'orders':case 'help':case 'checkout':
  if(a===page){scrollTo(0,0);return}
  return openPage(a)
 }
}
let start=null
document.addEventListener('touchstart',e=>{
 start=e.touches.length===1&&e.target.closest('.night')?e.touches[0]:null
},{passive:true})
document.addEventListener('touchend',e=>{
 if(!start||!e.target.closest('.night'))return
 const t=e.changedTouches[0],dx=t.clientX-start.clientX,dy=t.clientY-start.clientY
 start=null
 if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.35){
  if(e.cancelable)e.preventDefault()
  slide=(slide+(dx<0?1:featured.length-1))%featured.length;setFilterResults()
 }
},{passive:false})
// Lo que en el HTML de Ivan era simulado y aquí es real: guardar el pedido en
// la nube (la base revisa precios y opciones), abrir WhatsApp con el mensaje
// para cada local, seguir el estado con el código y recordar los datos.
function leer(k,def){try{const v=JSON.parse(localStorage.getItem(k));return v??def}catch{return def}}
function escribir(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
function datosGuardados(){
 const c=leer('ghost_cliente_v1',{})||{}
 return {me:c.nombre||'',to:'',address:c.direccion||'',phone:c.telefono||'',msg:'',pay:c.pago==='Transferencia'?'Transferencia':'Efectivo'}
}
function favoritosGuardados(){
 const ids=leer('ghost_favoritos_v1',[])
 return new Set((Array.isArray(ids)?ids:[]).map(x=>storeIds.indexOf(x)).filter(a=>a>=0))
}
function guardarFavoritos(){
 const antes=(leer('ghost_favoritos_v1',[])||[]).filter(x=>storeIds.indexOf(x)<0)
 escribir('ghost_favoritos_v1',antes.concat([...fav].map(a=>storeIds[a])))
}
let ubicacion=null,sending=false
function toggleLocation(){
 if(gps){gps=false;ubicacion=null;reviewValid=false;return draw(false)}
 if(!navigator.geolocation)return toast('Tu teléfono no comparte la ubicación')
 toast('Buscando tu ubicación…')
 navigator.geolocation.getCurrentPosition(p=>{ubicacion={lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy||0)};gps=true;reviewValid=false;draw(false)},()=>toast('No pudimos leer tu ubicación'),{enableHighAccuracy:true,timeout:15000})
}
const hora12=h=>{const [a,b]=h.split(':').map(Number),p=a<12?'a. m.':'p. m.',x=a%12||12;return x+(b?':'+String(b).padStart(2,'0'):'')+' '+p}
function tariffText(){
 if(!tariffs.length)return 'Se confirma por WhatsApp al coordinar la entrega.'
 return tariffs.map((t,k)=>(k?'y de ':'De ')+hora12(t.desde)+' a '+(t.hasta==='00:00'?'medianoche':hora12(t.hasta))+' son '+money(t.p)).join(' ')+'. Fuera de horario queda por confirmar.'
}
// Cada línea como la guarda la página actual: el id y el nombre llevan las
// opciones y adiciones, y el empaque va aparte (la base revisa todo).
const esAtemporal=a=>storeIds[a]==='atemporal'
const barrioTxt=()=>data.barrio&&data.barrio!=='__otro__'?data.barrio:''
const nameOf=x=>{const it=items[x.i],v=selected(x).map(o=>o[0]),ad=adicOf(x).map(a=>a[0]);return it[0]+(v.length?' ('+v.join(', ')+')':'')+(ad.length?' + '+ad.join(' + '):'')}
function lineOf(x){
 const it=items[x.i],a=it[5],pack=packOf(x),base=unit(x)-(pack?.p||0)
 const v=selected(x).map(o=>o[0]),ad=adicOf(x).map(o=>o[0]),m=msgs(x)
 const l={restaurante_id:storeIds[a],restaurante:shops[a],plato_id:it[6],plato:nameOf(x)+(pack?' + Empaque: '+pack.n:''),precio_unit:unit(x),precio_por_confirmar:!(base>0),cantidad:x.n,subtotal:unit(x)*x.n}
 if(it[15])return Object.assign(l,{menu_selecciones:it[15].selecciones,plato:it[0],nota:x.note||undefined})
 if(v.length||ad.length)l.plato_id+='--'+window.GhostComun.slug(v.join(', ')+(ad.length?' mas '+ad.join(' '):''))
 if(pack)l.empaque={id:pack.id,nombre:pack.n,precio_unit:pack.p,cantidad:x.n}
 const nota=[x.note,...(esAtemporal(a)?m.map(t=>'Mensaje para vaso o tarjeta: '+t):[])].filter(Boolean).join(' · ')
 if(nota)l.nota=nota
 if(m.length&&!esAtemporal(a))l.tarjeta=m.map(t=>({para:gift?data.to:'',de:gift?data.me:'',msg:t}))
 return l
}
function clientOf(){
 return {nombre:data.me,telefono:data.phone,direccion:pickup||gift?'':data.address,barrio:pickup||gift?undefined:barrioTxt()||undefined,pago:data.pay,
  notas:pickup?'Para recoger en el establecimiento':undefined,entrega:pickup?'recoger':undefined,domicilio:fee(),
  ubicacion:!pickup&&ubicacion?{lat:ubicacion.lat,lng:ubicacion.lng,precision:ubicacion.acc}:undefined,
  modo:gift?'regalo':'personal',destinatario:gift?{nombre:data.to,telefono:data.phone,referencia:data.address,mensaje:data.msg||undefined}:undefined}
}
const telCol=t=>{const d=String(t||'').replace(/\D/g,''),m=d.match(/(?:57)?(3\d{9})/);return m?m[1]:''}
function transferLines(locs,dom,porConfirmar){
 if(data.pay!=='Transferencia')return []
 if(porConfirmar)return ['No transferir hasta confirmar todos los precios.']
 if(dom==null&&!pickup)return ['Confirma el valor final con el local antes de transferir.']
 const d=locs.filter(a=>D.transfer[a])
 return d.length?['🏦 *DATOS PARA TRANSFERENCIA:*',...d.map(a=>shops[a]+': '+D.transfer[a]+(telCol(D.transfer[a])?'\n*Pagar con Nequi:* https://pay.nequi.com/co/pagar/'+telCol(D.transfer[a]):''))]:[]
}
const mapa=u=>'https://www.google.com/maps?q='+u.lat.toFixed(6)+','+u.lng.toFixed(6)
// Mismo formato de mensaje que la página actual (21-mensaje-whatsapp.js).
function orderMessage(code,list){
 const locs=[...new Set(list.map(x=>shop(x.i)))],atemporal=locs.length===1&&storeIds[locs[0]]==='atemporal'
 const porConfirmar=list.some(x=>!(unit(x)>0)),sub=list.reduce((s,x)=>s+unit(x)*x.n,0),dom=pickup||locs.length<groups().length?null:fee()
 const lugar=gift?data.address:[data.address,barrioTxt()].filter(Boolean).join(' · '),linea='━━━━━━━━━━━━━━━━━━━',out=[]
 const nombre=gift?data.to:data.me
 if(atemporal)out.push('☕ *'+shops[locs[0]]+'*','Código: '+code,'Tipo: '+(gift?'Regalo':'Consumo personal'),'','*Productos*')
 else out.push('👻 *'+locs.map(a=>shops[a]).join(' · ').toUpperCase()+'*',linea,'Código: '+code,'')
 locs.forEach(a=>{
  if(locs.length>1)out.push('*'+shops[a].toUpperCase()+'*')
  list.filter(x=>shop(x.i)===a).forEach(x=>{
   const l=lineOf(x),pack=packOf(x),nombre=items[x.i][15]?items[x.i][0]:nameOf(x)
   out.push(atemporal?'• '+x.n+' × '+nombre:'*'+nombre.toUpperCase()+'* ×'+x.n)
   if(pack)out.push('Empaque: '+pack.n+' ×'+x.n+' · '+money(pack.p*x.n))
   if(l.nota)out.push((atemporal?'_Indicación: ':'_Nota: ')+l.nota+'_')
   ;(l.tarjeta||[]).forEach(t=>{if(gift&&(t.para||t.de))out.push('_'+['Para: '+t.para,'De: '+t.de].join(' · ')+'_');out.push('“'+t.msg+'”')})
  })
  if(locs.length>1)out.push('*Subtotal '+shops[a]+': '+money(list.filter(x=>shop(x.i)===a).reduce((s,x)=>s+unit(x)*x.n,0))+'*')
 })
 const total=sub+(dom??0)
 if(atemporal){
  if(gift&&data.msg)out.push('','💌 *Mensaje en vaso o tarjeta*','“'+data.msg+'”')
  out.push('',pickup?'*Recogida en el local*':gift?'*Entrega del regalo*':'*Entrega*',(gift?'Quien recibe: ':'Nombre: ')+nombre,'Teléfono: '+data.phone)
  if(gift)out.push('Quien pide: '+data.me)
  if(!pickup)out.push('Dirección o referencia: '+(lugar||'Por confirmar'))
  if(!pickup&&ubicacion)out.push('Mapa: '+mapa(ubicacion))
  out.push('','*Pago*','Productos: '+money(sub))
  if(!pickup)out.push('Domicilio: '+(dom==null?'Por confirmar':money(dom)))
  out.push((dom==null&&!pickup?'*Subtotal conocido:* ':'*Total a pagar:* ')+money(total),'Método de pago: '+data.pay,...transferLines(locs,dom,porConfirmar))
  return out.join('\n')
 }
 out.push(linea,'💰 *RESUMEN DE PAGO:*')
 if(dom!=null)out.push('Total Productos: '+money(sub),'Domicilio: '+money(dom))
 out.push('TOTAL A PAGAR: '+money(total)+(pickup?'':dom==null?' (más domicilio)':''),'Método de Pago: '+data.pay,...transferLines(locs,dom,porConfirmar),'')
 out.push((gift?'🎁 ':'🙋 ')+'*TIPO DE PEDIDO:* '+(gift?'REGALO':'CONSUMO PERSONAL'),pickup?'📍 *PARA RECOGER EN EL ESTABLECIMIENTO*':'📍 *ENTREGAR A:*','Nombre: '+nombre,'Teléfono: '+data.phone)
 if(gift)out.push('🙋 *QUIEN PIDE:* '+data.me)
 if(gift&&data.msg)out.push('💌 *DEDICATORIA:* '+data.msg)
 if(!pickup)out.push('📌 *UBICACIÓN:* '+(lugar||(ubicacion?mapa(ubicacion):'Por confirmar')))
 if(!pickup&&lugar&&ubicacion)out.push('🗺️ '+mapa(ubicacion))
 return out.join('\n')
}
// Un mensaje por número: al del local si lo tiene; si no, al de Servicios Ghost.
function destinations(code,list){
 const by=new Map()
 groups(list).forEach(a=>{const n=whatsapp[a];if(!by.has(n))by.set(n,[]);by.get(n).push(a)})
 const order=[...by.keys()].sort((x,y)=>(y==='573232277727')-(x==='573232277727'))
 return order.map(n=>({nombre:n===D.whatsappGhost?'Servicios Ghost':by.get(n).map(a=>shortNames[a]).join(', '),url:'https://wa.me/'+n+'?text='+encodeURIComponent(orderMessage(code,list.filter(x=>by.get(n).includes(shop(x.i)))))}))
}
async function sendOrder(){
 if(!cart.length||page!=='review'||sending)return
 if(window.GhostMaintenance?.canOrder?.()===false)return toast('La tienda no recibe pedidos en este momento')
 if(cart.some(x=>items[x.i][9])||groups().some(a=>statusAt(a)==='Cerrado'))return toast('Revisa: hay un local cerrado o un producto agotado')
 const payload={cliente:clientOf(),items:cart.map(lineOf),total:total()}
 let code
 sending=true;draw(false)
 try{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))
  const huella=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
  const intento=leer('ghost_intento_pedido_v1',null)
  if(intento&&intento.huella!==huella)escribir('ghost_intento_pedido_v1',null)
  code=intento&&intento.huella===huella?intento.codigo:Store.nuevoCodigo()
  escribir('ghost_intento_pedido_v1',{huella,codigo:code})
  await Store.crearPedido(Object.assign({},payload,{codigo:code,huella,reintento:!!(intento&&intento.huella===huella)}))
 }catch(err){
  sending=false;draw(false)
  return info('No pudimos guardar el pedido',err?.rechazado?'<p>'+esc(err.message||'Revisa los datos del pedido.')+'</p>':'<p>Tu carrito sigue guardado. Toca Enviar otra vez sin cambiar nada: se usará el mismo código'+(code?' ('+esc(code)+')':'')+'.</p>')
 }
 escribir('ghost_intento_pedido_v1',null)
 const list=cart.map(x=>({...x})),dest=destinations(code,list)
 const receipt='<h2>'+(pickup?'Recogida':'Entrega')+'</h2>'+details()+summary()
 metaOrders.unshift({pickup,total:payable(),code,estado:'recibido',dest,fecha:new Date().toISOString()});records.unshift(list);trackStep.unshift(0);orders.unshift(receipt)
 escribir('ghost_cliente_v1',Object.assign(leer('ghost_cliente_v1',{})||{},{nombre:data.me,telefono:gift?(leer('ghost_cliente_v1',{})||{}).telefono||'':data.phone,direccion:pickup||gift?(leer('ghost_cliente_v1',{})||{}).direccion||'':data.address,pago:data.pay}))
 escribir('ghost_mis_pedidos_v1',[{codigo:code,fecha:new Date().toISOString(),total:total()}].concat((leer('ghost_mis_pedidos_v1',[])||[]).filter(x=>x.codigo!==code)).slice(0,5))
 cart=[];gift=false;pickup=false;adult=false;gps=false;ubicacion=null;orderIndex=0;revision++;sending=false
 saveOrders()
 openPage('done',()=>{},true)
 if(dest.length===1)location.assign(dest[0].url)
}
function sendWhatsapp(j){
 const d=metaOrders[orderIndex]?.dest||[]
 if(d.length===1)return location.assign(d[0].url)
 info('Enviar por WhatsApp','<p>Tu pedido va en '+d.length+' mensajes, uno por número.</p>'+d.map(x=>'<a class=cta href="'+esc(x.url)+'">'+esc(x.nombre)+'</a>').join(''))
}
// Pedidos de este teléfono: se guardan con el id de cada plato, no su posición.
function saveOrders(){
 escribir('ghost_vitrina_pedidos_v1',records.slice(0,10).map((r,j)=>({...metaOrders[j],receipt:orders[j],step:trackStep[j],lines:r.filter(x=>!items[x.i][15]).map(x=>({r:storeIds[shop(x.i)],k:items[x.i][6],n:x.n,note:x.note||'',variant:x.variant||[],message:x.message||'',adic:x.adic||[],pack:x.pack||''}))})))
}
function loadOrders(){
 (leer('ghost_vitrina_pedidos_v1',[])||[]).forEach(o=>{
  const lines=(o.lines||[]).map(l=>({i:items.findIndex(x=>x[6]===l.k&&storeIds[x[5]]===l.r),n:l.n,note:l.note,variant:l.variant,message:l.message,adic:l.adic||[],pack:l.pack||''})).filter(x=>x.i>=0)
  if(!o.code||!lines.length)return
  records.push(lines);metaOrders.push({pickup:!!o.pickup,total:o.total,code:o.code,estado:o.estado||'recibido',dest:o.dest||[],fecha:o.fecha});trackStep.push(o.step||0);orders.push(o.receipt||'')
 })
}
const stages=['Recibido','En preparación','En camino','Entregado']
const stepOf=e=>({recibido:0,preparando:1,listo:2,'en-camino':2,entregado:3})[e]??0
function tracking(j){
 const m=metaOrders[j];if(!m)return empty('receipt','Sin pedidos todavía')
 const n=trackStep[j],st=m.pickup?['Recibido','En preparación','Para recoger','Recogido']:stages,cancel=m.estado==='cancelado'
 return '<div class=track><span class=eyebrow>PEDIDO · '+esc(m.code)+'</span><h1>'+(cancel?'Cancelado':st[n])+'</h1><div class=journey>'+st.map((t,k)=>'<div class="'+(k<=n&&!cancel?'lit':'')+'"><b>'+(k<n?'✓':k+1)+'</b><small>'+t+'</small></div>').join('')+'</div>'+(m.estado==='entregado'?rateBox(m.code):'')+(n>=3||cancel?cta('repeat','Repetir pedido'):'')+'</div>'+groups(records[j]).map(a=>chatLink(a,true)).join('')+(m.dest.length?cta('whatsapp','Enviar por WhatsApp','sub'):'')+orders[j]+cta('home','Volver al inicio','sub')
}
function past(){
 return records.length?records.map((r,j)=>'<div class=ticket>'+line('<em>'+esc(metaOrders[j].code)+'</em>',metaOrders[j].estado==='cancelado'?'Cancelado':metaOrders[j].pickup?['Recibido','En preparación','Para recoger','Recogido'][trackStep[j]]:stages[trackStep[j]])+'<div class=row>'+img(r[0].i,'thumb')+'<div class=grow><h2>'+orderName(r)+'</h2><small>'+r.reduce((s,x)=>s+x.n,0)+' uds. · '+money(metaOrders[j].total)+'</small></div></div>'+cta('view:'+j,'Seguir mi pedido '+icon('next'),'sub')+'</div>').join(''):empty('receipt','Sin pedidos todavía')
}
// Estado real con el código (función pública de la base, sin datos personales).
let checking=false
async function checkOrders(){
 if(checking||!window.Store?.estadoPedido)return
 checking=true
 try{
  for(const [j,m] of metaOrders.entries()){
   if(j>4||['entregado','cancelado'].includes(m.estado))continue
   const p=await Store.estadoPedido(m.code).catch(()=>null)
   if(!p||p.estado===m.estado)continue
   m.estado=p.estado;trackStep[j]=stepOf(p.estado)
   if(page==='done'&&orderIndex===j||page==='orders')draw(false)
  }
  saveOrders()
 }finally{checking=false}
}
// Calificar el pedido entregado, como en la página actual (suma al promedio del local).
Object.assign(paths,{star:'M12 3l2.7 5.6 6.2.9-4.5 4.3 1 6.2L12 17l-5.5 3 1-6.2L3 9.5l6.2-.9Z'})
const rated=code=>(leer('ghost_calificados_v1',[])||[]).includes(code)
function rateBox(code){
 if(rated(code))return '<p>Gracias por calificar tu pedido.</p>'
 return '<div class=rateOrder><p>¿Cómo estuvo tu pedido?</p><div class=row>'+[1,2,3,4,5].map(n=>btn('rate:'+n,icon('star'),'round','Calificar con '+n+' de 5')).join('')+'</div></div>'
}
async function rateOrder(n){
 const m=metaOrders[orderIndex];if(!m||rated(m.code))return
 document.querySelectorAll('[data-a^="rate:"]').forEach((b,k)=>{b.disabled=true;b.classList.toggle('chosen',k<n)})
 const mark=()=>escribir('ghost_calificados_v1',[m.code].concat((leer('ghost_calificados_v1',[])||[]).filter(c=>c!==m.code)).slice(0,30))
 try{await Store.calificarPedido(m.code,n);mark();toast('Gracias, tu calificación quedó guardada')}
 catch(e){if(/ya fue calificado/i.test(e.message||'')){mark();toast('Este pedido ya estaba calificado')}else toast(e.message||'No se pudo guardar la calificación')}
 draw(false)
}
// Menú del día (desayuno o almuerzo) que cada local publica en el panel, con
// las mismas reglas que la página actual y que revisa la base al guardar.
const menuPick={}
const menuDe=(a,tipo)=>{const m=D.rests[a][tipo];return m&&m.activo&&(!m.fecha||m.fecha===window.GhostComun.hoyISO())?m:null}
const grupoObligatorio=g=>!!g&&(!!g.obligatorio||(g.opciones||[]).some(o=>typeof o.precio==='number'&&o.precio>0))
function grupoVisible(a,tipo,g){
 const c=g.mostrarSi
 if(!c||!c.grupo||!c.valor)return true
 const grupos=menuDe(a,tipo).grupos||[],k=grupos.findIndex(x=>x.nombre===c.grupo)
 return k>=0&&(menuPick[a+tipo]?.[k]||[]).includes(c.valor)
}
function menuPrecio(a,tipo){
 const m=menuDe(a,tipo),pick=menuPick[a+tipo]||{}
 let p=Number(m.precio)||0
 ;(m.grupos||[]).forEach((g,gi)=>{if(!grupoVisible(a,tipo,g))return;(pick[gi]||[]).forEach(v=>{const o=(g.opciones||[]).find(o=>o.n===v);if(typeof o?.precio==='number'&&o.precio>0)p=o.precio})})
 return p
}
function menuCard(a,tipo){
 const m=menuDe(a,tipo),pick=menuPick[a+tipo]||{},open=statusAt(a)!=='Cerrado'
 const grupos=(m.grupos||[]).map((g,gi)=>{
  if(!grupoVisible(a,tipo,g))return ''
  const multi=g.tipo==='multiple',ops=(g.opciones||[]).filter(o=>o&&o.n&&!o.agotado)
  return '<fieldset><legend>'+esc(g.nombre)+' <small>'+(grupoObligatorio(g)?'elige 1':multi?'los que quieras o ninguno':'elige 1 o ninguno')+'</small></legend>'+
   (ops.map(o=>'<label class=addon><input type='+(multi?'checkbox':'radio')+' name="menu-'+a+'-'+tipo+'-'+gi+'" data-menu-op="'+a+':'+tipo+':'+gi+'" value="'+esc(o.n)+'" '+((pick[gi]||[]).includes(o.n)?'checked':'')+'>'+esc(o.n)+(typeof o.precio==='number'&&o.precio>0?' · '+money(o.precio):'')+'</label>').join('')||'<p>Hoy no hay</p>')+'</fieldset>'
 }).join('')
 return '<div class="box menuDay" id="menu-'+a+'-'+tipo+'"><div class=shopLine>'+logoPic(a)+'<h2>'+esc(m.titulo||(tipo==='almuerzo'?'Almuerzo del día':'Desayuno del día'))+'</h2><small>'+esc(shortNames[a])+'</small></div>'+
  (m.foto?'<img class=menuPhoto src="'+esc(m.foto)+'" alt="">':'')+(m.desc?'<p>'+esc(m.desc)+'</p>':'')+grupos+
  cta(open?'menuAdd:'+a+':'+tipo:'noop',open?'<span>Agregar</span><b>'+money(menuPrecio(a,tipo))+'</b>':'Cerrado')+'</div>'
}
function menusHTML(tipo){return locals.filter(a=>menuDe(a,tipo)).map(a=>menuCard(a,tipo)).join('')}
function menuInput(t){
 if(!t.matches('[data-menu-op]'))return false
 const [a,tipo,gi]=t.dataset.menuOp.split(':'),k=a+tipo,g=menuDe(+a,tipo).grupos[+gi]
 const pick=menuPick[k]=menuPick[k]||{}
 pick[gi]=g.tipo==='multiple'?[...document.querySelectorAll('[data-menu-op="'+t.dataset.menuOp+'"]:checked')].map(x=>x.value):t.checked?[t.value]:[]
 // Lo que depende de otra elección se borra si esa elección cambió.
 ;(menuDe(+a,tipo).grupos||[]).forEach((x,j)=>{if(!grupoVisible(+a,tipo,x))delete pick[j]})
 $('#menu-'+a+'-'+tipo).outerHTML=menuCard(+a,tipo)
 return true
}
function addMenu(a,tipo){
 const m=menuDe(a,tipo);if(!m||statusAt(a)==='Cerrado')return
 const pick=menuPick[a+tipo]||{},elecciones=[],faltan=[]
 ;(m.grupos||[]).forEach((g,gi)=>{
  if(!grupoVisible(a,tipo,g))return
  const vals=(g.opciones||[]).filter(o=>(pick[gi]||[]).includes(o.n)&&!o.agotado).map(o=>o.n)
  if(!vals.length&&grupoObligatorio(g))faltan.push(g.nombre||'una opción')
  elecciones.push({indice:gi,grupo:g.nombre,valores:vals,sin:!vals.length||undefined})
 })
 if(faltan.length)return toast('Falta escoger: '+faltan.join(', '))
 const resumen=elecciones.map(e=>e.sin?'Sin '+String(e.grupo||'').toLowerCase():e.valores.join(', ')).join(' · ')
 const titulo=m.titulo||(tipo==='almuerzo'?'Almuerzo del día':'Desayuno del día')
 items.push([titulo+(resumen?' ('+resumen+')':''),m.foto||'',menuPrecio(a,tipo),0,m.desc||'',a,tipo+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),titulo,[],false,false,false,[],[],0,{tipo,selecciones:elecciones.map(({indice,grupo,valores})=>({indice,grupo,valores}))}])
 if(m.foto)assets[m.foto]=m.foto
 cart.push({i:items.length-1,n:1,note:''});revision++;delete menuPick[a+tipo]
 openPage('cart')
}
// Instalar la app, como el botón de la página actual.
let installPrompt=null
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
Object.assign(paths,{download:'M12 3v12m-5-5 5 5 5-5M4 20h16'})
function installApp(){
 if(installPrompt){installPrompt.prompt();installPrompt.userChoice.finally(()=>{installPrompt=null});return}
 const ua=navigator.userAgent||'',interno=/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|; wv\)/i.test(ua)
 const pasos=interno?['Estás dentro de WhatsApp, Instagram o Facebook, que no dejan instalar apps.','Toca el menú ⋯ y elige Abrir en el navegador.','Ya en Chrome o Safari, toca otra vez Instalar la app.']
  :/iphone|ipad|ipod/i.test(ua)?['Abre esta página en Safari.','Toca Compartir (el cuadro con la flecha).','Elige Agregar a pantalla de inicio.']
  :['Abre esta página en Chrome.','Toca el menú ⋮ de arriba a la derecha.','Elige Instalar aplicación o Agregar a pantalla principal.']
 info('Instalar la app','<p>Así Servicios Ghost queda en tu pantalla de inicio y pides más rápido.</p><ol>'+pasos.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>')
}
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
