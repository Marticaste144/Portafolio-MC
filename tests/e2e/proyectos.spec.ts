import { expect, test, type Page } from "@playwright/test";
import { open } from "./helpers";

const openProject = async (page: Page, name: RegExp) => {
  const tile = page.getByRole("button", { name });
  await tile.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const y0 = await page.evaluate(() => scrollY);
  await tile.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.waitForTimeout(1100); // transición 3D
  return y0;
};

/** Todo lo del detalle dentro del viewport, sin scroll del diálogo. */
const fitReport = (page: Page) =>
  page.evaluate(() => {
    const d = document.querySelector<HTMLElement>(".project-detail")!;
    const info = document.querySelector<HTMLElement>(".pd-info")!;
    const vh = innerHeight;
    const vw = document.documentElement.clientWidth;
    const outside = [".pd-stage", ".pd-thumbs", ".pd-info", ".pd-frame button"]
      .flatMap((s) => [...document.querySelectorAll<HTMLElement>(s)])
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.top < -1 || r.bottom > vh + 1 || r.left < -1 || r.right > vw + 1;
      })
      .map((el) => el.className.slice(0, 30));
    const laptop = d.querySelector('[style*="16 / 10.6"]')!.getBoundingClientRect();
    const phone = d.querySelector('[style*="390 / 844"]')!.getBoundingClientRect();
    return {
      dialogScroll: d.scrollHeight - d.clientHeight,
      infoScroll: info.scrollHeight - info.clientHeight,
      outside,
      gap: Math.round(phone.left - laptop.right),
    };
  });

