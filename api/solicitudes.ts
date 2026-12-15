import { handleSolicitud, intakeEnv } from "../server/solicitudes.ts";

/**
 * Función de Vercel: POST /api/solicitudes.
 *
 * Variables (solo servidor, nunca VITE_): SUPABASE_URL,
 * SUPABASE_SERVICE_ROLE_KEY, INTAKE_ORIGIN_SALT y, si se activa el CAPTCHA,
 * TURNSTILE_SECRET_KEY. La lógica vive en server/solicitudes.ts y es la misma
 * que corre en local dentro del servidor de Vite.
 *
 * Pendiente de verificar en una vista previa de Vercel (requiere autorización).
 */
export async function POST(request: Request): Promise<Response> {
  // Vercel informa la IP real en x-forwarded-for (primer valor) / x-real-ip
  const clientIp = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "desconocida";
  return handleSolicitud(request, intakeEnv(process.env), {
    fetch,
    clientIp,
    log: (event, detail) => console.info(JSON.stringify({ event, ...detail })),
  });
}
