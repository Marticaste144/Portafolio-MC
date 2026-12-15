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

  for (const theme of ["light", "dark"] as const) {
    test(`la escena se mueve sola y de forma continua, sin control de pausa · tema ${theme}`, async ({ page }) => {
      await open(page, "#/lab", theme);
      const rig = () => page.locator(".scene-rig").evaluate((el) => getComputedStyle(el).transform);
      await expect(page.locator(".hero-scene")).toHaveAttribute("data-running", "true");
      const t1 = await rig();
      await page.waitForTimeout(700);
      expect(await rig()).not.toBe(t1);

      // Independiente del cursor: con el puntero encima sigue moviéndose
      const box = (await page.locator(".hero-scene").boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      const t2 = await rig();
      await page.waitForTimeout(400);
      expect(await rig()).not.toBe(t2);

      // Continua: pasados los 5 s de la versión anterior todavía se mueve
      await page.waitForTimeout(5200);
      await expect(page.locator(".hero-scene")).toHaveAttribute("data-running", "true");
      const t3 = await rig();
      await page.waitForTimeout(500);
      expect(await rig()).not.toBe(t3);

      // Sin botón de pausa/reproducción, ícono, tooltip ni estado guardado
      await expect(page.getByRole("button", { name: /paus|reanud|reproduc|animación/i })).toHaveCount(0);
      await expect(page.locator(".scene-pause, .hero-wrap")).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem("mc-ambient-paused"))).toBeNull();

      // Fuera de pantalla no consume cuadros; al volver retoma
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
      await expect(page.locator(".hero-scene")).toHaveAttribute("data-running", "false", { timeout: 2000 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect(page.locator(".hero-scene")).toHaveAttribute("data-running", "true", { timeout: 2000 });
    });
  }

  test("la escena retoma desde la misma pose, sin saltos, al volver a la portada", async ({ page }) => {
    await open(page, "#/lab");
    await page.waitForTimeout(3000);
    const rig = () => page.locator(".scene-rig").evaluate((el) => getComputedStyle(el).transform);
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await expect(page.locator(".hero-scene")).toHaveAttribute("data-running", "false");
    const before = await rig();
    await page.waitForTimeout(600);
    expect(await rig()).toBe(before);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator(".hero-scene")).toHaveAttribute("data-running", "true");
    // Compara las matrices: el primer cuadro tras volver está cerca de la pose congelada
    const parse = (m: string) => m.replace(/^matrix3d\(|\)$/g, "").split(",").map(Number);
    const a = parse(before);
    const b = parse(await rig());
    const diff = Math.max(...a.slice(0, 11).map((v, i) => Math.abs(v - b[i])));
    expect(diff).toBeLessThan(0.05);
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

  test("Sobre mí: sin la curva Bézier ni figuras, con la formación en orden", async ({ page }) => {
    await open(page, "#/lab#sobre-mi");
    const text = await page.locator("#sobre-mi").innerText();
    expect(text).not.toMatch(/acuarela|En el papel|Me apasiona resolver|me enseñó a entender cómo funcionan/i);
    expect(text).not.toMatch(/cubic-bezier|0\.23, 1|curva/i);
    await expect(page.locator("#sobre-mi figure, #sobre-mi svg[role='img']")).toHaveCount(0);
    expect(text).toContain("Ingeniería y creatividad");
    const items = await page.locator("#formacion ol > li").allInnerTexts();
    expect(items[0]).toContain("Ingeniería en Sistemas de Información");
    expect(items[0]).toContain("Estudiante avanzada");
    expect(items[0]).toContain("Universidad Tecnológica Nacional · Facultad Regional La Plata.");
    expect(items[1]).toContain("Técnica en Programación");
    // Sin barras ni porcentajes inventados
    expect(text).not.toMatch(/\d+\s?%/);
  });

  for (const [w, h, cols] of [
    [1440, 900, 2],
    [820, 1180, 2],
    [390, 844, 1],
  ] as const) {
    test(`formación e idiomas a la izquierda, áreas a la derecha · ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await open(page, "#/lab#formacion");
      await page.waitForTimeout(1500); // scroll suave al ancla y entrada de las columnas
      const columns = page.locator("#formacion > div");
      await expect(columns).toHaveCount(2);
      const [left, right] = [await columns.nth(0).boundingBox(), await columns.nth(1).boundingBox()];
      if (cols === 2) {
        expect(right!.x).toBeGreaterThan(left!.x + left!.width + 24); // separación suficiente
        expect(Math.abs(right!.y - left!.y)).toBeLessThan(4);
      } else {
        expect(right!.y).toBeGreaterThan(left!.y + left!.height - 1);
      }

      // Idiomas dentro de la columna de formación, nivel debajo de cada idioma
      const langs = columns.nth(0).locator(".languages > li");
      await expect(langs).toHaveText([/Español\s*Nativo/, /Inglés\s*Intermedio/, /Italiano\s*Básico/]);
      await expect(page.locator("#formacion")).not.toContainText("A1");
      for (let i = 0; i < 3; i++) {
        const [name, level] = await langs.nth(i).locator("span").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
        expect(level.top).toBeGreaterThanOrEqual(name.bottom - 1);
        expect(Math.abs(level.left - name.left)).toBeLessThan(1);
      }
      const edu = await columns.nth(0).locator("ol").boundingBox();
      const langBox = await columns.nth(0).locator(".languages").boundingBox();
      expect(langBox!.y).toBeGreaterThan(edu!.y + edu!.height);
      await expect(columns.nth(0).getByRole("link", { name: /Descargar CV/ })).toBeVisible();

      // Cinco áreas con ícono, título y descripción breve
      const areas = columns.nth(1).locator(".areas > li");
      await expect(areas).toHaveCount(5);
      await expect(areas.first()).toContainText("Diseño y experiencia de usuario");
      await expect(areas.first()).toContainText("Interfaces intuitivas y visualmente cuidadas.");
      await expect(areas.locator("svg")).toHaveCount(5);
    });
  }

  for (const [w, cols] of [
    [1440, 3],
    [820, 2],
    [390, 1],
  ] as const) {
    test(`tecnologías: desplegable accesible, cerrado por defecto, ${cols} columna(s) en ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await open(page, "#/lab#formacion");
      const trigger = page.getByRole("button", { name: /Tecnologías y herramientas/ });
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toContainText("Conocé mi perfil técnico en detalle");
      const panel = page.locator(".tech-panel");
      await expect(panel).toBeHidden();
      await expect(page.getByText("PostgreSQL", { exact: true })).toBeHidden();

      // Teclado
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(panel).toBeVisible();
      const groups = panel.locator(":scope > div > ul > li");
      await expect(groups.locator("h4")).toHaveText([
        "Lenguajes",
        "Frontend",
        "Backend",
        "Bases de datos",
        "Autenticación y seguridad",
        "Integraciones",
        "Infraestructura y despliegue",
        "Pruebas y calidad",
        "Diseño y producto digital",
      ]);
      await expect(page.locator(".tech-tag", { hasText: "PostgreSQL" })).toBeVisible();
      // Sin logos
      await expect(panel.locator("img")).toHaveCount(0);
      await page.waitForTimeout(450);
      const xs = await groups.evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().left)))]);
      expect(xs.length).toBe(cols);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

      await page.keyboard.press("Space");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(panel).toBeHidden();
    });
  }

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
