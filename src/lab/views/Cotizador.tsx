import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  ADVICE,
  EMPTY,
  featureLabel,
  groupedFeatures,
  hasErrors,
  isDirty,
  LIMITS,
  nextStep,
  OTHER_RUBRO,
  pruneFeatures,
  RUBROS,
  rubroLabel,
  SOLUTIONS,
  STEPS,
  SUMMARY,
  toggleIn,
  toggleSolution,
  UNSURE,
  validate,
  validateAll,
  type Answers,
  type Feature,
  type SolutionId,
} from "../cotizador/logic";
import { buildPayload, SUBMIT_MESSAGES, type SubmitCode } from "../cotizador/submission";
import { INTAKE_ENABLED, TURNSTILE_SITE_KEY } from "../cotizador/config";
import { Turnstile } from "../cotizador/Turnstile";
import { GENERAL_MESSAGE, waLink } from "../data/contact";
import { findProject } from "../data/portfolio";
import { dur, ease } from "../motion";
import { href } from "../router";
import { Button, ButtonLink, ThemeToggle } from "../ui/Controls";
import { Badge, Stepper, SuccessMark } from "../ui/Feedback";
import { ChoiceCard, Checkbox, TextArea, TextField } from "../ui/Forms";
import { Icon, type IconName } from "../ui/Icon";
import { Logo } from "../ui/Logo";
import { Dialog } from "../ui/Overlays";

const ICONS: Record<SolutionId, IconName> = {
  web: "globe",
  gestion: "layers",
  tienda: "wallet",
  portal: "users",
  automatizacion: "refresh",
  nose: "info",
};

const TITLES = ["¿Qué te gustaría construir?", "¿A qué se dedica tu negocio?", "¿Qué debería poder hacer?", "¿Cómo te contacto?", "Revisá tu solicitud"];
const SUBTITLES = [
  "Podés elegir más de una opción. Los detalles los vemos en una charla.",
  "Podés marcar más de un rubro. Así te muestro primero lo que suele servir.",
  "Marcá lo que te interese. Nada es definitivo.",
  "Solo lo necesario para responderte.",
  "Si querés cambiar algo, tocá «Editar» y volvés directo acá.",
];

const list = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;

/**
 * ¿El almacenamiento real está habilitado y verificado en este entorno?
 * Local: lo escribe «npm run local:up» en .env.local. Producción: se activa
 * cuando la función de Vercel y la base estén configuradas (Bloque 4, con
 * autorización). Mientras tanto el cotizador sigue como demostración.
 */
const SEND_TIMEOUT_MS = 15000;

const codeFrom = (code: unknown, status: number): SubmitCode => {
  if (code === "invalid" || code === "consent_required" || code === "rate_limited" || code === "captcha" || code === "unavailable") return code;
  if (status === 429) return "rate_limited";
  return status >= 500 || status === 0 ? "unavailable" : "invalid";
};

interface Editing {
  /** Respuestas antes de editar, para poder cancelar los cambios */
  snapshot: Answers;
}

/**
 * Cotizador en tres zonas: encabezado (marca, progreso, controles), contenido
 * con su propio scroll y barra de acciones. Las barras no se superponen al
 * contenido: el centro ocupa exactamente el espacio que queda entre ambas.
 * En pantallas muy bajas (teclado abierto en horizontal, zoom alto) vuelve al
 * scroll de la página, con la barra de acciones fija al final.
 */
