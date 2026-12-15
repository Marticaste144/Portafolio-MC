import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADVICE,
  EMPTY,
  featuresFor,
  nextStep,
  pruneFeatures,
  SUMMARY,
  toggleSolution,
  validate,
  type SolutionId,
} from "../../src/lab/cotizador/logic.ts";

test("permite elegir varias soluciones a la vez", () => {
  let s: SolutionId[] = [];
  s = toggleSolution(s, "web").next;
  s = toggleSolution(s, "gestion").next;
  s = toggleSolution(s, "automatizacion").next;
  assert.deepEqual(s, ["web", "gestion", "automatizacion"]);
  s = toggleSolution(s, "gestion").next;
  assert.deepEqual(s, ["web", "automatizacion"]);
});

test("«Todavía no sé» es excluyente y lo avisa", () => {
  const a = toggleSolution(["web", "tienda"], "nose");
  assert.deepEqual(a.next, ["nose"]);
  assert.match(a.note ?? "", /se quitaron las otras opciones/);
  const b = toggleSolution(["nose"], "portal");
  assert.deepEqual(b.next, ["portal"]);
  assert.match(b.note ?? "", /Se quitó «Todavía no sé»/);
  assert.equal(toggleSolution([], "nose").note, undefined);
});

test("las funciones compartidas no se repiten", () => {
  const ids = featuresFor(["web", "gestion", "tienda", "portal"]).map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.filter((i) => i === "pagos").length, 1);
  assert.equal(ids.filter((i) => i === "whatsapp").length, 1);
  assert.ok(ids.includes("turnos") && ids.includes("carrito") && ids.includes("galeria"));
});

test("sin soluciones o con «Todavía no sé» se ofrecen necesidades, no funciones técnicas", () => {
  assert.deepEqual(featuresFor([]).map((f) => f.id), ["reservas", "cobrar", "ordenar", "presencia"]);
  assert.deepEqual(featuresFor(["nose"]), featuresFor([]));
});

test("al cambiar soluciones se identifican solo las funciones afectadas", () => {
  const r = pruneFeatures(["turnos", "pagos", "galeria", ADVICE], ["tienda"]);
  assert.deepEqual(r.kept, ["pagos", ADVICE]);
  assert.deepEqual(r.removed, ["turnos", "galeria"]);
});

test("Continuar: recorrido normal avanza de a un paso", () => {
  assert.equal(nextStep(0, false), 1);
  assert.equal(nextStep(3, false), SUMMARY);
});

test("Continuar al editar vuelve directo al resumen desde cualquier sección", () => {
  for (const step of [0, 1, 2, 3]) assert.equal(nextStep(step, true), SUMMARY);
});

test("si la edición invalida funciones, lleva solo al paso de funciones", () => {
  assert.equal(nextStep(0, true, ["turnos"]), 2);
  assert.equal(nextStep(2, true), SUMMARY);
});

test("validaciones por paso", () => {
  assert.ok(validate(0, EMPTY).solutions);
  assert.equal(validate(0, { ...EMPTY, solutions: ["web"] }).solutions, undefined);
  assert.ok(validate(1, { ...EMPTY, rubro: "Otro" }).rubroOtro);
  const c = validate(3, { ...EMPTY, name: "Ana", channel: "email", contact: "ana@" });
  assert.ok(c.contact);
  assert.equal(Object.keys(validate(3, { ...EMPTY, name: "Ana", contact: "11 2345 6789" })).length, 0);
  assert.ok(validate(SUMMARY, EMPTY).consent);
});
