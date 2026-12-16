import { expect, test, type Page } from "@playwright/test";
import { open } from "./helpers";

/** Laboratorio con 8 proyectos de prueba sumados a los 6 autorizados: 14 en total. */
const SAMPLE = "#/lab?muestra=carrusel#proyectos";

const track = (page: Page) => page.locator(".pj-track");
const scrollLeft = (page: Page) => track(page).evaluate((el) => Math.round(el.scrollLeft));

/** Tarjetas visibles al menos en un 95 % dentro del área útil del carrusel. */
const fullyVisible = (page: Page) =>
  track(page).evaluate((t) => {
    const pad = parseFloat(getComputedStyle(t).scrollPaddingInlineStart) || 0;
    const box = t.getBoundingClientRect();
    return [...t.querySelectorAll<HTMLElement>(".pj-item")]
      .map((li, i) => ({ i, r: li.getBoundingClientRect() }))
      .filter(({ r }) => Math.min(r.right, box.right - pad + 2) - Math.max(r.left, box.left + pad - 2) >= r.width * 0.95)
      .map(({ i }) => i);
  });

const settle = (page: Page) => page.waitForTimeout(700);

test.describe("Carrusel de proyectos", () => {
  for (const [w, h, visible] of [
    [1440, 900, 3],
    [1280, 650, 3],
    [820, 1180, 2],
    [390, 844, 1],
  ] as const) {
    test(`${visible} visible(s) en ${w}px, el siguiente asoma y la página no se desplaza en horizontal`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, SAMPLE);
      await expect(page.locator(".pj-item")).toHaveCount(14);
      expect(await fullyVisible(page)).toEqual(Array.from({ length: visible }, (_, i) => i));
      // El siguiente asoma: deja claro que hay más
      const peek = await track(page).evaluate((t, n) => {
        const next = t.querySelectorAll<HTMLElement>(".pj-item")[n].getBoundingClientRect();
        return next.left < t.getBoundingClientRect().right - 8;
      }, visible);
      if (visible < 3) expect(peek).toBe(true);
      await expect(page.locator(".pj-controls")).toContainText(visible === 1 ? "1 de 14" : `1–${visible} de 14`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      // Tarjeta: nombre, tipo e indicador; sin descripciones largas
      const first = page.locator(".pj-item").first();
      await expect(first).toContainText("MUV");
      await expect(first).toContainText("Ver detalle");
      await expect(first).not.toContainText("Elemento ficticio");
      await expect(first.locator(".pj-slab")).toBeVisible();
    });
  }

  test("flechas: avanzan por página, llegan al último sin cortarlo y se deshabilitan en los extremos", async ({ page }) => {
    await open(page, SAMPLE);
    const prev = page.getByRole("button", { name: "Proyectos anteriores" });
    const next = page.getByRole("button", { name: "Más proyectos" });
    await expect(prev).toBeDisabled();
    await next.click();
    await settle(page);
    expect(await fullyVisible(page)).toEqual([3, 4, 5]);
    await next.click();
    await settle(page);
    await next.click();
    await settle(page);
    await next.click();
    await settle(page);
    await expect(next).toBeDisabled();
    const vis = await fullyVisible(page);
    expect(vis).toContain(13); // el último, entero
    await expect(page.locator(".pj-controls")).toContainText("de 14");
    await prev.click();
    await settle(page);
    await expect(next).toBeEnabled();
  });

  test("teclado: Tab entra, las flechas recorren, Inicio y Fin van a los extremos", async ({ page }) => {
    await open(page, SAMPLE);
    const cards = page.locator(".pj-card");
    await cards.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(cards.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(cards.last()).toBeFocused();
    await settle(page);
    expect(await fullyVisible(page)).toContain(13);
    await page.keyboard.press("Home");
    await expect(cards.first()).toBeFocused();
    await settle(page);
    expect(await fullyVisible(page)).toContain(0);
    // Tab sale de la tarjeta enfocada y sigue el orden natural (no queda atrapado)
    await page.keyboard.press("Tab");
    await expect(cards.nth(1)).toBeFocused();
  });

  test("scroll horizontal del panel (trackpad o gesto) y sin reproducción automática", async ({ page }) => {
    await open(page, SAMPLE);
    await track(page).scrollIntoViewIfNeeded();
    const box = await track(page).boundingBox();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.wheel(600, 0);
    await settle(page);
    const moved = await scrollLeft(page);
    expect(moved).toBeGreaterThan(100);
    // Nunca avanza solo
    await page.waitForTimeout(3000);
    expect(await scrollLeft(page)).toBe(moved);
  });

  test("al cerrar el detalle vuelven la posición del carrusel, la de la página y el foco", async ({ page }) => {
    await open(page, SAMPLE);
    await page.getByRole("button", { name: "Más proyectos" }).click();
    await settle(page);
    const card = page.getByRole("button", { name: "Ver Bilancio" });
    await card.scrollIntoViewIfNeeded();
    await settle(page);
    const left = await scrollLeft(page);
    expect(left).toBeGreaterThan(0);
    const y0 = await page.evaluate(() => scrollY);
    await card.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator("#detalle-titulo")).toHaveText("Bilancio");
    await page.waitForTimeout(1000);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.waitForTimeout(500);
    expect(Math.abs((await scrollLeft(page)) - left)).toBeLessThan(2);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y0)).toBeLessThan(2);
    await expect(card).toBeFocused();
  });

  test("sin el parámetro del laboratorio no aparece ningún proyecto de prueba ni borrador", async ({ page }) => {
    await open(page, "#/lab#proyectos");
    await expect(page.locator(".pj-item")).toHaveCount(6);
    await expect(page.locator("#proyectos")).not.toContainText("Proyecto de prueba");
    await expect(page.locator("#proyectos")).not.toContainText(/Núcleo|Callao/);
    await expect(page.locator("#proyectos")).toContainText("Bilancio");
    await expect(page.locator(".pj-controls")).toBeVisible();
  });
});