export function Cotizador({ refId }: { refId: string | null }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [dir, setDir] = useState(1);
  const [a, setA] = useState<Answers>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ref, setRef] = useState(() => findProject(refId));
  const [preview, setPreview] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [notice, setNotice] = useState("");
  const [removed, setRemoved] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<SolutionId[]>([]);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  // Envío real
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<SubmitCode | null>(null);
  const [sent, setSent] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);
  const sendingRef = useRef(false);
  /** Clave de envío: se mantiene mientras el contenido no cambie (un reintento no duplica). */
  const keyRef = useRef<{ key: string; sig: string } | null>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const dirty = isDirty(a);

  // Cada paso empieza arriba y con el foco en su título
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    const behavior = reduce ? "auto" : "smooth";
    scrollRef.current?.scrollTo({ top: 0, behavior });
    window.scrollTo({ top: 0, behavior });
  }, [step, reduce]);

  // Cerrar o recargar la pestaña con respuestas cargadas: aviso del navegador
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  /** Salir sin perder respuestas por accidente: si hay algo cargado, se confirma. */
  const leave = (to: string) => (e: React.MouseEvent) => {
    if (!dirty) return;
    e.preventDefault();
    setLeaveTo(to);
  };

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    setA((prev) => ({ ...prev, [k]: v }));
    if (errors[k as string]) setErrors((prev) => ({ ...prev, [k as string]: "" }));
  };

  const goto = (to: number) => {
    setErrors({});
    setNotice("");
    setSubmitError(null);
    setDir(to > step ? 1 : -1);
    setStep(to);
    setReached((r) => Math.max(r, to));
  };

  /** Muestra el primer error a la vista y lleva el foco al campo, si lo hay. */
  const revealError = () =>
    requestAnimationFrame(() => {
      const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');
      const target = field ?? document.querySelector<HTMLElement>("[data-step-error]");
      target?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      field?.focus({ preventScroll: true });
    });

  const onContinue = () => {
    const e = validate(step, a);
    if (hasErrors(e)) {
      setErrors(e);
      revealError();
      return;
    }
    let dropped: string[] = [];
    if (step === 0) {
      const p = pruneFeatures(a.features, a.solutions);
      if (p.removed.length) {
        dropped = p.removed;
        setA((prev) => ({ ...prev, features: p.kept }));
      }
    }
    const to = nextStep(step, !!editing, dropped);
    setRemoved(dropped);
    if (editing && to === SUMMARY) setEditing(null);
    goto(to);
  };

  const onBack = () => {
    if (editing) {
      // Cancelar: deja todo como estaba y vuelve al resumen
      setA(editing.snapshot);
      setEditing(null);
      setRemoved([]);
      goto(SUMMARY);
      return;
    }
    goto(step - 1);
  };

  const onEdit = (to: number) => {
    setEditing({ snapshot: a });
    setRemoved([]);
    goto(to);
  };

  /**
   * Envía la solicitud. Valida todo otra vez; si algo de un paso anterior
   * quedó inválido, lleva a ese paso (en modo edición, para volver directo al
   * resumen). La confirmación aparece SOLO con una respuesta exitosa del
   * servidor; ante un error las respuestas se conservan y se puede reintentar.
   */
  const submit = async () => {
    if (sendingRef.current || !INTAKE_ENABLED) return;
    const problem = validateAll(a);
    if (problem) {
      if (problem.step !== SUMMARY) {
        setEditing({ snapshot: a });
        goto(problem.step);
      }
      setErrors(problem.errors);
      revealError();
      return;
    }
    if (TURNSTILE_SITE_KEY && !captcha) {
      setSubmitError("captcha");
      return;
    }
    const base = buildPayload(a, { submissionKey: "", reference: ref?.slug, website: honeypotRef.current?.value ?? "" });
    const sig = JSON.stringify(base);
    if (!keyRef.current || keyRef.current.sig !== sig) keyRef.current = { key: crypto.randomUUID(), sig };
    const payload = { ...base, submissionKey: keyRef.current.key, ...(captcha ? { captchaToken: captcha } : {}) };

    sendingRef.current = true;
    setSending(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/solicitudes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "same-origin",
        cache: "no-store",
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; code?: string } | null;
      if (res.ok && data?.ok === true) {
        // Recibida: no queda ningún dato personal en memoria ni en pantalla
        keyRef.current = null;
        setA(EMPTY);
        setEditing(null);
        setSent(true);
        requestAnimationFrame(() => doneRef.current?.focus({ preventScroll: true }));
      } else {
        setSubmitError(codeFrom(data?.code, res.status));
      }
    } catch {
      setSubmitError("network");
    } finally {
      sendingRef.current = false;
      setSending(false);
      // Un token de Turnstile sirve una sola vez
      if (TURNSTILE_SITE_KEY) {
        setCaptcha("");
        setCaptchaReset((n) => n + 1);
      }
    }
  };

  const groups = groupedFeatures(a.solutions, a.rubros, a.features);
  const solutionTitles = a.solutions.map((id) => SOLUTIONS.find((s) => s.id === id)?.title ?? id);
  const rubroTitles = a.rubros.map((r) => (r === OTHER_RUBRO && a.rubroOtro.trim() ? a.rubroOtro.trim() : rubroLabel(r)));
  const isSummary = step === SUMMARY;
  const unsure = a.solutions.includes(UNSURE) || a.solutions.length === 0;
  const chosen = a.features.filter((f) => f !== ADVICE);

  const toggleFeature = (id: string) => set("features", toggleIn(a.features, id));

  const featureCard = (f: Feature) => (
    <ChoiceCard key={f.id} type="checkbox" title={f.label} description={f.description} checked={a.features.includes(f.id)} onChange={() => toggleFeature(f.id)} />
  );

  return (
    <div className="cot-shell mc-ambient flex h-[100dvh] flex-col">
      {/* 1 · Encabezado: marca a la izquierda, progreso centrado por su cuenta, controles a la derecha */}
      <header className="cot-bar cot-head z-30 shrink-0 border-b border-hairline">
        {/* A todo el ancho: marca y controles cerca de los bordes; el progreso,
            centrado respecto de la pantalla (las columnas laterales son iguales) */}
        <div className="cot-head-grid grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)_minmax(0,1fr)] lg:px-8 lg:py-3">
          <a href={href("inicio")} onClick={leave(href("inicio"))} aria-label="MC, volver al inicio" className="cot-logo -m-2 justify-self-start rounded-full p-2" data-testid="cot-logo">
            <Logo size={22} labelled={false} />
          </a>
          <div className={`col-span-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1 ${sent ? "invisible" : ""}`} data-testid="cot-stepper">
            <Stepper steps={[...STEPS]} current={step} reached={reached} onStepClick={editing || sent ? undefined : (i) => (i < step ? goto(i) : onContinueTo(i))} />
          </div>
          <div className="flex items-center gap-3 justify-self-end lg:col-start-3 lg:row-start-1" data-testid="cot-controls">
            <ThemeToggle />
            <a href={href("inicio")} onClick={leave(href("inicio"))} className="btn btn--quiet btn--sm">
              Salir
            </a>
          </div>
        </div>
      </header>

      {/* 2 · Contenido: único scroll de la vista */}
      <main ref={scrollRef} id="cot-contenido" className="cot-main min-h-0 flex-1 overflow-y-auto overscroll-contain" tabIndex={-1}>
        <div className="cot-inner mx-auto w-full max-w-[60rem] px-5 pt-6 pb-8 sm:px-8 sm:pt-8">
          {sent ? (
            <Done headingRef={doneRef} />
          ) : (
          <>
          {(!INTAKE_ENABLED || ref) && (
          <div className="cot-badges mb-5 flex flex-wrap items-center gap-2">
            {!INTAKE_ENABLED && <Badge tone="brand">Demostración: no se envía ni se guarda nada</Badge>}
            {ref && (
              <span className="badge badge--plain gap-1.5 pr-1">
                Referencia: {ref.name}
                <button type="button" onClick={() => setRef(null)} aria-label="Quitar referencia" className="grid size-6 place-items-center rounded-full hover:text-fg">
                  <Icon name="x" size={12} />
                </button>
              </span>
            )}
          </div>
          )}

          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.section
              key={step}
              custom={dir}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 24, filter: reduce ? "none" : "blur(2px)" }),
                center: { opacity: 1, x: 0, filter: "blur(0px)" },
                exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -16, filter: reduce ? "none" : "blur(2px)" }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: dur.slow * 0.75, ease: ease.out }}
              aria-labelledby="paso-titulo"
            >
              {editing && (
                <p className="mb-5 flex items-start gap-2.5 rounded-[var(--r-md)] bg-info-soft px-3.5 py-2.5 text-[0.9375rem] text-fg">
                  <Icon name="info" size={18} className="mt-0.5 shrink-0 text-info" />
                  Estás editando: «Continuar» te devuelve al resumen.
                </p>
              )}

              <h1 id="paso-titulo" ref={headingRef} tabIndex={-1} className="t-h2 text-fg outline-none">
                {TITLES[step]}
              </h1>
              <p className="t-body mt-2">{SUBTITLES[step]}</p>

              <div className={isSummary || step === 3 ? "cot-step-body mt-5" : "cot-step-body mt-7"}>
                {step === 0 && (
                  <fieldset aria-describedby="soluciones-ayuda">
                    <legend className="sr-only">Tipo de solución (podés seleccionar más de una)</legend>
                    <p id="soluciones-ayuda" className="sr-only">
                      Podés seleccionar más de una opción. «Todavía no sé» no se combina con las demás.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {SOLUTIONS.map((s) => (
                        <ChoiceCard
                          key={s.id}
                          name="solutions"
                          type="checkbox"
                          title={s.title}
                          description={s.description}
                          icon={ICONS[s.id]}
                          checked={a.solutions.includes(s.id)}
                          onChange={() => {
                            const r = toggleSolution(a.solutions, s.id);
                            set("solutions", r.next);
                            setNotice(r.note ?? "");
                          }}
                        />
                      ))}
                    </div>
                    <p className="t-caption mt-4 min-h-[1.25rem]" aria-live="polite">
                      {notice ||
                        (a.solutions.length === 0
                          ? "Ninguna opción elegida todavía."
                          : `${a.solutions.length} ${a.solutions.length === 1 ? "opción elegida" : "opciones elegidas"}.`)}
                    </p>
                    {errors.solutions && <ErrorLine text={errors.solutions} />}
                  </fieldset>
                )}

                {step === 1 && (
                  <fieldset aria-describedby={errors.rubros ? "rubros-error" : undefined}>
                    <legend className="sr-only">Rubro (podés seleccionar más de uno)</legend>
                    <div className="flex flex-wrap gap-2">
                      {RUBROS.map((r) => {
                        const on = a.rubros.includes(r.id);
                        return (
                          <label key={r.id} className="choice !min-h-11 !items-center !gap-2 !rounded-full !py-2.5 !pr-4 !pl-3">
                            <input type="checkbox" className="sr-only" checked={on} onChange={() => set("rubros", toggleIn(a.rubros, r.id))} />
                            <span className={`grid size-5 place-items-center rounded-full transition-colors ${on ? "bg-brand text-on-brand" : "text-fg-3 shadow-[inset_0_0_0_1.5px_var(--mc-hairline-strong)]"}`} aria-hidden>
                              {on && <Icon name="check" size={12} />}
                            </span>
                            <span className="text-[0.9375rem] font-medium text-fg">{r.label}</span>
                          </label>
                        );
                      })}
                    </div>
                    {errors.rubros && <ErrorLine id="rubros-error" text={errors.rubros} />}
                    <AnimatePresence initial={false}>
                      {a.rubros.includes(OTHER_RUBRO) && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6, transition: { duration: dur.fast } }}
                          transition={{ duration: dur.base, ease: ease.out }}
                          className="mt-6 max-w-md"
                        >
                          <TextField label="¿Cuál es tu rubro?" maxLength={LIMITS.rubroOtro} value={a.rubroOtro} onChange={(e) => set("rubroOtro", e.target.value)} error={errors.rubroOtro} placeholder="Por ejemplo: taller de cerámica" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </fieldset>
                )}

                {step === 2 && (
                  <div>
                    {removed.length > 0 && (
                      <p className="mb-5 flex items-start gap-2.5 rounded-[var(--r-md)] bg-warn-soft px-4 py-3 text-[0.9375rem] text-fg" role="status">
                        <Icon name="alert" size={18} className="mt-0.5 shrink-0 text-warn" />
                        <span>
                          Quité {removed.length === 1 ? "una función que ya no corresponde" : "funciones que ya no corresponden"} a lo que elegiste:{" "}
                          <span className="font-medium">{list(removed.map(featureLabel))}</span>. Revisá si querés sumar otras.
                        </span>
                      </p>
                    )}

                    {/* Asesoramiento: se puede combinar con funciones marcadas */}
                    <ChoiceCard
                      type="checkbox"
                      icon="users"
                      title="Quiero que me asesores"
                      description={
                        unsure
                          ? "Te propongo una solución a partir de lo que me cuentes. Si algo de abajo te suena, marcalo como punto de partida."
                          : "Te propongo las funciones según tu negocio. Lo que marques abajo queda como punto de partida."
                      }
                      checked={a.features.includes(ADVICE)}
                      onChange={() => toggleFeature(ADVICE)}
                      className="mb-7"
                    />

                    <div className="space-y-7">
                      {groups.map((g) => {
                        const open = expanded.includes(g.solution);
                        return (
                          <fieldset key={g.solution}>
                            <legend className="t-label mb-3 text-fg-2">{g.title}</legend>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                              {g.primary.map(featureCard)}
                              {open && g.more.map(featureCard)}
                            </div>
                            {g.more.length > 0 && (
                              <button
                                type="button"
                                aria-expanded={open}
                                onClick={() => setExpanded((e) => toggleIn(e, g.solution) as SolutionId[])}
                                className="link link--brand mt-3 inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium"
                              >
                                <Icon name="chevronDown" size={16} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
                                {open ? "Mostrar menos" : `Ver ${g.more.length} opciones más`}
                              </button>
                            )}
                          </fieldset>
                        );
                      })}
                    </div>

                    <div className="mt-8 max-w-[40rem]">
                      <TextArea
                        label="¿Necesitás algo que no está en la lista?"
                        optional
                        rows={3}
                        maxLength={LIMITS.otherNeeds}
                        error={errors.otherNeeds}
                        value={a.otherNeeds}
                        onChange={(e) => set("otherNeeds", e.target.value)}
                        placeholder="Contalo con tus palabras. Por ejemplo: que las profesoras vean sus horarios desde el celular."
                      />
                    </div>

                    <p className="t-caption mt-4 min-h-[1.25rem]" aria-live="polite">
                      {chosen.length === 0 ? "Podés seguir sin marcar nada." : `${chosen.length} ${chosen.length === 1 ? "opción elegida" : "opciones elegidas"}.`}
                    </p>
                  </div>
                )}

                {step === 3 && (
                  <div className="cot-contact grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <TextField label="Nombre" autoComplete="name" maxLength={LIMITS.name} value={a.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
                    <TextField label="Nombre del negocio" optional autoComplete="organization" maxLength={LIMITS.business} value={a.business} onChange={(e) => set("business", e.target.value)} error={errors.business} />
                    <fieldset className="min-w-0 md:col-start-1 md:row-start-2">
                      <legend className="t-label mb-[0.4rem]">¿Por dónde preferís que te escriba?</legend>
                      <div className="flex min-h-[46px] flex-wrap items-center gap-x-6 gap-y-3">
                        <Checkbox type="radio" name="channel" label="WhatsApp" checked={a.channel === "whatsapp"} onChange={() => (set("channel", "whatsapp"), set("contact", ""))} />
                        <Checkbox type="radio" name="channel" label="Correo electrónico" checked={a.channel === "email"} onChange={() => (set("channel", "email"), set("contact", ""))} />
                      </div>
                    </fieldset>
                    <div className="min-w-0 md:col-start-1 md:row-start-3">
                    <TextField
                      key={a.channel}
                      label={a.channel === "whatsapp" ? "Número de WhatsApp" : "Correo electrónico"}
                      type={a.channel === "whatsapp" ? "tel" : "email"}
                      inputMode={a.channel === "whatsapp" ? "tel" : "email"}
                      autoComplete={a.channel === "whatsapp" ? "tel" : "email"}
                      hint={a.channel === "whatsapp" ? "Con código de país y de área. Por ejemplo: +54 9 11 2345 6789." : undefined}
                      maxLength={a.channel === "whatsapp" ? 24 : LIMITS.email}
                      value={a.contact}
                      onChange={(e) => set("contact", e.target.value)}
                      error={errors.contact}
                    />
                    </div>
                    <div className="cot-notes-wrap min-w-0 sm:col-span-2 md:col-span-1 md:col-start-2 md:row-span-2 md:row-start-2">
                      <TextArea
                        label="¿Algo más que quieras contarme?"
                        optional
                        rows={3}
                        className="cot-notes"
                        maxLength={LIMITS.notes}
                        error={errors.notes}
                        value={a.notes}
                        onChange={(e) => set("notes", e.target.value)}
                        placeholder="Por ejemplo: hoy tomo los turnos por WhatsApp y se me mezclan."
                      />
                    </div>
                  </div>
                )}

                {isSummary && (
                  <div>
                    <dl className="divide-y divide-hairline border-y border-hairline">
                      {[
                        { k: "Solución", v: list(solutionTitles), to: 0 },
                        { k: "Rubro", v: list(rubroTitles), to: 1 },
                        {
                          k: "Funciones",
                          v: [
                            chosen.length ? list(chosen.map(featureLabel)) : a.features.includes(ADVICE) ? "" : "Sin preferencias por ahora",
                            a.features.includes(ADVICE) ? "Quiero que me asesores" : "",
                            a.otherNeeds.trim() ? `Además: ${a.otherNeeds.trim()}` : "",
                          ]
                            .filter(Boolean)
                            .join(". "),
                          to: 2,
                        },
                        { k: "Contacto", v: [a.name, a.business, a.contact].filter(Boolean).join(" · "), to: 3 },
                        ...(a.notes.trim() ? [{ k: "Comentarios", v: a.notes.trim(), to: 3 }] : []),
                        ...(ref ? [{ k: "Referencia", v: ref.name, to: -1 }] : []),
                      ].map((row) => (
                        <div key={row.k} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[8rem_1fr_auto]">
                          <dt className="t-caption pt-0.5">{row.k}</dt>
                          <dd className="col-span-2 row-start-2 min-w-0 break-words text-fg sm:col-span-1 sm:row-start-auto">{row.v}</dd>
                          {row.to >= 0 && (
                            <button
                              type="button"
                              onClick={() => onEdit(row.to)}
                              className="link link--brand col-start-2 row-start-1 -my-2.5 inline-flex min-h-11 items-center self-start text-[0.875rem] sm:col-start-3"
                            >
                              Editar<span className="sr-only"> {row.k.toLowerCase()}</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </dl>
                    <div className="mt-5">
                      <Checkbox
                        label="Acepto que se guarden estos datos para responder mi consulta."
                        description="Solo se usan para contactarte sobre este proyecto. No se comparten."
                        checked={a.consent}
                        onChange={(e) => set("consent", e.target.checked)}
                      />
                      {errors.consent && <ErrorLine text={errors.consent} />}
                    </div>
                    {/* Campo trampa contra robots: invisible y fuera del orden de tabulación */}
                    <div className="sr-only" aria-hidden>
                      <label>
                        Sitio web
                        <input ref={honeypotRef} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                      </label>
                    </div>
                    {INTAKE_ENABLED && TURNSTILE_SITE_KEY && (
                      <div className="mt-5">
                        <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
                      </div>
                    )}
                    {submitError && (
                      <div className="mt-5 flex items-start gap-3 rounded-[var(--r-md)] bg-danger-soft px-4 py-3 text-[0.9375rem] text-fg" role="alert" data-testid="envio-error">
                        <Icon name="alert" size={18} className="mt-0.5 shrink-0 text-danger" />
                        <div className="min-w-0">
                          <p>{SUBMIT_MESSAGES[submitError]}</p>
                          {(submitError === "rate_limited" || submitError === "unavailable" || submitError === "network") && (
                            <a href={waLink(GENERAL_MESSAGE)} target="_blank" rel="noopener noreferrer" className="link link--brand mt-1 inline-flex min-h-11 items-center">
                              O escribime por WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                    {!INTAKE_ENABLED && (
                      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <p className="t-caption flex-1 basis-[16rem]">En este entorno el envío no está conectado: se muestra la experiencia sin guardar nada.</p>
                        <Button variant="ghost" size="sm" onClick={() => setPreview(true)}>
                          Previsualizar confirmación
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.section>
          </AnimatePresence>
          </>
          )}
        </div>
      </main>

      {/* 3 · Acciones: fuera del área de scroll, nunca encima del contenido */}
      {!sent && (
      <footer className="cot-bar cot-foot z-30 shrink-0 border-t border-hairline">
        <div className="mx-auto flex max-w-[60rem] items-center justify-between gap-3 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8">
          {editing ? (
            <Button variant="quiet" icon="x" onClick={onBack}>
              Cancelar cambios
            </Button>
          ) : (
            <Button variant="quiet" icon="arrowLeft" onClick={onBack} disabled={step === 0} className={step === 0 ? "invisible" : ""}>
              Atrás
            </Button>
          )}
          {isSummary ? (
            <Button size="lg" onClick={() => void submit()} loading={sending} disabled={!INTAKE_ENABLED} title={INTAKE_ENABLED ? undefined : "El envío no está conectado en este entorno"} data-testid="enviar">
              {sending ? "Enviando…" : "Enviar solicitud"}
            </Button>
          ) : (
            <Button size="lg" iconEnd="arrowRight" onClick={onContinue}>
              Continuar
            </Button>
          )}
        </div>
      </footer>
      )}

      <Dialog
        open={leaveTo !== null}
        onClose={() => setLeaveTo(null)}
        title="¿Salir del cotizador?"
        description="Las respuestas que cargaste no se guardan: si salís, se pierden."
        footer={
          <>
            <Button variant="secondary" onClick={() => setLeaveTo(null)} autoFocus>
              Seguir completando
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                const to = leaveTo;
                setLeaveTo(null);
                setA(EMPTY);
                if (to) window.location.hash = to.replace(/^#/, "");
              }}
            >
              Salir sin guardar
            </Button>
          </>
        }
      />

      <AnimatePresence>
        {preview && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gracias"
            className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto p-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: dur.base }}
            onKeyDown={(e) => e.key === "Escape" && setPreview(false)}
          >
            <div className="mc-ambient absolute inset-0" aria-hidden />
            <motion.div className="relative max-w-md text-center" initial={{ y: reduce ? 0 : 12 }} animate={{ y: 0 }} transition={{ duration: dur.slow, ease: ease.out }}>
              <Badge tone="warn">Previsualización de diseño: no se guardó ninguna solicitud</Badge>
              <div className="mt-8 flex justify-center">
                <SuccessMark size={72} />
              </div>
              <h2 id="gracias" className="t-h1 mt-8 text-fg">
                {DONE_TITLE}
              </h2>
              <p className="t-lead mt-4">{DONE_TEXT}</p>
              <div className="mt-8">
                <Button variant="secondary" onClick={() => setPreview(false)} autoFocus>
                  Volver al resumen
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  /** Saltar hacia adelante desde el indicador: solo a pasos ya recorridos, validando el actual. */
  function onContinueTo(i: number) {
    const e = validate(step, a);
    if (hasErrors(e)) {
      setErrors(e);
      revealError();
      return;
    }
    if (step === 0) {
      const p = pruneFeatures(a.features, a.solutions);
      if (p.removed.length) {
        // Si el cambio invalidó funciones, primero se revisan esas
        setA((prev) => ({ ...prev, features: p.kept }));
        setRemoved(p.removed);
        goto(2);
        return;
      }
    }
    goto(i);
  }
}

function ErrorLine({ text, id }: { text: string; id?: string }) {
  return (
    <p id={id} className="field__error mt-4" role="alert" data-step-error>
      <Icon name="alert" size={15} className="mt-[1px] shrink-0" />
      {text}
    </p>
  );
}

const DONE_TITLE = "¡Recibí tu solicitud!";
const DONE_TEXT =
  "Gracias por contarme tu idea. Voy a revisar la información que me compartiste y me pondré en contacto con vos dentro de las próximas 24 horas para conversar sobre tu proyecto.";

/** Confirmación: solo después de una respuesta exitosa del servidor. Sin datos personales. */
function Done({ headingRef }: { headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      className="cot-done text-center"
      aria-labelledby="envio-ok"
      initial={{ opacity: 0, y: reduce ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: dur.slow, ease: ease.out }}
      data-testid="envio-ok"
    >
      <div className="mx-auto max-w-[34rem]">
        <div className="flex justify-center">
          <SuccessMark size={72} />
        </div>
        <h1 id="envio-ok" ref={headingRef} tabIndex={-1} className="t-h1 mt-8 text-fg outline-none">
          {DONE_TITLE}
        </h1>
        <p className="t-lead mx-auto mt-4 max-w-[46ch]">{DONE_TEXT}</p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 min-[26rem]:flex-row">
          <ButtonLink href={href("inicio")} size="lg">
            Volver al inicio
          </ButtonLink>
          <ButtonLink href={waLink(GENERAL_MESSAGE)} size="lg" variant="quiet" external icon="whatsapp">
            Escribime por WhatsApp
          </ButtonLink>
        </div>
      </div>
    </motion.section>
  );
}
