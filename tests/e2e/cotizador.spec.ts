import { expect, test, type Page } from "@playwright/test";
import { open, rect } from "./helpers";

const card = (page: Page, text: string) => page.locator("label.choice", { hasText: text }).first();
const heading = (page: Page) => page.locator("h1#paso-titulo");
const next = (page: Page) => page.getByRole("button", { name: "Continuar" }).click();

async function toSummary(page: Page) {
  await card(page, "Sistema de gestión").click();
  await card(page, "Página web").click();
  await next(page);
  await card(page, "Salud y consultorios").click();
  await next(page);
  await card(page, "Agenda y turnos").click();
  await card(page, "Ubicación y horarios de atención").click();
  await next(page);
  await page.getByLabel("Nombre", { exact: true }).fill("Ana Demo");
  await page.getByLabel("Número de WhatsApp").fill("11 2345 6789");
  await next(page);
  await expect(heading(page)).toHaveText("Revisá tu solicitud");
}

test.describe("Cotizador", () => {

  test("selección múltiple y «Todavía no sé» excluyente", async ({ page }) => {
    await open(page, "#/lab/cotizador");
    await card(page, "Página web").click();
    await card(page, "Tienda online").click();
    await expect(page.locator("label.choice input:checked")).toHaveCount(2);
    await card(page, "Todavía no sé").click();
    await expect(page.locator("label.choice input:checked")).toHaveCount(1);
    await expect(page.getByText(/se quitaron las otras opciones/)).toBeVisible();
    await card(page, "Automatización").click();
    await expect(card(page, "Todavía no sé").locator("input")).not.toBeChecked();
  });

  test("funciones dinámicas: agrupadas, sin duplicados, priorizadas por rubro y con «Ver más»", async ({ page }) => {
    await open(page, "#/lab/cotizador");
    for (const s of ["Página web", "Sistema de gestión", "Tienda online", "Portal para clientes", "Automatización"]) await card(page, s).click();
    await next(page);
    await card(page, "Pilates, yoga y bienestar").click();
    await next(page);
    await expect(heading(page)).toHaveText("¿Qué debería poder hacer?");
    const groups = page.locator("main fieldset > legend");
    await expect(groups).toHaveText(["Para tu página web", "Para organizar el negocio", "Para vender online", "Para tus clientes", "Para ahorrar tiempo"]);
    const titles = async () => page.locator("main fieldset label.choice").evaluateAll((els) => els.map((e) => e.querySelector(".font-medium")!.textContent!.trim()));
    const before = await titles();
    expect(new Set(before).size).toBe(before.length);
    // El rubro sube asistencia en gestión
    expect(before).toContain("Control de asistencia");
    // «Ver más» suma opciones, sin duplicar
    const more = page.getByRole("button", { name: /^Ver \d+ opciones más/ }).first();
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await more.click();
    await expect(page.getByRole("button", { name: "Mostrar menos" }).first()).toHaveAttribute("aria-expanded", "true");
    const after = await titles();
    expect(after.length).toBeGreaterThan(before.length);
    expect(new Set(after).size).toBe(after.length);
    // Campo libre y asesoramiento combinable
    await card(page, "Quiero que me asesores").click();
    await card(page, "Control de asistencia").click();
    await page.getByLabel(/¿Necesitás algo que no está en la lista\?/).fill("Que las profesoras vean sus horarios");
    await expect(page.getByText("1 opción elegida.")).toBeVisible();
  });

  test("lo elegido se conserva al editar y Continuar vuelve al resumen", async ({ page }) => {
    await open(page, "#/lab/cotizador?ref=muv-gimnasia-postural");
    await expect(page.getByText("Referencia: MUV Gimnasia Postural")).toBeVisible();
    await toSummary(page);
    const dl = page.locator("main dl");
    await expect(dl).toContainText("MUV Gimnasia Postural");

    await page.getByRole("button", { name: "Editar rubro" }).click();
    await expect(card(page, "Salud y consultorios").locator("input")).toBeChecked();
    await card(page, "Educación y cursos").click();
    await next(page);
    await expect(heading(page)).toHaveText("Revisá tu solicitud");
    await expect(dl).toContainText("Salud y consultorios y Educación y cursos");

    await page.getByRole("button", { name: "Editar contacto" }).click();
    await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Ana Demo");
    await next(page);
    await expect(heading(page)).toHaveText("Revisá tu solicitud");

    // Un cambio que invalida funciones lleva solo a Funciones
    await page.getByRole("button", { name: "Editar solución" }).click();
    await card(page, "Página web").click();
    await next(page);
    await expect(heading(page)).toHaveText("¿Qué debería poder hacer?");
    await expect(page.getByRole("status")).toContainText("Ubicación y horarios de atención");
    await next(page);
    await expect(heading(page)).toHaveText("Revisá tu solicitud");
    await expect(dl).not.toContainText("Ubicación");
    await expect(dl).toContainText("Agenda y turnos");

    // Cancelar cambios restaura
    await page.getByRole("button", { name: "Editar rubro" }).click();
    await card(page, "Comercio").click();
    await page.getByRole("button", { name: "Cancelar cambios" }).click();
    await expect(dl).not.toContainText("Comercio");
  });

  test("el consentimiento es accesible y nunca queda debajo de la barra de acciones", async ({ page }) => {
    for (const [w, h] of [
      [1440, 900],
      [1366, 657],
      [1280, 600],
      [768, 1024],
      [390, 844],
      [360, 640],
      [320, 568],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await open(page, "#/lab/cotizador");
      await toSummary(page);
      const consent = page.getByRole("checkbox", { name: /Acepto que se guarden/ });
      await consent.scrollIntoViewIfNeeded();
      const c = await page.getByText("Acepto que se guarden estos datos").boundingBox();
      const foot = await rect(page, ".cot-foot");
      expect(c!.y + c!.height, `${w}×${h}: consentimiento visible sobre la barra`).toBeLessThanOrEqual(foot.top + 1);
      // Atrás y Enviar siempre a la vista
      for (const name of ["Atrás", "Enviar solicitud"]) {
        const b = await page.getByRole("button", { name }).boundingBox();
        expect(b!.y + b!.height, `${w}×${h}: ${name} visible`).toBeLessThanOrEqual(h + 1);
      }
      // Un solo scroll a la vez
      const scrolls = await page.evaluate(() => {
        const main = document.querySelector<HTMLElement>(".cot-main")!;
        const doc = document.documentElement.scrollHeight > innerHeight + 1;
        const inner = main.scrollHeight > main.clientHeight + 1 && getComputedStyle(main).overflowY !== "visible";
        return Number(doc) + Number(inner);
      });
      expect(scrolls, `${w}×${h}: sin doble scroll`).toBeLessThanOrEqual(1);
      await consent.check();
      await expect(consent).toBeChecked();
    }
  });

  for (const theme of ["light", "dark"] as const) {
    test(`encabezado: marca y controles cerca de los bordes, pasos centrados en la pantalla · ${theme}`, async ({ page }) => {
      for (const [w, h, edge] of [
        [1920, 1080, 32],
        [1440, 900, 32],
        [1280, 720, 32],
        [1024, 768, 32],
        [820, 1180, 24],
        [390, 844, 16],
        [320, 568, 16],
      ] as const) {
        await page.setViewportSize({ width: w, height: h });
        await open(page, "#/lab/cotizador", theme);
        const vw = await page.evaluate(() => document.documentElement.clientWidth);
        const logo = await rect(page, '[data-testid="cot-logo"] .mc-logo');
        const steps = await rect(page, '[data-testid="cot-stepper"] ol');
        const controls = await rect(page, '[data-testid="cot-controls"]');
        const head = await rect(page, "header.cot-head");
        // Bordes: 32 px en escritorio, 24 en tablet, 16 en celular
        expect(Math.abs(logo.left - edge), `${w}: logo al borde`).toBeLessThan(2);
        expect(Math.abs(vw - controls.right - edge), `${w}: controles al borde`).toBeLessThan(2);
        // Logo un 15 % más grande (19 → 22 px) sin cambiar su forma
        expect(await page.locator('[data-testid="cot-logo"] .mc-logo').evaluate((el) => getComputedStyle(el).fontSize)).toBe("22px");
        await expect(page.locator('[data-testid="cot-logo"] .mc-logo__dot')).toBeVisible();
        // Pasos centrados respecto de TODA la pantalla, sin importar el ancho de los costados
        expect(Math.abs((steps.left + steps.right) / 2 - vw / 2), `${w}: pasos centrados`).toBeLessThan(2);
        if (w >= 1024) {
          // Una sola fila compacta, todo alineado verticalmente y sin superposiciones
          expect(head.height, `${w}: encabezado compacto`).toBeLessThan(84);
          const mid = (r: { top: number; bottom: number }) => (r.top + r.bottom) / 2;
          expect(Math.abs(mid(logo) - mid(controls)), `${w}: logo y controles alineados`).toBeLessThan(4);
          expect(logo.right, `${w}: logo no pisa los pasos`).toBeLessThan(steps.left);
          expect(steps.right, `${w}: pasos no pisan los controles`).toBeLessThan(controls.left);
        } else {
          // Tablet y celular: pasos en una segunda fila, debajo de marca y controles
          expect(steps.top, `${w}: pasos en su propia fila`).toBeGreaterThanOrEqual(Math.max(logo.bottom, controls.bottom) - 1);
        }
        // Tema y «Salir» juntos
        const toggle = await rect(page, '[data-testid="cot-controls"] [role="switch"]');
        const salir = await rect(page, '[data-testid="cot-controls"] a');
        expect(salir.left - toggle.right, `${w}: separación tema/Salir`).toBeGreaterThanOrEqual(8);
        expect(salir.left - toggle.right, `${w}: separación tema/Salir`).toBeLessThanOrEqual(16);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${w}: sin scroll horizontal`).toBe(0);
      }
    });
  }

  test("salir con respuestas pide confirmación; sin respuestas sale directo", async ({ page }) => {
    await open(page, "#/lab/cotizador");
    await page.getByRole("link", { name: "Salir" }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab");

    await open(page, "#/lab/cotizador");
    await card(page, "Página web").click();
    await page.getByRole("link", { name: "Salir" }).click();
    const dialog = page.getByRole("dialog", { name: "¿Salir del cotizador?" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Seguir completando" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(card(page, "Página web").locator("input")).toBeChecked();
    await page.getByRole("link", { name: "Salir" }).click();
    await page.getByRole("button", { name: "Salir sin guardar" }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab");
  });

  test("validación accesible: el error se anuncia y lleva el foco", async ({ page }) => {
    await open(page, "#/lab/cotizador");
    await next(page);
    await expect(page.getByRole("alert")).toContainText("Elegí al menos una opción");
    await card(page, "Página web").click();
    await next(page);
    await next(page);
    await expect(page.getByRole("alert")).toContainText("Elegí el rubro");
  });

  test("paso de contacto: entra completo sin scroll en notebooks y escritorio", async ({ page }) => {
    await open(page, "#/lab/cotizador");
    await card(page, "Sistema de gestión").click();
    await next(page);
    await card(page, "Salud y consultorios").click();
    await next(page);
    await next(page);
    await expect(heading(page)).toHaveText("¿Cómo te contacto?");
    // Alturas útiles reales con las barras del navegador (y la del sistema) visibles
    for (const [w, h] of [
      [1920, 950],
      [1536, 730],
      [1440, 789],
      [1366, 657],
      [1366, 625],
      [1280, 650],
      [1280, 600],
      [1024, 640],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => {
        const main = document.querySelector<HTMLElement>(".cot-main")!;
        const need = [
          "header.cot-head",
          "nav[aria-label] ol, .cot-head ol",
          "h1#paso-titulo",
          ".cot-contact",
          "textarea",
          "footer.cot-foot",
        ];
        const off = need
          .map((s) => [s, document.querySelector<HTMLElement>(s)?.getBoundingClientRect()] as const)
          .filter(([, b]) => !b || b.top < -1 || b.bottom > innerHeight + 1)
          .map(([s]) => s);
        const labels = [...document.querySelectorAll<HTMLElement>(".cot-contact label, .cot-contact legend, .cot-contact input, .cot-contact textarea")];
        const cut = labels.filter((el) => el.getBoundingClientRect().bottom > main.getBoundingClientRect().bottom + 1).length;
        const font = parseFloat(getComputedStyle(document.querySelector("input")!).fontSize);
        return { scroll: main.scrollHeight - main.clientHeight, doc: document.documentElement.scrollHeight - innerHeight, off, cut, font, hidden: getComputedStyle(main).overflowY };
      });
      expect(r.scroll, `${w}×${h}: scroll interno`).toBeLessThanOrEqual(0);
      expect(r.doc, `${w}×${h}: scroll de página`).toBeLessThanOrEqual(0);
      expect(r.off, `${w}×${h}: fuera de pantalla`).toEqual([]);
      expect(r.cut).toBe(0);
      expect(r.font).toBeGreaterThanOrEqual(16);
      expect(r.hidden, "no se recorta con overflow hidden").not.toBe("hidden");
      for (const name of [/^Nombre$/, /^Nombre del negocio/, /^Número de WhatsApp/]) await expect(page.getByLabel(name)).toBeInViewport();
      await expect(page.getByRole("radio", { name: "WhatsApp" })).toBeInViewport();
      await expect(page.getByRole("button", { name: "Atrás" })).toBeInViewport();
      await expect(page.getByRole("button", { name: "Continuar" })).toBeInViewport();
      // Nombre y negocio en una misma fila
      const [n, b] = [await page.getByLabel("Nombre", { exact: true }).boundingBox(), await page.getByLabel("Nombre del negocio").boundingBox()];
      expect(Math.abs(n!.y - b!.y)).toBeLessThan(2);
    }

    // Celular y pantallas muy bajas: se permite el scroll y todo sigue alcanzable
    for (const [w, h] of [
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(250);
      const notes = page.getByLabel("¿Algo más que quieras contarme?");
      await notes.scrollIntoViewIfNeeded();
      await expect(notes).toBeInViewport();
      await expect(page.getByRole("button", { name: "Continuar" })).toBeInViewport();
    }
    // Las respuestas se conservan
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByLabel("Nombre", { exact: true }).fill("Ana Demo");
    await page.getByLabel("Número de WhatsApp").fill("11 2345 6789");
    await next(page);
    await expect(heading(page)).toHaveText("Revisá tu solicitud");
    await page.getByRole("button", { name: "Editar contacto" }).click();
    await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Ana Demo");
  });
});
