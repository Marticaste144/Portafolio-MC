import { expect, test } from "@playwright/test";
import { open, rect } from "./helpers";

test.describe("Landing", () => {
  test("la navegación del header hace scroll dentro de la misma página", async ({ page }) => {
    await open(page, "#/lab");
    const before = page.url();
    await page.getByRole("navigation", { name: "Secciones" }).getByRole("link", { name: "Proyectos" }).click();
    await expect.poll(() => page.evaluate(() => Math.round(document.getElementById("proyectos")!.getBoundingClientRect().top))).toBeLessThan(120);
    expect(page.url().split("#")[0]).toBe(before.split("#")[0]);
    expect(await page.evaluate(() => location.hash)).toBe("#/lab#proyectos");
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("proyectos");
    await expect(page.getByRole("navigation", { name: "Secciones" }).locator('[aria-current="true"]')).toHaveText("Proyectos");
  });

  test("«Pedir presupuesto» no se duplica en el hero y aparece en el header al bajar", async ({ page }) => {
    await open(page, "#/lab");
    await expect(page.locator("header").getByRole("link", { name: "Pedir presupuesto" })).toHaveCount(0);
    await page.locator("#servicios").scrollIntoViewIfNeeded();
    await expect(page.locator("header").getByRole("link", { name: "Pedir presupuesto" })).toHaveCount(1);
  });

  test("el tema cambia y persiste", async ({ page }) => {
    await open(page, "#/lab", "light");
    await page.getByRole("switch", { name: "Tema oscuro" }).first().click();
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
  });

  test("la escena se mueve sola, sin depender del cursor, y se puede pausar con un control discreto", async ({ page }) => {
    await open(page, "#/lab");
    const rig = () => page.locator(".scene-rig").evaluate((el) => getComputedStyle(el).transform);
    const t1 = await rig();
    await page.waitForTimeout(700);
    expect(await rig()).not.toBe(t1);
    await page.mouse.move(1100, 400);
    const t2 = await rig();
    await page.waitForTimeout(500);
    expect(await rig()).not.toBe(t2);

    // Sin el botón de texto anterior
    await expect(page.getByRole("button", { name: /Pausar movimiento/ })).toHaveCount(0);
    const pause = page.getByRole("button", { name: "Pausar la animación de la portada" });
    await expect(pause).toBeVisible();
    const box = await pause.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(40);
    expect(box!.width).toBeGreaterThanOrEqual(24); // WCAG 2.5.8
    await pause.click();
    await expect(pause).toHaveAttribute("aria-pressed", "true");
    const p1 = await rig();
    await page.waitForTimeout(600);
    expect(await rig()).toBe(p1);
    // Se recuerda entre visitas
    await page.reload();
    await expect(page.getByRole("button", { name: "Pausar la animación de la portada" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Pausar la animación de la portada" }).click();
  });

  test("con movimiento reducido la escena queda quieta y no hay control de pausa", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "#/lab");
    const rig = () => page.locator(".scene-rig").evaluate((el) => getComputedStyle(el).transform);
    const r1 = await rig();
    await page.waitForTimeout(600);
    expect(await rig()).toBe(r1);
    await expect(page.getByRole("button", { name: /animación de la portada/ })).toHaveCount(0);
  });

  test("orden de tabulación lógico", async ({ page }) => {
    await open(page, "#/lab");
    const order: string[] = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Tab");
      order.push(await page.evaluate(() => (document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent || "").trim()));
    }
    expect(order[0]).toBe("Saltar al contenido");
    expect(order[1]).toMatch(/^MC/);
    expect(order[2]).toBe("Servicios");
  });

  test("Sobre mí: sin acuarelas ni frases descartadas, con la formación en orden", async ({ page }) => {
    await open(page, "#/lab#sobre-mi");
    const text = await page.locator("#sobre-mi").innerText();
    expect(text).not.toMatch(/acuarela|En el papel|Me apasiona resolver|me enseñó a entender cómo funcionan/i);
    expect(text).toContain("Ingeniería y creatividad");
    const items = await page.locator("#formacion ol > li").allInnerTexts();
    expect(items[0]).toContain("Ingeniería en Sistemas de Información");
    expect(items[0]).toContain("Universidad Tecnológica Nacional · Facultad Regional La Plata");
    expect(items[1]).toContain("Técnica en Programación");
    await expect(page.locator("#formacion")).toContainText("A1 completado");
    // Sin barras ni porcentajes inventados
    expect(text).not.toMatch(/\d+\s?%/);
  });

  test("contacto: dos botones del mismo tamaño, en fila en escritorio y apilados en celular", async ({ page }) => {
    await open(page, "#/lab#contacto");
    const buttons = page.locator(".contact-actions > a");
    // Ambos rectángulos en el mismo instante (la página puede seguir desplazándose hacia el ancla)
    const boxes = () =>
      buttons.evaluateAll((els) => els.map((e) => {
        const r = e.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      }));
    const [a, b] = await boxes();
    expect(Math.abs(a!.width - b!.width)).toBeLessThan(1);
    expect(Math.abs(a!.height - b!.height)).toBeLessThan(1);
    expect(Math.abs(a!.y - b!.y)).toBeLessThan(1);
    const wa = await buttons.nth(1).getAttribute("href");
    expect(wa).toMatch(/^https:\/\/wa\.me\/5492344504300\?text=/);
    expect(await buttons.nth(1).getAttribute("target")).toBe("_blank");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#contacto").scrollIntoViewIfNeeded();
    const [c, d] = await boxes();
    expect(Math.abs(c!.width - d!.width)).toBeLessThan(1);
    expect(d!.y).toBeGreaterThan(c!.y + c!.height - 1);
    const card = await rect(page, "#contacto > div");
    expect(c!.x).toBeGreaterThanOrEqual(card.left);
  });
});
