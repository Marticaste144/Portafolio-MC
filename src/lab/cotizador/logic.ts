/**
 * Lógica del cotizador, sin React: se puede probar con `node --test`.
 *
 * Decisiones documentadas:
 *  - Tipo de solución y rubro: selección múltiple.
 *  - «Todavía no sé» es excluyente: al elegirla se quitan las demás, y al
 *    elegir cualquier otra se quita ella. Cada cambio devuelve un aviso para
 *    anunciarlo a lectores de pantalla.
 *  - Funciones: cada una existe una sola vez en el catálogo y declara a qué
 *    soluciones aplica. Se agrupan por solución elegida; una función
 *    compartida aparece solo en el primer grupo que le corresponde.
 *  - Prioridad: dentro de cada grupo primero van las funciones más útiles
 *    para los rubros elegidos; el resto queda a un clic («Ver más»). Lo ya
 *    marcado siempre está a la vista.
 *  - «Quiero que me asesores» no contradice nada: se puede combinar con
 *    funciones marcadas, que quedan como punto de partida.
 *  - Edición desde el resumen: «Continuar» vuelve directo al resumen. Si al
 *    cambiar las soluciones alguna función elegida deja de aplicar, se quita
 *    y se lleva a la persona solo al paso de funciones, con el detalle.
 */

export type SolutionId = "web" | "gestion" | "tienda" | "portal" | "automatizacion" | "nose";

export const UNSURE: SolutionId = "nose";
export const ADVICE = "asesoramiento";

export const SOLUTIONS: { id: SolutionId; title: string; description: string; group: string }[] = [
  { id: "web", title: "Página web", description: "Presentar el negocio y recibir consultas.", group: "Para tu página web" },
  { id: "gestion", title: "Sistema de gestión", description: "Turnos, clientes, cobros y reportes.", group: "Para organizar el negocio" },
  { id: "tienda", title: "Tienda online", description: "Mostrar productos y vender por internet.", group: "Para vender online" },
  { id: "portal", title: "Portal para clientes", description: "Un espacio privado para tus clientes o alumnos.", group: "Para tus clientes" },
  { id: "automatizacion", title: "Automatización", description: "Recordatorios, avisos y tareas repetitivas.", group: "Para ahorrar tiempo" },
  { id: "nose", title: "Todavía no sé", description: "Te ayudo a definirlo con algunas preguntas.", group: "¿Qué te gustaría resolver?" },
];

/** Etiquetas internas para priorizar funciones según el rubro. */
export type RubroTag = "turnos" | "clases" | "salud" | "venta" | "servicios" | "equipo";

export const RUBROS: { id: string; label: string; tags: RubroTag[] }[] = [
  { id: "belleza", label: "Belleza y estética", tags: ["turnos", "servicios"] },
  { id: "peluqueria", label: "Peluquería o barbería", tags: ["turnos", "servicios", "equipo"] },
  { id: "salud", label: "Salud y consultorios", tags: ["turnos", "salud", "equipo"] },
  { id: "bienestar", label: "Pilates, yoga y bienestar", tags: ["clases", "turnos"] },
  { id: "deporte", label: "Deportes y gimnasios", tags: ["clases"] },
  { id: "educacion", label: "Educación y cursos", tags: ["clases"] },
  { id: "comercio", label: "Comercio", tags: ["venta"] },
  { id: "gastronomia", label: "Gastronomía", tags: ["venta", "servicios"] },
  { id: "profesionales", label: "Servicios profesionales", tags: ["turnos", "servicios"] },
  { id: "oficios", label: "Oficios y reparaciones", tags: ["servicios"] },
  { id: "inmobiliaria", label: "Inmobiliaria", tags: ["servicios"] },
  { id: "turismo", label: "Turismo y alojamiento", tags: ["turnos", "venta"] },
  { id: "otro", label: "Otro", tags: [] },
];

export const OTHER_RUBRO = "otro";

export interface Feature {
  id: string;
  label: string;
  /** Aclaración breve y opcional, en lenguaje simple */
  description?: string;
  for: SolutionId[];
  /** Útil para casi cualquier negocio de ese tipo */
  core?: boolean;
  /** Rubros donde suele ser especialmente útil */
  tags?: RubroTag[];
}

