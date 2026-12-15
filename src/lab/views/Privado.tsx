import { useEffect } from "react";
import { useAuth } from "../auth/useAuth";
import { href } from "../router";
import { Button, ThemeToggle } from "../ui/Controls";
import { Badge } from "../ui/Feedback";
import { Logo } from "../ui/Logo";
import { AccessShell, Unconfigured } from "./Acceso";

/**
 * Ruta privada de validación del Bloque 5. La administración completa llega
 * en el Bloque 6; acá solo se comprueba la arquitectura de acceso:
 *  - sin sesión → al acceso, con el destino guardado de forma segura;
 *  - sesión vencida → al acceso, con el motivo;
 *  - sesión sin permiso de administración → mensaje y cierre de sesión.
 * La protección de los datos no depende de esta pantalla: la aplica la base.
 */
export function Privado() {
  const { state, signOut } = useAuth();

  useEffect(() => {
    if (state.status !== "signedOut") return;
    const q: Record<string, string> = { volver: "privado" };
    if (state.reason) q.motivo = state.reason;
    window.location.replace(href("acceso", q));
  }, [state]);

  if (state.status === "unconfigured") return <Unconfigured />;

  if (state.status !== "signedIn") {
    return (
      <AccessShell title="Administración">
        <p className="t-body mt-3" role="status" aria-busy="true">
          Verificando la sesión…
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

  const expires = new Date(state.session.expiresAt * 1000).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="mc-ambient flex min-h-[100dvh] flex-col">
      <header className="border-b border-hairline">
        <div className="mx-auto flex w-full max-w-[76rem] items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <a href={href("inicio")} aria-label="MC, volver al inicio" className="-m-2 rounded-full p-2">
            <Logo size={19} labelled={false} />
          </a>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button variant="quiet" size="sm" icon="arrowLeft" onClick={() => void signOut()}>
              Cerrar sesión
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[76rem] flex-1 px-5 py-12 sm:px-8">
        <Badge tone="brand">Área privada</Badge>
        <h1 className="t-h1 mt-4 text-fg">Administración</h1>
        <dl className="mt-8 grid max-w-[36rem] gap-3 text-[0.9375rem]">
          <div className="flex justify-between gap-6 border-b border-hairline pb-3">
            <dt className="text-fg-2">Sesión iniciada como</dt>
            <dd className="font-medium text-fg" data-testid="sesion-correo">
              {state.session.user.email}
            </dd>
          </div>
          <div className="flex justify-between gap-6 border-b border-hairline pb-3">
            <dt className="text-fg-2">Permiso</dt>
            <dd className="font-medium text-fg">Administradora (verificado por la base)</dd>
          </div>
          <div className="flex justify-between gap-6 border-b border-hairline pb-3">
            <dt className="text-fg-2">La sesión se renueva sola antes de las</dt>
            <dd className="font-medium text-fg tabular-nums">{expires}</dd>
          </div>
        </dl>
        <p className="t-body mt-8 max-w-[52ch]">La administración completa (solicitudes, clientes, presupuestos, cobros y contenido) se construye en el Bloque 6 sobre esta base.</p>
      </main>
    </div>
  );
}
