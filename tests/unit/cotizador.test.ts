import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ADVICE,
  EMPTY,
  FEATURES,
  featuresFor,
  groupedFeatures,
  isDirty,
  nextStep,
  pruneFeatures,
  relevance,
  SUMMARY,
  toggleIn,
  toggleSolution,
  validate,
  VISIBLE_PER_GROUP,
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

test("el catálogo no tiene identificadores repetidos y cubre el mínimo pedido", () => {
  const ids = FEATURES.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  const per = (s: SolutionId) => FEATURES.filter((f) => f.for.includes(s)).length;
  assert.ok(per("web") >= 13 && per("gestion") >= 17 && per("tienda") >= 10 && per("portal") >= 13 && per("automatizacion") >= 11);
});

test("las funciones compartidas no se repiten entre grupos", () => {
  const groups = groupedFeatures(["web", "gestion", "tienda", "portal", "automatizacion"], []);
  const ids = groups.flatMap((g) => g.items.map((f) => f.id));
  assert.equal(new Set(ids).size, ids.length);
  // WhatsApp aplica a web y tienda: aparece una sola vez, en el primer grupo
  assert.ok(groups[0].items.some((f) => f.id === "whatsapp"));
  assert.ok(!groups.find((g) => g.solution === "tienda")!.items.some((f) => f.id === "whatsapp"));
  // Con solo tienda, aparece en tienda
  assert.ok(groupedFeatures(["tienda"], [])[0].items.some((f) => f.id === "whatsapp"));
});

test("el rubro sube las funciones más útiles y el resto queda a un clic", () => {
  const [gestion] = groupedFeatures(["gestion"], ["bienestar"]);
  assert.equal(gestion.primary.length, VISIBLE_PER_GROUP);
  assert.ok(gestion.primary.some((f) => f.id === "asistencia"), "asistencia sube para pilates");
  assert.equal(gestion.primary.length + gestion.more.length, gestion.items.length);
  const asis = FEATURES.find((f) => f.id === "asistencia")!;
  assert.ok(relevance(asis, ["bienestar"]) > relevance(asis, ["comercio"]));
});

test("lo ya elegido nunca queda escondido detrás de «Ver más»", () => {
  const [gestion] = groupedFeatures(["gestion"], ["comercio"], ["sucursales"]);
  assert.ok(gestion.primary.some((f) => f.id === "sucursales"));
  assert.ok(!gestion.more.some((f) => f.id === "sucursales"));
});

test("sin soluciones o con «Todavía no sé» se ofrecen necesidades, no funciones técnicas", () => {
  const ids = featuresFor([]).map((f) => f.id);
  assert.ok(ids.length >= 6 && ids.every((i) => i.startsWith("n-")));
  assert.deepEqual(featuresFor(["nose"]), featuresFor([]));
});

test("al cambiar soluciones se conservan las selecciones válidas y se informan las demás", () => {
  const r = pruneFeatures(["agenda", "stock", "galeria", ADVICE], ["tienda"]);
  assert.deepEqual(r.kept, ["stock", ADVICE]);
  assert.deepEqual(r.removed, ["agenda", "galeria"]);
});

test("toggleIn marca y desmarca sin duplicar", () => {
  assert.deepEqual(toggleIn(["a"], "b"), ["a", "b"]);
  assert.deepEqual(toggleIn(["a", "b"], "a"), ["b"]);
});

test("Continuar: recorrido normal avanza de a un paso", () => {
  assert.equal(nextStep(0, false), 1);
  assert.equal(nextStep(3, false), SUMMARY);
});

test("Continuar al editar vuelve directo al resumen desde cualquier sección", () => {
  for (const step of [0, 1, 2, 3]) assert.equal(nextStep(step, true), SUMMARY);
});

test("si la edición invalida funciones, lleva solo al paso de funciones", () => {
  assert.equal(nextStep(0, true, ["agenda"]), 2);
  assert.equal(nextStep(2, true), SUMMARY);
});

test("validaciones por paso", () => {
  assert.ok(validate(0, EMPTY).solutions);
  assert.equal(validate(0, { ...EMPTY, solutions: ["web"] }).solutions, undefined);
  assert.ok(validate(1, EMPTY).rubros);
  assert.ok(validate(1, { ...EMPTY, rubros: ["otro"] }).rubroOtro);
  assert.equal(Object.keys(validate(1, { ...EMPTY, rubros: ["salud", "otro"], rubroOtro: "Kinesiología" })).length, 0);
  const c = validate(3, { ...EMPTY, name: "Ana", channel: "email", contact: "ana@" });
  assert.ok(c.contact);
  assert.equal(Object.keys(validate(3, { ...EMPTY, name: "Ana", contact: "11 2345 6789" })).length, 0);
  assert.ok(validate(SUMMARY, EMPTY).consent);
});

test("detecta respuestas que se perderían al salir", () => {
  assert.equal(isDirty(EMPTY), false);
  assert.equal(isDirty({ ...EMPTY, solutions: ["web"] }), true);
});
