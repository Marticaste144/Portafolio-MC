/**
 * Biblioteca de funcionalidades para presupuestos (Grupo C, prueba de concepto).
 *
 * - Cada funcionalidad se describe UNA vez, en lenguaje para personas sin
 *   conocimientos técnicos: qué hace y qué gana el negocio.
 * - `cotizador` enlaza con el id del catálogo del cotizador público
 *   (src/lab/cotizador/logic.ts → FEATURES) cuando existe equivalente, para que
 *   una solicitud se convierta en presupuesto sin traducir nada a mano.
 * - Los rubros eligen funcionalidades y pueden reescribir el texto con su propio
 *   vocabulario (alumnas, pacientes, mascotas…) mediante `textos`.
 * - Nada de precios acá: los montos se definen en cada propuesta.
 */

/** Categorías: coinciden con las soluciones del cotizador. */
export const CATEGORIAS = {
  web: "Página web",
  gestion: "Sistema de gestión",
  tienda: "Tienda online",
  portal: "Portal para clientes",
  automatizacion: "Automatización",
  servicio: "Servicio y acompañamiento",
};

/** @type {{id:string,categoria:keyof typeof CATEGORIAS,titulo:string,descripcion:string,cotizador?:string}[]} */
export const FUNCIONALIDADES = [
  // Página web
  { id: "web-presentacion", categoria: "web", cotizador: "presentacion", titulo: "Página web del negocio", descripcion: "Una página propia que presenta quiénes son, qué ofrecen y cómo contactarlos. Se ve bien en celulares y computadoras." },
  { id: "web-servicios", categoria: "web", cotizador: "servicios-precios", titulo: "Servicios y precios", descripcion: "Cada servicio explicado con su precio o desde cuánto cuesta, para que la consulta llegue con la decisión casi tomada." },
  { id: "web-galeria", categoria: "web", cotizador: "galeria", titulo: "Galería de fotos y videos", descripcion: "Muestra el espacio, los trabajos o los productos con imágenes reales del negocio." },
  { id: "web-whatsapp", categoria: "web", cotizador: "whatsapp", titulo: "Botón de WhatsApp", descripcion: "Un botón visible que abre una conversación con un mensaje ya escrito. Menos pasos para consultar." },
  { id: "web-ubicacion", categoria: "web", cotizador: "ubicacion", titulo: "Ubicación y horarios", descripcion: "Mapa, dirección y horarios de atención siempre actualizados." },
  { id: "web-formularios", categoria: "web", cotizador: "formularios", titulo: "Formulario de contacto o inscripción", descripcion: "Las consultas llegan ordenadas, con los datos que necesitás para responder." },
  { id: "web-faq", categoria: "web", cotizador: "faq", titulo: "Preguntas frecuentes", descripcion: "Las respuestas a lo que más te preguntan, para ahorrar mensajes repetidos." },
  { id: "web-equipo", categoria: "web", cotizador: "equipo", titulo: "Presentación del equipo", descripcion: "Quiénes atienden, su formación y su especialidad. Genera confianza antes de la primera visita." },
  { id: "web-autogestion", categoria: "web", cotizador: "contenidos", titulo: "Edición de textos e imágenes", descripcion: "Podés cambiar precios, fotos y novedades por tu cuenta, sin depender de nadie para cada cambio." },
  { id: "web-buscadores", categoria: "web", titulo: "Preparada para buscadores", descripcion: "La página se configura para que Google la entienda y la muestre a quienes buscan tu servicio en tu zona." },

  // Sistema de gestión
  { id: "ges-clientes", categoria: "gestion", cotizador: "clientes", titulo: "Registro de clientes", descripcion: "Todos los datos de contacto e historial en un solo lugar, con buscador." },
  { id: "ges-agenda", categoria: "gestion", cotizador: "agenda", titulo: "Agenda y turnos", descripcion: "Una agenda compartida para ver de un vistazo quién viene, cuándo y con quién." },
  { id: "ges-clases", categoria: "gestion", cotizador: "disponibilidad", titulo: "Clases, horarios y cupos", descripcion: "Cada clase con su horario, profesor y cupo máximo. El sistema avisa cuando no hay lugar." },
  { id: "ges-asistencia", categoria: "gestion", cotizador: "asistencia", titulo: "Control de asistencia", descripcion: "Quién vino a cada clase, con un toque desde el celular." },
  { id: "ges-cuotas", categoria: "gestion", cotizador: "cuotas", titulo: "Cuotas y abonos", descripcion: "Quién pagó, quién debe y cuánto, mes a mes, sin planillas sueltas." },
  { id: "ges-pagos", categoria: "gestion", cotizador: "pagos-registro", titulo: "Registro de pagos", descripcion: "Cada cobro queda anotado con fecha, medio de pago y concepto." },
  { id: "ges-fichas", categoria: "gestion", cotizador: "fichas", titulo: "Fichas personalizadas", descripcion: "Los datos que tu rubro necesita registrar de cada persona, con los campos que vos definas." },
  { id: "ges-profesionales", categoria: "gestion", cotizador: "personal", titulo: "Profesionales y personal", descripcion: "Cada profesional con su agenda, sus servicios y sus días de atención." },
  { id: "ges-permisos", categoria: "gestion", cotizador: "roles", titulo: "Accesos con distintos permisos", descripcion: "Cada persona ve solo lo que le corresponde. Por ejemplo: dueña, recepción y profesionales." },
  { id: "ges-stock", categoria: "gestion", cotizador: "stock", titulo: "Control de stock", descripcion: "Qué productos quedan, cuáles reponer y qué se vendió más." },
  { id: "ges-finanzas", categoria: "gestion", cotizador: "finanzas", titulo: "Ingresos y gastos", descripcion: "Cuánto entra y cuánto sale, para saber cómo viene el mes." },
  { id: "ges-reportes", categoria: "gestion", cotizador: "reportes", titulo: "Reportes", descripcion: "Resúmenes por período, servicio o profesional, listos para mirar o descargar." },
  { id: "ges-sedes", categoria: "gestion", cotizador: "sucursales", titulo: "Varias sedes", descripcion: "Cada sede con su agenda y sus números, y una vista general del negocio completo." },
  { id: "ges-archivos", categoria: "gestion", cotizador: "archivos", titulo: "Documentos y archivos", descripcion: "Estudios, consentimientos o fotos guardados junto a la ficha de cada persona." },
  { id: "ges-importar", categoria: "gestion", cotizador: "importar", titulo: "Importar datos existentes", descripcion: "Pasamos tu lista actual de clientes (por ejemplo, desde Excel) para empezar sin cargar todo de nuevo." },

  // Tienda online
  { id: "tie-catalogo", categoria: "tienda", cotizador: "catalogo", titulo: "Catálogo de productos", descripcion: "Productos con fotos, precios y filtros para encontrar rápido lo que se busca." },
  { id: "tie-pagos", categoria: "tienda", cotizador: "pagos-online", titulo: "Pagos online", descripcion: "Cobro con Mercado Pago: tarjeta, débito o dinero en cuenta. El dinero va directo a tu cuenta." },
  { id: "tie-pedidos", categoria: "tienda", cotizador: "pedidos", titulo: "Gestión de pedidos", descripcion: "Cada pedido con su estado: pagado, preparado, enviado o retirado." },
  { id: "tie-envios", categoria: "tienda", cotizador: "envios", titulo: "Envíos y retiros", descripcion: "Costos de envío por zona o retiro en el local, a elección de quien compra." },
  { id: "tie-cupones", categoria: "tienda", cotizador: "descuentos", titulo: "Descuentos y cupones", descripcion: "Promociones con fecha de inicio y fin, sin cambiar los precios a mano." },
  { id: "tie-giftcard", categoria: "tienda", titulo: "Tarjetas de regalo", descripcion: "Vouchers que se compran online y se canjean en el local." },

  // Portal para clientes
  { id: "por-reservas", categoria: "portal", cotizador: "reservas", titulo: "Reservas online", descripcion: "Tus clientes reservan solos, a cualquier hora, viendo solo los horarios disponibles." },
  { id: "por-reprogramar", categoria: "portal", cotizador: "reprogramar", titulo: "Cancelar o reprogramar", descripcion: "Pueden cancelar o cambiar el turno respetando las reglas que vos definas (por ejemplo, con 12 horas de anticipación)." },
  { id: "por-recuperar", categoria: "portal", cotizador: "recuperar", titulo: "Recuperación de clases", descripcion: "Si faltan con aviso, eligen otra clase con lugar para recuperar." },
  { id: "por-cuotas", categoria: "portal", cotizador: "cuotas-portal", titulo: "Pago de cuotas online", descripcion: "Ven cuánto deben y pagan desde el celular. El pago queda registrado solo." },
  { id: "por-cuenta", categoria: "portal", cotizador: "cuenta", titulo: "Cuenta personal", descripcion: "Cada cliente tiene su espacio con sus turnos, pagos y datos." },
  { id: "por-documentos", categoria: "portal", cotizador: "documentos", titulo: "Documentos personales", descripcion: "Acceso privado a estudios, indicaciones o comprobantes." },
  { id: "por-app", categoria: "portal", titulo: "Acceso directo en el celular", descripcion: "Se instala como una app desde el navegador, sin pasar por las tiendas de aplicaciones." },

  // Automatización
  { id: "aut-recordatorios", categoria: "automatizacion", cotizador: "recordatorio-turnos", titulo: "Recordatorios de turnos", descripcion: "Un aviso automático antes de cada turno. Menos ausencias sin aviso." },
  { id: "aut-vencimientos", categoria: "automatizacion", cotizador: "recordatorio-pagos", titulo: "Avisos de pago y vencimientos", descripcion: "Recordatorios automáticos antes y después del vencimiento de cada cuota." },
  { id: "aut-confirmaciones", categoria: "automatizacion", cotizador: "confirmacion-reserva", titulo: "Confirmaciones automáticas", descripcion: "Quien reserva o paga recibe la confirmación al instante, sin que tengas que escribir." },
  { id: "aut-correos", categoria: "automatizacion", cotizador: "correos", titulo: "Correos automáticos", descripcion: "Bienvenidas, avisos y novedades que salen solos en el momento justo." },
  { id: "aut-whatsapp", categoria: "automatizacion", cotizador: "whatsapp-auto", titulo: "Mensajes por WhatsApp", descripcion: "Avisos por la vía oficial de WhatsApp Business. Requiere verificar la cuenta del negocio y puede tener costo por mensaje de Meta." },
  { id: "aut-controles", categoria: "automatizacion", cotizador: "vencimientos", titulo: "Controles periódicos", descripcion: "Avisos de controles o revisiones que se repiten cada cierto tiempo (por ejemplo, cada 6 meses)." },

  // Servicio
  { id: "srv-dominio", categoria: "servicio", titulo: "Dominio y publicación", descripcion: "Registro o configuración de la dirección web (por ejemplo, tunegocio.com.ar) y publicación de la página." },
  { id: "srv-mantenimiento", categoria: "servicio", titulo: "Mantenimiento y soporte", descripcion: "Actualizaciones, copias de seguridad, control de que todo funcione y ayuda cuando la necesites." },
  { id: "srv-capacitacion", categoria: "servicio", titulo: "Capacitación", descripcion: "Una sesión para aprender a usar el sistema, más una guía breve para consultar después." },
  { id: "srv-mejoras", categoria: "servicio", titulo: "Horas de mejoras", descripcion: "Horas mensuales para cambios y mejoras pequeñas que vayan surgiendo." },
];

