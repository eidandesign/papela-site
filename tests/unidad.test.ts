import { test } from "node:test";
import assert from "node:assert/strict";
import { cantidadTexto, esPorMetro, precioUnitarioTexto, sufijoPrecio, unidadDe } from "../lib/unidad.ts";

test("por metro: el precio y la cantidad dicen metros", () => {
  assert.equal(esPorMetro("metro"), true);
  assert.equal(sufijoPrecio("metro"), " / m");
  assert.equal(cantidadTexto(3, "metro"), "3 m");
  assert.equal(precioUnitarioTexto(40, "metro"), "$40 el metro");
});

test("por pieza (o sin dato): se escribe como siempre", () => {
  assert.equal(esPorMetro(null), false);
  assert.equal(esPorMetro(undefined), false);
  assert.equal(sufijoPrecio(undefined), "");
  assert.equal(cantidadTexto(3, null), "3");
  assert.equal(precioUnitarioTexto(120, null), "$120 c/u");
});

test("solo 'metro' cuenta como venta por metro", () => {
  assert.equal(unidadDe("metro"), "metro");
  assert.equal(unidadDe("pieza"), null);
  assert.equal(unidadDe(undefined), null);
  assert.equal(unidadDe(1), null);
});
