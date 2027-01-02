/* Mapa administrativo con ajustes simulados y sin peticiones de cartografía externa. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

async function panel(t,rol,calle=false) {
 const p=t.pagina;
 await p.route(/openstreetmap\.org\//,ruta=>ruta.abort());
 if(calle)await p.route(/vector\.openstreetmap\.org\/shortbread_v1\/14\//,ruta=>{
  const centro=ruta.request().url().endsWith('/4785/8131.mvt');
  return ruta.fulfill({contentType:'application/vnd.mapbox-vector-tile',body:centro?viaCentro():Buffer.alloc(0)});
 });
 await p.route(/\/js\/store\.js(?:\?|$)/,async ruta=>{
  const respuesta=await ruta.fetch();
  const body=await respuesta.text()+`
   const datosPanel={};
   window.Store={...window.Store,supabaseDisponible:()=>true,
    sesionActual:async()=>({user:{email:"prueba@example.com"}}),
    miPerfil:async()=>({rol:${JSON.stringify(rol)},restaurante_id:"prueba"}),
    listar:async()=>[],listarPedidos:async()=>[],listarAliados:async()=>[],
    ajustesDisponibles:()=>true,columnasFaltantes:()=>[],
    leerAjustes:async()=>structuredClone(datosPanel),
    guardarAjuste:async(k,obj)=>{if(k!=="mapa_sectores")throw Error("Clave incorrecta");datosPanel[k]=structuredClone(obj)}
   };`;
  await ruta.fulfill({response:respuesta,body});
 });
 await p.goto(t.raiz+'admin.html#mapa');
 await p.locator('#vistaPanel').waitFor({state:'visible'});
}
test("el mapa privado conserva los cambios sin alterar las tarifas de los pedidos",{timeout:60000},async()=>{
 const t=await abrirTienda(),p=t.pagina;
 try{
  await panel(t,'admin');
  const mapa=p.frameLocator('#gaMapa iframe');
  await mapa.locator('#world').waitFor();
  await mapa.locator('#night').click();
  assert.match(await mapa.locator('#summary').innerText(),/4\.000/);
  await mapa.locator('#summary').click();
  await mapa.locator('#find').fill('alcaldia');
  await mapa.getByRole('button',{name:'Alcaldía Municipal'}).click();
  assert.equal(await mapa.locator('#quoteZone').innerText(),'Centro');
  await mapa.locator('#pitch').press('End');
  assert.equal(await mapa.locator('#pitch').inputValue(),'60');
  await mapa.locator('#street').click();
  await mapa.locator('#summary').click();
  await mapa.getByRole('button',{name:'Editar Centro'}).click();
  await mapa.locator('#amount0').fill('3500');
  await mapa.locator('#commit').click();
  await mapa.locator('#toast').filter({hasText:'Sector guardado'}).waitFor();
  await mapa.locator('#return').click();
  await p.locator('[data-ga-menu]').click();
  await p.locator('.panel-nav [data-ga-mapa]').click();
  await mapa.locator('#world').waitFor();
  assert.match(await mapa.locator('#summary').innerText(),/3\.500/);
  assert.deepEqual(t.registro.errores,[]);
 }finally{await t.cerrar()}
});
test("un aliado no recibe la opción ni puede abrir el mapa con el enlace directo",{timeout:30000},async()=>{
 const t=await abrirTienda();
 try{
  await panel(t,'aliado');
  assert.equal(await t.pagina.locator('#gaMapa,[data-ga-mapa]').count(),0);
 }finally{await t.cerrar()}
});

// Una vía norte-sur que atraviesa el Centro. MVT de prueba sin datos de usuarios.
function viaCentro(){
 const entero=n=>n<128?[n]:[(n&127)|128,...entero(n>>>7)];
 const campo=(id,datos)=>[id*8+2,...entero(datos.length),...datos];
 const linea=[9,3616*2,879*2,10,0,400*2].flatMap(entero);
 const via=[24,2,...campo(4,linea)];
 const capa=[...campo(1,Buffer.from('streets')),...campo(2,via),40,...entero(4096),120,2];
 return Buffer.from(campo(3,capa));
}
test("Caminar sigue una calle, actualiza la posición y regresa al mapa con la tarifa nocturna",{timeout:45000},async()=>{
 const t=await abrirTienda(),p=t.pagina;
 try{
  await panel(t,'admin',true);
  const mapa=p.frameLocator('#gaMapa iframe');
  await mapa.locator('#night').click();
  await mapa.locator('#walk').click();
  await mapa.locator('#walkKeys').waitFor({state:'visible'});
  assert.match(await mapa.locator('#walkZone').innerText(),/Centro/);
  assert.match(await mapa.locator('#walkZone').innerText(),/4\.000/);
  const panorama=mapa.locator('#panorama');
  const anterior=new URL(await panorama.getAttribute('href'));
  assert.equal(anterior.hostname,'www.google.com');
  assert.equal(anterior.searchParams.get('map_action'),'pano');
  await mapa.getByRole('button',{name:'Avanzar',exact:true}).click();
  await mapa.locator('#walkMeters').filter({hasText:/^[1-9]/}).waitFor({timeout:8000});
  const actual=new URL(await panorama.getAttribute('href'));
  assert.notEqual(actual.searchParams.get('viewpoint'),anterior.searchParams.get('viewpoint'));
  await mapa.locator('#walkBack').click();
  await mapa.locator('#quoteTitle').filter({hasText:'Fin del recorrido'}).waitFor();
  assert.equal(await mapa.locator('#quoteZone').innerText(),'Centro');
  assert.match(await mapa.locator('#quotePrice').innerText(),/4\.000/);
  assert.deepEqual(t.registro.whatsapp,[]);
  assert.deepEqual(t.registro.errores,[]);
 }finally{await t.cerrar()}
});
test("si falla la cartografía se puede reintentar o volver al mapa",{timeout:30000},async()=>{
 const t=await abrirTienda();
 try{
  await panel(t,'admin');
  const mapa=t.pagina.frameLocator('#gaMapa iframe');
  await mapa.locator('#walk').click();
  await mapa.locator('#walkAgain').waitFor();
  assert.match(await mapa.locator('#walkState').innerText(),/No se pudieron cargar/);
  await mapa.locator('#walkBack').click();
  await mapa.locator('#world').waitFor();
  assert.deepEqual(t.registro.errores,[]);
 }finally{await t.cerrar()}
});
