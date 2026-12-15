/**
 * Lógica del cotizador, sin React: se puede probar con `node --test`.
 *
 * Decisiones documentadas:
 *  - Tipo de solución: selección múltiple.
 *  - «Todavía no sé» es excluyente: al elegirla se quitan las demás, y al
 *    elegir cualquier otra se quita ella. Así nunca hay una combinación
 *    contradictoria («quiero una tienda» + «no sé qué quiero»). Cada cambio
 *    devuelve un aviso para anunciarlo a lectores de pantalla.
 *  - Funcionalidades: la unión de las que corresponden a las soluciones
 *    elegidas, sin repetir las compartidas (cada función existe una sola vez
 *    en el catálogo y declara a qué soluciones aplica).
 *  - Edición desde el resumen: «Continuar» vuelve directo al resumen. Si al
 *    cambiar las soluciones alguna función elegida deja de aplicar, se quita
 *    y se lleva a la persona solo al paso de funciones, con el detalle de lo
 *    que se quitó.
 */

export type SolutionId = "web" | "gestion" | "tienda" | "portal" | "automatizacion" | "nose";

export const UNSURE: SolutionId = "nose";
export const ADVICE = "asesoramiento";

export const SOLUTIONS: { id: SolutionId; title: string; description: string }[] = [
  { id: "web", title: "Página web", description: "Presentar el negocio y recibir consultas." },
  { id: "gestion", title: "Sistema de gestión", description: "Turnos, clientes, cobros y reportes." },
  { id: "tienda", title: "Tienda o catálogo", description: "Mostrar productos y vender online." },
  { id: "portal", title: "Portal de usuarios", description: "Un espacio privado para tus clientes o alumnos." },
  { id: "automatizacion", title: "Automatización", description: "Recordatorios, avisos y tareas repetitivas." },
  { id: "nose", title: "Todavía no sé", description: "Te ayudo a definirlo con algunas preguntas." },
];