/**
 * Rubros. `sugeridas` = funcionalidades recomendadas en orden de importancia.
 * `textos` = reescrituras con el vocabulario del rubro (mismo significado).
 * `cotizador` = id de rubro del cotizador público.
 */
export const RUBROS = [
  {
    id: "pilates", nombre: "Estudio de Pilates", cotizador: "bienestar", persona: "alumna",
    sugeridas: ["web-presentacion", "web-servicios", "web-whatsapp", "ges-clases", "ges-asistencia", "ges-cuotas", "por-reservas", "por-recuperar", "por-cuotas", "aut-vencimientos", "por-app", "srv-mantenimiento"],
    textos: {
      "ges-clientes": { titulo: "Registro de alumnas y alumnos", descripcion: "Datos de contacto, plan contratado, observaciones de salud y asistencia de cada persona." },
      "ges-fichas": { titulo: "Ficha de cada alumna", descripcion: "Lesiones, indicaciones médicas y objetivos, a mano de cada instructora antes de la clase." },
      "por-reservas": { titulo: "Reserva de clases online", descripcion: "Las alumnas eligen su clase según el cupo disponible, desde el celular y a cualquier hora." },
      "ges-cuotas": { titulo: "Cuotas mensuales y packs de clases", descripcion: "Quién pagó, quién debe y cuántas clases le quedan a cada alumna, sin planillas." },
    },
  },
  {
    id: "peluqueria", nombre: "Peluquería o barbería", cotizador: "peluqueria", persona: "cliente",
    sugeridas: ["web-presentacion", "web-servicios", "web-galeria", "web-whatsapp", "ges-agenda", "ges-profesionales", "por-reservas", "por-reprogramar", "aut-recordatorios", "ges-stock", "tie-giftcard", "srv-mantenimiento"],
    textos: {
      "ges-agenda": { titulo: "Agenda por estilista", descripcion: "Cada estilista con su agenda y la duración real de cada servicio (corte, color, alisado)." },
      "ges-fichas": { titulo: "Historial de color y tratamientos", descripcion: "Fórmulas de color, productos usados y fotos del resultado en la ficha de cada cliente." },
      "web-galeria": { titulo: "Galería de trabajos", descripcion: "Cortes, colores y peinados reales, para que el cliente llegue sabiendo lo que quiere." },
    },
  },
  {
    id: "estetica", nombre: "Centro de estética", cotizador: "belleza", persona: "clienta",
    sugeridas: ["web-presentacion", "web-servicios", "web-galeria", "web-whatsapp", "ges-agenda", "ges-fichas", "ges-profesionales", "por-reservas", "aut-recordatorios", "ges-cuotas", "tie-giftcard", "srv-mantenimiento"],
    textos: {
      "ges-fichas": { titulo: "Ficha estética y consentimientos", descripcion: "Tipo de piel, tratamientos realizados, fotos de evolución y consentimientos firmados." },
      "ges-cuotas": { titulo: "Packs de sesiones", descripcion: "Sesiones compradas, usadas y pendientes de cada clienta." },
    },
  },
  {
    id: "odontologia", nombre: "Consultorio odontológico", cotizador: "salud", persona: "paciente",
    sugeridas: ["web-presentacion", "web-equipo", "web-servicios", "web-whatsapp", "web-ubicacion", "ges-agenda", "ges-fichas", "ges-profesionales", "ges-archivos", "aut-recordatorios", "aut-controles", "srv-mantenimiento"],
    textos: {
      "ges-clientes": { titulo: "Registro de pacientes", descripcion: "Datos personales, obra social o prepaga y contacto de cada paciente." },
      "ges-fichas": { titulo: "Historia clínica odontológica", descripcion: "Odontograma, tratamientos realizados y pendientes, y notas de cada consulta." },
      "ges-archivos": { titulo: "Radiografías y estudios", descripcion: "Imágenes y estudios guardados en la ficha de cada paciente, con acceso restringido." },
      "aut-controles": { titulo: "Aviso de control semestral", descripcion: "Un recordatorio automático cuando le toca el control o la limpieza a cada paciente." },
      "web-servicios": { titulo: "Tratamientos", descripcion: "Cada tratamiento explicado en palabras simples, con las obras sociales que se atienden." },
    },
  },
  {
    id: "consultorio", nombre: "Consultorio médico", cotizador: "salud", persona: "paciente",
    sugeridas: ["web-presentacion", "web-equipo", "web-ubicacion", "web-whatsapp", "ges-agenda", "ges-profesionales", "ges-fichas", "ges-archivos", "por-reservas", "aut-recordatorios", "ges-permisos", "srv-mantenimiento"],
    textos: {
      "ges-clientes": { titulo: "Registro de pacientes", descripcion: "Datos personales, cobertura médica y contacto de cada paciente." },
      "ges-fichas": { titulo: "Historia clínica", descripcion: "Motivo de consulta, evolución e indicaciones, visibles solo para profesionales autorizados." },
      "ges-agenda": { titulo: "Agenda por profesional y consultorio", descripcion: "Turnos según la especialidad, el consultorio y los días de atención de cada profesional." },
    },
  },
  {
    id: "veterinaria", nombre: "Veterinaria", cotizador: "salud", persona: "tutor",
    sugeridas: ["web-presentacion", "web-servicios", "web-ubicacion", "web-whatsapp", "ges-agenda", "ges-fichas", "ges-stock", "aut-controles", "aut-recordatorios", "tie-catalogo", "srv-mantenimiento"],
    textos: {
      "ges-clientes": { titulo: "Tutores y mascotas", descripcion: "Cada tutor con sus mascotas: especie, raza, edad y datos de contacto." },
      "ges-fichas": { titulo: "Historia clínica de cada mascota", descripcion: "Consultas, tratamientos, peso y estudios, con fecha y profesional." },
      "aut-controles": { titulo: "Avisos de vacunas y desparasitación", descripcion: "Recordatorios automáticos al tutor cuando se acerca la próxima dosis." },
    },
  },
  {
    id: "idiomas", nombre: "Instituto de idiomas", cotizador: "educacion", persona: "estudiante",
    sugeridas: ["web-presentacion", "web-servicios", "web-formularios", "web-faq", "ges-clases", "ges-asistencia", "ges-cuotas", "por-cuenta", "por-cuotas", "por-documentos", "aut-vencimientos", "srv-mantenimiento"],
    textos: {
      "ges-clases": { titulo: "Cursos, niveles y horarios", descripcion: "Cada curso con su nivel, docente, aula y cupo." },
      "web-formularios": { titulo: "Inscripción online", descripcion: "Formulario de inscripción con nivel, horario preferido y datos del estudiante o de su familia." },
      "por-documentos": { titulo: "Material y notas", descripcion: "Material de estudio, notas de exámenes y certificados en el espacio de cada estudiante." },
    },
  },
  {
    id: "comercio", nombre: "Comercio", cotizador: "comercio", persona: "cliente",
    sugeridas: ["web-presentacion", "tie-catalogo", "tie-pagos", "tie-pedidos", "tie-envios", "tie-cupones", "web-whatsapp", "ges-stock", "ges-reportes", "web-autogestion", "srv-mantenimiento"],
    textos: {},
  },
  {
    id: "profesionales", nombre: "Servicios profesionales", cotizador: "profesionales", persona: "cliente",
    sugeridas: ["web-presentacion", "web-servicios", "web-equipo", "web-formularios", "web-whatsapp", "web-buscadores", "ges-clientes", "ges-agenda", "ges-archivos", "por-documentos", "srv-mantenimiento"],
    textos: {
      "ges-archivos": { titulo: "Expedientes y documentos", descripcion: "Contratos, escritos o informes ordenados por cliente y por caso." },
    },
  },
  {
    id: "otro", nombre: "Otro rubro", cotizador: "otro", persona: "cliente",
    sugeridas: ["web-presentacion", "web-servicios", "web-whatsapp", "web-ubicacion", "ges-clientes", "ges-pagos", "srv-mantenimiento"],
    textos: {},
  },
];

