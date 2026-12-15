import { expect, test, type Page, type Route } from "@playwright/test";
import { open } from "./helpers";

/**
 * Envío del cotizador con el servidor simulado (page.route): cubre la interfaz
 * en cada respuesta posible. El guardado real contra la base local se prueba
 * aparte en tests/local (npm run test:local).
 */

const card = (page: Page, text: string) => page.locator("label.choice", { hasText: text }).first();
const heading = (page: Page) => page.locator("h1#paso-titulo");
const next = (page: Page) => page.getByRole("button", { name: "Continuar" }).click();
const send = (page: Page) => page.getByTestId("enviar");
const consent = (page: Page) => page.getByLabel("Acepto que se guarden estos datos para responder mi consulta.");

async function toSummary(page: Page, hash = "#/lab/cotizador") {
  await open(page, hash);
  await card(page, "Sistema de gestión").click();
  await next(page);
  await card(page, "Salud y consultorios").click();
  await next(page);
  await card(page, "Agenda y turnos").click();
  await next(page);
  await page.getByLabel("Nombre", { exact: true }).fill("Ana Demo");
  await page.getByLabel("Número de WhatsApp").fill("+54 9 11 2345-6789");
  await next(page);
  await expect(heading(page)).toHaveText("Revisá tu solicitud");
}

type Body = Record<string, unknown>;

/** Intercepta /api/solicitudes; `reply` decide la respuesta de cada intento. */
async function mockIntake(page: Page, reply: (n: number, body: Body) => { status: number; json?: unknown; delay?: number; abort?: boolean }) {
  const bodies: Body[] = [];
  await page.route("**/api/solicitudes", async (route: Route) => {
    const body = JSON.parse(route.request().postData() ?? "{}") as Body;
    bodies.push(body);
    const r = reply(bodies.length, body);
    if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
    if (r.abort) return route.abort("internetdisconnected");
    await route.fulfill({ status: r.status, contentType: "application/json", body: JSON.stringify(r.json ?? {}) });
  });
  return bodies;
}

