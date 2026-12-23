import { test } from "node:test";
import assert from "node:assert/strict";
import { NOMBRE_X, OVALOS_TOP, acomodaNombre, foilValido } from "../lib/club/tarjeta-foil.ts";
import { centroSinBrinco, difAngulo, ejesDePantalla, inclinacionDe, suaviza } from "../lib/club/inclinacion.ts";

// Letra de ancho parejo: 0.5 px por carácter a 1 px de tamaño.
const medir = (t: string) => t.length * 0.5;

test("nombre corto: un renglón a tamaño completo", () => {
  const r = acomodaNombre("Ana Ruiz", 170, medir);
  assert.deepEqual(r.map((l) => l.texto), ["Ana Ruiz"]);
  assert.equal(r[0].px, 38);
});

test("nombre que no cabe: dos renglones, como el prototipo", () => {
  const r = acomodaNombre("Valeria Ruiz", 161, medir);
  assert.deepEqual(r.map((l) => l.texto), ["Valeria", "Ruiz"]);
  assert.equal(r[0].px, 38);
  assert.equal(r[0].x, NOMBRE_X);
  assert.ok(Math.abs(r[0].y - 94) < 0.5);
  assert.ok(Math.abs(r[1].y - 131) < 0.5);
});

test("nombre larguísimo: máximo dos renglones, completo y sin tocar saldo ni óvalos", () => {
  const nombre = "María Fernanda de la Concepción González Rodríguez Maldonado";
  for (const ancho of [90, 126, 180]) {
    const r = acomodaNombre(nombre, ancho, medir);
    assert.equal(r.length, 2);
    assert.equal(r.map((l) => l.texto).join(" "), nombre);
    for (const l of r) {
      assert.ok(medir(l.texto) * l.px <= ancho + 1e-6);
      assert.ok(l.y + l.px * 0.25 < OVALOS_TOP);
    }
  }
});

test("una sola palabra larga se achica; vacío no estampa nada", () => {
  const [l, ...resto] = acomodaNombre("Maximilianooooooo", 126, medir);
  assert.equal(resto.length, 0);
  assert.ok(l.px < 38);
  assert.deepEqual(acomodaNombre("   ", 126, medir), []);
});

test("foil desconocido cae a oro", () => {
  assert.equal(foilValido("plata"), "plata");
  for (const v of ["bronce", "toString", null, undefined, 3]) assert.equal(foilValido(v), "oro");
});

test("la postura inicial es el centro y la inclinación tiene topes", () => {
  const centro = { beta: 50, gamma: 5 };
  assert.deepEqual(inclinacionDe({ beta: 50, gamma: 5 }, centro), { ry: 0, rx: -0 });
  assert.deepEqual(inclinacionDe({ beta: 45, gamma: 15 }, centro), { ry: 10, rx: 5 });
  assert.deepEqual(inclinacionDe({ beta: 120, gamma: 80 }, centro), { ry: 18, rx: -13 });
  assert.deepEqual(inclinacionDe({ beta: -20, gamma: -80 }, centro), { ry: -18, rx: 13 });
});

test("ángulos que cruzan ±180", () => {
  assert.equal(difAngulo(-175, 175), 10);
  assert.equal(difAngulo(175, -175), -10);
});

test("con la pantalla acostada se intercambian los ejes", () => {
  const p = { beta: 10, gamma: 4 };
  assert.deepEqual(ejesDePantalla(p, 0), p);
  assert.deepEqual(ejesDePantalla(p, 90), { gamma: 10, beta: -4 });
  assert.deepEqual(ejesDePantalla(p, 270), { gamma: -10, beta: 4 });
  assert.deepEqual(ejesDePantalla(p, -90), ejesDePantalla(p, 270));
});

test("un brinco del sensor no mueve la tarjeta", () => {
  const centro = { beta: 80, gamma: 0 };
  const previa = { beta: 89, gamma: 2 };
  const actual = { beta: -91, gamma: 2 };
  const nuevo = centroSinBrinco(centro, previa, actual);
  assert.deepEqual(inclinacionDe(actual, nuevo), inclinacionDe(previa, centro));
  // Un movimiento normal conserva el centro.
  assert.equal(centroSinBrinco(centro, previa, { beta: 86, gamma: 5 }), centro);
});

test("el suavizado da lo mismo a 60 que a 120 lecturas por segundo", () => {
  const meta = { rx: 10, ry: -10 };
  let a = { rx: 0, ry: 0 }, b = { rx: 0, ry: 0 };
  for (let i = 0; i < 12; i++) a = suaviza(a, meta, 1000 / 60);
  for (let i = 0; i < 24; i++) b = suaviza(b, meta, 1000 / 120);
  assert.ok(Math.abs(a.rx - b.rx) < 1e-9 && Math.abs(a.ry - b.ry) < 1e-9);
});
