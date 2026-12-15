import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { dur, ease } from "../motion";
import { href } from "../router";
import { Button, SearchField, Segmented, ThemeToggle } from "../ui/Controls";
import { Amount, AmountToggle, Metric } from "../ui/Data";
import { Badge, EmptyState, type Tone } from "../ui/Feedback";
import { useToast } from "../ui/toastContext";
import { Icon, type IconName } from "../ui/Icon";
import { Logo } from "../ui/Logo";
import { Menu } from "../ui/Overlays";

/* ------------------------------------------------------------------
 * DATOS DEMOSTRATIVOS. No corresponden a clientes, personas ni importes reales.
 * ------------------------------------------------------------------ */
type ReqStatus = "nueva" | "contactada" | "presupuesto";
const REQUESTS: { id: string; who: string; rubro: string; solution: string; hours: number; status: ReqStatus }[] = [
  { id: "s1", who: "Estudio de yoga (demo)", rubro: "Bienestar", solution: "Sistema de gestión", hours: 19, status: "nueva" },
  { id: "s2", who: "Barbería (demo)", rubro: "Peluquería", solution: "Página web", hours: 6, status: "nueva" },
  { id: "s3", who: "Consultorio odontológico (demo)", rubro: "Salud", solution: "Turnos online", hours: 52, status: "contactada" },
  { id: "s4", who: "Escuela de idiomas (demo)", rubro: "Educación", solution: "Portal de alumnos", hours: 120, status: "presupuesto" },
];
const REQ_STATUS: Record<ReqStatus, { label: string; tone: Tone }> = {
  nueva: { label: "Nueva", tone: "brand" },
  contactada: { label: "Contactada", tone: "info" },
  presupuesto: { label: "Presupuesto enviado", tone: "neutral" },
};

type PayStatus = "vencido" | "pendiente" | "pagado";
const PAYMENTS: { id: string; client: string; concept: string; due: string; amount: number; currency: "ARS" | "USD"; status: PayStatus }[] = [
  { id: "c1", client: "Centro de pilates (demo)", concept: "Mensualidad diciembre", due: "10/12", amount: 85000, currency: "ARS", status: "vencido" },
  { id: "c2", client: "Consultorio (demo)", concept: "Mensualidad diciembre", due: "18/12", amount: 60000, currency: "ARS", status: "pendiente" },
  { id: "c3", client: "Tienda de ropa (demo)", concept: "Desarrollo, segunda cuota", due: "20/12", amount: 450000, currency: "ARS", status: "pendiente" },
  { id: "c4", client: "Estudio contable (demo)", concept: "Mensualidad diciembre", due: "05/12", amount: 70000, currency: "ARS", status: "pagado" },
];
const PAY_STATUS: Record<PayStatus, { label: string; tone: Tone }> = {
  vencido: { label: "Vencido", tone: "danger" },
  pendiente: { label: "Pendiente", tone: "warn" },
  pagado: { label: "Pagado", tone: "ok" },
};

const DUE: { day: string; month: string; title: string; detail: string; icon: IconName; amount?: { v: number; c: "ARS" | "USD" } }[] = [
  { day: "18", month: "dic", title: "Dominio ejemplo-demo.com.ar", detail: "Renovación anual", icon: "globe", amount: { v: 18000, c: "ARS" } },
  { day: "20", month: "dic", title: "Hosting de proyectos", detail: "Suscripción mensual", icon: "layers", amount: { v: 20, c: "USD" } },
  { day: "02", month: "ene", title: "Presupuesto P-0004 (demo)", detail: "Vence la validez", icon: "file" },
];

