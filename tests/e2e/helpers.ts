import type { Page } from "@playwright/test";

/** Abre una vista del laboratorio con un tema fijo, antes de que se pinte. */
const prepared = new WeakSet<Page>();

export async function open(page: Page, hash: string, theme: "light" | "dark" = "light") {
  if (!prepared.has(page)) {
    prepared.add(page);
    // Salir del cotizador con respuestas dispara el aviso del navegador: se acepta
    page.on("dialog", (d) => void d.accept().catch(() => {}));
  }
  // Fija el tema una sola vez por cambio pedido: una recarga respeta lo que eligió la persona
  await page.addInitScript((t) => {
    if (sessionStorage.getItem("e2e-theme") === t) return;
    sessionStorage.setItem("e2e-theme", t);
    localStorage.setItem("mc-theme", t);
  }, theme);
  // Carga completa: un cambio de solo «#» no reiniciaría la vista
  await page.goto("about:blank");
  await page.goto(`/${hash}`);
  await page.waitForLoadState("networkidle");
}

/**
 * Problemas de maquetación en lo visible: scroll horizontal del documento,
 * elementos que salen del viewport (sin recorte de un contenedor) y botones con
 * texto recortado. Las capas decorativas (aria-hidden) no cuentan.
 */
export function layoutProblems(page: Page, label: string) {
  return page.evaluate((label) => {
    const vw = document.documentElement.clientWidth;
    const out: string[] = [];
    const over = document.documentElement.scrollWidth - vw;
    if (over > 0) out.push(`${label}: scroll horizontal ${over}px`);
    const clipped = (el: Element) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(p).overflowX)) return true;
      }
      return false;
    };
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      if (el.closest('[aria-hidden="true"]') || el.closest(".sr-only")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.position === "fixed" && r.right <= vw + 1) continue;
      if ((r.right > vw + 1 || r.left < -1) && !clipped(el)) out.push(`${label}: sale del viewport <${el.tagName.toLowerCase()} class="${String(el.className).slice(0, 50)}">`);
      if (el.matches(".btn, button, a") && el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== "visible") out.push(`${label}: texto recortado en "${el.textContent?.trim().slice(0, 40)}"`);
    }
    return [...new Set(out)].slice(0, 8);
  }, label);
}

/** Rectángulo de un elemento en coordenadas de viewport. */
export const rect = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  });
