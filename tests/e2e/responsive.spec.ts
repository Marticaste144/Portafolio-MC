import { expect, test } from "@playwright/test";
import { layoutProblems, open } from "./helpers";

/*
 * Auditoría responsive: anchos de 320 a 1920 (incluidos intermedios), alturas
 * variadas y los dos temas. Revisa scroll horizontal, elementos fuera del
 * viewport, texto recortado en botones y barras fijas que tapen contenido.
 */
const WIDTHS = [320, 360, 375, 390, 430, 480, 600, 768, 900, 1024, 1180, 1280, 1366, 1440, 1600, 1920];
const VIEWS = ["#/lab", "#/lab/cotizador", "#/lab/admin", "#/lab/pdf", "#/lab/sistema", "#/lab/indice"];

for (const theme of ["light", "dark"] as const) {
  test(`sin desbordes en ${WIDTHS.length} anchos · tema ${theme}`, async ({ page }) => {
    test.setTimeout(300_000);
    const problems: string[] = [];
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: w < 768 ? 780 : 900 });
      for (const v of VIEWS) {
        await open(page, v, theme);
        await page.waitForTimeout(400);
        problems.push(...(await layoutProblems(page, `${theme} ${w} ${v}`)));
      }
      await open(page, "#/lab?capturas=revision#proyectos", theme);
      await page.getByRole("button", { name: /^Ver MUV/ }).click();
      await page.waitForTimeout(1100);
      problems.push(...(await layoutProblems(page, `${theme} ${w} detalle`)));
    }
    expect(problems).toEqual([]);
  });
}

test("alturas bajas y zoom: nada queda tapado por barras fijas", async ({ page }) => {
  test.setTimeout(120_000);
  // 1024×640 ≈ 1280×800 al 125 %; 853×533 ≈ 1280×800 al 150 %; 640×400 ≈ 200 %
  for (const [w, h] of [
    [1024, 640],
    [853, 533],
    [640, 400],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await open(page, "#/lab/cotizador");
    expect(await layoutProblems(page, `${w}×${h} cotizador`)).toEqual([]);
    // Al final del recorrido, el último contenido queda por encima de la barra de acciones
    await page.evaluate(() => {
      document.querySelector(".cot-main")!.scrollTo(0, 1e5);
      scrollTo(0, 1e5);
    });
    await page.waitForTimeout(200);
    const r = await page.evaluate(() => {
      const last = [...document.querySelectorAll(".cot-main p, .cot-main label, .cot-main h1")].pop()!.getBoundingClientRect();
      const foot = document.querySelector(".cot-foot")!.getBoundingClientRect();
      return { last: last.bottom, foot: foot.top };
    });
    expect(r.last, `${w}×${h}`).toBeLessThanOrEqual(r.foot + 1);

    await open(page, "#/lab#proyectos");
    await page.getByRole("button", { name: /^Ver MUV/ }).click();
    await page.waitForTimeout(1100);
    expect(await layoutProblems(page, `${w}×${h} detalle`)).toEqual([]);
    // En altura baja el detalle se puede recorrer: las acciones se alcanzan
    const wa = page.getByRole("link", { name: /similar/ });
    await wa.scrollIntoViewIfNeeded();
    await expect(wa).toBeInViewport();
  }
});

test("menú móvil sin desbordes", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const theme of ["light", "dark"] as const) {
    await open(page, "#/lab", theme);
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await page.waitForTimeout(300);
    expect(await layoutProblems(page, `${theme} menú`)).toEqual([]);
  }
});

/** Contraste WCAG de las combinaciones nuevas, medido con los colores ya resueltos por el navegador. */
test("contraste de las combinaciones nuevas (AA)", async ({ page }) => {
  const results: string[] = [];
  for (const theme of ["light", "dark"] as const) {
    await open(page, "#/lab", theme);
    const pairs = await page.evaluate(() => {
      const resolve = (css: string) => {
        const el = document.createElement("span");
        el.style.color = css;
        document.body.appendChild(el);
        const c = getComputedStyle(el).color;
        el.remove();
        const ctx = document.createElement("canvas").getContext("2d")!;
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b];
      };
      const lum = ([r, g, b]: number[]) => {
        const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const ratio = (a: string, b: string) => {
        const [x, y] = [lum(resolve(a)), lum(resolve(b))].sort((p, q) => q - p);
        return (x + 0.05) / (y + 0.05);
      };
      const wa = getComputedStyle(document.querySelector(".wa-glyph")!).color;
      return [
        { name: "texto secundario / fondo", r: ratio("var(--mc-fg-2)", "var(--mc-canvas)"), min: 4.5 },
        { name: "pie (t-caption) / fondo", r: ratio("var(--mc-fg-3)", "var(--mc-canvas)"), min: 4.5 },
        { name: "pie / tarjeta elevada", r: ratio("var(--mc-fg-3)", "var(--mc-raised)"), min: 4.5 },
        { name: "violeta de texto / fondo", r: ratio("var(--mc-brand-ink)", "var(--mc-canvas)"), min: 4.5 },
        { name: "botón principal", r: ratio("var(--mc-on-brand)", "var(--mc-brand)"), min: 4.5 },
        { name: "glifo de WhatsApp / fondo (no texto)", r: ratio(wa, "var(--mc-canvas)"), min: 3 },
        { name: "pie de ampliación / velo", r: ratio("rgb(255 255 255 / 0.85)", "rgb(12 13 17)"), min: 4.5 },
      ];
    });
    for (const p of pairs) {
      results.push(`${theme} · ${p.name}: ${p.r.toFixed(2)}`);
      expect(p.r, `${theme} · ${p.name}`).toBeGreaterThanOrEqual(p.min);
    }
  }
  test.info().annotations.push({ type: "contraste", description: results.join(" | ") });
  console.log(results.join("\n"));
});
