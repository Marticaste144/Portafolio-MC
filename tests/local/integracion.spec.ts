import { expect, test, type Page } from "@playwright/test";
import { cleanup, createUser, env, LEAD_PREFIX, leadsNamed, sql } from "./stack";

/**
 * Integración real: Auth, RLS, API REST y la función /api/solicitudes del
 * servidor de Vite, contra los contenedores locales. Sin page.route salvo para
 * simular un corte de red DESPUÉS de que el servidor guardó.
 */

const KEY = "mc-admin-session";

const login = async (page: Page, email: string, password: string) => {
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
};

const card = (page: Page, text: string) => page.locator("label.choice", { hasText: text }).first();
const next = (page: Page) => page.getByRole("button", { name: "Continuar" }).click();

async function fillQuote(page: Page, name: string, hash = "#/lab/cotizador", phone = "+54 9 11 2345 6789") {
  await page.goto(`/${hash}`);
  await card(page, "Sistema de gestión").click();
  await next(page);
  await card(page, "Pilates, yoga y bienestar").click();
  await next(page);
  await next(page);
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Número de WhatsApp").fill(phone);
  await next(page);
  await page.getByLabel("Acepto que se guarden estos datos para responder mi consulta.").check();
}

test.beforeAll(() => cleanup());
test.afterAll(() => cleanup());

