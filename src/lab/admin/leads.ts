import { restSelect, type AuthConfig } from "../auth/client.ts";

/**
 * Servicio de solicitudes para la administración (base del Bloque 7).
 *
 * Lee con el JWT de la sesión: la base decide qué se ve (RLS). Una cuenta sin
 * permiso recibe una lista vacía; un visitante sin sesión, nada. Solo pide las
 * columnas necesarias para listar: el dato de contacto no viaja hasta que se
 * abra una solicitud (Bloque 7).
 */
export interface LeadSummary {
  id: string;
  created_at: string;
  status: string;
  contact_name: string | null;
  business_name: string | null;
  contact_channel: "whatsapp" | "email";
  solutions: string[];
  rubros: string[];
  reference_label: string | null;
}

export const LEAD_SUMMARY_COLUMNS = "id,created_at,status,contact_name,business_name,contact_channel,solutions,rubros,reference_label";

export async function recentLeads(cfg: AuthConfig, accessToken: string, limit = 5, f?: typeof fetch) {
  return restSelect<LeadSummary>(
    cfg,
    accessToken,
    "leads",
    { select: LEAD_SUMMARY_COLUMNS, archived_at: "is.null", order: "created_at.desc", limit: String(Math.min(Math.max(limit, 1), 50)) },
    f,
  );
}
