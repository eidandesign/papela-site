import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarProductos, buscarSecciones, normalizar } from "../lib/busqueda-catalogo.ts";

const productos = [
  { id: "1", nombre: "Bolsa Pink Boots", descripcion: "Bolsas", colecciones: ["Bolsas y cajas de regalo"] },
  { id: "2", nombre: "Papel Ballerina", descripcion: "Papel decorativo", colecciones: ["Papel para envolver"] },
  { id: "3", nombre: "Libreta Acuarela", descripcion: "Hojas de algodón", colecciones: ["Libretas"] },
  { id: "4", nombre: "Caja Candy Box Kraft", descripcion: "Caja navideña", colecciones: ["Bolsas y cajas de regalo"] },
];

test("sin acentos ni mayúsculas", () => {
  assert.equal(normalizar("  Navideña CAJÓN "), "navidena cajon");
  assert.deepEqual(buscarProductos(productos, "ALGODON").map((p) => p.id), ["3"]);
});

test("mientras se escribe: el inicio de la palabra basta", () => {
  assert.deepEqual(buscarProductos(productos, "bols").map((p) => p.id), ["1", "4"]);
  assert.deepEqual(buscarProductos(productos, "pa").map((p) => p.id), ["2"]);
});

test("todas las palabras, en cualquier orden y campo", () => {
  assert.deepEqual(buscarProductos(productos, "kraft caja").map((p) => p.id), ["4"]);
  assert.deepEqual(buscarProductos(productos, "envolver ballerina").map((p) => p.id), ["2"]);
  assert.deepEqual(buscarProductos(productos, "bolsa acuarela"), []);
});

test("dentro de una palabra solo desde 4 letras", () => {
  assert.deepEqual(buscarProductos(productos, "navid").map((p) => p.id), ["4"]);
  assert.deepEqual(buscarProductos(productos, "ala"), []);
});

test("el nombre que empieza con lo escrito va primero; vacío no sugiere nada", () => {
  assert.equal(buscarProductos(productos, "caja")[0].id, "4");
  assert.deepEqual(buscarProductos(productos, "   "), []);
  assert.equal(buscarProductos(productos, "a", 2).length <= 2, true);
});

test("categorías por su título", () => {
  const secciones = [{ titulo: "Libretas" }, { titulo: "Bolsas y cajas de regalo" }, { titulo: "Papel para envolver" }];
  assert.deepEqual(buscarSecciones(secciones, "caja").map((s) => s.titulo), ["Bolsas y cajas de regalo"]);
  assert.deepEqual(buscarSecciones(secciones, "envol").map((s) => s.titulo), ["Papel para envolver"]);
  assert.deepEqual(buscarSecciones(secciones, ""), []);
});
