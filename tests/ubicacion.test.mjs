/* Tarifas GPS. Coordenadas de referencia, sin pedidos reales. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { abrirTienda, agregarPlato, cerrarComunicado, irAPaso } from "./ayuda.mjs";

const horarios = [{ desde:"08:00", hasta:"22:00", p:3000 }, { desde:"22:00", hasta:"00:00", p:4000 }];

test("los seis sectores de referencia solo se asignan con un punto inequívoco", () => {
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const gps = app.slice(app.indexOf("var SECTORES_GPS"), app.indexOf("var ubicacion = null, solicitudGPS"));
  const { sectorDeUbicacion, SECTORES_GPS } = runInNewContext(gps + "\n({sectorDeUbicacion,SECTORES_GPS})");
  for (const [sector,lat,lng] of [
    ["Centro",1.334424,-74.841442], ["Camilo Torres",1.336157,-74.845780],
    ["Comuneros",1.339047,-74.844983], ["15 de Junio",1.339272,-74.849161],
    ["Bellavista",1.331952,-74.846386], ["Primavera",1.331021,-74.841538]
  ]) {
    assert.equal(sectorDeUbicacion({lat,lng,acc:12}).sector,sector);
    assert.equal(sectorDeUbicacion({lat,lng,acc:250}).aviso,"precision");
  }
  const [lng,lat] = SECTORES_GPS[0].puntos[0];
  assert.equal(sectorDeUbicacion({lng,lat,acc:10}).aviso,"limite");
  assert.equal(sectorDeUbicacion({lng:-74.8,lat:1.35,acc:5}).aviso,"fuera");
});

test("la ubicación actualiza el costo y habilita el envío sin escribir otro dato", {timeout:60000}, async () => {
  const t = await abrirTienda();
  const p = t.pagina;
  try {
    await p.route(/\/rest\/v1\/ajustes/, r => r.fulfill({json:[{clave:"domicilios",valor:{barrios:[],horarios}}]}));
    await p.context().grantPermissions(["geolocation"],{origin:new URL(t.url).origin});
    await p.context().setGeolocation({latitude:1.334424,longitude:-74.841442,accuracy:8});
    await p.goto(t.url+"#r=chino-el-fenix");
    await cerrarComunicado(p);
    await agregarPlato(p,"Arroz chino");
    await p.locator("#cartBar").click();
    await irAPaso(p, 2);
    await p.locator("#fNombre").fill("Cliente de prueba");
    await p.locator("#fTelefono").fill("3001234567");
    const enviar=p.locator("#btnWhatsapp");
    assert.notEqual(await enviar.getAttribute("data-falta"),null);
    await p.locator("[data-ubi-pedir]").click();
    await p.locator(".ubi__precio").filter({hasText:"Centro"}).waitFor();
    assert.equal(await enviar.getAttribute("data-falta"),null);
    assert.match(await p.locator(".ubi__precio").innerText(),/3\.000/);
    await irAPaso(p, 3);
    assert.match(await p.locator("[data-total-enviar]").innerText(),/20\.000/);
    await irAPaso(p, 2);
    assert.equal(await p.locator("#fBarrio").inputValue(),"");
    await p.clock.setFixedTime(new Date("2026-12-09T22:30:00-05:00"));
    await p.context().setGeolocation({latitude:1.336157,longitude:-74.845780,accuracy:8});
    await p.locator("[data-ubi-pedir]").click();
    await p.locator(".ubi__precio").filter({hasText:"Camilo Torres"}).waitFor();
    assert.match(await p.locator(".ubi__precio").innerText(),/4\.000/);
    await irAPaso(p, 3);
    assert.match(await p.locator("[data-total-enviar]").innerText(),/21\.000/);
    await irAPaso(p, 2);
    await p.locator("[data-ubi-quitar]").click();
    assert.notEqual(await enviar.getAttribute("data-falta"),null);
    assert.equal(await p.locator(".ubi__precio").count(),0);
    assert.deepEqual(t.registro.errores,[]);
    assert.equal(t.registro.whatsapp.length,0);
  } finally {await t.cerrar();}
});
