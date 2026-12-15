import { test } from "node:test";
import assert from "node:assert/strict";
import { contactError, EMPTY, normalizeWhatsapp, validate, validateAll, type Answers } from "../../src/lab/cotizador/logic.ts";
import { buildPayload, checkPayload, cleanText } from "../../src/lab/cotizador/submission.ts";

const KEY = "3f2b8c1e-9a4d-4c7b-8e2f-1a2b3c4d5e6f";
const answers: Answers = {
  ...EMPTY,
  solutions: ["gestion", "web"],
  rubros: ["salud"],
  features: ["agenda", "asesoramiento"],
  name: "  Ana  Ficticia ",
  business: "Consultorio",
  channel: "whatsapp",
  contact: "+54 9 11 2345-6789",
  notes: "Hoy anoto\nlos turnos en papel.",
  consent: true,
};

test("WhatsApp internacional: se normaliza a dígitos sin asumir país", () => {
  assert.equal(normalizeWhatsapp("+54 9 11 2345-6789"), "5491123456789");
  assert.equal(normalizeWhatsapp("0044 20 7946 0958"), "442079460958");
  assert.equal(normalizeWhatsapp("(011) 2345.6789"), "01123456789");
  assert.equal(contactError("whatsapp", "+1 415 555 2671"), null);
  assert.equal(contactError("whatsapp", "+44 20 7946 0958"), null);
  assert.equal(contactError("whatsapp", "1234 5678"), null);
  assert.match(contactError("whatsapp", "1234567")!, /código de país/);
  assert.match(contactError("whatsapp", "1234567890123456")!, /código de país/);
  assert.match(contactError("whatsapp", "11 2345 abcd")!, /solo puede tener dígitos/);
  assert.match(contactError("whatsapp", "54+911")!, /solo puede tener dígitos/);
  assert.match(contactError("whatsapp", "")!, /Necesito un número/);
});

test("correo: mismo criterio que la base, con mensajes específicos", () => {
  assert.equal(contactError("email", "ana@ejemplo.test"), null);
  assert.match(contactError("email", "ana@")!, /falta la @ o el dominio/);
  assert.match(contactError("email", "ana ejemplo@x.com")!, /falta la @ o el dominio/);
  assert.match(contactError("email", `${"a".repeat(250)}@x.com`)!, /demasiado largo/);
  assert.match(contactError("email", " ")!, /Necesito un correo/);
});

test("largos máximos en el navegador, iguales a los del servidor y la base", () => {
  assert.ok(validate(3, { ...answers, name: "x".repeat(121) }).name);
  assert.ok(validate(3, { ...answers, business: "x".repeat(161) }).business);
  assert.ok(validate(3, { ...answers, notes: "x".repeat(2001) }).notes);
  assert.ok(validate(2, { ...answers, otherNeeds: "x".repeat(2001) }).otherNeeds);
  assert.ok(validate(1, { ...answers, rubros: ["otro"], rubroOtro: "x".repeat(121) }).rubroOtro);
  assert.equal(Object.keys(validate(3, answers)).length, 0);
});

test("antes de enviar se revisa todo: lleva al primer paso con un problema", () => {
  assert.equal(validateAll(answers), null);
  assert.deepEqual(validateAll({ ...answers, rubros: [] })?.step, 1);
  assert.deepEqual(validateAll({ ...answers, contact: "123" })?.step, 3);
  assert.deepEqual(validateAll({ ...answers, consent: false })?.step, 4);
});

test("el envío lleva datos limpios y normalizados, sin campos de más", () => {
  const p = buildPayload(answers, { submissionKey: KEY, reference: "muv-gimnasia-postural" });
  assert.equal(p.name, "Ana  Ficticia");
  assert.equal(p.contact, "5491123456789");
  assert.equal(p.reference, "muv-gimnasia-postural");
  assert.equal(p.website, "");
  assert.equal(p.rubroOtro, "", "sin «Otro» no viaja el texto del rubro");
  assert.equal("captchaToken" in p, false);
  assert.equal(buildPayload({ ...answers, channel: "email", contact: " Ana@Ejemplo.TEST " }, { submissionKey: KEY }).contact, "ana@ejemplo.test");
  assert.equal(buildPayload(answers, { submissionKey: KEY, reference: "<script>" }).reference, "", "referencia fuera de formato: se descarta");
  const ok = checkPayload(p);
  assert.equal(ok.ok, true);
});

test("el servidor rechaza lo que no corresponde al catálogo o a las reglas", () => {
  const base = buildPayload(answers, { submissionKey: KEY });
  const bad = (patch: Record<string, unknown>) => checkPayload({ ...base, ...patch });
  const fields = (patch: Record<string, unknown>) => {
    const r = bad(patch);
    assert.equal(r.ok, false, JSON.stringify(patch));
    return r.ok ? {} : r.fields;
  };
  assert.ok(fields({ solutions: ["hackear"] }).solutions);
  assert.ok(fields({ solutions: ["web", "nose"] }).solutions, "«Todavía no sé» es excluyente");
  assert.ok(fields({ solutions: [] }).solutions);
  assert.ok(fields({ solutions: ["web", "web"] }).solutions, "sin repetidos");
  assert.ok(fields({ rubros: ["casino"] }).rubros);
  assert.ok(fields({ rubros: ["otro"], rubroOtro: "" }).rubroOtro, "«Otro» necesita la descripción");
  assert.ok(fields({ rubroOtro: "texto sin elegir Otro" }).rubroOtro);
  // Funciones compatibles: «carrito» es de tienda, no de gestión ni web
  assert.ok(fields({ features: ["carrito"] }).features);
  assert.ok(fields({ features: ["<script>alert(1)</script>"] }).features);
  assert.ok(fields({ name: "" }).name);
  assert.ok(fields({ name: "x".repeat(121) }).name);
  assert.ok(fields({ contact: "54 9 11" }).contact);
  assert.ok(fields({ contact: "+5491123456789" }).contact, "el servidor exige el número ya normalizado");
  assert.ok(fields({ channel: "fax" }).channel);
  assert.ok(fields({ consent: "true" }).consent, "el consentimiento es un booleano verdadero");
  assert.ok(fields({ consent: false }).consent);
  assert.ok(fields({ submissionKey: "1" }).submissionKey);
  assert.ok(fields({ reference: "../../etc" }).reference);
  assert.ok(fields({ notes: "x".repeat(2001) }).notes);
  assert.ok(fields({ admin: true }).admin, "campos desconocidos: rechazo");
  assert.ok(fields({ captchaToken: 5 }).captchaToken);
  assert.equal(checkPayload(null).ok, false);
  assert.equal(checkPayload([base]).ok, false);
});

test("campo trampa: se detecta como spam", () => {
  const r = checkPayload({ ...buildPayload(answers, { submissionKey: KEY }), website: "https://spam.example" });
  assert.equal(r.ok && r.spam, true);
});

test("texto libre: sin caracteres de control, con saltos de línea", () => {
  assert.equal(cleanText("  hola\u0000 mundo\u0007\n chau\t "), "hola mundo\n chau");
  const r = checkPayload({ ...buildPayload(answers, { submissionKey: KEY }), notes: "línea 1\u0000\nlínea 2" });
  assert.equal(r.ok && r.value.notes, "línea 1\nlínea 2");
  // El HTML se guarda como texto: React lo escapa al mostrarlo
  const html = checkPayload({ ...buildPayload(answers, { submissionKey: KEY }), notes: "<img src=x onerror=alert(1)>" });
  assert.equal(html.ok && html.value.notes, "<img src=x onerror=alert(1)>");
});
