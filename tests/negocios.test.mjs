/* Pruebas unitarias de js/negocios.js (sin navegador). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const leer = (ruta) => readFileSync(new URL("../" + ruta, import.meta.url), "utf8");
const contexto = vm.createContext({});
vm.runInContext(leer("js/data.js") + "\n;this.RESTAURANTES = RESTAURANTES;", contexto);
vm.runInContext(leer("js/negocios.js"), contexto);
const { GhostNegocios: N, RESTAURANTES } = contexto;
const precioTxt = (n) => "$" + n;
const items = (r) => r.carta.flatMap((s) => s.items);

test("los demás negocios no cambian", () => {
  const fenix = RESTAURANTES.find((r) => r.id === "chino-el-fenix");
  assert.equal(N.prepararCatalogo(fenix, 3, precioTxt), fenix);
});

test("D'Barrio: la carta directa muestra cada granizado con su tamaño y no le agrega sabores", () => {
  const dbarrio = RESTAURANTES.find((r) => r.id === "granizados-dbarrio");
  assert.deepEqual([...dbarrio.carta.map((s) => s.sec)], ["Con licor", "Sin licor"]);
  const listo = N.prepararVasoDbarrio(dbarrio);
  for (const it of items(listo)) {
    const tamano = it.opciones.find((g) => g.nombre === "Tamaño");
    assert.ok(tamano, it.id + " tiene grupo Tamaño");
    assert.deepEqual([...tamano.opciones.map((o) => o.n)], ["8 oz", "12 oz", "16 oz"]);
    assert.ok(!it.opciones.some((g) => g.nombre === "Sabor"), it.id + " no recibe el grupo Sabor del vaso");
  }
  assert.deepEqual(items(listo).map((it) => it.id), items(dbarrio).map((it) => it.id));
});

test("Tricarne: solo muestra la promoción del día y la anuncia con su precio", () => {
  const tricarne = {
    id: "tricarne", promo: { texto: "Promociones por día · ver carta" },
    carta: [
      { sec: "Promos", items: [
        { id: "tc-carta-93", n: "Promo lunes", p: 20000 },
        { id: "tc-carta-92", n: "Promo martes", p: 21000 },
      ] },
      { sec: "Carta", items: [{ id: "tc-hamburguesa", n: "Hamburguesa", p: 18000 }] },
    ],
  };
  const lunes = N.promocionesTricarne(tricarne, 1, precioTxt);
  assert.deepEqual(items(lunes).map((it) => it.id), ["tc-carta-93", "tc-hamburguesa"]);
  assert.equal(lunes.promo.texto, "Promo lunes · $20000");

  const domingo = N.promocionesTricarne(tricarne, 0, precioTxt);
  assert.deepEqual(domingo.carta.map((s) => s.sec), ["Carta"], "sin promoción se oculta la sección vacía");
  assert.equal(domingo.promo.texto, "");
});

test("Empaques: se quitan de la carta de Atemporal y de los negocios que los ocultan", () => {
  const conEmpaques = (id, promo) => ({
    id, promo,
    carta: [
      { sec: "Bebidas", items: [{ id: "b1", n: "Bebida", p: 1000, opciones: [{ nombre: "Empaque", opciones: [] }, { nombre: "Tamaño", opciones: [] }] }],
        adiciones: [{ n: "Empaque: bolsa", p: 500 }, { n: "Queso", p: 1000 }] },
      { sec: "Empaques", items: [{ id: "e1", n: "Caja", p: 1500 }] },
    ],
  });
  for (const r of [conEmpaques("atemporal"), conEmpaques("otro", { empaques: { activo: false } })]) {
    const c = N.cartaCliente(r);
    assert.deepEqual(c.carta.map((s) => s.sec), ["Bebidas"], r.id);
    assert.deepEqual(c.carta[0].items[0].opciones.map((g) => g.nombre), ["Tamaño"]);
    assert.deepEqual(c.carta[0].adiciones.map((a) => a.n), ["Queso"]);
  }
  const normal = conEmpaques("otro");
  assert.equal(N.cartaCliente(normal), normal, "con empaques activos no se toca");
});

test("Bien Chingón muestra la nota de para llevar; Doble Capricho no, su precio ya trae el empaque", () => {
  assert.equal(N.NOTAS_CARTA["que-chingon"], "Para llevar, cada producto sube $1.000.");
  assert.equal(N.NOTAS_CARTA["doble-capricho"], undefined);
  assert.equal(N.NOTAS_CARTA["chino-el-fenix"], undefined);
});