const NAV: { label: string; icon: IconName; count?: number }[] = [
  { label: "Inicio", icon: "home" },
  { label: "Solicitudes", icon: "inbox", count: 2 },
  { label: "Presupuestos", icon: "file" },
  { label: "Clientes", icon: "users" },
  { label: "Proyectos", icon: "folder" },
  { label: "Cobros", icon: "wallet" },
  { label: "Vencimientos", icon: "calendar" },
  { label: "Contenido público", icon: "globe" },
];

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <a href={href("admin")} aria-label="MC, inicio de la administración" className="-m-2 rounded-full p-2">
          <Logo size={18} labelled={false} />
        </a>
      </div>
      <nav aria-label="Administración" className="flex-1 overflow-y-auto px-3 py-2">
        <ul className="space-y-0.5">
          {NAV.map((n) => {
            const active = n.label === "Inicio";
            return (
              <li key={n.label}>
                <a
                  href={href("admin")}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex h-10 items-center gap-3 rounded-[var(--r-sm)] px-3 text-[0.9375rem] transition-colors duration-150 ${
                    active ? "bg-raised font-medium text-fg shadow-[var(--elev-1),inset_0_0_0_1px_var(--mc-hairline)]" : "text-fg-2 hover:bg-[color-mix(in_oklab,var(--mc-fg)_5%,transparent)] hover:text-fg"
                  }`}
                >
                  {active && <span className="absolute top-1/2 -left-3 h-4 w-1 -translate-y-1/2 rounded-r-[2px] bg-brand" aria-hidden />}
                  <Icon name={n.icon} size={18} className={active ? "text-fg" : "text-fg-3"} />
                  <span className="flex-1">{n.label}</span>
                  {n.count ? (
                    <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[0.75rem] font-semibold text-on-brand">
                      {n.count}
                      <span className="sr-only"> sin responder</span>
                    </span>
                  ) : null}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="border-t border-hairline p-3">
        <a href={href("admin")} className="flex h-10 items-center gap-3 rounded-[var(--r-sm)] px-3 text-[0.9375rem] text-fg-2 hover:text-fg">
          <Icon name="settings" size={18} className="text-fg-3" />
          Ajustes
        </a>
      </div>
    </div>
  );
}

function Panel({ title, action, children, className = "", bodyClass = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={`slab min-w-0 rounded-[var(--r-lg)] ${className}`} aria-label={title}>
      <header className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3">
        <h2 className="text-[1rem] font-semibold tracking-[-0.01em] text-fg">{title}</h2>
        {action}
      </header>
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

function SlaBadge({ hours, status }: { hours: number; status: ReqStatus }) {
  if (status !== "nueva") return <span className="t-caption">{hours < 48 ? `hace ${hours} h` : `hace ${Math.round(hours / 24)} días`}</span>;
  const left = 24 - hours;
  return left <= 6 ? (
    <span className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium whitespace-nowrap text-warn">
      <Icon name="clock" size={14} />
      Responder en {left} h
    </span>
  ) : (
    <span className="t-caption">hace {hours} h</span>
  );
}

/** Cuenta con sesión real (ruta privada). Sin ella, la vista es la referencia de diseño. */
export interface AdminAccount {
  email: string;
  onSignOut: () => void;
}

export function Admin({ account, children }: { account?: AdminAccount; children?: ReactNode } = {}) {
  const toast = useToast();
  const [drawer, setDrawer] = useState(false);
  const [filter, setFilter] = useState<"todas" | ReqStatus>("todas");
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  const today = useMemo(() => new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long" }).format(new Date()), []);

  const requests = REQUESTS.filter((r) => (filter === "todas" || r.status === filter) && (!q || `${r.who} ${r.rubro} ${r.solution}`.toLowerCase().includes(q.toLowerCase())));

  const actions: { icon: IconName; tone: Tone; title: string; detail: ReactNode; cta: string }[] = [
    { icon: "inbox", tone: "warn", title: "Responder a Estudio de yoga (demo)", detail: "Pidió un sistema de gestión. Quedan 5 h del plazo de 24 h.", cta: "Responder" },
    { icon: "wallet", tone: "danger", title: "Cobro vencido: Centro de pilates (demo)", detail: <>Mensualidad de diciembre, <Amount value={85000} />. Venció hace 5 días.</>, cta: "Preparar recordatorio" },
    { icon: "globe", tone: "neutral", title: "Renovar ejemplo-demo.com.ar", detail: "Vence el 18 de diciembre.", cta: "Ver dominio" },
  ];

  return (
    <div className="min-h-[100dvh] bg-canvas text-[0.9375rem]">
      {/* Barra lateral (escritorio) */}
      <aside className="glass glass--quiet fixed inset-y-0 left-0 z-30 hidden w-[15.5rem] rounded-none !shadow-[inset_-1px_0_0_var(--mc-hairline)] lg:block">
        <div className="relative z-[2] h-full">
          <SideNav />
        </div>
      </aside>

      {/* Cajón (móvil y tablet) */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-[color-mix(in_oklab,var(--mc-canvas-deep)_60%,transparent)] lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: dur.base }}
              onClick={() => setDrawer(false)}
              aria-hidden
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menú de administración"
              className="glass glass--strong glass--float fixed inset-y-2 left-2 z-50 w-[min(18rem,calc(100vw-3rem))] rounded-[var(--r-lg)] lg:hidden"
              initial={{ x: "-110%" }}
              animate={{ x: 0 }}
              exit={{ x: "-110%", transition: { duration: dur.base, ease: ease.out } }}
              transition={{ duration: dur.slow, ease: ease.drawer }}
            >
              <div className="relative z-[2] h-full">
                <SideNav onNavigate={() => setDrawer(false)} />
                <button type="button" onClick={() => setDrawer(false)} aria-label="Cerrar menú" className="absolute top-3 right-3 grid size-10 place-items-center rounded-full text-fg-2 hover:text-fg" autoFocus>
                  <Icon name="x" size={18} />
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-[15.5rem]">
        {/* Encabezado */}
        <header className="glass sticky top-0 z-20 rounded-none !shadow-[inset_0_-1px_0_var(--mc-hairline)]">
          <div className="relative z-[2] flex h-16 items-center gap-3 px-4 sm:px-6">
            <button type="button" className="press -ml-1 grid size-10 place-items-center rounded-full text-fg lg:hidden" aria-label="Abrir menú" aria-expanded={drawer} onClick={() => setDrawer(true)}>
              <Icon name="menu" size={20} />
            </button>
            <SearchField label="Buscar en la administración" placeholder="Buscar clientes, proyectos, cobros" value="" onChange={() => {}} shortcut="Ctrl K" className="hidden max-w-sm flex-1 md:block" />
            <div className="ml-auto flex items-center gap-1.5">
              <AmountToggle compact />
              <Menu
                label="Notificaciones"
                items={[
                  { label: "Nueva solicitud: Barbería (demo)", icon: "inbox", onSelect: () => {} },
                  { label: "Cobro vencido: Centro de pilates (demo)", icon: "alert", onSelect: () => {} },
                  { label: "Marcar todas como leídas", icon: "check", onSelect: () => toast({ title: "Notificaciones marcadas como leídas", tone: "ok" }) },
                ]}
                trigger={(p) => (
                  <button {...p} type="button" className="btn btn--ghost btn--sm btn--icon relative" aria-label="Notificaciones, 2 sin leer">
                    <Icon name="bell" size={17} />
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-[2px] bg-brand ring-2 ring-canvas" aria-hidden />
                  </button>
                )}
              />
              <ThemeToggle className="ml-1" />
              {account && (
                <div className="ml-1 flex items-center gap-2 border-l border-hairline pl-2 sm:ml-2 sm:pl-3">
                  <span className="hidden max-w-[16rem] truncate text-[0.875rem] text-fg-2 md:inline" data-testid="sesion-correo" title={account.email}>
                    {account.email}
                  </span>
                  <Button variant="quiet" size="sm" icon="logout" onClick={account.onSignOut} className="max-sm:!w-9 max-sm:!px-0" aria-label="Cerrar sesión">
                    <span className="max-sm:sr-only">Cerrar sesión</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[90rem] px-4 pt-6 pb-32 sm:px-6 lg:pt-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="t-caption first-letter:uppercase">{today}</p>
              <h1 className="mt-1 text-[1.625rem] leading-tight font-semibold tracking-[-0.02em] text-fg">Inicio</h1>
            </div>
            <Badge tone="warn">Datos demostrativos: no son clientes ni importes reales</Badge>
          </div>

          {children}

          <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Para hoy */}
            <Panel title="Para hoy" className="xl:col-span-7" action={<span className="t-caption">{actions.length} pendientes</span>}>
              <ul className="divide-y divide-hairline">
                {actions.map((a) => (
                  <li key={a.title} className="grid grid-cols-[auto_1fr] items-start gap-x-3.5 gap-y-3 px-5 py-4 sm:flex sm:items-center">
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-[var(--r-sm)] ${
                        a.tone === "warn" ? "bg-warn-soft text-warn" : a.tone === "danger" ? "bg-danger-soft text-danger" : "bg-surface-2 text-fg-2 shadow-[inset_0_0_0_1px_var(--mc-hairline)]"
                      }`}
                    >
                      <Icon name={a.icon} size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-fg">{a.title}</p>
                      <p className="t-caption mt-0.5">{a.detail}</p>
                    </div>
                    <Button variant="ghost" size="sm" className="col-start-2 justify-self-start" onClick={() => toast({ title: "Acción demostrativa", description: "Las acciones se implementan en bloques posteriores.", tone: "info" })}>
                      {a.cta}
                    </Button>
                  </li>
                ))}
              </ul>
            </Panel>

            {/* Métricas: un solo panel, sin repetir datos */}
            <Panel title="Diciembre" className="xl:col-span-5" action={<span className="t-caption">al {new Date().getDate()} de diciembre</span>}>
              <div className="grid grid-cols-2 gap-x-6 gap-y-6 p-5">
                <Metric label="Cobrado" value={<Amount value={70000} />} detail="1 de 4 cobros del mes" emphasis />
                <Metric label="Pendiente de cobro" value={<Amount value={595000} />} detail="1 vencido" />
                <Metric label="Costos fijos" value={<Amount value={64} currency="USD" />} detail="Hosting, dominios y herramientas" />
                <Metric label="Solicitudes nuevas" value="2" detail="Objetivo: responder en 24 h" />
              </div>
            </Panel>

            {/* Solicitudes */}
            <Panel
              title="Solicitudes"
              className="xl:col-span-8"
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Segmented
                    label="Filtrar solicitudes"
                    size="sm"
                    value={filter}
                    onChange={(v) => setFilter(v)}
                    options={[
                      { value: "todas", label: "Todas", count: REQUESTS.length },
                      { value: "nueva", label: "Nuevas", count: REQUESTS.filter((r) => r.status === "nueva").length },
                      { value: "contactada", label: "Contactadas" },
                    ]}
                  />
                </div>
              }
            >
              <div className="border-b border-hairline px-5 py-3">
                <SearchField label="Filtrar solicitudes" placeholder="Filtrar por nombre o rubro" value={q} onChange={setQ} className="max-w-xs" />
              </div>
              {requests.length === 0 ? (
                <EmptyState icon="search" title="No hay solicitudes con ese filtro" action={<Button variant="ghost" size="sm" onClick={() => (setQ(""), setFilter("todas"))}>Limpiar filtros</Button>}>
                  Probá con otro término o mostrá todas las solicitudes.
                </EmptyState>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="table">
                      <thead>
                        <tr>
                          <th scope="col" className="!pl-5">Interesado</th>
                          <th scope="col">Solución</th>
                          <th scope="col">Recibida</th>
                          <th scope="col" className="!pr-5">Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {requests.map((r) => (
                          <tr key={r.id}>
                            <td className="!pl-5">
                              <p className="font-medium text-fg">{r.who}</p>
                              <p className="t-caption">{r.rubro}</p>
                            </td>
                            <td className="text-fg-2">{r.solution}</td>
                            <td>
                              <SlaBadge hours={r.hours} status={r.status} />
                            </td>
                            <td className="!pr-5">
                              <Badge tone={REQ_STATUS[r.status].tone}>{REQ_STATUS[r.status].label}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <ul className="divide-y divide-hairline md:hidden">
                    {requests.map((r) => (
                      <li key={r.id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 font-medium text-fg">{r.who}</p>
                          <Badge tone={REQ_STATUS[r.status].tone}>{REQ_STATUS[r.status].label}</Badge>
                        </div>
                        <p className="t-caption mt-1">
                          {r.solution} · {r.rubro}
                        </p>
                        <div className="mt-2">
                          <SlaBadge hours={r.hours} status={r.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>

            {/* Vencimientos */}
            <Panel title="Próximos vencimientos" className="xl:col-span-4">
              <ul className="divide-y divide-hairline">
                {DUE.map((d) => (
                  <li key={d.title} className="flex items-center gap-4 px-5 py-4">
                    <span className="flex w-11 shrink-0 flex-col items-center rounded-[var(--r-sm)] bg-surface-2 py-1.5 shadow-[inset_0_0_0_1px_var(--mc-hairline)]">
                      <span className="tnum text-[1.0625rem] leading-none font-semibold text-fg">{d.day}</span>
                      <span className="mt-0.5 text-[0.75rem] leading-none text-fg-3">{d.month}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-fg">{d.title}</p>
                      <p className="t-caption">{d.detail}</p>
                    </div>
                    {d.amount && <Amount value={d.amount.v} currency={d.amount.c} className="text-fg-2" />}
                  </li>
                ))}
              </ul>
            </Panel>

            {/* Cobros */}
            <Panel title="Cobros de diciembre" className="xl:col-span-12" action={<Button variant="ghost" size="sm" icon="plus">Registrar pago</Button>}>
              <div className="hidden overflow-x-auto md:block">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col" className="!pl-5">Cliente</th>
                      <th scope="col">Concepto</th>
                      <th scope="col">Vence</th>
                      <th scope="col" className="num">Importe</th>
                      <th scope="col">Estado</th>
                      <th scope="col" className="!pr-5">
                        <span className="sr-only">Acciones</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {PAYMENTS.map((p) => (
                      <tr key={p.id}>
                        <td className="!pl-5 font-medium text-fg">{p.client}</td>
                        <td className="text-fg-2">{p.concept}</td>
                        <td className="tnum text-fg-2">{p.due}</td>
                        <td className="num font-medium text-fg">
                          <Amount value={p.amount} currency={p.currency} />
                        </td>
                        <td>
                          <Badge tone={PAY_STATUS[p.status].tone}>{PAY_STATUS[p.status].label}</Badge>
                        </td>
                        <td className="!pr-5 text-right">
                          <RowMenu client={p.client} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-hairline md:hidden">
                {PAYMENTS.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3 px-5 py-4">
                    <div className="min-w-0">
                      <p className="font-medium text-fg">{p.client}</p>
                      <p className="t-caption mt-0.5">
                        {p.concept} · vence {p.due}
                      </p>
                      <div className="mt-2">
                        <Badge tone={PAY_STATUS[p.status].tone}>{PAY_STATUS[p.status].label}</Badge>
                      </div>
                    </div>
                    <Amount value={p.amount} currency={p.currency} className="shrink-0 font-semibold text-fg" />
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </main>
      </div>
    </div>
  );
}

function RowMenu({ client }: { client: string }) {
  const toast = useToast();
  const demo = () => toast({ title: "Acción demostrativa", description: "Los cobros se implementan en el Bloque 10.", tone: "info" });
  return (
    <Menu
      label={`Acciones para ${client}`}
      items={[
        { label: "Registrar pago", icon: "check", onSelect: demo },
        { label: "Preparar recordatorio", icon: "whatsapp", onSelect: demo },
        { label: "Ver cliente", icon: "users", onSelect: demo },
      ]}
      trigger={(p) => (
        <button {...p} type="button" className="btn btn--quiet btn--sm btn--icon" aria-label={`Acciones para ${client}`}>
          <Icon name="more" size={18} />
        </button>
      )}
    />
  );
}
