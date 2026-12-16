import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { approvedGallery } from "../../src/lab/data/approved-gallery.ts";
import { publicProjects, visibleImages } from "../../src/lab/data/portfolio.ts";
import { projects as previousProjects } from "../../src/data/projects.ts";

const asset = (path: string) => {
  assert.ok(path.startsWith("/proyectos/"));
  const file = resolve("public", `.${path}`);
  assert.ok(statSync(file).size > 0, path);
  return readFileSync(file);
};

test("cinco fichas autorizadas, sin duplicar proyectos ni perder Veterinaria", () => {
  assert.equal(approvedGallery.length, 5);
  assert.equal(publicProjects().length, 6);
  assert.ok(publicProjects().some((p) => p.id === "clinica-veterinaria-la-plata"));
  for (const project of approvedGallery) {
    assert.equal(publicProjects().filter((p) => p.id === project.id).length, 1);
    assert.ok(project.need && project.solution && project.features.length && project.technologies.length);
    assert.equal(project.access.kind, "publico");
    if (project.id === "morgana-peluqueria" || project.id === "bilancio") {
      assert.equal(project.credits, "Desarrollado en colaboración con Tomás Terruli, bajo CAUCE | Soluciones Digitales.");
    }
  }
});

test("imágenes, miniaturas, logos y variantes móviles apuntan a WebP reales", () => {
  const webp = (src: string) => assert.equal(asset(src).subarray(8, 12).toString(), "WEBP", src);
  for (const project of approvedGallery) {
    webp(project.logo!);
    for (const image of visibleImages(project, false)) {
      webp(image.src);
      if (image.thumbnail) {
        webp(image.thumbnail);
        assert.ok(asset(image.thumbnail).length < asset(image.src).length);
      }
      if (image.kind === "movil") {
        assert.match(image.srcSet!, /390w, .* 457w$/);
        webp(image.srcSet!.split(", ")[1].split(" ")[0]);
      }
      assert.ok(!image.src.includes("admin") && !image.src.includes("/projects/"));
    }
  }
});

test("diez recorridos con WebM, respaldo MP4 faststart y póster", () => {
  for (const project of approvedGallery) {
    for (const format of ["escritorio", "movil"] as const) {
      const video = project.videos![format]!;
      const mp4 = asset(video.mp4);
      const webm = asset(video.webm);
      assert.equal(mp4.subarray(4, 8).toString(), "ftyp");
      assert.equal(webm.subarray(0, 4).toString("hex"), "1a45dfa3");
      assert.ok(mp4.indexOf("moov") < mp4.indexOf("mdat"), "MP4 apto para streaming progresivo");
      assert.ok(webm.length < mp4.length, "WebM conserva el recorrido con menos transferencia");
      assert.equal(asset(video.poster).subarray(8, 12).toString(), "WEBP");
    }
  }
});

test("las capturas anteriores de paneles de MUV no se sirven como archivos públicos", () => {
  assert.equal(existsSync("public/projects/muv/08-admin-dashboard.png"), false);
  assert.equal(existsSync("public/projects/muv/09-admin-profesores.png"), false);
  assert.equal(existsSync("public/projects/muv/10-admin-clases.png"), false);
  const previous = previousProjects.find((project) => project.id === "muv-gimnasia-postural")!;
  for (const src of previous.images) asset(src);
});

test("la revisión nunca habilita capturas excluidas", () => {
  const image = approvedGallery[0].images[0];
  const project = { ...approvedGallery[0], images: [image, { ...image, review: "revision" as const }, { ...image, review: "excluida" as const }] };
  assert.equal(visibleImages(project, false).length, 1);
  assert.equal(visibleImages(project, true).length, 2);
});
