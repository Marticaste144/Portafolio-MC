import { expect, test, type Page, type Route } from "@playwright/test";
import { open, rect } from "./helpers";

/**
 * Acceso a la administración con Auth simulado (contrato de Supabase Auth y
 * PostgREST). La dirección es ficticia (ver playwright.config.ts): nada sale
 * de la máquina. Lo que se verifica acá es el comportamiento del frontend;
 * los permisos reales los prueban las pruebas SQL contra la base local.
 */
const AUTH = "http://127.0.0.1:54399";
const ADMIN = { id: "00000000-0000-4000-8000-0000000000a1", email: "admin@ejemplo.test" };
const COMUN = { id: "00000000-0000-4000-8000-0000000000b2", email: "comun@ejemplo.test" };
const CLAVE = "clave-de-prueba-larga";
const LEADS = [
  {
    id: "00000000-0000-4000-8000-00000000f101",
    created_at: "2026-12-15T12:00:00Z",
    status: "nuevo",
    contact_name: "<img src=x onerror=alert(1)>",
    business_name: "Estudio ficticio",
    contact_channel: "whatsapp",
    solutions: ["gestion"],
    rubros: ["bienestar"],
    reference_label: "muv-gimnasia-postural",
  },
];

interface Calls {
  token: string[];
  logout: number;
  recover: string[];
  updateUser: number;
  adminChecks: string[];
}

async function mockAuth(page: Page, opts: { expiresIn?: number; refreshOk?: boolean } = {}) {
  const calls: Calls = { token: [], logout: 0, recover: [], updateUser: 0, adminChecks: [] };
  let n = 0;
  const session = (user: typeof ADMIN) => ({
    access_token: `token-${user.id}-${++n}`,
    refresh_token: `refresh-${user.id}-${n}`,
    expires_in: opts.expiresIn ?? 3600,
    token_type: "bearer",
    user,
  });
  await page.route(`${AUTH}/**`, async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const json = (status: number, body: unknown) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (url.pathname === "/auth/v1/token") {
      const grant = url.searchParams.get("grant_type")!;
      calls.token.push(grant);
      const body = req.postDataJSON();
      if (grant === "password") {
        if (body.password !== CLAVE) return json(400, { error: "invalid_grant", error_description: "Invalid login credentials" });
        if (body.email === ADMIN.email) return json(200, session(ADMIN));
        if (body.email === COMUN.email) return json(200, session(COMUN));
        return json(400, { error: "invalid_grant", error_description: "Invalid login credentials" });
      }
      if (grant === "refresh_token") return opts.refreshOk === false ? json(400, { error: "invalid_grant" }) : json(200, session(ADMIN));
    }
    if (url.pathname === "/auth/v1/logout") {
      calls.logout++;
      return route.fulfill({ status: 204 });
    }
    if (url.pathname === "/auth/v1/recover") {
      calls.recover.push(req.postDataJSON().email);
      return json(200, {});
    }
    if (url.pathname === "/auth/v1/user" && req.method() === "PUT") {
      calls.updateUser++;
      return json(200, { id: ADMIN.id });
    }
    if (url.pathname === "/rest/v1/admin_users") {
      const auth = req.headers()["authorization"] ?? "";
      calls.adminChecks.push(auth);
      // Simula la política RLS: solo la cuenta administradora ve su fila
      return json(200, auth.includes(ADMIN.id) ? [{ user_id: ADMIN.id, active: true }] : []);
    }
    if (url.pathname === "/rest/v1/leads") {
      // RLS simulada: solo la administradora ve filas
      const auth = req.headers()["authorization"] ?? "";
      const rows = auth.includes(ADMIN.id) ? LEADS : [];
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "content-range": `0-${rows.length - 1}/${rows.length}` }, body: JSON.stringify(rows) });
    }
    return json(404, {});
  });
  return calls;
}

const login = async (page: Page, email: string, password: string) => {
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
};

