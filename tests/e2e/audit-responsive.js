/* eslint-disable no-unused-expressions -- el archivo es una sola función que recibe `page` (formato del runner de Playwright) */
// Auditoría responsive de la nueva versión. Se ejecuta con Playwright
// (MCP browser_run_code o cualquier runner que entregue `page`).
// Detecta: scroll horizontal del documento, elementos que salen del viewport
// y botones con el texto recortado. Las capas decorativas (aria-hidden) no cuentan.
async (page) => {
  const BASE = 'http://localhost:5199/';
  const widths = [320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920];
  const views = ['#/lab', '#/lab/cotizador', '#/lab/admin', '#/lab/pdf', '#/lab/sistema', '#/lab/indice'];
  const problems = [];
  await page.bringToFront();
  const check = async (label) =>
    page.evaluate((label) => {
      const vw = document.documentElement.clientWidth;
      const out = [];
      const docOver = document.documentElement.scrollWidth - vw;
      if (docOver > 0) out.push(`${label}: scroll horizontal ${docOver}px`);
      const clipped = (el) => {
        for (let p = el.parentElement; p; p = p.parentElement) {
          const o = getComputedStyle(p);
          if (/(hidden|clip|auto|scroll)/.test(o.overflowX)) return true;
        }
        return false;
      };
      for (const el of document.querySelectorAll('body *')) {
        if (el.closest('[aria-hidden="true"]') || el.closest('.sr-only')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' && r.right <= vw + 1) continue;
        if ((r.right > vw + 1 || r.left < -1) && !clipped(el)) out.push(`${label}: sale del viewport <${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 60)}"> ${Math.round(r.left)}→${Math.round(r.right)}`);
        if (el.matches('.btn, button, a') && el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible') out.push(`${label}: texto recortado en "${el.textContent.trim().slice(0, 40)}"`);
      }
      return [...new Set(out)].slice(0, 8);
    }, label);

  for (const theme of ['light', 'dark']) {
    await page.goto(BASE + '#/lab');
    await page.evaluate((t) => localStorage.setItem('mc-theme', t), theme);
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: w < 768 ? 800 : 900 });
      for (const v of views) {
        await page.goto(BASE + v);
        await page.waitForTimeout(750);
        problems.push(...(await check(`${theme} ${w} ${v}`)));
      }
      // Detalle de proyecto abierto
      await page.goto(BASE + '#/lab#proyectos');
      await page.waitForTimeout(800);
      await page.getByRole('button', { name: /^Ver MUV/ }).click();
      await page.waitForTimeout(1100);
      problems.push(...(await check(`${theme} ${w} detalle`)));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(700);
      // Menú móvil
      if (w < 768) {
        await page.getByRole('button', { name: 'Abrir menú' }).click();
        await page.waitForTimeout(300);
        problems.push(...(await check(`${theme} ${w} menú`)));
      }
    }
  }
  return problems.length ? problems : 'sin problemas';
}
