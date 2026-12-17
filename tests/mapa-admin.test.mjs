/* Mapa administrativo con ajustes simulados y sin peticiones de cartografía externa. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { abrirTienda } from "./ayuda.mjs";

async function panel(t,rol) {
 const p=t.pagina;
 await p.route(/openstreetmap\.org\//,ruta=>ruta.abort());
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
 await p.goto(t.url+'admin.html#mapa');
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
