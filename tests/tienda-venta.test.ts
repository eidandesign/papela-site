import { test } from "node:test";
import assert from "node:assert/strict";
import { existenciasEnLinea, FILTRO_VENTA_EN_LINEA, tituloEnPago, unidadVenta } from "../lib/tienda-venta.ts";

test("se vende en línea la Tienda y lo etiquetado en-linea", () => {
  assert.equal(FILTRO_VENTA_EN_LINEA, "categoria.eq.Tienda,tags.cs.{en-linea}");
});

test("por metro: existencias = metros enteros", () => {
  const papel = { stock: 20, atributos: { unidad_venta: "metro", metros_disponibles: 19.5 } };
  assert.equal(unidadVenta(papel), "metro");
  assert.equal(existenciasEnLinea(papel), 19);
  assert.equal(existenciasEnLinea({ stock: 1, atributos: { unidad_venta: "metro", metros_disponibles: "0.5" } }), 0);
  assert.equal(existenciasEnLinea({ stock: 3, atributos: { unidad_venta: "metro", metros_disponibles: null } }), 0);
});

test("por pieza: existencias = stock", () => {
  assert.equal(unidadVenta({ stock: 4, atributos: null }), null);
  assert.equal(existenciasEnLinea({ stock: 4, atributos: null }), 4);
  assert.equal(existenciasEnLinea({ stock: null, atributos: {} }), 0);
});

test("en MercadoPago el renglón por metro lo dice", () => {
  assert.equal(tituloEnPago("Papel Cuy", "metro"), "Papel Cuy (por metro)");
  assert.equal(tituloEnPago("Libreta", null), "Libreta");
});
