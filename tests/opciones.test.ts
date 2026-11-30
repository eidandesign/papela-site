import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarVariacion, ejes, fotoDeModelo, hayCombinacion, modoOpciones, type VariacionOpcion } from "../lib/opciones.ts";

const v = (id: string, tamano: string | null, estilo: string | null, stock = 3, img: string | null = `https://x/${id}.webp`): VariacionOpcion => ({
  id, nombre: [tamano, estilo].filter(Boolean).join(" · "), tamano, estilo, imagen_url: img, stock,
});

const bolsas = [
  v("1", "Chica", "Calcetas"), v("2", "Chica", "Reno"),
  v("3", "Mediana", "Calcetas"), v("4", "Mediana", "Reno", 0),
];

test("tamaño y modelo se eligen por separado", () => {
  assert.equal(modoOpciones(bolsas), "tamano-modelo");
  assert.deepEqual(ejes(bolsas), { tamanos: ["Chica", "Mediana"], estilos: ["Calcetas", "Reno"] });
});

test("solo tamaños → chips; solo modelos → fotos; nada → fotos de siempre", () => {
  assert.equal(modoOpciones([v("a", "Chica", null), v("b", "Grande", null)]), "tamano");
  assert.equal(modoOpciones([v("a", null, "Reno"), v("b", null, "Santa")]), "modelo");
  assert.equal(modoOpciones([v("a", null, null), v("b", null, null)]), "fotos");
  // incompleto (una sin tamaño) → no se arriesga
  assert.equal(modoOpciones([v("a", "Chica", null), v("b", null, null)]), "fotos");
});

test("buscar la combinación; si no existe, la primera del tamaño", () => {
  assert.equal(buscarVariacion(bolsas, "Mediana", "Calcetas")?.id, "3");
  assert.equal(buscarVariacion(bolsas, "Mediana", "Santa")?.id, "3");
  assert.equal(buscarVariacion(bolsas, null, "Reno")?.id, "2");
  assert.equal(buscarVariacion([], "Chica", null), null);
});

test("foto del modelo (prefiere la del tamaño elegido) y combinaciones con existencias", () => {
  assert.equal(fotoDeModelo(bolsas, "Reno", "Mediana"), "https://x/4.webp");
  assert.equal(fotoDeModelo(bolsas, "Reno"), "https://x/2.webp");
  assert.equal(hayCombinacion(bolsas, "Mediana", "Reno"), false);
  assert.equal(hayCombinacion(bolsas, "Chica", "Reno"), true);
  assert.equal(hayCombinacion(bolsas, null, "Calcetas"), true);
});
