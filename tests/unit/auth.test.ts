import { test } from "node:test";
import assert from "node:assert/strict";
import { AuthError, createAuthClient, readAuthConfig } from "../../src/lab/auth/client.ts";
import {
  AUTH_MESSAGES,
  classifyAuthError,
  isExpired,
  lockoutMs,
  needsRefresh,
  parseRecoveryFragment,
  parseTokenResponse,
  refreshDelay,
  remainingLockout,
  safeRedirect,
  validateLogin,
  validateNewPassword,
} from "../../src/lab/auth/session.ts";

const NOW = 1_800_000_000_000;
const token = { access_token: "a.b.c", refresh_token: "r1", expires_in: 3600, user: { id: "u1", email: "admin@ejemplo.test" } };

test("la respuesta de Auth se valida antes de usarse", () => {
  const s = parseTokenResponse(token, NOW)!;
  assert.equal(s.expiresAt, NOW / 1000 + 3600);
  assert.equal(s.user.email, "admin@ejemplo.test");
  assert.equal(parseTokenResponse({ ...token, access_token: "" }, NOW), null);
  assert.equal(parseTokenResponse({ ...token, user: null }, NOW), null);
  assert.equal(parseTokenResponse({ ...token, expires_in: "mucho" }, NOW), null);
  assert.equal(parseTokenResponse("<html>", NOW), null);
});

test("vencimiento y renovación anticipada", () => {
  const s = parseTokenResponse(token, NOW)!;
  assert.equal(isExpired(s, NOW), false);
  assert.equal(isExpired(s, NOW + 3600_000), true);
  assert.equal(isExpired(s, NOW + 3595_000), true, "margen por relojes desfasados");
  assert.equal(needsRefresh(s, NOW + 3500_000), false);
  assert.equal(needsRefresh(s, NOW + 3545_000), true);
  assert.equal(refreshDelay(s, NOW), 3540_000);
  assert.equal(refreshDelay(s, NOW + 9999_000), 0);
});

test("redirección segura: solo vistas privadas conocidas", () => {
  assert.equal(safeRedirect("privado"), "privado");
  for (const evil of ["https://evil.test", "//evil.test", "javascript:alert(1)", "../admin", "privado@evil.test", "", null, undefined, "PRIVADO "])
    assert.equal(safeRedirect(evil as string), "privado", String(evil));
  assert.equal(safeRedirect(" privado "), "privado");
});

test("freno progresivo ante intentos fallidos", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 10].map(lockoutMs), [0, 0, 0, 2000, 4000, 8000, 60000]);
  assert.equal(remainingLockout(4, NOW, NOW + 1000), 3000);
  assert.equal(remainingLockout(4, NOW, NOW + 5000), 0);
  assert.equal(remainingLockout(0, null, NOW), 0);
});

test("validaciones de formulario", () => {
  assert.deepEqual(validateLogin("", ""), { email: "Ingresá tu correo.", password: "Ingresá tu contraseña." });
  assert.ok(validateLogin("no-es-correo", "x").email);
  assert.deepEqual(validateLogin("  admin@ejemplo.test ", "x"), {});
  assert.ok(validateLogin("a@b.co", "x".repeat(129)).password);
  assert.ok(validateNewPassword("corta", "corta"));
  assert.ok(validateNewPassword("una-clave-larga-1", "otra-clave-larga-1"));
  assert.equal(validateNewPassword("una-clave-larga-1", "una-clave-larga-1"), null);
});

test("sin enumeración de usuarios: mismo mensaje para correo inexistente o clave incorrecta", () => {
  for (const status of [400, 401, 404, 422]) assert.equal(classifyAuthError(status), "credentials");
  assert.equal(classifyAuthError(429), "rate_limited");
  assert.equal(classifyAuthError(null), "network");
  assert.ok(!/no existe|no registrad|incorrecta la contraseña/i.test(AUTH_MESSAGES.credentials));
});

test("enlace de recuperación", () => {
  const s = parseRecoveryFragment("access_token=t&refresh_token=r&expires_in=3600&type=recovery", NOW)!;
  assert.equal(s.accessToken, "t");
  assert.equal(parseRecoveryFragment("access_token=t&refresh_token=r&expires_in=3600&type=signup", NOW), null);
  assert.equal(parseRecoveryFragment("type=recovery", NOW), null);
});

test("configuración: solo https (o localhost) y nunca sin clave pública", () => {
  assert.equal(readAuthConfig({}), null);
  assert.equal(readAuthConfig({ VITE_SUPABASE_URL: "http://proyecto.supabase.co", VITE_SUPABASE_ANON_KEY: "k" }), null);
  assert.deepEqual(readAuthConfig({ VITE_SUPABASE_URL: "https://proyecto.supabase.co/", VITE_SUPABASE_ANON_KEY: "k" }), { url: "https://proyecto.supabase.co", anonKey: "k" });
  assert.ok(readAuthConfig({ VITE_SUPABASE_URL: "http://127.0.0.1:54321", VITE_SUPABASE_ANON_KEY: "k" }));
  // Ruta del mismo origen (proxy local): se resuelve contra el origen de la página
  assert.deepEqual(readAuthConfig({ VITE_SUPABASE_URL: "/supabase", VITE_SUPABASE_ANON_KEY: "k" }, "http://localhost:5199"), { url: "http://localhost:5199/supabase", anonKey: "k" });
  for (const bad of ["//evil.example", "/../x", "/a/b", "/supabase?x=1", "javascript:alert(1)"]) {
    assert.equal(readAuthConfig({ VITE_SUPABASE_URL: bad, VITE_SUPABASE_ANON_KEY: "k" }, "http://localhost:5199"), null, bad);
  }
  assert.equal(readAuthConfig({ VITE_SUPABASE_URL: "/supabase", VITE_SUPABASE_ANON_KEY: "k" }, undefined), null);
});

