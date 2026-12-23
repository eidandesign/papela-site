import { test } from "node:test";
import assert from "node:assert/strict";
import { hexAHsv, hsvAHex, leerHex } from "../lib/club/color.ts";

test("ida y vuelta sin perder el color", () => {
  for (const c of ["#000000", "#ffffff", "#808080", "#ff0000", "#00ff00", "#0000ff", "#f9c5d8", "#12535c", "#fff3b0", "#7a2f5c", "#010203"]) {
    assert.equal(hsvAHex(hexAHsv(c)), c);
  }
});

test("los extremos del tono son el mismo rojo", () => {
  assert.equal(hsvAHex({ h: 0, s: 1, v: 1 }), "#ff0000");
  assert.equal(hsvAHex({ h: 360, s: 1, v: 1 }), "#ff0000");
});

test("código escrito a mano", () => {
  assert.equal(leerHex(" F9C5D8 "), "#f9c5d8");
  assert.equal(leerHex("#f9c"), "#ff99cc");
  for (const v of ["", "#f9c5", "verde", "#gggggg"]) assert.equal(leerHex(v), null);
});