/** Catálogo único: una función compartida aparece una sola vez. */
export const FEATURES: Feature[] = [
  // Página web
  { id: "presentacion", label: "Presentación del negocio", description: "Quiénes son, qué hacen y cómo contactarlos.", for: ["web"], core: true },
  { id: "servicios-precios", label: "Servicios y precios", for: ["web"], core: true, tags: ["servicios", "turnos", "clases"] },
  { id: "galeria", label: "Galería de fotos y videos", for: ["web"], tags: ["servicios", "venta"] },
  { id: "formularios", label: "Formularios de contacto o inscripción", for: ["web"], core: true, tags: ["clases"] },
  { id: "whatsapp", label: "Botón para escribir por WhatsApp", for: ["web", "tienda"], core: true },
  { id: "ubicacion", label: "Ubicación y horarios de atención", for: ["web"], core: true, tags: ["turnos", "salud"] },
  { id: "idiomas", label: "Versión en otros idiomas", for: ["web", "tienda"] },
  { id: "opiniones", label: "Opiniones de clientes", description: "Reseñas reales que cargás vos o que se enlazan.", for: ["web"], tags: ["servicios"] },
  { id: "faq", label: "Preguntas frecuentes", for: ["web"], tags: ["salud", "clases"] },
  { id: "novedades", label: "Novedades y promociones", for: ["web", "tienda"], tags: ["venta"] },
  { id: "contenidos", label: "Editar textos e imágenes por tu cuenta", description: "Sin depender de nadie para cada cambio.", for: ["web", "tienda"] },
  { id: "equipo", label: "Presentación del equipo", for: ["web"], tags: ["equipo", "salud"] },
  { id: "catalogo-consulta", label: "Catálogo para consultar", description: "Productos o servicios a la vista, sin compra online.", for: ["web"], tags: ["venta"] },

  // Sistema de gestión
  { id: "clientes", label: "Registro de clientes", for: ["gestion"], core: true },
  { id: "agenda", label: "Agenda y turnos", for: ["gestion"], core: true, tags: ["turnos", "salud"] },
  { id: "asistencia", label: "Control de asistencia", for: ["gestion"], tags: ["clases"] },
  { id: "pagos-registro", label: "Registro de pagos", for: ["gestion"], core: true },
  { id: "cuotas", label: "Cuotas y membresías", for: ["gestion"], tags: ["clases"] },
  { id: "presupuestos", label: "Presupuestos para tus clientes", for: ["gestion"], tags: ["servicios"] },
  { id: "stock", label: "Control de stock", for: ["gestion", "tienda"], tags: ["venta"] },
  { id: "personal", label: "Personal y profesionales", for: ["gestion"], tags: ["equipo", "salud"] },
  { id: "disponibilidad", label: "Horarios y disponibilidad", for: ["gestion"], tags: ["turnos", "clases", "equipo"] },
  { id: "roles", label: "Accesos con distintos permisos", description: "Por ejemplo: dueña, recepción y profesionales.", for: ["gestion"], tags: ["equipo"] },
  { id: "finanzas", label: "Ingresos y gastos", for: ["gestion"] },
  { id: "reportes", label: "Reportes", description: "Resúmenes por período, sede o profesional.", for: ["gestion"] },
  { id: "fichas", label: "Fichas personalizadas", description: "Los datos que tu rubro necesita registrar de cada cliente.", for: ["gestion"], tags: ["salud", "turnos"] },
  { id: "sucursales", label: "Varias sedes o sucursales", for: ["gestion"] },
  { id: "importar", label: "Importar y exportar datos", description: "Por ejemplo, desde o hacia Excel.", for: ["gestion"] },
  { id: "tareas", label: "Seguimiento de trabajos o tareas", for: ["gestion"], tags: ["servicios"] },
  { id: "archivos", label: "Documentos y archivos", for: ["gestion"], tags: ["salud", "servicios"] },

  // Tienda online
  { id: "catalogo", label: "Catálogo con búsqueda y filtros", for: ["tienda"], core: true },
  { id: "carrito", label: "Carrito de compras", for: ["tienda"], core: true },
  { id: "pagos-online", label: "Pagos online", description: "Con Mercado Pago u otro medio disponible.", for: ["tienda"], core: true },
  { id: "pedidos", label: "Gestión de pedidos", for: ["tienda"], core: true },
  { id: "envios", label: "Envíos y retiros", for: ["tienda"], tags: ["venta"] },
  { id: "descuentos", label: "Descuentos y cupones", for: ["tienda"] },
  { id: "variantes", label: "Variantes de producto", description: "Talles, colores o tamaños.", for: ["tienda"], tags: ["venta"] },
  { id: "digitales", label: "Productos digitales", description: "Archivos o cursos que se descargan después de pagar.", for: ["tienda"], tags: ["clases"] },
  { id: "agotados", label: "Productos disponibles y agotados", for: ["tienda"] },
  { id: "consultas-producto", label: "Consultas sobre productos", for: ["tienda"] },

  // Portal para clientes
  { id: "cuenta", label: "Cuenta personal para cada cliente", for: ["portal"], core: true },
  { id: "reservas", label: "Reserva de turnos o clases", for: ["portal"], core: true, tags: ["turnos", "clases"] },
  { id: "reprogramar", label: "Cancelar o reprogramar", for: ["portal"], tags: ["turnos", "clases"] },
  { id: "actividad", label: "Consulta de turnos, clases, compras o servicios anteriores", for: ["portal"], core: true },
  { id: "cuotas-portal", label: "Consulta y pago de cuotas", for: ["portal"], tags: ["clases"] },
  { id: "comprobantes", label: "Carga de comprobantes de pago", for: ["portal"], tags: ["clases"] },
  { id: "recibos", label: "Descarga de recibos", for: ["portal"] },
  { id: "material", label: "Acceso a videos, documentos o material privado", for: ["portal"], tags: ["clases"] },
  { id: "notificaciones", label: "Notificaciones", description: "Avisos dentro del portal o en el celular.", for: ["portal"] },
  { id: "recuperar", label: "Recuperación de clases", for: ["portal"], tags: ["clases"] },
  { id: "datos", label: "Actualización de datos personales", for: ["portal"] },
  { id: "documentos", label: "Documentos personales", description: "Por ejemplo, estudios, contratos o certificados.", for: ["portal"], tags: ["salud"] },
  { id: "solicitudes", label: "Seguimiento de solicitudes", for: ["portal"], tags: ["servicios"] },

  // Automatización
  { id: "recordatorio-turnos", label: "Recordatorios de turnos", for: ["automatizacion"], core: true, tags: ["turnos", "salud"] },
  { id: "recordatorio-pagos", label: "Recordatorios de pago", for: ["automatizacion"], core: true, tags: ["clases"] },
  { id: "whatsapp-auto", label: "Mensajes automáticos por WhatsApp", description: "Por la vía oficial de WhatsApp Business. Requiere verificar la cuenta del negocio.", for: ["automatizacion"] },
  { id: "correos", label: "Correos automáticos", for: ["automatizacion"], core: true },
  { id: "confirmacion-reserva", label: "Confirmación de reservas", for: ["automatizacion"], tags: ["turnos"] },
  { id: "confirmacion-pago", label: "Confirmación de pagos", for: ["automatizacion"], tags: ["venta", "clases"] },
  { id: "asistente", label: "Asistente para consultas frecuentes", description: "El alcance se define juntos; lo complejo sigue en manos de una persona.", for: ["automatizacion"] },
  { id: "programadas", label: "Tareas programadas", description: "Por ejemplo, cierres mensuales o copias de seguridad.", for: ["automatizacion"] },
  { id: "integraciones", label: "Conexión con otras herramientas", description: "Se evalúa según la herramienta y lo que permita.", for: ["automatizacion"] },
  { id: "vencimientos", label: "Avisos de vencimientos", for: ["automatizacion"], tags: ["clases"] },
  { id: "administrativo", label: "Automatizar tareas administrativas", description: "Lo repetitivo que hoy hacés a mano.", for: ["automatizacion"] },

  // Para quien todavía no sabe: necesidades en lugar de funciones
  { id: "n-presencia", label: "Que me encuentren en internet", for: ["nose"], core: true },
  { id: "n-reservas", label: "Que mis clientes reserven solos", for: ["nose"], core: true, tags: ["turnos", "clases"] },
  { id: "n-ordenar", label: "Tener clientes, turnos y pagos en un solo lugar", for: ["nose"], core: true },
  { id: "n-cobrar", label: "Cobrar online", for: ["nose"], core: true },
  { id: "n-vender", label: "Vender productos por internet", for: ["nose"], tags: ["venta"] },
  { id: "n-avisos", label: "Dejar de mandar recordatorios a mano", for: ["nose"], tags: ["turnos", "clases"] },
  { id: "n-acceso", label: "Que mis clientes vean su información", for: ["nose"], tags: ["clases", "salud"] },
  { id: "n-tiempo", label: "Ahorrar tiempo en tareas administrativas", for: ["nose"] },
];

