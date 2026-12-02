import { test } from "node:test";
import assert from "node:assert/strict";
import { jpegParaTerceros } from "../lib/imagen-terceros.ts";

const B = "https://qrrqptkcgezposfmkvqy.supabase.co/storage/v1/object/public/producto-imagenes";

test("un WebP generado por el admin se cambia por su gemela JPEG", () => {
  assert.equal(jpegParaTerceros(`${B}/1796068728000-k3j2ab.webp`), `${B}/1796068728000-k3j2ab.jpg`);
  assert.equal(jpegParaTerceros(`${B}/sellos/1796068728000-k3j2ab.webp`), `${B}/sellos/1796068728000-k3j2ab.jpg`);
  assert.equal(jpegParaTerceros(`${B}/clases/1796068728000-k3j2ab.webp`), `${B}/clases/1796068728000-k3j2ab.jpg`);
  // Portada de un partner
  assert.equal(jpegParaTerceros(`${B}/partners/1796068728000-k3j2ab.webp`), `${B}/partners/1796068728000-k3j2ab.jpg`);
});

test("lo demás se manda tal cual", () => {
  // JPEG de siempre
  assert.equal(jpegParaTerceros(`${B}/1795816371047-dr1ie9jllpe.jpg`), `${B}/1795816371047-dr1ie9jllpe.jpg`);
  // WebP subido a mano (sin gemela)
  assert.equal(jpegParaTerceros(`${B}/papel-envolver-regalo-434-1796068728.webp`), `${B}/papel-envolver-regalo-434-1796068728.webp`);
  // otro bucket
  assert.equal(
    jpegParaTerceros("https://x.supabase.co/storage/v1/object/public/mini-sites/1796068728000-k3j2ab.webp"),
    "https://x.supabase.co/storage/v1/object/public/mini-sites/1796068728000-k3j2ab.webp",
  );
  assert.equal(jpegParaTerceros(null), null);
  assert.equal(jpegParaTerceros(""), null);
});
