import { test } from "node:test";
import assert from "node:assert/strict";
import { ANCLA_ILUSTRADORES, atajosCatalogo, instagramUrl, seccionesPorColeccion, SIN_COLECCION } from "../lib/colecciones.ts";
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

test("partners: su etiqueta es su tienda, con su marca y al final de las colecciones", () => {
  const tania = { marca: "TaniaD", slug: "taniad", logo_url: null, descripcion: null, instagram: null };
  const sticker = { ...producto(["taniad", "en-linea"]), partner: tania };
  const libreta = producto(["libretas"]);
  const otra = producto(["plumas"]);
  const secs = seccionesPorColeccion([sticker, libreta, otra]);
  assert.deepEqual(secs.map((s) => s.slug), ["libretas", "plumas", "taniad"]);
  const suya = secs.find((s) => s.slug === "taniad")!;
  assert.equal(suya.titulo, "TaniaD");
  // Sin su línea capturada no se inventa una leyenda.
  assert.equal(suya.descripcion, undefined);
  assert.equal(suya.partner?.marca, "TaniaD");
  assert.equal(secs.find((s) => s.slug === "libretas")!.partner, undefined);
});

test("instagramUrl acepta @usuario, usuario o la URL; rechaza otras ligas", () => {
  assert.equal(instagramUrl("@cheeale"), "https://instagram.com/cheeale");
  assert.equal(instagramUrl("tania.d_"), "https://instagram.com/tania.d_");
  assert.equal(instagramUrl("instagram.com/cheeale/"), "https://instagram.com/cheeale");
  assert.equal(instagramUrl("https://www.instagram.com/cheeale"), "https://www.instagram.com/cheeale");
  assert.equal(instagramUrl("https://evil.com"), null);
  assert.equal(instagramUrl(""), null);
});

test("atajos: Agendas, Ilustradores, Stickers y Plumones salen de Categorías", () => {
  const tania = { marca: "TaniaD", slug: "taniad", logo_url: null, descripcion: null, instagram: null };
  const secs = seccionesPorColeccion([
    producto(["libretas"]),
    producto(["agendas-2027"]),
    producto(["stickers"]),
    producto(["plumones"]),
    producto(["carpetas"]),
    { ...producto(["taniad"]), partner: tania },
  ]);
  const { atajos, categorias } = atajosCatalogo(secs);
  assert.deepEqual(atajos, [
    { slug: "agendas-2027", titulo: "Agendas" },
    { slug: ANCLA_ILUSTRADORES, titulo: "Ilustradores" },
    { slug: "stickers", titulo: "Stickers" },
    { slug: "plumones", titulo: "Plumones" },
  ]);
  assert.deepEqual(categorias.map((c) => c.slug), ["libretas", "carpetas"]);
});

test("atajos: la colección Ilustraciones va en Ilustradores, no en Categorías", () => {
  const { atajos, categorias } = atajosCatalogo(seccionesPorColeccion([producto(["libretas"]), producto(["ilustraciones"])]));
  assert.deepEqual(atajos.map((a) => a.titulo), ["Ilustradores"]);
  assert.deepEqual(categorias.map((c) => c.slug), ["libretas"]);
});

test("atajos: sin productos de un atajo, ese chip no sale", () => {
  const { atajos, categorias } = atajosCatalogo(seccionesPorColeccion([producto(["libretas"]), producto(["stickers"])]));
  assert.deepEqual(atajos.map((a) => a.titulo), ["Stickers"]);
  assert.deepEqual(categorias.map((c) => c.slug), ["libretas"]);
});

test("el título de una colección no muestra los guiones de su etiqueta", async () => {
  const { seccionesPorColeccion } = await import("../lib/colecciones.ts");
  const secciones = seccionesPorColeccion([{ id: "1", tags: ["agendas-2027"] }] as never);
  assert.equal(secciones[0].titulo, "Agendas 2027");
  assert.equal(secciones[0].slug, "agendas-2027");
});

test("filtro del catálogo: todo, una sección o las tiendas de partners", async () => {
  const { seccionesFiltradas, ANCLA_ILUSTRADORES } = await import("../lib/colecciones.ts");
  const secs = [
    { slug: "stickers", partner: undefined },
    { slug: "cheeale", partner: { marca: "CheeAle" } },
    { slug: "ilustraciones", partner: undefined },
    { slug: "taniad", partner: { marca: "TaniaD" } },
  ] as never[];
  assert.equal(seccionesFiltradas(secs, null).length, 4);
  assert.deepEqual(seccionesFiltradas(secs, "stickers").map((s: { slug: string }) => s.slug), ["stickers"]);
  assert.deepEqual(seccionesFiltradas(secs, ANCLA_ILUSTRADORES).map((s: { slug: string }) => s.slug), ["ilustraciones", "cheeale", "taniad"]);
  assert.equal(seccionesFiltradas(secs, "no-existe").length, 0);
});
