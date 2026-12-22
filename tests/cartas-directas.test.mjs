import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const leer = ruta => readFileSync(new URL("../" + ruta, import.meta.url), "utf8");
const indice = leer("restaurantes/index.html");
test("el directorio permanece accesible", () => {
  assert.doesNotMatch(indice, /http-equiv="refresh"/i);
});
for (const id of JSON.parse(leer("scripts/restaurantes.json"))) {
  test("carta directa de " + id, () => {
    const destino = "../#r=" + id;
    assert.ok(indice.includes('<a href="' + destino + '">'));
    const ficha = leer("restaurantes/" + id + ".html");
    assert.ok(ficha.includes('<meta http-equiv="refresh" content="0;url=' + destino + '">'));
  });
}
