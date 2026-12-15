import { expect, test, type Page } from "@playwright/test";
import { open } from "./helpers";

/**
 * Microinteracciones: hover, foco, presión, selección y carga. Se mide el estilo
 * calculado (no capturas), así la prueba no depende de la tipografía ni del tema.
 */

const translateY = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const t = getComputedStyle(el).transform;
    return t === "none" ? 0 : new DOMMatrixReadOnly(t).m42;
  });

const card = (page: Page, text: string) => page.locator("label.choice", { hasText: text }).first();

for (const theme of ["light", "dark"] as const) {
  test.describe(`Microinteracciones · ${theme}`, () => {
    test("tarjeta seleccionable: se eleva al apoyar el cursor, foco visible y responde al elegirla", async ({ page }) => {
      await open(page, "#/lab/cotizador", theme);
      const c = card(page, "Página web");
      await expect.poll(() => translateY(page, 'label.choice:has-text("Página web")')).toBe(0);
      await c.hover();
      await expect.poll(() => translateY(page, 'label.choice:has-text("Página web")')).toBeCloseTo(-1, 1);
      await c.click();
      await expect(c.locator("input")).toBeChecked();
      // Foco con teclado: anillo visible
      await page.mouse.move(0, 0);
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement?.closest("label.choice") ?? document.activeElement;
        if (!el) return "";
        const cs = getComputedStyle(el);
        return `${cs.outlineStyle} ${cs.boxShadow}`;
      });
      expect(focused).not.toBe("none none");
    });

    test("botón principal: sube 1 px al hover y se achica al presionar", async ({ page }) => {
      await open(page, "#/lab/cotizador", theme);
      await card(page, "Página web").click();
      const btn = page.getByRole("button", { name: "Continuar" });
      await btn.hover();
      await expect.poll(() => translateY(page, 'button:has-text("Continuar")')).toBeCloseTo(-1, 1);
      const box = (await btn.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await expect
        .poll(() => page.locator('button:has-text("Continuar")').evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).a))
        .toBeLessThan(1);
      await page.mouse.up();
    });

    test("carga: indicador de tres puntos, sin cambiar el tamaño del botón ni bloquear la pantalla", async ({ page }) => {
      let release!: () => void;
      const gate = new Promise<void>((r) => (release = r));
      await page.route("**/api/solicitudes", async (route) => {
        await gate;
        await route.fulfill({ status: 201, contentType: "application/json", body: '{"ok":true}' });
      });
      await open(page, "#/lab/cotizador", theme);
      await card(page, "Sistema de gestión").click();
      await page.getByRole("button", { name: "Continuar" }).click();
      await card(page, "Salud y consultorios").click();
      await page.getByRole("button", { name: "Continuar" }).click();
      await page.getByRole("button", { name: "Continuar" }).click();
      await page.getByLabel("Nombre", { exact: true }).fill("Ana Demo");
      await page.getByLabel("Número de WhatsApp").fill("+54 9 11 2345 6789");
      await page.getByRole("button", { name: "Continuar" }).click();
      await page.getByLabel("Acepto que se guarden estos datos para responder mi consulta.").check();
      const send = page.getByTestId("enviar");
      const before = (await send.boundingBox())!;
      await send.click();
      await expect(send).toHaveAttribute("aria-busy", "true");
      await expect(send.locator(".mc-loader > span")).toHaveCount(3);
      expect(await send.locator(".mc-loader > span").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("mc-dot");
      const during = (await send.boundingBox())!;
      expect(Math.abs(during.height - before.height)).toBeLessThan(1);
      // El resto de la interfaz sigue respondiendo (sin capas que bloqueen)
      await expect(page.getByLabel("Acepto que se guarden estos datos para responder mi consulta.")).toBeEnabled();
      release();
      await expect(page.getByTestId("envio-ok")).toBeVisible();
    });
  });
}

test("con movimiento reducido no hay desplazamientos: solo cambios de color y opacidad", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "#/lab/cotizador");
  const c = card(page, "Página web");
  await c.hover();
  await page.waitForTimeout(300);
  expect(await translateY(page, 'label.choice:has-text("Página web")')).toBe(0);
  await c.click();
  expect(await c.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  const btn = page.getByRole("button", { name: "Continuar" });
  await btn.hover();
  await page.waitForTimeout(300);
  expect(await translateY(page, 'button:has-text("Continuar")')).toBe(0);
});

test("apariciones al hacer scroll: una sola vez, sin secuestrar el scroll", async ({ page }) => {
  await open(page, "#/lab");
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 1200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 1000);
  // Recorre toda la página y comprueba que todo termina visible
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  await page.waitForTimeout(800);
  const hidden = await page.evaluate(() =>
    [...document.querySelectorAll("main li, main section")].filter((el) => {
      if (el.closest('[aria-hidden="true"]')) return false;
      return Number(getComputedStyle(el).opacity) < 0.99;
    }).length,
  );
  expect(hidden).toBe(0);
  // Sin cursor personalizado
  expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe("auto");
});
