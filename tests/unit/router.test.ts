import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHash } from "../../src/lab/router.ts";

test("la landing es la vista por defecto", () => {
  assert.equal(parseHash("#/lab").view, "inicio");
  assert.equal(parseHash("#/lab/").view, "inicio");
  assert.equal(parseHash("#/lab/no-existe").view, "inicio");
});

test("las secciones son anclas dentro de la landing, no vistas separadas", () => {
  const r = parseHash("#/lab#servicios");
  assert.equal(r.view, "inicio");
  assert.equal(r.anchor, "servicios");
});

test("las direcciones anteriores llevan a la sección equivalente", () => {
  assert.deepEqual({ ...parseHash("#/lab/proyectos"), params: undefined }, { view: "inicio", anchor: "proyectos", params: undefined });
  assert.equal(parseHash("#/lab/portada").view, "inicio");
});

test("el cotizador recibe la referencia del proyecto", () => {
  const r = parseHash("#/lab/cotizador?ref=muv-gimnasia-postural");
  assert.equal(r.view, "cotizador");
  assert.equal(r.params.get("ref"), "muv-gimnasia-postural");
});