test.describe("Proyectos", () => {
  test("abre en la misma página, enfoca el título y al cerrar restaura scroll y foco", async ({ page }) => {
    await open(page, "#/lab#proyectos");
    const y0 = await openProject(page, /^Ver MUV/);
    expect(page.url()).toContain("#/lab");
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("detalle-titulo");
    const r = await fitReport(page);
    expect(r.gap, "el celular no tapa la computadora").toBeGreaterThan(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y0)).toBeLessThan(2);
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-label"))).toMatch(/^Ver MUV/);
  });

  test("«Volver a proyectos» también restaura la posición", async ({ page }) => {
    await open(page, "#/lab#proyectos");
    const y0 = await openProject(page, /^Ver Clínica/);
    await page.getByRole("button", { name: "Volver a proyectos" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y0)).toBeLessThan(2);
  });

  for (const [w, h] of [
    [1280, 650],
    [1366, 657],
    [1440, 900],
    [1536, 730],
    [1920, 950],
    [1024, 640],
  ]) {
    test(`pantalla completa sin scroll ni recortes en ${w}×${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, "#/lab?capturas=revision#proyectos");
      for (const name of [/^Ver MUV/, /^Ver Clínica/]) {
        await openProject(page, name);
        const r = await fitReport(page);
        expect(r.dialogScroll, "sin scroll vertical").toBeLessThanOrEqual(0);
        // El texto completo puede desplazarse dentro de su columna sin cortar medios.
        expect(r.infoScroll).toBeGreaterThanOrEqual(0);
        expect(r.outside, "nada fuera del viewport").toEqual([]);
        expect(r.gap).toBeGreaterThan(0);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
      }
    });
  }

  test("en celular el detalle se recorre con scroll y nada sale del ancho", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, "#/lab#proyectos");
    await openProject(page, /^Ver MUV/);
    const r = await page.evaluate(() => {
      const d = document.querySelector<HTMLElement>(".project-detail")!;
      return { scrollable: d.scrollHeight > d.clientHeight, over: d.scrollWidth - d.clientWidth };
    });
    expect(r.scrollable).toBe(true);
    expect(r.over).toBeLessThanOrEqual(0);
  });

  test("WhatsApp contextual: etiqueta por tipo, mensaje con el proyecto y nueva pestaña", async ({ page }) => {
    await open(page, "#/lab#proyectos");
    await openProject(page, /^Ver MUV/);
    const wa = page.getByRole("link", { name: /Quiero una plataforma similar/ });
    const href = await wa.getAttribute("href");
    expect(href).toMatch(/^https:\/\/wa\.me\/5492344504300\?text=/);
    const text = new URL(href!).searchParams.get("text");
    expect(text).toContain("desarrollada la plataforma de MUV Gimnasia Postural");
    expect(await wa.getAttribute("target")).toBe("_blank");
    // Pedir presupuesto conserva la referencia
    expect(await page.getByRole("dialog").getByRole("link", { name: "Pedir presupuesto" }).getAttribute("href")).toBe("#/lab/cotizador?ref=muv-gimnasia-postural");
    await page.keyboard.press("Escape");

    await openProject(page, /^Ver Clínica/);
    const wa2 = page.getByRole("link", { name: /Quiero un sistema similar/ });
    expect(new URL((await wa2.getAttribute("href"))!).searchParams.get("text")).toContain("desarrollado el sistema de Clínica Veterinaria La Plata");
  });

  test("sin enlace público: explicación coherente, sin botón deshabilitado ni enlace inventado", async ({ page }) => {
    await open(page, "#/lab#proyectos");
    await openProject(page, /^Ver Clínica/);
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("link", { name: /Visitar sitio web/ })).toHaveCount(0);
    await expect(dialog.locator('[aria-disabled="true"]')).toHaveCount(0);
    await expect(dialog).toContainText("no tiene un sitio público");
  });

  test("sin capturas aprobadas se muestran espacios reservados, nunca imágenes", async ({ page }) => {
    await open(page, "#/lab#proyectos");
    await openProject(page, /^Ver Clínica/);
    await expect(page.getByRole("dialog").locator(".pd-thumbs img")).toHaveCount(0);
    await expect(page.getByRole("dialog").getByRole("list", { name: "Capturas pendientes de aprobación" })).toBeVisible();
  });

  test("ampliación de capturas: teclado, Escape, foco y texto alternativo", async ({ page }) => {
    await open(page, "#/lab?capturas=revision#proyectos");
    await openProject(page, /^Ver MUV/);
    const thumb = page.getByRole("button", { name: /^Ampliar captura 2 de/ });
    await expect(page.locator(".pd-thumbs img").first()).toHaveAttribute("loading", "lazy");
    await thumb.click();
    const box = page.getByRole("dialog", { name: /Captura de MUV/ });
    await expect(box).toBeVisible();
    await expect(page.getByRole("button", { name: "Cerrar ampliación" })).toBeFocused();
    const alt1 = await box.locator("img").getAttribute("alt");
    expect(alt1!.length).toBeGreaterThan(10);
    await expect(box).toContainText("2 de");
    await page.keyboard.press("ArrowRight");
    await expect(box).toContainText("3 de");
    expect(await box.locator("img").getAttribute("alt")).not.toBe(alt1);
    // Imagen entera: contenida en el viewport, sin recorte
    const fits = await box.locator("img").evaluate((img: HTMLImageElement) => {
      const r = img.getBoundingClientRect();
      return getComputedStyle(img).objectFit === "contain" && r.bottom <= innerHeight && r.right <= innerWidth && r.top >= 0;
    });
    expect(fits).toBe(true);
    // Foco contenido
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest('[aria-label^="Captura de"]'))).toBe(true);
    // Escape cierra solo la ampliación y devuelve el foco a la miniatura
    await page.keyboard.press("Escape");
    await expect(box).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "")).toMatch(/^Ampliar captura 3 de/);
  });

  test("las capturas excluidas (importes reales) nunca se muestran", async ({ page }) => {
    await open(page, "#/lab?capturas=revision#proyectos");
    await openProject(page, /^Ver MUV/);
    const srcs = await page.locator(".project-detail img").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src));
    expect(srcs.some((s) => s.includes("admin-dashboard"))).toBe(false);
  });

  test("con movimiento reducido el detalle abre y cierra sin perder la posición", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "#/lab#proyectos");
    const y0 = await openProject(page, /^Ver MUV/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y0)).toBeLessThan(2);
  });
});