export const RUBROS = [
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

export interface Feature {
  id: string;
  label: string;
  for: SolutionId[];
}

/** Catálogo único: una función compartida aparece una sola vez. */
export const FEATURES: Feature[] = [
  { id: "galeria", label: "Galería de trabajos", for: ["web"] },
  { id: "contacto", label: "Formulario de contacto", for: ["web"] },
  { id: "whatsapp", label: "Botón de WhatsApp", for: ["web", "tienda"] },
  { id: "mapa", label: "Mapa y horarios", for: ["web"] },
  { id: "idiomas", label: "Varios idiomas", for: ["web", "tienda"] },
  { id: "turnos", label: "Turnos y agenda", for: ["gestion"] },
  { id: "fichas", label: "Fichas de clientes", for: ["gestion"] },
  { id: "cuotas", label: "Cuotas y membresías", for: ["gestion", "portal"] },
  { id: "pagos", label: "Pagos online con Mercado Pago", for: ["gestion", "tienda", "portal"] },
  { id: "reportes", label: "Reportes y exportación", for: ["gestion"] },
  { id: "recordatorios", label: "Recordatorios por WhatsApp o correo", for: ["gestion", "automatizacion"] },
  { id: "catalogo", label: "Catálogo con filtros", for: ["tienda"] },
  { id: "carrito", label: "Carrito y pedidos", for: ["tienda"] },
  { id: "stock", label: "Control de stock", for: ["tienda"] },
  { id: "acceso", label: "Acceso con usuario", for: ["portal"] },
  { id: "historial", label: "Historial personal", for: ["portal"] },
  { id: "comprobantes", label: "Descarga de comprobantes", for: ["portal"] },
  { id: "exclusivo", label: "Contenido exclusivo", for: ["portal"] },
  { id: "vencimientos", label: "Avisos de vencimiento", for: ["automatizacion"] },
  { id: "integraciones", label: "Conexión con otras herramientas", for: ["automatizacion"] },
  // Para quien todavía no sabe: necesidades en lugar de funciones técnicas
  { id: "reservas", label: "Que mis clientes puedan reservar", for: ["nose"] },
  { id: "cobrar", label: "Cobrar online", for: ["nose"] },
  { id: "ordenar", label: "Ordenar la información del negocio", for: ["nose"] },
  { id: "presencia", label: "Tener presencia en internet", for: ["nose"] },
];

export const STEPS = ["Solución", "Rubro", "Funciones", "Contacto", "Resumen"] as const;
export const SUMMARY = STEPS.length - 1;

export interface Answers {
  solutions: SolutionId[];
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

export const EMPTY: Answers = {
  solutions: [],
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

const title = (id: SolutionId) => SOLUTIONS.find((s) => s.id === id)?.title ?? id;

/** Marca o desmarca una solución respetando la exclusividad de «Todavía no sé». */
export function toggleSolution(current: SolutionId[], id: SolutionId): { next: SolutionId[]; note?: string } {
  if (current.includes(id)) return { next: current.filter((s) => s !== id) };
  if (id === UNSURE) {
    const others = current.filter((s) => s !== UNSURE);
    return {
      next: [UNSURE],
      note: others.length ? `Elegiste «${title(UNSURE)}»: se quitaron las otras opciones.` : undefined,
    };
  }
  const hadUnsure = current.includes(UNSURE);
  const next = [...current.filter((s) => s !== UNSURE), id];
  // Orden estable, el del catálogo
  next.sort((a, b) => SOLUTIONS.findIndex((s) => s.id === a) - SOLUTIONS.findIndex((s) => s.id === b));
  return { next, note: hadUnsure ? `Se quitó «${title(UNSURE)}» porque elegiste una opción concreta.` : undefined };
}

/** Funciones disponibles para las soluciones elegidas, sin duplicados. */
export function featuresFor(solutions: SolutionId[]): Feature[] {
  const active = solutions.length ? solutions : [UNSURE];
  return FEATURES.filter((f) => f.for.some((s) => active.includes(s)));
}

export const featureLabel = (id: string) =>
  id === ADVICE ? "Prefiero que me asesores" : (FEATURES.find((f) => f.id === id)?.label ?? id);

/** Quita las funciones que ya no corresponden a las soluciones elegidas. */
export function pruneFeatures(selected: string[], solutions: SolutionId[]): { kept: string[]; removed: string[] } {
  const allowed = new Set(featuresFor(solutions).map((f) => f.id));
  allowed.add(ADVICE);
  return {
    kept: selected.filter((f) => allowed.has(f)),
    removed: selected.filter((f) => !allowed.has(f)),
  };
}

export function validate(step: number, a: Answers): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0 && a.solutions.length === 0) e.solutions = "Elegí al menos una opción. Si no lo tenés claro, elegí «Todavía no sé».";
  if (step === 1 && !a.rubro) e.rubro = "Elegí el rubro más parecido al tuyo.";
  if (step === 1 && a.rubro === "Otro" && !a.rubroOtro.trim()) e.rubroOtro = "Contame brevemente a qué se dedica tu negocio.";
  if (step === 3) {
    if (!a.name.trim()) e.name = "Necesito tu nombre para responderte.";
    if (a.channel === "email" && !/^\S+@\S+\.\S+$/.test(a.contact.trim())) e.contact = "Revisá el correo: falta la @ o el dominio.";
    if (a.channel === "whatsapp" && a.contact.replace(/\D/g, "").length < 8) e.contact = "Ingresá un número con código de área, por ejemplo 11 2345 6789.";
  }
  if (step === SUMMARY && !a.consent) e.consent = "Necesito tu consentimiento para guardar estos datos y contactarte.";
  return e;
}

export const hasErrors = (e: Record<string, string>) => Object.values(e).some(Boolean);

/**
 * A dónde lleva «Continuar».
 *  - Recorrido normal: al paso siguiente.
 *  - Editando desde el resumen: de vuelta al resumen, salvo que el cambio de
 *    soluciones haya invalidado funciones elegidas; en ese caso, al paso de
 *    funciones (y solo a ese) para revisarlas.
 */
export function nextStep(step: number, editing: boolean, removedFeatures: string[] = []): number {
  if (!editing) return Math.min(step + 1, SUMMARY);
  if (step === 0 && removedFeatures.length > 0) return 2;
  return SUMMARY;
}
