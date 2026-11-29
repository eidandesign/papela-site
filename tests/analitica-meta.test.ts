import { test } from "node:test";
import assert from "node:assert/strict";
import { parametrosCarritoMeta, parametrosProductoMeta } from "../lib/analitica-meta.ts";

const PRODUCTO = "11111111-1111-4111-8111-111111111111";
const PRODUCTO_2 = "22222222-2222-4222-8222-222222222222";
const VARIANTE = "aaaa1111-1111-4111-8111-111111111111";
const VARIANTE_2 = "bbbb1111-1111-4111-8111-111111111111";

// ── ViewContent (ficha de producto) ──────────────────────────────────────────

test("producto simple: content_ids = [uuid del producto] y content_type product", () => {
  const p = parametrosProductoMeta({ id: PRODUCTO, nombre: "Libreta flores", precio: 249, tieneVariantes: false });
  assert.deepEqual(p.content_ids, [PRODUCTO]);
  assert.equal(p.content_type, "product");
});

test("producto con variantes: mismo uuid del producto pero content_type product_group", () => {
  // En el feed, el uuid del producto es el item_group_id de sus variantes.
  const p = parametrosProductoMeta({ id: PRODUCTO, nombre: "Libreta flores", precio: 249, tieneVariantes: true });
  assert.deepEqual(p.content_ids, [PRODUCTO]);
  assert.equal(p.content_type, "product_group");
});

test("ViewContent lleva value numérico, currency MXN y content_name", () => {
  const p = parametrosProductoMeta({ id: PRODUCTO, nombre: "Libreta flores", precio: 249, tieneVariantes: false });
  assert.equal(p.value, 249);
  assert.equal(p.currency, "MXN");
  assert.equal(p.content_name, "Libreta flores");
});

// ── InitiateCheckout / Purchase (renglones del carrito o del pedido) ─────────

test("renglón simple: id del producto; renglón de variante: id de la VARIANTE", () => {
  const p = parametrosCarritoMeta([
    { productoId: PRODUCTO, cantidad: 1, precio: 249 },
    { productoId: PRODUCTO_2, variacionId: VARIANTE, cantidad: 2, precio: 120 },
  ]);
  assert.deepEqual(p.content_ids, [PRODUCTO, VARIANTE]);
  assert.equal(p.content_type, "product");
});

test("contents con quantity e item_price por renglón; num_items = unidades totales", () => {
  const p = parametrosCarritoMeta([
    { productoId: PRODUCTO, cantidad: 3, precio: 249 },
    { productoId: PRODUCTO_2, variacionId: VARIANTE, cantidad: 2, precio: 120.5 },
  ]);
  assert.deepEqual(p.contents, [
    { id: PRODUCTO, quantity: 3, item_price: 249 },
    { id: VARIANTE, quantity: 2, item_price: 120.5 },
  ]);
  assert.equal(p.num_items, 5);
});

test("carrito mixto: dos variantes del mismo producto son dos renglones con ids distintos", () => {
  const p = parametrosCarritoMeta([
    { productoId: PRODUCTO, variacionId: VARIANTE, cantidad: 1, precio: 249 },
    { productoId: PRODUCTO, variacionId: VARIANTE_2, cantidad: 1, precio: 269 },
    { productoId: PRODUCTO_2, cantidad: 1, precio: 80 },
  ]);
  assert.deepEqual(p.content_ids, [VARIANTE, VARIANTE_2, PRODUCTO_2]);
  assert.equal(p.contents?.length, 3);
  assert.equal(p.num_items, 3);
});

test("content_ids sin duplicados aunque se repita un renglón", () => {
  const p = parametrosCarritoMeta([
    { productoId: PRODUCTO, cantidad: 1, precio: 249 },
    { productoId: PRODUCTO, cantidad: 2, precio: 249 },
  ]);
  assert.deepEqual(p.content_ids, [PRODUCTO]);
  // Los contents sí conservan ambos renglones (Meta suma cantidades).
  assert.equal(p.contents?.length, 2);
  assert.equal(p.num_items, 3);
});

test("variacionId null o vacío cae al uuid del producto", () => {
  const p = parametrosCarritoMeta([{ productoId: PRODUCTO, variacionId: null, cantidad: 1, precio: 50 }]);
  assert.deepEqual(p.content_ids, [PRODUCTO]);
});
