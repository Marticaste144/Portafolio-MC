import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { projects } from "../../data/projects";
import { dur, ease } from "../motion";
import { href } from "../router";
import { Button, ButtonLink, ThemeToggle } from "../ui/Controls";
import { Badge, Stepper, SuccessMark } from "../ui/Feedback";
import { ChoiceCard, Checkbox, TextArea, TextField } from "../ui/Forms";
import { Icon, type IconName } from "../ui/Icon";
import { Logo } from "../ui/Logo";

const STEPS = ["Solución", "Rubro", "Funciones", "Contacto", "Resumen"];

const SOLUTIONS: { id: string; title: string; description: string; icon: IconName }[] = [
  { id: "web", title: "Página web", description: "Presentar el negocio y recibir consultas.", icon: "globe" },
  { id: "gestion", title: "Sistema de gestión", description: "Turnos, clientes, cobros y reportes.", icon: "layers" },
  { id: "tienda", title: "Tienda o catálogo", description: "Mostrar productos y vender online.", icon: "wallet" },
  { id: "portal", title: "Portal de usuarios", description: "Un espacio privado para tus clientes o alumnos.", icon: "users" },
  { id: "automatizacion", title: "Automatización", description: "Recordatorios, avisos y tareas repetitivas.", icon: "refresh" },
  { id: "nose", title: "Todavía no sé", description: "Te ayudo a definirlo con algunas preguntas.", icon: "info" },
];

const RUBROS = [
  "Belleza y estética",
  "Peluquería o barbería",
  "Salud y consultorios",
  "Pilates, yoga y bienestar",
  "Deportes y gimnasios",
  "Educación",
  "Comercio",
  "Gastronomía",
  "Servicios profesionales",
  "Inmobiliaria",
  "Turismo y alojamiento",
  "Otro",
];

const FEATURES: Record<string, string[]> = {
  web: ["Galería de trabajos", "Formulario de contacto", "Botón de WhatsApp", "Mapa y horarios", "Varios idiomas"],
  gestion: ["Turnos y agenda", "Fichas de clientes", "Cuotas y membresías", "Pagos con Mercado Pago", "Reportes y exportación", "Recordatorios por WhatsApp o correo"],
  tienda: ["Catálogo con filtros", "Carrito y pedidos", "Pagos online", "Control de stock"],
  portal: ["Acceso con usuario", "Historial personal", "Descarga de comprobantes", "Contenido exclusivo"],
  automatizacion: ["Recordatorios automáticos", "Avisos de vencimiento", "Integración con otras herramientas"],
  nose: ["Que mis clientes puedan reservar", "Cobrar online", "Ordenar la información del negocio", "Tener presencia en internet"],
};

interface Answers {
  solution: string;
  rubro: string;
  rubroOtro: string;
  features: string[];
  name: string;
  business: string;
  channel: "whatsapp" | "email";
  contact: string;
  notes: string;
  consent: boolean;
}

const EMPTY: Answers = {
  solution: "",
  rubro: "",
  rubroOtro: "",
  features: [],
  name: "",
  business: "",
  channel: "whatsapp",
  contact: "",
  notes: "",
  consent: false,
};

function validate(step: number, a: Answers): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0 && !a.solution) e.solution = "Elegí una opción para continuar. Si no lo tenés claro, elegí «Todavía no sé».";
  if (step === 1 && !a.rubro) e.rubro = "Elegí el rubro más parecido al tuyo.";
  if (step === 1 && a.rubro === "Otro" && !a.rubroOtro.trim()) e.rubroOtro = "Contame brevemente a qué se dedica tu negocio.";
  if (step === 3) {
    if (!a.name.trim()) e.name = "Necesito tu nombre para responderte.";
    if (a.channel === "email" && !/^\S+@\S+\.\S+$/.test(a.contact)) e.contact = "Revisá el correo: falta la @ o el dominio.";
    if (a.channel === "whatsapp" && a.contact.replace(/\D/g, "").length < 8) e.contact = "Ingresá un número con código de área, por ejemplo 11 2345 6789.";
  }
  if (step === 4 && !a.consent) e.consent = "Necesito tu consentimiento para guardar estos datos y contactarte.";
  return e;
}

