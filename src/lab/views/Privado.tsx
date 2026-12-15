import { useCallback, useEffect, useState } from "react";
import { recentLeads, type LeadSummary } from "../admin/leads";
import { AuthError } from "../auth/client";
import { authConfig, useAuth } from "../auth/useAuth";
import { rubroLabel, SOLUTIONS } from "../cotizador/logic";
import { href, parseHash } from "../router";
import { Button } from "../ui/Controls";
import { Badge, DotLoader } from "../ui/Feedback";
import { Icon } from "../ui/Icon";
import { AccessShell, Unconfigured } from "./Acceso";
import { Admin } from "./Admin";

/**
 * Ruta privada: la administración detrás de la sesión real.
 *  - sin sesión → al acceso, con el destino guardado de forma segura;
 *  - sesión vencida → al acceso, con el motivo;
 *  - sesión sin permiso de administración → mensaje y cierre de sesión;
 *  - administradora → la estructura de administración existente (los módulos
 *    definitivos llegan en el Bloque 6) y, como verificación del Bloque 4, las
 *    últimas solicitudes REALES guardadas por el cotizador.
 * La protección de los datos no depende de esta pantalla: la aplica la base.
 */
export function Privado() {
  const { state, signOut } = useAuth();

  useEffect(() => {
    if (state.status !== "signedOut") return;
    const q: Record<string, string> = { volver: "privado" };
    if (state.reason) q.motivo = state.reason;
    // También al volver a esta ruta: la transición entre vistas puede reutilizar
    // esta misma instancia (todavía saliendo) sin que el estado cambie.
    const go = () => {
      if (parseHash(window.location.hash).view === "privado") window.location.replace(href("acceso", q));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [state]);

  if (state.status === "unconfigured") return <Unconfigured />;

  if (state.status !== "signedIn") {
    return (
      <AccessShell title="Administración">
        <p className="t-body mt-3" aria-busy="true">
          <DotLoader label="Verificando la sesión…" />
        </p>
      </AccessShell>
    );
  }

  if (!state.admin) {
    return (
      <AccessShell title="Sin acceso">
        <p className="t-body mt-3" role="alert">
          Esta cuenta no tiene acceso a la administración.
        </p>
        <div className="mt-6">
          <Button variant="secondary" onClick={() => void signOut()}>
            Cerrar sesión
          </Button>
        </div>
      </AccessShell>
    );
  }

  return (
    <Admin account={{ email: state.session.user.email ?? "", onSignOut: () => void signOut() }}>
      <RecentLeads accessToken={state.session.accessToken} onExpired={() => void signOut()} />
    </Admin>
  );
}

const solutionTitle = (id: string) => SOLUTIONS.find((s) => s.id === id)?.title ?? id;
const when = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Últimas solicitudes guardadas, leídas con la sesión (verificación del Bloque 4). */
function RecentLeads({ accessToken, onExpired }: { accessToken: string; onExpired: () => void }) {
  const [data, setData] = useState<{ rows: LeadSummary[]; total: number | null } | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const cfg = authConfig();
    if (!cfg) return;
    setLoading(true);
    setError(false);
    try {
      setData(await recentLeads(cfg, accessToken));
    } catch (e) {
      if (e instanceof AuthError && e.kind === "expired") return onExpired();
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [accessToken, onExpired]);

  useEffect(() => {
    void load();
    // load cambia solo con el token: recargar al renovar la sesión es correcto
  }, [load]);

  return (
    <section className="slab mt-6 rounded-[var(--r-lg)]" aria-labelledby="solicitudes-reales" data-testid="solicitudes-reales">
      <header className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="solicitudes-reales" className="text-[1rem] font-semibold text-fg">
            Solicitudes recibidas
          </h2>
          <Badge tone="ok">Datos reales de este entorno</Badge>
        </div>
        <div className="flex items-center gap-3">
          {data && !loading && <span className="t-caption tabular-nums" data-testid="solicitudes-total">{data.total ?? data.rows.length} en total</span>}
          <Button variant="ghost" size="sm" icon="refresh" onClick={() => void load()} disabled={loading}>
            Actualizar
          </Button>
        </div>
      </header>
      <div className="px-5 py-4" aria-live="polite" aria-busy={loading}>
        {loading && !data ? (
          <DotLoader label="Cargando solicitudes…" className="t-caption" />
        ) : error ? (
          <p className="flex items-center gap-2 text-[0.9375rem] text-fg" role="alert">
            <Icon name="alert" size={16} className="text-danger" />
            No se pudieron cargar las solicitudes. Revisá la conexión y tocá «Actualizar».
          </p>
        ) : data && data.rows.length === 0 ? (
          <p className="t-body">Todavía no llegó ninguna solicitud. Las que se envíen desde el cotizador aparecen acá.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {data?.rows.map((r) => (
              <li key={r.id} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
                <div className="min-w-0">
                  <p className="truncate font-medium text-fg">
                    {r.contact_name ?? "Solicitud anonimizada"}
                    {r.business_name ? <span className="font-normal text-fg-2"> · {r.business_name}</span> : null}
                  </p>
                  <p className="t-caption truncate">
                    {r.solutions.map(solutionTitle).join(", ")}
                    {r.rubros.length ? ` · ${r.rubros.map(rubroLabel).join(", ")}` : ""}
                    {r.reference_label ? ` · desde «${r.reference_label}»` : ""}
                  </p>
                </div>
                <p className="t-caption flex items-center gap-2 whitespace-nowrap tabular-nums">
                  <Icon name={r.contact_channel === "whatsapp" ? "whatsapp" : "mail"} size={14} />
                  {when.format(new Date(r.created_at))}
                  <Badge tone="info">{r.status === "nuevo" ? "Nueva" : r.status}</Badge>
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="t-caption mt-4">Vista de verificación: la bandeja completa, con estados y seguimiento, se construye en el Bloque 7.</p>
      </div>
    </section>
  );
}
