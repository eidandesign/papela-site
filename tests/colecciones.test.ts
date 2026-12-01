import { test } from "node:test";
import assert from "node:assert/strict";
import { seccionesPorColeccion, SIN_COLECCION } from "../lib/colecciones.ts";
import type { ProductoPublico } from "../lib/productos-publicos.ts";

let n = 0;
function producto(tags: string[]): ProductoPublico {
  n++;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    nombre: `Producto ${n}`,
    precio: 100,
    imagen_url: "https://cdn.example.com/foto.jpg",
    categoria: "Tienda",
    descripcion: null,
    stock: 1,
    color: null,
    medida: null,
    tags,
  };
}

test("producto cuyo único tag es sin-meta cae en Más productos (no desaparece)", () => {
  const secciones = seccionesPorColeccion([producto(["sin-meta"])]);
  assert.equal(secciones.length, 1);
  assert.equal(secciones[0].slug, SIN_COLECCION.slug);
  assert.equal(secciones[0].productos.length, 1);
});

test("sin-meta + libretas: solo en Libretas, sin sección sin-meta", () => {
  const secciones = seccionesPorColeccion([producto(["sin-meta", "libretas"])]);
  assert.deepEqual(
    secciones.map((s) => s.slug),
    ["libretas"]
  );
  assert.equal(secciones[0].productos.length, 1);
});

test("ninguna sección lleva el slug sin-meta aunque haya varios etiquetados", () => {
  const secciones = seccionesPorColeccion([
    producto(["sin-meta", "libretas"]),
    producto(["sin-meta"]),
    producto(["stickers"]),
    producto([]),
  ]);
  const slugs = secciones.map((s) => s.slug);
  assert.ok(!slugs.includes("sin-meta"), `slugs: ${slugs.join(", ")}`);
  assert.deepEqual(slugs, ["libretas", "stickers", SIN_COLECCION.slug]);
  // El solo-sin-meta y el sin tags comparten "Más productos".
  assert.equal(secciones.at(-1)!.productos.length, 2);
});

test("la comparación es normalizada: 'Sin-Meta ' también se ignora", () => {
  const secciones = seccionesPorColeccion([producto(["Sin-Meta "])]);
  assert.deepEqual(
    secciones.map((s) => s.slug),
    [SIN_COLECCION.slug]
  );
});

test("bolsas y papel para envolver van justo después de libretas", () => {
  const secciones = seccionesPorColeccion([
    producto(["stickers"]),
    producto(["papel para envolver"]),
    producto(["libretas"]),
    producto(["bolsas y cajas de regalo"]),
  ]);
  assert.deepEqual(
    secciones.map((s) => s.slug),
    ["libretas", "bolsas-y-cajas-de-regalo", "papel-para-envolver", "stickers"],
  );
});