const porId = new Map(FUNCIONALIDADES.map((f) => [f.id, f]));

export const rubro = (id) => RUBROS.find((r) => r.id === id) ?? RUBROS.find((r) => r.id === "otro");

/** Funcionalidad con el texto del rubro aplicado. Devuelve undefined si no existe. */
export function funcionalidad(id, rubroId) {
  const base = porId.get(id);
  if (!base) return undefined;
  const t = rubro(rubroId).textos[id];
  return t ? { ...base, ...t } : { ...base };
}

/** Sugeridas del rubro, ya redactadas para ese rubro. */
export const sugeridas = (rubroId) => rubro(rubroId).sugeridas.map((id) => funcionalidad(id, rubroId));

/** Funcionalidades de la biblioteca que corresponden a ids del cotizador (para convertir una solicitud). */
export function desdeCotizador(idsCotizador, rubroId) {
  const set = new Set(idsCotizador);
  return FUNCIONALIDADES.filter((f) => f.cotizador && set.has(f.cotizador)).map((f) => funcionalidad(f.id, rubroId));
}

/** Rubro de la biblioteca a partir de los rubros del cotizador (el primero que coincida). */
export function rubroDesdeCotizador(rubrosCotizador = []) {
  for (const r of rubrosCotizador) {
    const m = RUBROS.find((x) => x.cotizador === r);
    if (m) return m.id;
  }
  return "otro";
}