test.describe("Acceso a la administración", () => {
  test("la ruta privada sin sesión lleva al acceso y no muestra nada privado", async ({ page }) => {
    await mockAuth(page);
    await open(page, "#/lab/privado");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/acceso?volver=privado");
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
    await expect(page.getByText("Sesión iniciada como")).toHaveCount(0);
    // Sin registro público
    await expect(page.getByText(/crear cuenta|registrarse|registrate/i)).toHaveCount(0);
  });

  test("inicio de sesión de la administradora: llega a la ruta privada; la sesión vive en sessionStorage", async ({ page }) => {
    const calls = await mockAuth(page);
    await open(page, "#/lab/acceso?volver=privado");
    await login(page, ADMIN.email, CLAVE);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/privado");
    await expect(page.getByTestId("sesion-correo")).toHaveText(ADMIN.email);
    expect(calls.adminChecks.at(-1)).toContain(`Bearer token-${ADMIN.id}`);
    const stored = await page.evaluate(() => ({ s: sessionStorage.getItem("mc-admin-session"), l: Object.keys(localStorage).filter((k) => /session|token/i.test(k)) }));
    expect(stored.s).toContain("access");
    expect(stored.l).toEqual([]);
  });

  test("credenciales incorrectas: mensaje genérico, igual exista o no la cuenta, y la clave se borra", async ({ page }) => {
    await mockAuth(page);
    await open(page, "#/lab/acceso");
    await login(page, ADMIN.email, "incorrecta");
    const alert = page.getByRole("alert");
    await expect(alert).toHaveText("El correo o la contraseña no son correctos.");
    await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue("");
    await login(page, "no-existe@ejemplo.test", CLAVE);
    await expect(alert).toHaveText("El correo o la contraseña no son correctos.");
  });

  test("después de 3 intentos fallidos aparece una espera progresiva", async ({ page }) => {
    await mockAuth(page);
    await open(page, "#/lab/acceso");
    for (let i = 0; i < 3; i++) {
      await login(page, ADMIN.email, `mala-${i}`);
      await expect(page.getByRole("alert")).toBeVisible();
    }
    await expect(page.getByText(/esperá \d+ s antes de volver a intentar/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeDisabled();
    // Se mantiene al recargar la pestaña
    await page.reload();
    await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeDisabled();
  });

  test("validación del formulario antes de enviar", async ({ page }) => {
    const calls = await mockAuth(page);
    await open(page, "#/lab/acceso");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByText("Ingresá tu correo.")).toBeVisible();
    await expect(page.getByLabel("Correo")).toBeFocused();
    await page.getByLabel("Correo").fill("sin-formato");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByText("Revisá el formato del correo.")).toBeVisible();
    expect(calls.token).toEqual([]);
  });

  test("una cuenta sin permiso de administración no entra", async ({ page }) => {
    await mockAuth(page);
    await open(page, "#/lab/acceso");
    await login(page, COMUN.email, CLAVE);
    await expect(page.getByText("Esta cuenta no tiene acceso a la administración.")).toBeVisible();
    await open(page, "#/lab/privado");
    await expect(page.getByRole("heading", { name: "Sin acceso" })).toBeVisible();
    await expect(page.getByText("Sesión iniciada como")).toHaveCount(0);
  });

  test("redirección segura: un destino externo se ignora", async ({ page }) => {
    await mockAuth(page);
    await open(page, `#/lab/acceso?volver=${encodeURIComponent("https://evil.test/robar")}`);
    await login(page, ADMIN.email, CLAVE);
    await expect.poll(() => page.evaluate(() => location.href)).toMatch(/^http:\/\/localhost:5198\/#\/lab\/privado$/);
  });

  test("sesión vencida sin renovación posible: vuelve al acceso con el motivo", async ({ page }) => {
    await mockAuth(page, { refreshOk: false });
    await open(page, "#/lab/acceso");
    await page.evaluate((admin) => {
      sessionStorage.setItem(
        "mc-admin-session",
        JSON.stringify({ accessToken: `token-${admin.id}-viejo`, refreshToken: "r-viejo", expiresAt: Math.floor(Date.now() / 1000) - 60, user: admin }),
      );
    }, ADMIN);
    await open(page, "#/lab/privado");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/acceso?volver=privado&motivo=expirada");
    await expect(page.getByText("Tu sesión venció. Iniciá sesión de nuevo.")).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem("mc-admin-session"))).toBeNull();
  });

  test("la sesión se renueva sola antes de vencer", async ({ page }) => {
    const calls = await mockAuth(page, { expiresIn: 63 });
    await open(page, "#/lab/acceso");
    await login(page, ADMIN.email, CLAVE);
    await expect(page.getByTestId("sesion-correo")).toBeVisible();
    await expect.poll(() => calls.token.filter((g) => g === "refresh_token").length, { timeout: 10_000 }).toBeGreaterThan(0);
    await expect(page.getByTestId("sesion-correo")).toHaveText(ADMIN.email);
  });

  test("cerrar sesión revoca en el servidor, borra la sesión y protege la ruta", async ({ page }) => {
    const calls = await mockAuth(page);
    await open(page, "#/lab/acceso");
    await login(page, ADMIN.email, CLAVE);
    await expect(page.getByTestId("sesion-correo")).toBeVisible();
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/acceso?volver=privado&motivo=salida");
    expect(calls.logout).toBe(1);
    expect(await page.evaluate(() => sessionStorage.getItem("mc-admin-session"))).toBeNull();
    await expect(page.getByText("Cerraste la sesión.")).toBeVisible();
    // Volver enseguida (durante la transición entre vistas) tampoco deja la ruta trabada
    await page.evaluate(() => (location.hash = "#/lab/privado"));
    await expect.poll(() => page.evaluate(() => location.hash)).toMatch(/^#\/lab\/acceso\?volver=privado/);
    await expect(page.getByLabel("Correo")).toBeVisible();
    // Volver a la ruta privada exige iniciar sesión otra vez
    await open(page, "#/lab/privado");
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/acceso?volver=privado");
  });

  test("recuperación: respuesta genérica y nueva contraseña desde el enlace, sin dejar el token en la URL", async ({ page }) => {
    const calls = await mockAuth(page);
    await open(page, "#/lab/acceso");
    await page.getByRole("button", { name: "¿Olvidaste tu contraseña?" }).click();
    await page.getByLabel("Correo").fill("cualquiera@ejemplo.test");
    await page.getByRole("button", { name: "Enviar enlace" }).click();
    await expect(page.getByText("Si el correo corresponde a una cuenta, vas a recibir un enlace")).toBeVisible();
    expect(calls.recover).toEqual(["cualquiera@ejemplo.test"]);

    await open(page, "#/lab/acceso#access_token=token-recuperacion&refresh_token=r&expires_in=600&type=recovery");
    await expect(page.getByRole("heading", { name: "Nueva contraseña" })).toBeVisible();
    expect(await page.evaluate(() => location.hash)).toBe("#/lab/acceso");
    await page.getByLabel("Contraseña nueva").fill("corta");
    await page.getByLabel("Repetí la contraseña").fill("corta");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page.getByRole("alert")).toContainText("al menos 12");
    await page.getByLabel("Contraseña nueva").fill("una-clave-nueva-larga");
    await page.getByLabel("Repetí la contraseña").fill("una-clave-nueva-larga");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page.getByText("Tu contraseña se actualizó.")).toBeVisible();
    expect(calls.updateUser).toBe(1);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`pantalla de acceso sin desbordes · ${theme}`, async ({ page }) => {
      await mockAuth(page);
      for (const [w, h] of [
        [1440, 900],
        [390, 844],
      ] as const) {
        await page.setViewportSize({ width: w, height: h });
        await open(page, "#/lab/acceso", theme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeInViewport();
      }
    });
  }

  test("la administradora entra a la estructura de administración y ve las solicitudes con su sesión", async ({ page }) => {
    await mockAuth(page);
    let dialogs = 0;
    page.on("dialog", () => dialogs++);
    await open(page, "#/lab/acceso?volver=privado");
    await login(page, ADMIN.email, CLAVE);
    await expect.poll(() => page.evaluate(() => location.hash)).toBe("#/lab/privado");
    // Estructura existente (navegación y paneles) con la cuenta y el cierre de sesión
    await expect(page.getByRole("navigation", { name: "Administración" }).first()).toBeVisible();
    await expect(page.getByTestId("sesion-correo")).toHaveText(ADMIN.email);
    await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    // Solicitudes reales (simuladas acá): el texto se muestra como texto, nunca como HTML
    const panel = page.getByTestId("solicitudes-reales");
    await expect(panel.getByTestId("solicitudes-total")).toHaveText("1 en total");
    await expect(panel).toContainText("<img src=x onerror=alert(1)>");
    await expect(panel).toContainText("Sistema de gestión");
    await expect(panel.locator("img")).toHaveCount(0);
    expect(dialogs).toBe(0);
  });

  test("una cuenta sin permiso no ve solicitudes ni la estructura", async ({ page }) => {
    await mockAuth(page);
    await open(page, "#/lab/acceso?volver=privado");
    await login(page, COMUN.email, CLAVE);
    // El ingreso se rechaza en el mismo formulario: nunca llega a la administración
    await expect(page.getByRole("alert")).toHaveText("Esta cuenta no tiene acceso a la administración.");
    expect(await page.evaluate(() => location.hash)).toMatch(/^#\/lab\/acceso/);
    await expect(page.getByTestId("solicitudes-reales")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Administración" })).toHaveCount(0);
  });

  test("encabezado del acceso: marca y tema cerca de los bordes, sin pasos", async ({ page }) => {
    await mockAuth(page);
    for (const [w, edge] of [
      [1440, 32],
      [820, 24],
      [390, 16],
    ] as const) {
      await page.setViewportSize({ width: w, height: 900 });
      await open(page, "#/lab/acceso");
      const vw = await page.evaluate(() => document.documentElement.clientWidth);
      const logo = await rect(page, '[data-testid="acceso-header"] .mc-logo');
      const toggle = await rect(page, '[data-testid="acceso-header"] [role="switch"]');
      expect(Math.abs(logo.left - edge), `${w}: logo`).toBeLessThan(2);
      expect(Math.abs(vw - toggle.right - edge), `${w}: tema`).toBeLessThan(2);
      expect(Math.abs((logo.top + logo.bottom) / 2 - (toggle.top + toggle.bottom) / 2), `${w}: alineación vertical`).toBeLessThan(4);
      await expect(page.locator('[data-testid="acceso-header"] nav[aria-label="Progreso"]')).toHaveCount(0);
    }
  });
});