/** Cuántas funciones se muestran por grupo antes de «Ver más». */
export const VISIBLE_PER_GROUP = 6;

export const STEPS = ["Solución", "Rubro", "Funciones", "Contacto", "Resumen"] as const;
export const SUMMARY = STEPS.length - 1;

export interface Answers {
  solutions: SolutionId[];
  rubros: string[];
  rubroOtro: string;
  features: string[];
  /** Necesidades que no están en la lista, con palabras propias */
  otherNeeds: string;
  name: string;
  business: string;
  channel: "whatsapp" | "email";
  contact: string;
  notes: string;
  consent: boolean;
}

export const EMPTY: Answers = {
  solutions: [],
  rubros: [],
  rubroOtro: "",
  features: [],
  otherNeeds: "",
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

/** Marca o desmarca un valor en una lista, sin duplicados. */
export const toggleIn = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

const activeSolutions = (solutions: SolutionId[]) => (solutions.length ? solutions : [UNSURE]);

/** Funciones disponibles para las soluciones elegidas, sin duplicados. */
export function featuresFor(solutions: SolutionId[]): Feature[] {
  const active = activeSolutions(solutions);
  return FEATURES.filter((f) => f.for.some((s) => active.includes(s)));
}

const tagsOf = (rubros: string[]) => new Set(rubros.flatMap((r) => RUBROS.find((x) => x.id === r)?.tags ?? []));

/** Relevancia de una función para los rubros elegidos (mayor primero). */
export function relevance(f: Feature, rubros: string[]): number {
  const tags = tagsOf(rubros);
  const match = (f.tags ?? []).filter((t) => tags.has(t)).length;
  return (f.core ? 2 : 0) + match * 3;
}

export interface FeatureGroup {
  solution: SolutionId;
  title: string;
  /** Todas las funciones del grupo, ordenadas por relevancia */
  items: Feature[];
  /** Las que se muestran sin abrir «Ver más» */
  primary: Feature[];
  /** Las que quedan detrás de «Ver más» */
  more: Feature[];
}

/**
 * Funciones agrupadas por solución elegida, sin repetir las compartidas, con
 * las más relevantes primero. Lo ya elegido nunca queda escondido.
 */
export function groupedFeatures(solutions: SolutionId[], rubros: string[], selected: string[] = []): FeatureGroup[] {
  const active = SOLUTIONS.map((s) => s.id).filter((id) => activeSolutions(solutions).includes(id));
  const seen = new Set<string>();
  return active.map((sol) => {
    const items = FEATURES.map((f, i) => ({ f, i }))
      .filter(({ f }) => f.for.includes(sol) && !seen.has(f.id))
      .sort((a, b) => relevance(b.f, rubros) - relevance(a.f, rubros) || a.i - b.i)
      .map(({ f }) => f);
    items.forEach((f) => seen.add(f.id));
    const top = new Set(items.slice(0, VISIBLE_PER_GROUP).map((f) => f.id));
    const primary = items.filter((f) => top.has(f.id) || selected.includes(f.id));
    const more = items.filter((f) => !primary.includes(f));
    return { solution: sol, title: SOLUTIONS.find((s) => s.id === sol)!.group, items, primary, more };
  });
}

export const featureLabel = (id: string) =>
  id === ADVICE ? "Quiero que me asesores" : (FEATURES.find((f) => f.id === id)?.label ?? id);

export const rubroLabel = (id: string) => RUBROS.find((r) => r.id === id)?.label ?? id;

/** Quita las funciones que ya no corresponden a las soluciones elegidas. */
export function pruneFeatures(selected: string[], solutions: SolutionId[]): { kept: string[]; removed: string[] } {
  const allowed = new Set(featuresFor(solutions).map((f) => f.id));
  allowed.add(ADVICE);
  return {
    kept: selected.filter((f) => allowed.has(f)),
    removed: selected.filter((f) => !allowed.has(f)),
  };
}

/**
 * Límites de cada campo. Son los mismos que aplican el servidor y la base
 * (supabase/migrations/*_solicitudes.sql): ningún texto se recorta en silencio.
 */
export const LIMITS = {
  name: 120,
  business: 160,
  email: 254,
  phoneMin: 8,
  phoneMax: 15,
  rubroOtro: 120,
  otherNeeds: 2000,
  notes: 2000,
} as const;

/** Mismo criterio que la base: algo@dominio.tld, sin espacios. */
export const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;

/**
 * Número de WhatsApp en formato internacional, solo dígitos (E.164 sin «+»).
 * Acepta espacios, guiones, paréntesis, puntos y el prefijo «+» o «00».
 * No asume país: cualquier número de 8 a 15 dígitos es válido.
 */
export function normalizeWhatsapp(raw: string): string {
  const t = raw.trim();
  const digits = t.replace(/\D/g, "");
  return t.startsWith("00") ? digits.slice(2) : digits;
}

/** Error del dato de contacto según el canal, o null si es válido. */
export function contactError(channel: Answers["channel"], raw: string): string | null {
  const v = raw.trim();
  if (channel === "email") {
    if (!v) return "Necesito un correo para responderte.";
    if (v.length > LIMITS.email) return "El correo es demasiado largo. Revisalo.";
    if (!EMAIL_RE.test(v)) return "Revisá el correo: falta la @ o el dominio.";
    return null;
  }
  if (!v) return "Necesito un número para escribirte por WhatsApp.";
  if (/[^\d\s+()\-.]/.test(v) || v.indexOf("+") > 0) return "El número solo puede tener dígitos, espacios, guiones y el + inicial.";
  const n = normalizeWhatsapp(v).length;
  if (n < LIMITS.phoneMin || n > LIMITS.phoneMax) return "Revisá el número: incluí el código de país y de área. Por ejemplo: +54 9 11 2345 6789.";
  return null;
}

const tooLong = (v: string, max: number) => v.trim().length > max;

export function validate(step: number, a: Answers): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0 && a.solutions.length === 0) e.solutions = "Elegí al menos una opción. Si no lo tenés claro, elegí «Todavía no sé».";
  if (step === 1 && a.rubros.length === 0) e.rubros = "Elegí el rubro más parecido al tuyo. Podés marcar más de uno.";
  if (step === 1 && a.rubros.includes(OTHER_RUBRO) && !a.rubroOtro.trim()) e.rubroOtro = "Contame brevemente a qué se dedica tu negocio.";
  if (step === 1 && tooLong(a.rubroOtro, LIMITS.rubroOtro)) e.rubroOtro = `Usá hasta ${LIMITS.rubroOtro} caracteres.`;
  if (step === 2 && tooLong(a.otherNeeds, LIMITS.otherNeeds)) e.otherNeeds = `Usá hasta ${LIMITS.otherNeeds} caracteres. Lo demás lo vemos en la charla.`;
  if (step === 3) {
    if (!a.name.trim()) e.name = "Necesito tu nombre para responderte.";
    else if (tooLong(a.name, LIMITS.name)) e.name = `Usá hasta ${LIMITS.name} caracteres.`;
    if (tooLong(a.business, LIMITS.business)) e.business = `Usá hasta ${LIMITS.business} caracteres.`;
    const c = contactError(a.channel, a.contact);
    if (c) e.contact = c;
    if (tooLong(a.notes, LIMITS.notes)) e.notes = `Usá hasta ${LIMITS.notes} caracteres. Lo demás lo vemos en la charla.`;
  }
  if (step === SUMMARY && !a.consent) e.consent = "Necesito tu consentimiento para guardar estos datos y contactarte.";
  return e;
}

/** Todos los pasos juntos: lo que se revisa otra vez antes de enviar. */
export function validateAll(a: Answers): { step: number; errors: Record<string, string> } | null {
  for (let step = 0; step <= SUMMARY; step++) {
    const errors = validate(step, a);
    if (hasErrors(errors)) return { step, errors };
  }
  return null;
}

export const hasErrors = (e: Record<string, string>) => Object.values(e).some(Boolean);

/** ¿Hay algo que se perdería al salir? */
export const isDirty = (a: Answers) => JSON.stringify(a) !== JSON.stringify(EMPTY);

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