test.describe("Cotizador · envío", () => {
  test("con el envío conectado no hay insignia de demostración ni vista previa simulada", async ({ page }) => {
    await toSummary(page);
    await expect(page.getByText("Demostración", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Previsualizar confirmación" })).toHaveCount(0);
    await expect(send(page)).toBeEnabled();
  });

  test("sin consentimiento no se envía nada y se explica qué falta", async ({ page }) => {
    const bodies = await mockIntake(page, () => ({ status: 201, json: { ok: true } }));
    await toSummary(page);
    await send(page).click();
    await expect(page.locator(".field-error, [role='alert']").filter({ hasText: /consentimiento|Aceptá/i }).first()).toBeVisible();
    expect(bodies).toHaveLength(0);
    await expect(heading(page)).toHaveText("Revisá tu solicitud");
  });

  test("envío exitoso: valida, muestra carga, evita duplicados y confirma solo tras la respuesta", async ({ page }) => {
    const bodies = await mockIntake(page, () => ({ status: 201, json: { ok: true }, delay: 700 }));
    await toSummary(page);
    await consent(page).check();
    await send(page).click();
    // Doble clic y Enter durante el envío no generan otro pedido
    await send(page).click({ force: true }).catch(() => {});
    await expect(send(page)).toHaveAttribute("aria-busy", "true");
    await expect(send(page)).toContainText("Enviando…");
    await expect(page.getByTestId("envio-ok")).toHaveCount(0);

    const ok = page.getByTestId("envio-ok");
    await expect(ok).toBeVisible();
    expect(bodies).toHaveLength(1);
    const b = bodies[0];
    expect(b.solutions).toEqual(["gestion"]);
    expect(b.rubros).toEqual(["salud"]);
    expect(b.features).toContain("agenda");
    expect(b.channel).toBe("whatsapp");
    expect(b.contact).toBe("5491123456789");
    expect(b.consent).toBe(true);
    expect(String(b.submissionKey)).toMatch(/^[0-9a-f-]{36}$/);
    expect(b.website).toBe("");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¡Recibí tu solicitud!");
    await expect(ok).toContainText("dentro de las próximas 24 horas");
    await expect(page.locator("#envio-ok")).toBeFocused();
    // Ningún dato personal ni precio en pantalla
    await expect(ok).not.toContainText("Ana Demo");
    await expect(ok).not.toContainText("2345");
    await expect(ok).not.toContainText("$");
    await expect(ok.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute("href", "#/lab");
    expect(await ok.getByRole("link", { name: /Escribime por WhatsApp/ }).getAttribute("href")).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    // Sin pie ni pasos interactivos después de enviar
    await expect(send(page)).toHaveCount(0);
  });

  test("corte de conexión: conserva respuestas y el reintento usa la misma clave", async ({ page }) => {
    const bodies = await mockIntake(page, (n) => (n === 1 ? { status: 0, abort: true } : { status: 201, json: { ok: true } }));
    await toSummary(page);
    await consent(page).check();
    await send(page).click();
    const err = page.getByTestId("envio-error");
    await expect(err).toContainText("Tus respuestas siguen acá");
    await expect(err.getByRole("link", { name: "O escribime por WhatsApp" })).toBeVisible();
    await expect(page.getByText("Ana Demo")).toBeVisible();
    await expect(consent(page)).toBeChecked();
    await expect(send(page)).toBeEnabled();

    await send(page).click();
    await expect(page.getByTestId("envio-ok")).toBeVisible();
    expect(bodies).toHaveLength(2);
    expect(bodies[1].submissionKey).toBe(bodies[0].submissionKey);
  });

  test("cambiar una respuesta después de un error genera una clave nueva", async ({ page }) => {
    const bodies = await mockIntake(page, (n) => (n === 1 ? { status: 503, json: { ok: false, code: "unavailable" } } : { status: 201, json: { ok: true } }));
    await toSummary(page);
    await consent(page).check();
    await send(page).click();
    await expect(page.getByTestId("envio-error")).toContainText("No pude guardar tu solicitud");
    // Editar el nombre desde el resumen y volver directo
    await page.getByRole("button", { name: "Editar contacto" }).click();
    await page.getByLabel("Nombre", { exact: true }).fill("Ana María Demo");
    await next(page);
    await expect(heading(page)).toHaveText("Revisá tu solicitud");
    await expect(page.getByTestId("envio-error")).toHaveCount(0);
    await send(page).click();
    await expect(page.getByTestId("envio-ok")).toBeVisible();
    expect(bodies[1].submissionKey).not.toBe(bodies[0].submissionKey);
  });

  test("límite de envíos (429): mensaje claro, sin confirmación falsa", async ({ page }) => {
    await mockIntake(page, () => ({ status: 429, json: { ok: false, code: "rate_limited" } }));
    await toSummary(page);
    await consent(page).check();
    await send(page).click();
    await expect(page.getByTestId("envio-error")).toContainText("Esperá unos minutos");
    await expect(page.getByTestId("envio-ok")).toHaveCount(0);
  });

  test("datos rechazados por el servidor (400): mensaje genérico, sin detalles internos", async ({ page }) => {
    await mockIntake(page, () => ({ status: 400, json: { ok: false, code: "invalid", detail: "constraint leads_x violated" } }));
    await toSummary(page);
    await consent(page).check();
    await send(page).click();
    const err = page.getByTestId("envio-error");
    await expect(err).toContainText("Algunos datos no se pudieron validar");
    await expect(err).not.toContainText("constraint");
  });

  test("respuesta 200 sin ok:true no se toma como éxito", async ({ page }) => {
    await mockIntake(page, () => ({ status: 200, json: { hola: 1 } }));
    await toSummary(page);
    await consent(page).check();
    await send(page).click();
    await expect(page.getByTestId("envio-error")).toBeVisible();
    await expect(page.getByTestId("envio-ok")).toHaveCount(0);
  });

  test("la referencia de un proyecto viaja con el identificador del proyecto", async ({ page }) => {
    const bodies = await mockIntake(page, () => ({ status: 201, json: { ok: true } }));
    await toSummary(page, "#/lab/cotizador?ref=muv-gimnasia-postural");
    await consent(page).check();
    await send(page).click();
    await expect(page.getByTestId("envio-ok")).toBeVisible();
    expect(bodies[0].reference).toBe("muv-gimnasia-postural");
  });

  test("número internacional sin código de país: aviso natural antes de avanzar", async ({ page }) => {
    await open(page, "#/lab/cotizador");
    await card(page, "Sistema de gestión").click();
    await next(page);
    await card(page, "Salud y consultorios").click();
    await next(page);
    await next(page);
    await page.getByLabel("Nombre", { exact: true }).fill("Ana");
    await page.getByLabel("Número de WhatsApp").fill("1234");
    await next(page);
    await expect(page.getByText(/incluí el código de país y de área/)).toBeVisible();
    await expect(heading(page)).not.toHaveText("Revisá tu solicitud");
  });
});
