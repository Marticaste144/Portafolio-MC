import { test } from "node:test";
import assert from "node:assert/strict";
import { GENERAL_MESSAGE, similarLabel, similarMessage, waLink, waNumber } from "../../src/lab/data/contact.ts";
import { findProject, PROJECTS, publicProjects, visibleImages } from "../../src/lab/data/portfolio.ts";

test("el número de WhatsApp usa el formato internacional de Argentina", () => {
  assert.equal(waNumber(), "5492344504300");
  assert.equal(waLink(), "https://wa.me/5492344504300");
});

test("el mensaje se codifica y nombra el proyecto con la concordancia correcta", () => {
  const sistema = similarMessage({ name: "Clínica Veterinaria La Plata", kind: "sistema" });
  assert.match(sistema, /desarrollado el sistema de Clínica Veterinaria La Plata/);
  const plataforma = similarMessage({ name: "MUV Gimnasia Postural", kind: "plataforma" });
  assert.match(plataforma, /desarrollada la plataforma de MUV Gimnasia Postural/);
  assert.match(similarMessage({ name: "X", kind: "pagina" }), /desarrollada la página de X/);
  const url = new URL(waLink(sistema));
  assert.equal(url.searchParams.get("text"), sistema);
  assert.ok(!waLink(GENERAL_MESSAGE).includes(" "), "sin espacios sin codificar");
});

test("la etiqueta del botón se adapta al tipo de solución", () => {
  assert.equal(similarLabel("pagina"), "Quiero una página similar");
  assert.equal(similarLabel("sistema"), "Quiero un sistema similar");
  assert.equal(similarLabel("plataforma"), "Quiero una plataforma similar");
});

test("solo se publican proyectos autorizados, en orden editorial", () => {
  const list = publicProjects();
  assert.ok(list.every((p) => p.visibility === "publico"));
  assert.equal(list[0].featured, true);
  assert.equal(findProject("consultorio-callao"), null, "un borrador no se puede abrir por referencia");
  assert.ok(findProject("bilancio"), "la entrega autorizada se puede consultar");
  assert.ok(findProject("muv-gimnasia-postural"));
});

test("los datos del modelo son coherentes", () => {
  const ids = PROJECTS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const p of PROJECTS) {
    assert.equal(p.id, p.slug);
    if (p.access.kind === "publico") assert.match(p.access.url, /^https:\/\//);
    for (const img of p.images) assert.ok(img.alt.length > 10, `alt de ${img.src}`);
  }
});

test("las capturas excluidas nunca se muestran", () => {
  for (const p of PROJECTS) {
    for (const review of [false, true]) {
      assert.ok(visibleImages(p, review).every((i) => i.review !== "excluida"));
    }
    assert.ok(visibleImages(p, false).every((i) => i.review === "aprobada"));
  }
});
