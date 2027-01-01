// Solo carga funciones locales de la central. Sin red, sin geolocalización ni avisos.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const web=process.env.GHOST_TEST_WEB || new URL('../central/', import.meta.url);
const read=name=>readFileSync(typeof web==='string'?web+'/'+name:new URL(name,web),'utf8');
const source=read('operacion.js');
const changes=JSON.parse(read('mapa-version.json')).pasos.map(p=>p[2]).join('\n');
const section=(s,a,b)=>{
  const start=s.indexOf(a), end=s.indexOf(b,start);
  assert.ok(start>=0 && end>start, 'Revisar sección '+a);
  return s.slice(start,end);
};
const map=runInNewContext('let patched=false;'+section(source,'function prepareMap','function hideMap')+'prepareMap(html)',{html:changes});
const time=Date.parse('2026-12-29T15:40:00Z');
const id='22222222-2222-4222-8222-222222222222';
function rider(age,enabled,linked=true){
  const point=age==null?null:{lat:1.332,lng:-74.844,precision:6,hora:new Date(time-age).toISOString()};
  const row={id,turno:enabled,vinculado:linked,nombre:'Moto local',punto:point};
  const panel={ahora:new Date(time).toISOString(),equipo:[row],activo:true,
    pedidos:[{codigo:'LOCAL',estado:'listo',destino:{tipo:'personal'},paradas:[{punto:{lat:1.333,lng:-74.844}}]}]};
  return runInNewContext(section(map,'const numeros=new Map()', 'async function sembrar')+
    section(map,'function estado(){','async function fijar')+'panel=fixture;estado()', {fixture:panel});
}

test('Conserva el último punto del turno tras perder Internet sin habilitar otra oferta',()=>{
  const active=rider(4000,true);
  assert.equal(active.fleet[0].vivo,true);
  assert.equal(active.orders[0].candidates.length,1);
  assert.equal(rider(25000,true).fleet[0].vivo,false);
  const stale=rider(185000,false);
  assert.equal(stale.fleet[0].lat,1.332);
  assert.equal(stale.fleet[0].ghostId,id);
  assert.equal(stale.fleet[0].vivo,false);
  assert.equal(stale.fleet[0].on,false);
  assert.equal(stale.orders[0].candidates.length,0);
  assert.equal(rider(null,false).fleet[0].lat,null);
  assert.equal(rider(185000,false,false).fleet[0].lat,null);
});

test('Interpola solo entre lecturas cercanas, descarta regresiones y se detiene al final',()=>{
  const api=runInNewContext(section(source,'const metres=','let geodata=')+
    '({ingest,point:t=>at(byRider.get("x"),t),joinable})',
    {byRider:new Map(),now:()=>time,geo:()=>true,reduce:{matches:false}});
  const a=[time-6000,1.331,-74.84,5],b=[time-3000,1.3312,-74.84,6];
  api.ingest('x',a,1);api.ingest('x',b,101);
  assert.ok(api.point(1500)[1]>a[1] && api.point(1500)[1]<b[1]);
  api.ingest('x',a,1600);
  assert.equal(api.point(61000)[1],b[1]);
  assert.equal(api.joinable([time-200000,...a.slice(1)],b),false);
  assert.equal(api.joinable(a,[time-3000,1.36,-74.84,3]),false);
  assert.equal(api.joinable(a,[time-3000,1.3312,-74.84,110]),false);
});

test('El marcador de una entrega y el de Equipo pasan de última señal a GPS y desaparecen al cerrar',()=>{
  const driver=rider(185000,false).fleet[0];
  const nodes=[];
  let actual={lat:driver.lat,lng:driver.lng,old:true};
  const window={opDraw(){},ghostMotion:{position:key=>{assert.equal(key,id);return actual},drawTrail(){}}};
  const document={createElement:()=>({span:{},style:{},classList:{toggle(){}},setAttribute(){},querySelector(){return this.span}})};
  const env={window,document,layer:{append:e=>nodes.push(e),replaceChildren:()=>{nodes.length=0}},
    queue(){},controls(){},stop(){},plain:x=>x,icon:()=>'',strip:{},W:500,H:600,screen:()=>[20,80],fromGeo:xy=>xy};
  const api=runInNewContext('let model=null,playing=null,visible=true,followMode=false;'+
    section(map,'const toPoint=v=>','// The street graph')+
    section(map,'function describe(order,driver)','function stepAlongRoad')+
    section(map,'const originalDraw=window.opDraw','function controls()')+'({describe,paint})',env);
  for(const crew of [false,true]){
    actual={lat:driver.lat,lng:driver.lng,old:true};
    api.paint(api.describe(null,crew?null:driver),crew?[{...driver,leg:true,location:driver}]:[],false);
    assert.equal(nodes.length,1);
    window.opDraw({});assert.match(nodes[0].span.textContent,/Última señal/);
    actual.old=false;window.opDraw({});assert.equal(nodes[0].span.textContent,'Moto local');
    actual={ended:true};window.opDraw({});assert.equal(nodes[0].hidden,true);
  }
});
