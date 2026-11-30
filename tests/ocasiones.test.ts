import { test } from "node:test";
import assert from "node:assert/strict";
import { esTagOcasion, etiquetaOcasion, ocasionesDe, ocasionesPresentes } from "../lib/ocasiones.ts";

test("las ocasiones se leen del prefijo, sin importar mayúsculas", () => {
  assert.equal(esTagOcasion("ocasion:navidad"), true);
  assert.equal(esTagOcasion(" Ocasion:Amor"), true);
  assert.equal(esTagOcasion("papel para envolver"), false);
  assert.deepEqual(ocasionesDe(["papel para envolver", "ocasion:Navidad ", "en-linea", "ocasion:navidad", "ocasion:amor"]), ["navidad", "amor"]);
  assert.deepEqual(ocasionesDe(["ocasion:"]), []);
  assert.deepEqual(ocasionesDe(null), []);
});

test("etiquetas legibles", () => {
  assert.equal(etiquetaOcasion("cumpleanos"), "Cumpleaños");
  assert.equal(etiquetaOcasion("toda-ocasion"), "Toda ocasión");
  assert.equal(etiquetaOcasion("dia-del-maestro"), "Dia del maestro");
});

test("ocasiones presentes: conocidas en su orden y con su cuenta", () => {
  const r = ocasionesPresentes([
    { tags: ["ocasion:amor"] },
    { tags: ["ocasion:navidad", "ocasion:amor"] },
    { tags: ["ocasion:zzz"] },
    { tags: [] },
  ]);
  assert.deepEqual(r.map((o) => [o.slug, o.total]), [["navidad", 1], ["amor", 2], ["zzz", 1]]);
});