/** fetch simulado con el contrato de Supabase Auth / PostgREST */
function fakeFetch(routes: Record<string, (init: RequestInit) => [number, unknown]>) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const key = Object.keys(routes).find((k) => url.includes(k));
    if (!key) throw new TypeError("network");
    const [status, body] = routes[key](init);
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { f, calls };
}

const cfg = { url: "https://proyecto.supabase.co", anonKey: "clave-publica" };

test("cliente: inicio de sesión, verificación de administradora y cierre", async () => {
  const { f, calls } = fakeFetch({
    "grant_type=password": (init) => {
      const b = JSON.parse(String(init.body));
      return b.password === "correcta" && b.email === "admin@ejemplo.test" ? [200, token] : [400, { error: "invalid_grant" }];
    },
    "/rest/v1/admin_users": () => [200, [{ user_id: "u1", active: true }]],
    "/auth/v1/logout": () => [204, {}],
  });
  const c = createAuthClient(cfg, f, () => NOW);
  const s = await c.signIn("  Admin@Ejemplo.test ", "correcta");
  assert.equal(s.user.id, "u1");
  assert.equal(await c.isAdmin(s), true);
  const adminCall = calls.find((x) => x.url.includes("admin_users"))!;
  assert.equal((adminCall.init.headers as Record<string, string>).Authorization, "Bearer a.b.c");
  assert.equal((adminCall.init.headers as Record<string, string>).apikey, "clave-publica");
  assert.equal(adminCall.init.credentials, "omit", "sin cookies: no hay superficie de CSRF");
  await assert.rejects(c.signIn("admin@ejemplo.test", "mala"), (e: AuthError) => e.kind === "credentials");
  await c.signOut(s.accessToken);
  assert.ok(calls.some((x) => x.url.includes("/auth/v1/logout")));
});

test("cliente: una cuenta sin fila de administradora no tiene acceso", async () => {
  const { f } = fakeFetch({ "/rest/v1/admin_users": () => [200, []] });
  const c = createAuthClient(cfg, f, () => NOW);
  assert.equal(await c.isAdmin(parseTokenResponse(token, NOW)!), false);
});

test("cliente: renovación fallida = sesión vencida; límite y red se informan", async () => {
  const { f } = fakeFetch({ "grant_type=refresh_token": () => [400, { error: "invalid_grant" }], "/auth/v1/recover": () => [429, {}] });
  const c = createAuthClient(cfg, f, () => NOW);
  await assert.rejects(c.refresh("r-viejo"), (e: AuthError) => e.kind === "expired");
  await assert.rejects(c.recover("x@ejemplo.test", "https://sitio/#/lab/acceso"), (e: AuthError) => e.kind === "rate_limited");
  const offline = createAuthClient(cfg, (async () => {
    throw new TypeError("offline");
  }) as unknown as typeof fetch);
  await assert.rejects(offline.signIn("a@b.co", "x"), (e: AuthError) => e.kind === "network");
});

test("cliente: la recuperación responde igual exista o no la cuenta", async () => {
  const { f } = fakeFetch({ "/auth/v1/recover": () => [200, {}] });
  const c = createAuthClient(cfg, f, () => NOW);
  await c.recover("existe@ejemplo.test", "https://sitio/#/lab/acceso");
  await c.recover("no-existe@ejemplo.test", "https://sitio/#/lab/acceso");
});

test("lectura autorizada: usa el JWT de la sesión, nunca otra clave, y lee el total", async () => {
  const { restSelect } = await import("../../src/lab/auth/client.ts");
  const { recentLeads, LEAD_SUMMARY_COLUMNS } = await import("../../src/lab/admin/leads.ts");
  let seen: { url: string; headers: Record<string, string> } | null = null;
  const f = (async (url: string, init: RequestInit) => {
    seen = { url, headers: init.headers as Record<string, string> };
    return new Response("[]", { status: 200, headers: { "content-range": "*/7" } });
  }) as unknown as typeof fetch;
  const cfg = { url: "https://proyecto.supabase.co", anonKey: "anon" };
  const r = await recentLeads(cfg, "jwt-de-sesion", 5, f);
  assert.deepEqual(r, { rows: [], total: 7 });
  assert.equal(seen!.headers.Authorization, "Bearer jwt-de-sesion");
  assert.equal(seen!.headers.apikey, "anon");
  assert.ok(seen!.url.includes(`select=${encodeURIComponent(LEAD_SUMMARY_COLUMNS)}`));
  assert.ok(!LEAD_SUMMARY_COLUMNS.includes("contact_value"), "el listado no trae el dato de contacto");
  // Sesión vencida → expired; nombre de tabla fuera de formato → rechazo
  const expired = (async () => new Response("{}", { status: 401 })) as unknown as typeof fetch;
  await assert.rejects(restSelect(cfg, "t", "leads", {}, expired), (e: Error & { kind?: string }) => e.kind === "expired");
  await assert.rejects(restSelect(cfg, "t", "leads;drop", {}, f));
});
