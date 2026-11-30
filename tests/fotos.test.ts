import { test } from "node:test";
import assert from "node:assert/strict";
import { fotosDe } from "../lib/fotos.ts";

test("la portada va primero y no se repite", () => {
  assert.deepEqual(fotosDe({ imagen_url: "https://x/regalo.jpg", imagenes: ["https://x/regalo.jpg", "https://x/papel.jpg"] }), [
    "https://x/regalo.jpg",
    "https://x/papel.jpg",
  ]);
});

test("la portada manda aunque en la lista venga después", () => {
  assert.deepEqual(fotosDe({ imagen_url: "https://x/b.jpg", imagenes: ["https://x/a.jpg", "https://x/b.jpg"] }), [
    "https://x/b.jpg",
    "https://x/a.jpg",
  ]);
});

test("sin fotos o con huecos", () => {
  assert.deepEqual(fotosDe({ imagen_url: null, imagenes: [] }), []);
  assert.deepEqual(fotosDe({ imagen_url: "", imagenes: [" ", "https://x/a.jpg"] }), ["https://x/a.jpg"]);
  assert.deepEqual(fotosDe({ imagen_url: "https://x/a.jpg" }), ["https://x/a.jpg"]);
});
