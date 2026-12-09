import { test } from "node:test";
import assert from "node:assert/strict";
import { envioYDevoluciones, marcaDeProducto } from "../lib/producto-jsonld.ts";

test("marca: el partner gana, luego la del inventario, luego Papela", () => {
  assert.equal(marcaDeProducto({ partner: { marca: "¡CheeAle!" }, marca: "MUJI" }), "¡CheeAle!");
  assert.equal(marcaDeProducto({ partner: null, marca: " MUJI " }), "MUJI");
  assert.equal(marcaDeProducto({ partner: { marca: "  " }, marca: "" }), "Papela Atelier");
  assert.equal(marcaDeProducto({}), "Papela Atelier");
});

test("marca: sin datos del API público no se adivina", () => {
  assert.equal(marcaDeProducto(null), undefined);
});

test("envío y devoluciones: $80 a México y 5 días", () => {
  const d = envioYDevoluciones(80);
  assert.equal(d.shippingDetails.shippingRate.value, 80);
  assert.equal(d.shippingDetails.shippingRate.currency, "MXN");
  assert.equal(d.shippingDetails.shippingDestination.addressCountry, "MX");
  assert.equal(d.hasMerchantReturnPolicy.applicableCountry, "MX");
  assert.equal(d.hasMerchantReturnPolicy.merchantReturnDays, 5);
  assert.match(d.hasMerchantReturnPolicy.returnPolicyCategory, /FiniteReturnWindow$/);
});
