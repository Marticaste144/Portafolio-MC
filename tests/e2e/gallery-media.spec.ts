import { expect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { open } from "./helpers";

const projects = ["Graan Studio", "ConS Pilates", "MUV Gimnasia Postural", "Morgana Peluquería", "Bilancio"];
const output = "docs/galeria/2026-12-16/capturas";
mkdirSync(output, { recursive: true });

for (const theme of ["light", "dark"] as const) {
  for (const [width, height] of [[1920, 1080], [1440, 900], [1366, 768], [820, 1180], [390, 844], [360, 800], [320, 740]]) {
    test(`cinco fichas completas, ${theme}, ${width}×${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, "#/lab#proyectos", theme);
      await page.locator("#proyectos").scrollIntoViewIfNeeded();
      if ([1440, 390].includes(width)) await page.screenshot({ path: `${output}/galeria-${theme}-${width}.jpg`, quality: 85 });
      for (const name of projects) {
        const card = page.getByRole("button", { name: `Ver ${name}`, exact: true });
        await card.scrollIntoViewIfNeeded();
        await card.click();
        const dialog = page.getByRole("dialog");
        await expect(dialog.getByRole("heading", { name, exact: true })).toBeVisible();
        await page.waitForTimeout(900);
        const image = dialog.locator('.pd-stage img').first();
        await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
        await expect(dialog.locator('.pd-stage img')).toHaveCount(2);
        await expect(dialog.getByRole("link", { name: "Visitar sitio web" })).toHaveAttribute("rel", /noopener/);
        const wa = dialog.locator('[data-whatsapp]');
        expect(new URL((await wa.getAttribute("href"))!).searchParams.get("text")).toContain(name);
        await expect(dialog.locator("video")).toHaveCount(0);
        if (/Morgana|Bilancio/.test(name)) await expect(dialog).toContainText("Tomás Terruli, bajo CAUCE | Soluciones Digitales.");
        const fit = await dialog.evaluate((el) => ({ over: el.scrollWidth - el.clientWidth, scroll: el.scrollHeight - el.clientHeight }));
        expect(fit.over).toBeLessThanOrEqual(0);
        if (width >= 1024) expect(fit.scroll).toBeLessThanOrEqual(1);
        if ([1440, 390].includes(width)) await page.screenshot({ path: `${output}/${name.split(" ")[0].toLowerCase()}-${theme}-${width}.jpg`, quality: 85, fullPage: false });
        // Natural mobile scrolling must reach every action, without truncation.
        await dialog.getByRole("button", { name: "Recorrido móvil", exact: true }).scrollIntoViewIfNeeded();
        await expect(dialog.getByRole("button", { name: "Recorrido móvil", exact: true })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
      }
    });
  }
}

test("videos solo bajo demanda: un recurso, reproducción, pausa, cierre y foco", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => { if (/\.(webm|mp4)(\?|$)/.test(request.url())) requests.push(request.url()); });
  await open(page, "#/lab#proyectos");
  await expect(page.locator("video")).toHaveCount(0);
  expect(requests).toEqual([]);
  for (const name of projects) {
    const card = page.getByRole("button", { name: `Ver ${name}`, exact: true });
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await expect(page.locator("#detalle-titulo")).toHaveText(name);
    await page.waitForTimeout(700);
    const initial = requests.length;
    expect(await page.locator("video").count()).toBe(0);
    for (const format of ["escritorio", "móvil"]) {
      const trigger = page.getByRole("button", { name: `Recorrido ${format}`, exact: true });
      await trigger.click();
      const video = page.locator("video");
      await expect(video).toHaveCount(1);
      await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.readyState)).toBeGreaterThanOrEqual(2);
      await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThan(0);
      expect(await video.evaluate((el: HTMLVideoElement) => el.videoWidth)).toBe(format === "móvil" ? 456 : 1280);
      expect(requests.slice(initial).every((url) => url.includes(name.startsWith("MUV") ? "/muv/" : name.startsWith("Morgana") ? "/morgana/" : name.startsWith("ConS") ? "/cons-pilates/" : name.startsWith("Graan") ? "/graan-studio/" : "/bilancio/"))).toBe(true);
      await video.evaluate((el: HTMLVideoElement) => el.pause());
      expect(await video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
      await page.screenshot({ path: `${output}/video-${name.split(" ")[0].toLowerCase()}-${format}.jpg`, quality: 85 });
      await page.keyboard.press("Escape");
      await expect(video).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(page.getByRole("dialog")).toHaveCount(1);
    }
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
});

test("error de reproducción y movimiento reducido sin autoplay en la galería", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(/\.(mp4|webm)(\?|$)/, (route) => route.abort());
  await open(page, "#/lab#proyectos");
  const card = page.getByRole("button", { name: "Ver Graan Studio", exact: true });
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.getByRole("button", { name: "Recorrido escritorio", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("No se pudo reproducir");
  await page.getByRole("button", { name: "Volver a la ficha" }).click();
  await expect(page.getByRole("button", { name: "Recorrido escritorio", exact: true })).toBeFocused();
});

test.describe("Vistas secundarias con pantalla táctil y densidad 2×", () => {
  test.use({ deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  for (const theme of ["light", "dark"] as const) {
    test(`acciones, ampliación móvil y recorrido en ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await open(page, "#/lab#proyectos", theme);
      for (const name of projects) {
        const card = page.getByRole("button", { name: `Ver ${name}`, exact: true });
        await card.scrollIntoViewIfNeeded();
        await card.click();
        await page.waitForTimeout(900);
        const trigger = page.getByRole("button", { name: "Recorrido móvil", exact: true });
        await trigger.scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${output}/${name.split(" ")[0].toLowerCase()}-${theme}-390-acciones.jpg`, quality: 85 });
        await page.getByRole("button", { name: /^Ampliar captura 1 de/ }).click();
        await page.keyboard.press("ArrowLeft"); // La última captura es móvil.
        const box = page.getByRole("dialog", { name: `Captura de ${name}`, exact: true });
        const image = box.locator("img");
        // naturalWidth está corregido por densidad cuando se usa srcset con w.
        await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && img.currentSrc.endsWith("-hd.webp"))).toBe(true);
        await expect(box).toHaveCSS("opacity", "1");
        await expect(box.locator("figure")).toHaveCSS("opacity", "1");
        expect(await image.evaluate((img: HTMLImageElement) => getComputedStyle(img).objectFit)).toBe("contain");
        const caption = await box.locator("figcaption").boundingBox();
        const next = await box.getByRole("button", { name: "Captura siguiente", exact: true }).boundingBox();
        expect(caption!.y + caption!.height, "el pie no se superpone a las flechas").toBeLessThanOrEqual(next!.y);
        await page.screenshot({ path: `${output}/ampliacion-${name.split(" ")[0].toLowerCase()}-${theme}-390.jpg`, quality: 85 });
        await page.keyboard.press("Escape");
        await expect(box).toHaveCount(0);
        await page.bringToFront();
        await trigger.click();
        await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
        await page.screenshot({ path: `${output}/recorrido-${name.split(" ")[0].toLowerCase()}-${theme}-390.jpg`, quality: 85 });
        expect(await page.locator(".project-video").evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
        await page.keyboard.press("Escape");
        await expect(trigger).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
      }
    });
  }
});

test("texto al 200 % y filtros conservan contenido y navegación", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "#/lab#proyectos", "dark");
  await page.addStyleTag({ content: "html { font-size: 200%; }" });
  const card = page.getByRole("button", { name: "Ver Bilancio", exact: true });
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForTimeout(900);
  const dialog = page.getByRole("dialog");
  expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  await dialog.getByRole("link", { name: /Quiero una plataforma similar/ }).scrollIntoViewIfNeeded();
  await expect(dialog.getByRole("link", { name: /Quiero una plataforma similar/ })).toBeVisible();
  await page.screenshot({ path: `${output}/bilancio-texto-200.jpg`, quality: 85 });
  await page.keyboard.press("Escape");
  await page.addStyleTag({ content: "html { font-size: 100%; }" });
  const filters = page.getByRole("radiogroup", { name: "Filtrar proyectos por tipo" });
  await filters.getByRole("radio", { name: "Plataformas", exact: true }).click();
  await expect(page.locator(".pj-card")).toHaveCount(2);
  await filters.getByRole("radio", { name: "Sistemas", exact: true }).click();
  await expect(page.locator(".pj-card")).toHaveCount(4);
  await filters.getByRole("radio", { name: "Todos", exact: true }).click();
  await expect(page.locator(".pj-card")).toHaveCount(6);
});

test("respaldo MP4 reproduce cuando WebM no está disponible", async ({ page }) => {
  await page.route(/\.webm(\?|$)/, (route) => route.abort());
  await open(page, "#/lab#proyectos");
  const card = page.getByRole("button", { name: "Ver Bilancio", exact: true });
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await page.waitForTimeout(900);
  for (const format of ["escritorio", "móvil"]) {
    await page.getByRole("button", { name: `Recorrido ${format}`, exact: true }).click();
    await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0);
    expect(await page.locator("video").evaluate((video: HTMLVideoElement) => video.currentSrc)).toMatch(/\.mp4$/);
    await page.keyboard.press("Escape");
  }
});