export function Cotizador({ refId }: { refId: string | null }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [a, setA] = useState<Answers>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ref, setRef] = useState(() => projects.find((p) => p.id === refId) ?? null);
  const [preview, setPreview] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [step, reduce]);

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => {
    setA((prev) => ({ ...prev, [k]: v }));
    if (errors[k as string]) setErrors((prev) => ({ ...prev, [k as string]: "" }));
  };

  const go = (to: number) => {
    if (to > step) {
      const e = validate(step, a);
      if (Object.values(e).some(Boolean)) {
        setErrors(e);
        return;
      }
    }
    setErrors({});
    setDir(to > step ? 1 : -1);
    setStep(to);
  };

  const features = FEATURES[a.solution] ?? FEATURES.nose;
  const solution = SOLUTIONS.find((s) => s.id === a.solution);

  const titles = [
    "¿Qué te gustaría construir?",
    "¿A qué se dedica tu negocio?",
    "¿Qué debería poder hacer?",
    "¿Cómo te contacto?",
    "Revisá tu solicitud",
  ];
  const subtitles = [
    "Elegí la opción más cercana. Los detalles los vemos en una charla.",
    "Así te muestro funciones que suelen servir en tu rubro.",
    "Marcá todo lo que te interese. Nada es definitivo.",
    "Solo lo necesario para responderte.",
    "Podés volver a cualquier paso para cambiar algo.",
  ];

  return (
    <div className="mc-ambient min-h-[100dvh]">
      <header className="mx-auto flex max-w-[52rem] items-center justify-between px-5 pt-6 sm:px-8">
        <a href={href("portada")} aria-label="MC, volver al inicio" className="-m-2 rounded-full p-2">
          <Logo size={19} labelled={false} />
        </a>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ButtonLink href={href("portada")} variant="quiet" size="sm">
            Salir
          </ButtonLink>
        </div>
      </header>

      <main className="mx-auto max-w-[52rem] px-5 pt-10 pb-36 sm:px-8 sm:pt-14">
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Badge tone="brand">Vista demostrativa: no se envía ni se guarda nada</Badge>
          {ref && (
            <span className="badge badge--plain gap-1.5 pr-1">
              Referencia: {ref.title}
              <button type="button" onClick={() => setRef(null)} aria-label="Quitar referencia" className="grid size-5 place-items-center rounded-full hover:text-fg">
                <Icon name="x" size={12} />
              </button>
            </span>
          )}
        </div>

        <Stepper steps={STEPS} current={step} onStepClick={(i) => go(i)} />

        <div className="relative mt-12">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.section
              key={step}
              custom={dir}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 28, filter: reduce ? "none" : "blur(2px)" }),
                center: { opacity: 1, x: 0, filter: "blur(0px)" },
                exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -20, filter: reduce ? "none" : "blur(2px)" }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: dur.slow * 0.8, ease: ease.out }}
              aria-labelledby="paso-titulo"
            >
              <h1 id="paso-titulo" ref={headingRef} tabIndex={-1} className="t-h1 text-fg outline-none">
                {titles[step]}
              </h1>
              <p className="t-lead mt-3">{subtitles[step]}</p>

              <div className="mt-8">
                {step === 0 && (
                  <fieldset>
                    <legend className="sr-only">Tipo de solución</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {SOLUTIONS.map((s) => (
                        <ChoiceCard
                          key={s.id}
                          name="solution"
                          type="radio"
                          title={s.title}
                          description={s.description}
                          icon={s.icon}
                          checked={a.solution === s.id}
                          onChange={() => {
                            set("solution", s.id);
                            set("features", []);
                          }}
                        />
                      ))}
                    </div>
                    {errors.solution && <ErrorLine text={errors.solution} />}
                  </fieldset>
                )}

                {step === 1 && (
                  <fieldset>
                    <legend className="sr-only">Rubro</legend>
                    <div className="flex flex-wrap gap-2">
                      {RUBROS.map((r) => (
                        <label key={r} className="choice !rounded-full !px-4 !py-2.5">
                          <input type="radio" name="rubro" className="sr-only" checked={a.rubro === r} onChange={() => set("rubro", r)} />
                          <span className="text-[0.9375rem] font-medium text-fg">{r}</span>
                        </label>
                      ))}
                    </div>
                    {errors.rubro && <ErrorLine text={errors.rubro} />}
                    <AnimatePresence initial={false}>
                      {a.rubro === "Otro" && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6, transition: { duration: dur.fast } }}
                          transition={{ duration: dur.base, ease: ease.out }}
                          className="mt-6 max-w-md"
                        >
                          <TextField label="¿Cuál es tu rubro?" value={a.rubroOtro} onChange={(e) => set("rubroOtro", e.target.value)} error={errors.rubroOtro} placeholder="Por ejemplo: taller de cerámica" autoFocus />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </fieldset>
                )}

                {step === 2 && (
                  <fieldset>
                    <legend className="sr-only">Funcionalidades</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {features.map((f) => (
                        <ChoiceCard
                          key={f}
                          type="checkbox"
                          title={f}
                          checked={a.features.includes(f)}
                          onChange={(e) => set("features", e.target.checked ? [...a.features, f] : a.features.filter((x) => x !== f))}
                        />
                      ))}
                      <ChoiceCard
                        type="checkbox"
                        title="Prefiero que me asesores"
                        description="Conversamos y te propongo lo que tenga sentido."
                        checked={a.features.includes("Asesoramiento")}
                        onChange={(e) => set("features", e.target.checked ? [...a.features, "Asesoramiento"] : a.features.filter((x) => x !== "Asesoramiento"))}
                      />
                    </div>
                    <p className="t-caption mt-4" aria-live="polite">
                      {a.features.length === 0 ? "Podés seguir sin marcar nada." : `${a.features.length} ${a.features.length === 1 ? "opción elegida" : "opciones elegidas"}.`}
                    </p>
                  </fieldset>
                )}

                {step === 3 && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <TextField label="Nombre" autoComplete="name" value={a.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
                    <TextField label="Nombre del negocio" optional autoComplete="organization" value={a.business} onChange={(e) => set("business", e.target.value)} />
                    <fieldset className="sm:col-span-2">
                      <legend className="t-label mb-2">¿Por dónde preferís que te escriba?</legend>
                      <div className="flex flex-wrap gap-x-6 gap-y-3">
                        <Checkbox type="radio" name="channel" label="WhatsApp" checked={a.channel === "whatsapp"} onChange={() => (set("channel", "whatsapp"), set("contact", ""))} />
                        <Checkbox type="radio" name="channel" label="Correo electrónico" checked={a.channel === "email"} onChange={() => (set("channel", "email"), set("contact", ""))} />
                      </div>
                    </fieldset>
                    <div className="sm:col-span-2">
                      <TextField
                        key={a.channel}
                        label={a.channel === "whatsapp" ? "Número de WhatsApp" : "Correo electrónico"}
                        type={a.channel === "whatsapp" ? "tel" : "email"}
                        inputMode={a.channel === "whatsapp" ? "tel" : "email"}
                        autoComplete={a.channel === "whatsapp" ? "tel" : "email"}
                        hint={a.channel === "whatsapp" ? "Con código de área, sin 0 ni 15." : undefined}
                        value={a.contact}
                        onChange={(e) => set("contact", e.target.value)}
                        error={errors.contact}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <TextArea label="¿Algo más que quieras contarme?" optional value={a.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Por ejemplo: hoy tomo los turnos por WhatsApp y se me mezclan." />
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <dl className="divide-y divide-hairline border-y border-hairline">
                      {[
                        { k: "Solución", v: solution?.title ?? "", to: 0 },
                        { k: "Rubro", v: a.rubro === "Otro" ? a.rubroOtro : a.rubro, to: 1 },
                        { k: "Funciones", v: a.features.length ? a.features.join(", ") : "Sin preferencias por ahora", to: 2 },
                        { k: "Contacto", v: [a.name, a.business, a.contact].filter(Boolean).join(" · "), to: 3 },
                        ...(ref ? [{ k: "Referencia", v: ref.title, to: -1 }] : []),
                      ].map((row) => (
                        <div key={row.k} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-4 sm:grid-cols-[8rem_1fr_auto]">
                          <dt className="t-caption pt-0.5">{row.k}</dt>
                          <dd className="col-span-2 row-start-2 text-fg sm:col-span-1 sm:row-start-auto">{row.v}</dd>
                          {row.to >= 0 && (
                            <button type="button" onClick={() => go(row.to)} className="link link--brand col-start-2 row-start-1 self-start text-[0.875rem] sm:col-start-3">
                              Editar<span className="sr-only"> {row.k.toLowerCase()}</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </dl>
                    <div className="mt-6">
                      <Checkbox
                        label="Acepto que se guarden estos datos para responder mi consulta."
                        description="Solo se usan para contactarte sobre este proyecto. No se comparten."
                        checked={a.consent}
                        onChange={(e) => set("consent", e.target.checked)}
                      />
                      {errors.consent && <ErrorLine text={errors.consent} />}
                    </div>
                  </div>
                )}
              </div>
            </motion.section>
          </AnimatePresence>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-6">
            <Button variant="quiet" icon="arrowLeft" onClick={() => go(step - 1)} disabled={step === 0} className={step === 0 ? "invisible" : ""}>
              Atrás
            </Button>
            {step < STEPS.length - 1 ? (
              <Button size="lg" iconEnd="arrowRight" onClick={() => go(step + 1)}>
                Continuar
              </Button>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button variant="ghost" onClick={() => setPreview(true)}>
                  Previsualizar confirmación
                </Button>
                <Button size="lg" disabled title="El envío se implementa en el Bloque 4">
                  Enviar solicitud
                </Button>
              </div>
            )}
          </div>
          {step === STEPS.length - 1 && <p className="t-caption mt-3 text-right">El envío real y la protección contra spam se implementan en el Bloque 4.</p>}
        </div>
      </main>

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
            <motion.div
              className="relative max-w-md text-center"
              initial={{ y: reduce ? 0 : 12 }}
              animate={{ y: 0 }}
              transition={{ duration: dur.slow, ease: ease.out }}
            >
              <Badge tone="warn">Previsualización de diseño: no se guardó ninguna solicitud</Badge>
              <div className="mt-8 flex justify-center">
                <SuccessMark size={72} />
              </div>
              <h2 id="gracias" className="t-h1 mt-8 text-fg">
                ¡Gracias por confiar en mi trabajo!
              </h2>
              <p className="t-lead mt-4">
                Recibí tu solicitud. En menos de 24 horas me pondré en contacto con vos para conversar sobre tu proyecto y preparar una propuesta personalizada.
              </p>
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
}

function ErrorLine({ text }: { text: string }) {
  return (
    <p className="field__error mt-4" role="alert">
      <Icon name="alert" size={15} className="mt-[1px] shrink-0" />
      {text}
    </p>
  );
}
