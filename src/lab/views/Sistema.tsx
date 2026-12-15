import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { ease } from "../motion";
import { href } from "../router";
import { Button, ButtonLink, SearchField, Segmented, ThemePreference, ThemeToggle } from "../ui/Controls";
import { Amount, AmountToggle, Metric } from "../ui/Data";
import { Badge, EmptyState, ErrorState, Skeleton, Stepper, SuccessMark } from "../ui/Feedback";
import { useToast } from "../ui/toastContext";
import { ChoiceCard, Checkbox, SelectField, TextArea, TextField } from "../ui/Forms";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";
import { Dialog, Menu, Tooltip } from "../ui/Overlays";

/* ---------- Contraste WCAG calculado sobre los valores reales del tema ---------- */
function parseColor(c: string): [number, number, number, number] | null {
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [p[0], p[1], p[2], p[3] ?? 1];
}
function lum([r, g, b]: number[]) {
  const f = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function resolveVar(name: string) {
  const el = document.createElement("span");
  el.style.color = `var(${name})`;
  document.querySelector(".mc")?.appendChild(el);
  const c = getComputedStyle(el).color;
  el.remove();
  return c;
}
function contrast(fg: string, bg: string) {
  const a = parseColor(resolveVar(fg));
  const b = parseColor(resolveVar(bg));
  if (!a || !b) return 0;
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const TOKENS: { group: string; items: { name: string; v: string; on?: string }[] }[] = [
  {
    group: "Fondos y superficies",
    items: [
      { name: "Lienzo", v: "--mc-canvas" },
      { name: "Lienzo profundo", v: "--mc-canvas-deep" },
      { name: "Superficie", v: "--mc-surface" },
      { name: "Superficie 2 (barra lateral)", v: "--mc-surface-2" },
      { name: "Elevada (controles)", v: "--mc-raised" },
    ],
  },
  {
    group: "Texto (contraste sobre el lienzo)",
    items: [
      { name: "Principal", v: "--mc-fg", on: "--mc-canvas" },
      { name: "Secundario", v: "--mc-fg-2", on: "--mc-canvas" },
      { name: "Terciario", v: "--mc-fg-3", on: "--mc-canvas" },
      { name: "Violeta texto", v: "--mc-brand-ink", on: "--mc-canvas" },
    ],
  },
  {
    group: "Acción y estados",
    items: [
      { name: "Violeta MC", v: "--mc-brand" },
      { name: "Foco", v: "--mc-focus" },
      { name: "Éxito", v: "--mc-ok", on: "--mc-surface" },
      { name: "Advertencia", v: "--mc-warn", on: "--mc-surface" },
      { name: "Error", v: "--mc-danger", on: "--mc-surface" },
      { name: "Información", v: "--mc-info", on: "--mc-surface" },
    ],
  },
];

function Swatch({ name, v, on }: { name: string; v: string; on?: string }) {
  const [info, setInfo] = useState<{ value: string; ratio?: number }>({ value: "" });
  useEffect(() => {
    // Relee al cambiar el atributo data-theme, venga del selector o del sistema
    const read = () => setInfo({ value: getComputedStyle(document.documentElement).getPropertyValue(v).trim(), ratio: on ? contrast(v, on) : undefined });
    read();
    const mo = new MutationObserver(() => requestAnimationFrame(read));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, [v, on]);
  const pass = info.ratio !== undefined && info.ratio >= 4.5;
  return (
    <li className="flex items-center gap-3">
      <span className="size-11 shrink-0 rounded-[var(--r-sm)] shadow-[inset_0_0_0_1px_var(--mc-hairline-strong)]" style={{ background: `var(${v})` }} />
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-fg">{name}</span>
        <span className="block font-code text-[0.8125rem] text-fg-3">
          {v} · {info.value}
        </span>
      </span>
      {info.ratio !== undefined && (
        <span className={`tnum text-[0.8125rem] font-medium ${pass ? "text-ok" : "text-danger"}`}>
          {info.ratio.toFixed(1)}:1 {pass ? "AA" : "bajo"}
        </span>
      )}
    </li>
  );
}

function Block({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-8 border-t border-hairline py-14 lg:grid lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-3">
        <h2 id={`${id}-t`} className="t-h2 text-fg">
          {title}
        </h2>
        {intro && <p className="t-body mt-3 max-w-[34ch]">{intro}</p>}
      </div>
      <div className="mt-8 lg:col-span-9 lg:mt-0">{children}</div>
    </section>
  );
}

function Specimen({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 border-b border-hairline py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
      <p className="t-caption pt-1 font-code">{label}</p>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function MotionDemo() {
  const reduce = useReducedMotion();
  const [on, setOn] = useState(false);
  const rows = [
    { k: "Salida rápida", curve: ease.out, d: 0.24, note: "Entradas, menús, botones" },
    { k: "Desplazamiento", curve: ease.inOut, d: 0.42, note: "Elementos que cambian de lugar" },
    { k: "Cajón", curve: ease.drawer, d: 0.42, note: "Paneles y hojas" },
  ];
  return (
    <div>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.k} className="grid items-center gap-3 sm:grid-cols-[11rem_1fr]">
            <div>
              <p className="font-medium text-fg">{r.k}</p>
              <p className="t-caption">
                {Math.round(r.d * 1000)} ms · {r.note}
              </p>
            </div>
            <div className="relative h-10 rounded-full bg-surface-2 shadow-[inset_0_0_0_1px_var(--mc-hairline)]">
              <motion.span
                className="absolute top-1/2 left-1.5 size-7 -translate-y-1/2 rounded-[7px] bg-brand"
                animate={{ x: on ? "calc(min(60vw, 30rem) - 2.5rem)" : 0 }}
                transition={{ duration: reduce ? 0 : r.d, ease: r.curve }}
                style={{ maxWidth: "100%" }}
              />
            </div>
          </div>
        ))}
      </div>
      <Button variant="ghost" size="sm" className="mt-5" onClick={() => setOn((v) => !v)}>
        Reproducir
      </Button>
      {reduce && <p className="t-caption mt-2">Movimiento reducido activo: los cambios son instantáneos.</p>}
    </div>
  );
}

export function Sistema() {
  const toast = useToast();
  const [dialog, setDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [seg, setSeg] = useState("mes");
  const [search, setSearch] = useState("");
  const [state, setState] = useState<"datos" | "carga" | "vacio" | "error">("datos");

  return (
    <div className="mc-ambient min-h-[100dvh]">
      <header className="mx-auto flex max-w-[76rem] items-center justify-between px-5 pt-6 sm:px-8">
        <ButtonLink href={href("inicio")} variant="quiet" size="sm" icon="arrowLeft">
          Laboratorio
        </ButtonLink>
        <ThemeToggle />
      </header>

      <main className="mx-auto max-w-[76rem] px-5 pt-12 pb-32 sm:px-8">
        <h1 className="t-display max-w-[14ch] text-fg">Sistema visual MC.</h1>
        <p className="t-lead mt-5 max-w-[60ch]">
          Tokens, materiales y componentes compartidos por el portafolio y la administración. Todo responde al tema claro u oscuro.
        </p>

        <Block id="identidad" title="Identidad" intro="El logo original no se modifica. Aparece una vez por pantalla, donde cumple una función de orientación.">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="slab grid h-36 place-items-center rounded-[var(--r-lg)]">
              <Logo size={44} />
            </div>
            <div className="grid h-36 place-items-center rounded-[var(--r-lg)] bg-[#1b1d25]">
              <span className="mc-logo !text-[#f2f3f7]" style={{ fontSize: 44 }}>
                MC<span className="mc-logo__dot">.</span>
              </span>
            </div>
            <div className="grid h-36 place-items-center rounded-[var(--r-lg)] bg-white shadow-[inset_0_0_0_1px_var(--mc-hairline)]">
              <span className="mc-logo !text-[#1b1d25]" style={{ fontSize: 44 }}>
                MC<span className="mc-logo__dot">.</span>
              </span>
            </div>
          </div>
          <dl className="mt-6 grid gap-x-8 gap-y-3 text-[0.9375rem] sm:grid-cols-2">
            {[
              ["Logo", "Navegación pública, barra lateral de la administración, encabezado de documentos y favicon. No en el hero ni en el pie."],
              ["Nombre completo", "Una vez en la portada, en la presentación. También en el pie y en los documentos, como firma."],
              ["Punto cuadrado", "Con función: pulgar del selector de tema, paso actual, sección activa, marcador de estado, tilde de éxito."],
              ["Violeta", "Acción principal, selección y foco. Nunca como fondo de secciones ni en degradados decorativos."],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="font-medium text-fg">{k}</dt>
                <dd className="text-fg-2">{v}</dd>
              </div>
            ))}
          </dl>
        </Block>

        <Block id="color" title="Color" intro="Titanio y grafito como base neutra fría, violeta como único acento. El contraste se calcula en vivo sobre el tema actual.">
          <div className="grid gap-10 md:grid-cols-2">
            {TOKENS.map((g) => (
              <div key={g.group} className={g.group.startsWith("Acción") ? "md:col-span-2" : ""}>
                <h3 className="t-label mb-4">{g.group}</h3>
                <ul className={`grid gap-3 ${g.group.startsWith("Acción") ? "md:grid-cols-2" : ""}`}>
                  {g.items.map((i) => (
                    <Swatch key={i.v} {...i} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Block>

        <Block id="tipografia" title="Tipografía" intro="Sora para titulares: geométrica, con el mismo ADN que el logo. Geist para interfaz y lectura: neutra, precisa y con cifras tabulares. El logo siempre en Sora 700.">
          <Specimen label="display">
            <p className="t-display text-fg">Del diseño a producción</p>
          </Specimen>
          <Specimen label="h1">
            <p className="t-h1 text-fg">Sistemas que se usan todos los días</p>
          </Specimen>
          <Specimen label="h2">
            <p className="t-h2 text-fg">Qué puedo resolver en tu negocio</p>
          </Specimen>
          <Specimen label="lead · 18–20 px">
            <p className="t-lead max-w-[56ch]">Diseño la interfaz, programo el sistema y lo mantengo funcionando cuando ya lo usan clientes reales.</p>
          </Specimen>
          <Specimen label="body · 16 px">
            <p className="t-body max-w-[65ch]">
              Turnos, pagos online, paneles para administrar el día a día. Ñandú, pingüino, acción, ¿cuándo? ¡Ya! Los textos largos mantienen 65 a 75 caracteres por línea para leerse sin esfuerzo.
            </p>
          </Specimen>
          <Specimen label="importes">
            <p className="flex flex-wrap gap-x-8 gap-y-2 text-[1.625rem] t-amount text-fg">
              <span>$ 1.250.000</span>
              <span>$ 85.000</span>
              <span>USD 1.114</span>
            </p>
          </Specimen>
          <Specimen label="caption · 13 px">
            <p className="t-caption">Tamaño mínimo de la plataforma. Nada por debajo de 13 px.</p>
          </Specimen>
          <Specimen label="código · Geist Mono">
            <p className="font-code text-[0.9375rem] text-fg-2">const tema = sistema ? "grafito" : "titanio";</p>
          </Specimen>
        </Block>

        <Block id="cristal" title="Liquid Glass" intro="Tinte translúcido, desenfoque con saturación, borde de luz y reflejo que sigue al puntero. Se reserva para lo que flota sobre el contenido.">
          <div className="relative overflow-hidden rounded-[var(--r-xl)] p-6 sm:p-10">
            {/* Fondo con contenido para que el cristal tenga algo que refractar */}
            <div className="absolute inset-0 bg-surface-2" aria-hidden>
              <div className="absolute top-[10%] left-[8%] size-40 rounded-[22%] bg-brand opacity-90" />
              <div className="absolute right-[10%] bottom-[8%] size-56 rounded-full bg-[radial-gradient(closest-side,var(--mc-lavender),transparent)]" />
              <p className="absolute top-[34%] left-[6%] font-heading text-[5rem] leading-none font-semibold tracking-[-0.04em] text-fg opacity-80">Aa Bb</p>
            </div>
            <div className="relative grid gap-4 pt-28 sm:grid-cols-3 sm:pt-32">
              {[
                { cls: "glass glass--quiet", name: "Silencioso", use: "Controles: selector de tema, filtros, botones secundarios." },
                { cls: "glass", name: "Base", use: "Navegación y encabezados fijos." },
                { cls: "glass glass--strong glass--float", name: "Flotante", use: "Menús, notificaciones, diálogos." },
              ].map((g) => (
                <div key={g.name} className={`${g.cls} rounded-[var(--r-lg)] p-5`}>
                  <div className="relative z-[2]">
                    <p className="font-semibold text-fg">{g.name}</p>
                    <p className="t-small mt-1 text-fg-2">{g.use}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <ul className="mt-6 grid gap-2 text-[0.9375rem] text-fg-2">
            <li>Sin soporte de backdrop-filter, o con «reducir transparencia» o «más contraste» activos, el cristal pasa a superficie sólida.</li>
            <li>No se usa en contenido que se desplaza ni en bloques de lectura: ahí va superficie sólida.</li>
          </ul>
        </Block>

        <Block id="movimiento" title="Movimiento" intro="Curvas propias, interfaz por debajo de 250 ms, escenas con springs que se pueden interrumpir. Con movimiento reducido solo quedan fundidos.">
          <MotionDemo />
        </Block>

        <Block id="componentes" title="Componentes" intro="Cada uno con foco visible, teclado y estados. Los mismos se usan en las dos áreas.">
          <div className="space-y-12">
            <Group title="Botones">
              <div className="flex flex-wrap items-center gap-3">
                <Button>Pedir presupuesto</Button>
                <Button variant="secondary">Secundario</Button>
                <Button variant="glass">Cristal</Button>
                <Button variant="ghost">Contorno</Button>
                <Button variant="quiet">Silencioso</Button>
                <Button variant="danger">Eliminar</Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button size="sm">Chico</Button>
                <Button size="lg" iconEnd="arrowRight">
                  Grande
                </Button>
                <Button disabled>Deshabilitado</Button>
                <Button
                  loading={loading}
                  onClick={() => {
                    setLoading(true);
                    window.setTimeout(() => setLoading(false), 1600);
                  }}
                >
                  {loading ? "Guardando" : "Guardar"}
                </Button>
                <Tooltip content="Agregar">
                  <Button variant="ghost" iconOnly icon="plus" aria-label="Agregar" />
                </Tooltip>
              </div>
              <p className="mt-4 text-fg-2">
                Enlace de texto: <a className="link" href={href("inicio")}>ver la landing</a> · <a className="link link--brand" href="#/lab#proyectos">ver proyectos</a>
              </p>
            </Group>

            <Group title="Tema, segmentado y búsqueda">
              <div className="flex flex-wrap items-center gap-4">
                <ThemeToggle />
                <ThemePreference />
                <Segmented
                  label="Período"
                  value={seg}
                  onChange={(v) => setSeg(v)}
                  options={[
                    { value: "semana", label: "Semana" },
                    { value: "mes", label: "Mes" },
                    { value: "anio", label: "Año" },
                  ]}
                />
              </div>
              <SearchField className="mt-4 max-w-sm" label="Buscar" placeholder="Buscar clientes" value={search} onChange={setSearch} shortcut="Ctrl K" />
            </Group>

            <Group title="Campos">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField label="Nombre" placeholder="Cómo te llamás" />
                <TextField label="Correo" defaultValue="martina@" error="Revisá el correo: falta el dominio." />
                <TextField label="WhatsApp" hint="Con código de área, sin 0 ni 15." inputMode="tel" />
                <TextField label="Campo deshabilitado" disabled defaultValue="No editable" />
                <SelectField
                  label="Rubro"
                  options={[
                    { value: "", label: "Elegí una opción" },
                    { value: "salud", label: "Salud y consultorios" },
                    { value: "bienestar", label: "Pilates, yoga y bienestar" },
                  ]}
                />
                <TextArea label="Comentarios" optional placeholder="Contame lo que quieras" />
              </div>
            </Group>

            <Group title="Selección">
              <div className="flex flex-wrap gap-6">
                <Checkbox label="Recordatorios por WhatsApp" defaultChecked />
                <Checkbox label="Avisos por correo" />
                <Checkbox type="radio" name="r" label="Pago único" defaultChecked />
                <Checkbox type="radio" name="r" label="Mensual" />
                <Checkbox label="Deshabilitado" disabled />
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <ChoiceCard type="checkbox" title="Turnos online" description="Reservas con cupos." icon="calendar" defaultChecked />
                <ChoiceCard type="checkbox" title="Pagos" description="Mercado Pago." icon="wallet" />
                <ChoiceCard type="checkbox" title="Reportes" description="Exportación a CSV." icon="file" />
              </div>
            </Group>

            <Group title="Progreso y estados">
              <Stepper steps={["Solución", "Rubro", "Funciones", "Contacto", "Resumen"]} current={2} />
              <div className="mt-6 flex flex-wrap gap-2">
                <Badge tone="brand">Nueva</Badge>
                <Badge tone="info">Contactada</Badge>
                <Badge tone="ok">Pagado</Badge>
                <Badge tone="warn">Pendiente</Badge>
                <Badge tone="danger">Vencido</Badge>
                <Badge>Borrador</Badge>
              </div>
            </Group>

            <Group title="Menú, diálogo y notificaciones">
              <div className="flex flex-wrap items-center gap-3">
                <Menu
                  label="Acciones"
                  align="start"
                  items={[
                    { label: "Duplicar", icon: "layers", onSelect: () => toast({ title: "Presupuesto duplicado", tone: "ok" }) },
                    { label: "Descargar PDF", icon: "download", onSelect: () => {} },
                    { label: "Eliminar", icon: "x", tone: "danger", onSelect: () => setDialog(true) },
                  ]}
                  trigger={(p) => (
                    <button {...p} type="button" className="btn btn--ghost">
                      Acciones
                      <Icon name="chevronDown" size={16} />
                    </button>
                  )}
                />
                <Button variant="ghost" onClick={() => setDialog(true)}>
                  Abrir diálogo
                </Button>
                <Button variant="ghost" onClick={() => toast({ title: "Pago registrado", description: "Centro de pilates (demo), diciembre.", tone: "ok", action: { label: "Deshacer", onClick: () => {} } })}>
                  Notificación de éxito
                </Button>
                <Button variant="ghost" onClick={() => toast({ title: "No se pudo guardar", description: "Revisá la conexión e intentá de nuevo.", tone: "danger" })}>
                  Notificación de error
                </Button>
              </div>
              <Dialog
                open={dialog}
                onClose={() => setDialog(false)}
                title="¿Eliminar este borrador?"
                description="El presupuesto P-0004 (demo) se va a eliminar. Las versiones enviadas se conservan."
                footer={
                  <>
                    <Button variant="quiet" onClick={() => setDialog(false)}>
                      Cancelar
                    </Button>
                    <Button variant="danger" onClick={() => (setDialog(false), toast({ title: "Borrador eliminado", tone: "ok" }))}>
                      Eliminar borrador
                    </Button>
                  </>
                }
              />
            </Group>

            <Group title="Datos, carga, vacío, error y éxito">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <Segmented
                  label="Estado de ejemplo"
                  size="sm"
                  value={state}
                  onChange={(v) => setState(v)}
                  options={[
                    { value: "datos", label: "Con datos" },
                    { value: "carga", label: "Cargando" },
                    { value: "vacio", label: "Vacío" },
                    { value: "error", label: "Error" },
                  ]}
                />
                <AmountToggle />
              </div>
              <div className="slab rounded-[var(--r-lg)] p-5">
                {state === "datos" && (
                  <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                    <Metric label="Cobrado (demo)" value={<Amount value={70000} />} detail="1 de 4 cobros" emphasis />
                    <Metric label="Pendiente (demo)" value={<Amount value={595000} />} detail="1 vencido" />
                    <Metric label="Costos fijos (demo)" value={<Amount value={64} currency="USD" />} detail="En dólares, sin convertir" />
                    <Metric label="Solicitudes" value="2" detail="Sin responder" />
                  </div>
                )}
                {state === "carga" && (
                  <div className="grid grid-cols-2 gap-6 sm:grid-cols-4" aria-busy="true" aria-label="Cargando métricas">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i}>
                        <Skeleton className="h-3.5 w-20" />
                        <Skeleton className="mt-3 h-7 w-28" />
                        <Skeleton className="mt-2 h-3 w-16" />
                      </div>
                    ))}
                  </div>
                )}
                {state === "vacio" && (
                  <EmptyState title="Todavía no hay cobros este mes" action={<Button size="sm" icon="plus">Registrar pago</Button>}>
                    Cuando registres el primero, vas a ver acá lo cobrado y lo pendiente.
                  </EmptyState>
                )}
                {state === "error" && (
                  <ErrorState title="No se pudieron cargar las métricas" onRetry={() => setState("datos")}>
                    Puede ser un problema de conexión. Tus datos están a salvo.
                  </ErrorState>
                )}
              </div>
              <div className="mt-6 flex items-center gap-4">
                <SuccessMark size={48} />
                <p className="text-fg-2">Indicador de éxito: el punto se convierte en tilde.</p>
              </div>
            </Group>
          </div>
        </Block>
      </main>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="t-label mb-4 text-fg-2">{title}</h3>
      {children}
    </div>
  );
}
