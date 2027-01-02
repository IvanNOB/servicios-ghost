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