test.describe("Administración con Auth real", () => {
  test("ingreso, contraseña incorrecta, persistencia, cierre y ruta protegida", async ({ page }) => {
    const admin = await createUser("admin", true);
    await page.goto("/#/lab/privado");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/acceso?volver=privado");

    await login(page, admin.email, "contraseña-incorrecta-123");
    await expect(page.getByRole("alert")).toHaveText("El correo o la contraseña no son correctos.");
    expect(await page.evaluate((k) => sessionStorage.getItem(k), KEY)).toBeNull();

    await login(page, admin.email, admin.password);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/privado");
    await expect(page.getByTestId("sesion-correo")).toHaveText(admin.email);
    await expect(page.getByTestId("solicitudes-reales")).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("sesion-correo")).toHaveText(admin.email);

    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/acceso?volver=privado&motivo=salida");
    expect(await page.evaluate((k) => sessionStorage.getItem(k), KEY)).toBeNull();
    await page.goto("/#/lab/privado");
    await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/^#\/lab\/acceso/);
  });

  test("vencimiento: renueva con un refresh válido; si no, vuelve al acceso con el motivo", async ({ page }) => {
    const admin = await createUser("vence", true);
    await page.goto("/#/lab/acceso?volver=privado");
    await login(page, admin.email, admin.password);
    await expect(page.getByTestId("sesion-correo")).toBeVisible();

    // Token de acceso vencido + refresh válido: se renueva sin salir
    const oldAccess = await page.evaluate((k) => {
      const s = JSON.parse(sessionStorage.getItem(k)!);
      const old = s.accessToken;
      s.expiresAt = Math.floor(Date.now() / 1000) - 30;
      sessionStorage.setItem(k, JSON.stringify(s));
      return old;
    }, KEY);
    await page.reload();
    await expect(page.getByTestId("sesion-correo")).toHaveText(admin.email);
    await expect.poll(() => page.evaluate((k) => JSON.parse(sessionStorage.getItem(k)!).accessToken, KEY)).not.toBe(oldAccess);

    // Vencido y refresh inválido: sale con motivo «expirada»
    await page.evaluate((k) => {
      const s = JSON.parse(sessionStorage.getItem(k)!);
      s.expiresAt = Math.floor(Date.now() / 1000) - 30;
      s.refreshToken = "refresh-invalido";
      sessionStorage.setItem(k, JSON.stringify(s));
    }, KEY);
    await page.reload();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/acceso?volver=privado&motivo=expirada");
    expect(await page.evaluate((k) => sessionStorage.getItem(k), KEY)).toBeNull();
  });

  test("una cuenta sin permiso de administración no entra ni lee solicitudes", async ({ page, request }) => {
    const common = await createUser("comun", false);
    await page.goto("/#/lab/acceso?volver=privado");
    await login(page, common.email, common.password);
    await expect(page.getByRole("alert")).toHaveText("Esta cuenta no tiene acceso a la administración.");
    expect(await page.evaluate(() => location.hash)).toMatch(/^#\/lab\/acceso/);

    // Aun con un token válido propio, RLS no le devuelve filas
    const tok = await request.post(`${env.MC_LOCAL_AUTH_URL}/token?grant_type=password`, {
      headers: { apikey: env.VITE_SUPABASE_ANON_KEY },
      data: { email: common.email, password: common.password },
    });
    const { access_token } = (await tok.json()) as { access_token: string };
    sql(`insert into public.leads (contact_name, contact_channel, contact_value, solutions, consent_given, consent_at, consent_text_version)
         values ('${LEAD_PREFIX} oculta', 'email', 'oculta@ejemplo.test', '{gestion}', true, now(), 'prueba');`);
    const r = await request.get(`/supabase/rest/v1/leads?select=id,contact_value`, {
      headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${access_token}` },
    });
    expect(r.ok() ? await r.json() : []).toEqual([]);
  });
});

test.describe("Cotizador con guardado real", () => {
  test("envío completo: se guarda una sola fila aunque se haga doble clic", async ({ page }) => {
    const name = `${LEAD_PREFIX} ${Date.now()}`;
    await fillQuote(page, name, "#/lab/cotizador?ref=muv-gimnasia-postural");
    await page.getByTestId("enviar").dblclick();
    await expect(page.getByTestId("envio-ok")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("¡Recibí tu solicitud!");
    const rows = leadsNamed(name);
    expect(rows).toEqual(["whatsapp|5491123456789|gestion|bienestar|nuevo|muv-gimnasia-postural|true"]);
  });

  test("la respuesta se pierde después de guardar: el reintento no duplica", async ({ page }) => {
    const name = `${LEAD_PREFIX} corte ${Date.now()}`;
    let first = true;
    await page.route("**/api/solicitudes", async (route) => {
      if (first) {
        first = false;
        await route.fetch(); // el servidor guarda de verdad…
        return route.abort("internetdisconnected"); // …pero la respuesta nunca llega
      }
      return route.continue();
    });
    await fillQuote(page, name, "#/lab/cotizador", `+54 9 11 ${String(Date.now()).slice(-8)}`);
    await page.getByTestId("enviar").click();
    await expect(page.getByTestId("envio-error")).toContainText("Tus respuestas siguen acá");
    expect(leadsNamed(name)).toHaveLength(1);
    await page.getByTestId("enviar").click();
    await expect(page.getByTestId("envio-ok")).toBeVisible();
    expect(leadsNamed(name)).toHaveLength(1);
  });

  test("el servidor rechaza datos inválidos, otro origen y cuerpos enormes", async ({ request }) => {
    const base = "/api/solicitudes";
    const bad = await request.post(base, { headers: { Origin: "http://localhost:5199" }, data: { hola: 1 } });
    expect(bad.status()).toBe(400);
    expect(await bad.json()).toEqual({ ok: false, code: "invalid" });
    const foreign = await request.post(base, { headers: { Origin: "https://ejemplo.com" }, data: {} });
    expect(foreign.status()).toBe(403);
    const huge = await request.post(base, { headers: { Origin: "http://localhost:5199" }, data: { notes: "x".repeat(40_000) } });
    expect([400, 413]).toContain(huge.status());
    const get = await request.get(base);
    expect(get.status()).toBe(405);
  });
});

test.describe("Acceso anónimo a los datos", () => {
  const anon = () => ({ apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}` });

  test("no puede leer, crear, modificar ni borrar solicitudes", async ({ request }) => {
    sql(`insert into public.leads (contact_name, contact_channel, contact_value, solutions, consent_given, consent_at, consent_text_version)
         values ('${LEAD_PREFIX} anon', 'email', 'anon@ejemplo.test', '{gestion}', true, now(), 'prueba');`);
    const read = await request.get("/supabase/rest/v1/leads?select=*", { headers: anon() });
    expect(read.ok() ? await read.json() : []).toEqual([]);
    const ins = await request.post("/supabase/rest/v1/leads", {
      headers: { ...anon(), "Content-Type": "application/json" },
      data: { contact_name: `${LEAD_PREFIX} intrusa`, contact_channel: "email", contact_value: "x@ejemplo.test", consent_given: true },
    });
    expect(ins.ok()).toBe(false);
    const upd = await request.patch("/supabase/rest/v1/leads?contact_name=like.Prueba*", { headers: { ...anon(), "Content-Type": "application/json" }, data: { status: "ganado" } });
    const del = await request.delete("/supabase/rest/v1/leads?contact_name=like.Prueba*", { headers: anon() });
    // PostgREST puede responder 401/403 o 204 sin filas: lo que importa es la base
    expect([upd.status(), del.status()].every((s) => s === 401 || s === 403 || s === 404 || s === 204)).toBe(true);
    expect(sql(`select status || '|' || count(*) from public.leads where contact_name = '${LEAD_PREFIX} anon' group by status`)).toBe("nuevo|1");
    expect(sql(`select count(*) from public.leads where contact_name = '${LEAD_PREFIX} intrusa'`)).toBe("0");
  });

  test("no puede llamar a la función de ingreso ni leer tablas internas", async ({ request }) => {
    const rpc = await request.post("/supabase/rest/v1/rpc/submit_quote_request", {
      headers: { ...anon(), "Content-Type": "application/json" },
      data: { payload: {}, origin_hash: "a".repeat(64) },
    });
    expect(rpc.ok()).toBe(false);
    for (const t of ["admin_users", "intake_attempts"]) {
      const r = await request.get(`/supabase/rest/v1/${t}?select=*`, { headers: anon() });
      expect(r.ok() ? await r.json() : [], t).toEqual([]);
    }
  });
});
