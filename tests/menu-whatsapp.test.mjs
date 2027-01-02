/* Pruebas de js/menu-whatsapp.js (sin navegador): leer el menú que un local manda por WhatsApp. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const leer = (ruta) => readFileSync(new URL("../" + ruta, import.meta.url), "utf8");
const contexto = vm.createContext({});
vm.runInContext(leer("js/importar.js"), contexto);
vm.runInContext(leer("js/menu-whatsapp.js"), contexto);
const { MenuWhatsapp, Importar } = contexto;
// Lo que sale del vm es de otro "reino": se pasa a JSON para comparar.
const plano = (x) => JSON.parse(JSON.stringify(x));
const nombres = (g) => plano(g.opciones.map((o) => o.n));

const FOGON = `🚨🎉🎊En el fogón llanero frente al parque le ofrecemos el mejor sazón de mamá
ALMUERZOS DESDE $12.000
SOPAS
🔥 Sopa  De Pasta y Caldo de Pajarilla.
PRINCIPIO
🔥 Frijoles   y  Arvejas.
,🔥 Proteína
Res ,cerdo, pechuga ala plancha carne molida, desmechada, huevos revueltos pericos🍳pollo sudado,sobre barriga en salsa, Hígado,Chunchulla y chorizo.
🎊🎉ESPECIAL DEL DÍA
🔥SOPA
🔥MOJARRA FRITA
 ARROZ, PATACÓN, ENSALADA, AGUACATE LIMON,Y LIMONADA $ 16000
🎊🎉PLATOS A LA CARTA
🔥 Frijoladas 35k
🔥 cáchama frita
Domicilio 3001234567`;

test("corrientazo con especial: grupos, precios y condiciones", () => {
  const r = plano(MenuWhatsapp.leer(FOGON));
  assert.equal(r.precio, 12000);
  assert.deepEqual(r.grupos.map((g) => g.nombre), ["Plato", "Sopa", "Principio", "Proteína"]);
  const plato = r.grupos[0];
  assert.equal(plato.obligatorio, true);
  assert.deepEqual(plato.opciones.map((o) => [o.n, o.precio]), [["Corriente", 12000], ["Especial del día", 16000]]);
  assert.deepEqual(nombres(r.grupos[1]), ["Sopa de pasta", "Caldo de pajarilla"]);
  assert.equal(r.grupos[1].mostrarSi, undefined, "la sopa va con los dos platos");
  assert.deepEqual(nombres(r.grupos[2]), ["Frijoles", "Arvejas"]);
  assert.deepEqual(nombres(r.grupos[3]), ["Res", "Cerdo", "Pechuga a la plancha", "Carne molida", "Desmechada",
    "Huevos revueltos pericos", "Pollo sudado", "Sobrebarriga en salsa", "Hígado", "Chunchulla", "Chorizo"]);
  assert.equal(r.grupos[3].obligatorio, true);
  assert.deepEqual(r.grupos[3].mostrarSi, { grupo: "Plato", valor: "Corriente" });
  assert.match(r.desc, /^Especial del día: sopa, mojarra frita, arroz, patacón, ensalada/);
  assert.doesNotMatch(r.desc, /\by limonada/);
});

test("lo que no es del menú del día no entra en las opciones", () => {
  const r = plano(MenuWhatsapp.leer(FOGON));
  assert.doesNotMatch(r.opcionesTexto, /3001234567|Domicilio|Frijolada|sazón/i);
  assert.deepEqual(r.aLaCarta.map((p) => [p.n, p.p]), [["Frijoladas", 35000], ["Cáchama frita", 0]]);
  assert.ok(r.avisos.some((a) => /a la carta/.test(a)));
});

test("el texto que llena el formulario lo entiende el lector del panel", () => {
  const r = plano(MenuWhatsapp.leer(FOGON));
  const otraVez = plano(Importar.parsearOpciones(r.opcionesTexto));
  assert.deepEqual(otraVez.map((g) => [g.nombre, g.opciones.length, !!g.obligatorio]),
    [["Plato", 2, true], ["Sopa", 2, false], ["Principio", 2, false], ["Proteína", 11, true]]);
});

test("menú sencillo con dos puntos y sin especial", () => {
  const r = plano(MenuWhatsapp.leer("*ALMUERZO DEL DÍA $13.000*\nSopa: sancocho\nProteína: pollo frito, carne de res, cerdo\nPrincipio: lentejas / frijol\nBebida: limonada y jugo de mango"));
  assert.equal(r.precio, 13000);
  assert.equal(r.desc, "");
  assert.deepEqual(r.grupos.map((g) => g.nombre), ["Sopa", "Proteína", "Principio", "Bebida"]);
  assert.deepEqual(nombres(r.grupos[1]), ["Pollo frito", "Carne de res", "Cerdo"]);
  assert.ok(r.grupos.every((g) => !g.mostrarSi));
});

test("un mensaje sin menú no inventa nada", () => {
  const r = plano(MenuWhatsapp.leer("Hola buenos días, hoy no hay almuerzo"));
  assert.equal(r.grupos.length, 0);
  assert.equal(r.precio, 0);
});
