import { test } from "node:test";
import assert from "node:assert/strict";
import { lineasDePedido, parametrosAgregarMeta, parametrosCarritoMeta, parametrosProductoMeta } from "../lib/analitica-meta.ts";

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

// ── lineasDePedido (items jsonb de tienda_pedidos → líneas) ──────────────────

test("lineasDePedido: renglón simple y renglón de variante", () => {
  const lineas = lineasDePedido([
    { productoId: PRODUCTO, nombre: "Libreta flores", cantidad: 2, precio_unitario: 249 },
    { productoId: PRODUCTO_2, variacionId: VARIANTE, variacionNombre: "Rosas", cantidad: 1, precio_unitario: 120 },
  ]);
  assert.deepEqual(lineas, [
    { productoId: PRODUCTO, variacionId: null, cantidad: 2, precio: 249 },
    { productoId: PRODUCTO_2, variacionId: VARIANTE, cantidad: 1, precio: 120 },
  ]);
  // Encadenado con parametrosCarritoMeta: la variante aporta SU uuid.
  assert.deepEqual(parametrosCarritoMeta(lineas).content_ids, [PRODUCTO, VARIANTE]);
});

test("lineasDePedido: item sin variacionId (o con variacionId raro) usa el producto", () => {
  const lineas = lineasDePedido([
    { productoId: PRODUCTO, cantidad: 1, precio_unitario: 80 },
    { productoId: PRODUCTO_2, variacionId: 42, cantidad: 1, precio_unitario: 90 },
  ]);
  assert.equal(lineas.length, 2);
  assert.equal(lineas[0].variacionId, null);
  assert.equal(lineas[1].variacionId, null);
});

test("lineasDePedido: descarta renglones malformados y lo que no es arreglo", () => {
  assert.deepEqual(lineasDePedido(null), []);
  assert.deepEqual(lineasDePedido("x"), []);
  const lineas = lineasDePedido([
    { cantidad: 1, precio_unitario: 80 }, // sin productoId
    { productoId: PRODUCTO, cantidad: 0, precio_unitario: 80 }, // cantidad < 1
    { productoId: PRODUCTO, cantidad: 1.5, precio_unitario: 80 }, // no entera
    { productoId: PRODUCTO, cantidad: 1 }, // sin precio
    { productoId: PRODUCTO, cantidad: 1, precio_unitario: 80 }, // válido
  ]);
  assert.equal(lineas.length, 1);
  assert.deepEqual(lineas[0], { productoId: PRODUCTO, variacionId: null, cantidad: 1, precio: 80 });
});

// ── AddToCart (un toque al botón de agregar) ─────────────────────────────────

test("AddToCart de producto simple: id del producto, 1 pieza, value = precio", () => {
  const p = parametrosAgregarMeta({ productoId: PRODUCTO, nombre: "Libreta flores", precio: 249 });
  assert.deepEqual(p.content_ids, [PRODUCTO]);
  assert.equal(p.content_type, "product");
  assert.deepEqual(p.contents, [{ id: PRODUCTO, quantity: 1, item_price: 249 }]);
  assert.equal(p.value, 249);
  assert.equal(p.currency, "MXN");
  assert.equal(p.content_name, "Libreta flores");
});

test("AddToCart de variante: el id es el de la VARIANTE (su fila del catálogo), no el del producto", () => {
  const p = parametrosAgregarMeta({ productoId: PRODUCTO, variacionId: VARIANTE, nombre: "Libreta flores", precio: 249 });
  assert.deepEqual(p.content_ids, [VARIANTE]);
  assert.equal(p.content_type, "product");
  assert.equal(p.contents?.[0].id, VARIANTE);
});

test("AddToCart: variacionId null o vacío cae al id del producto", () => {
  assert.deepEqual(parametrosAgregarMeta({ productoId: PRODUCTO, variacionId: null, nombre: "x", precio: 1 }).content_ids, [PRODUCTO]);
  assert.deepEqual(parametrosAgregarMeta({ productoId: PRODUCTO, variacionId: "", nombre: "x", precio: 1 }).content_ids, [PRODUCTO]);
});

test("AddToCart usa el mismo id que InitiateCheckout para el mismo renglón", () => {
  const agregar = parametrosAgregarMeta({ productoId: PRODUCTO, variacionId: VARIANTE, nombre: "x", precio: 120 });
  const checkout = parametrosCarritoMeta([{ productoId: PRODUCTO, variacionId: VARIANTE, cantidad: 1, precio: 120 }]);
  assert.deepEqual(agregar.content_ids, checkout.content_ids);
});
