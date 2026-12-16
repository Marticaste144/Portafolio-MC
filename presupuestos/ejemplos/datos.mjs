/**
 * Datos ficticios para la prueba de concepto. Ningún negocio, persona ni
 * importe es real. Las solicitudes tienen la forma de la tabla `leads`
 * (docs/arquitectura/modelo-de-datos.md) con los ids del catálogo del cotizador.
 */

export const SOLICITUDES = [
  {
    id: "demo-lead-001",
    creada: "2026-12-09",
    estado: "nueva",
    contact_name: "Lucía Ferreyra",
    business_name: "Estudio Raíz Pilates",
    contact_channel: "whatsapp",
    solutions: ["web", "gestion", "portal"],
    rubros: ["bienestar"],
    features: ["presentacion", "servicios-precios", "whatsapp", "disponibilidad", "asistencia", "cuotas", "reservas", "recuperar", "cuotas-portal"],
    comments: "Tenemos 2 salas y 9 instructoras. Hoy anotamos todo en un cuaderno y las alumnas reservan por WhatsApp. Queremos que reserven solas y que se respete el cupo.",
    instrucciones: "Ofrecé dos planes: uno sin pagos online y otro completo. Pago único 1.150.000 y 1.680.000 ARS; abono 55.000 y 75.000 ARS. Destacá el completo. Entrega en 6 semanas. 50 % al aceptar y 50 % al publicar.",
  },
  {
    id: "demo-lead-002",
    creada: "2026-12-11",
    estado: "nueva",
    contact_name: "Matías Ocampo",
    business_name: "Barbería Norte",
    contact_channel: "whatsapp",
    solutions: ["web", "portal", "automatizacion"],
    rubros: ["peluqueria"],
    features: ["presentacion", "servicios-precios", "galeria", "whatsapp", "reservas", "reprogramar", "recordatorio-turnos"],
    comments: "Somos 3 barberos. Perdemos turnos porque la gente no avisa. Queremos algo simple, que se pueda reservar desde Instagram.",
    instrucciones: "Un solo plan, simple. Pago único 780.000 ARS y abono 38.000 ARS. Entrega en 3 semanas. Nada de tienda online.",
  },
  {
    id: "demo-lead-003",
    creada: "2026-12-12",
    estado: "contactada",
    contact_name: "Dra. Valeria Sosa",
    business_name: "Consultorio Dental Sosa",
    contact_channel: "email",
    solutions: ["web", "gestion", "automatizacion"],
    rubros: ["salud"],
    features: ["presentacion", "equipo", "ubicacion", "agenda", "personal", "fichas", "archivos", "recordatorio-turnos", "vencimientos"],
    comments: "Somos 3 odontólogas y una recepcionista. Usamos una agenda de papel. Atendemos OSDE, Swiss Medical y particulares. Pidió presupuesto en dólares.",
    instrucciones: "Tres planes en USD: Web (900 + 25/mes), Web + Agenda (2.100 + 55/mes, destacado) e Integral con historia clínica (3.400 + 85/mes). Entrega 4, 7 y 10 semanas. Aclarar que la historia clínica cumple con acceso restringido por profesional.",
  },
];

export const PRESUPUESTOS = [
  {
    numero: "MC-2026-0101",
    version: 1,
    fecha: "2026-12-15",
    moneda: "ARS",
    solicitudId: "demo-lead-001",
    cliente: { negocio: "Estudio Raíz Pilates", contacto: "Lucía Ferreyra", rubro: "pilates" },
    titulo: "Reservas, cupos y cuotas en un solo lugar",
    resumen:
      "Tus alumnas van a reservar su clase desde el celular, con el cupo de cada sala respetado de forma automática. Vos y tus instructoras ven la asistencia y las cuotas al día sin cuadernos ni mensajes cruzados.",
    planes: [
      {
        nombre: "Esencial",
        descripcion: "Web, reservas con cupo y control de cuotas. Los cobros siguen siendo en el estudio.",
        funcionalidades: ["web-presentacion", "web-servicios", "ges-clases", "ges-asistencia", "ges-cuotas", "por-reservas"],
        pagoUnico: 1150000,
        abonoMensual: 55000,
        abonoIncluye: ["Hosting y dominio", "Copias de seguridad", "Soporte por WhatsApp"],
      },
      {
        nombre: "Completo",
        descripcion: "Todo lo del Esencial, más pagos online, recuperación de clases y avisos automáticos.",
        destacado: true,
        funcionalidades: ["web-presentacion", "web-servicios", "ges-clases", "ges-asistencia", "ges-cuotas", "por-reservas", "por-recuperar", "por-cuotas", "aut-vencimientos", "por-app"],
        pagoUnico: 1680000,
        abonoMensual: 75000,
        abonoIncluye: ["Hosting y dominio", "Copias de seguridad", "Soporte por WhatsApp", "2 horas de mejoras por mes"],
      },
    ],
    condiciones: {
      formaDePago: "50 % al aceptar y 50 % al publicar. El abono empieza el mes siguiente a la publicación.",
      plazoEntrega: "6 semanas desde la aprobación y la entrega de textos y fotos.",
      validezDias: 30,
      incluye: ["Carga inicial de clases, salas e instructoras", "Capacitación para el equipo"],
      noIncluye: ["Comisiones de Mercado Pago", "Fotografía profesional"],
      notas: [],
    },
  },
  {
    numero: "MC-2026-0102",
    version: 1,
    fecha: "2026-12-15",
    moneda: "ARS",
    solicitudId: "demo-lead-002",
    cliente: { negocio: "Barbería Norte", contacto: "Matías Ocampo", rubro: "peluqueria" },
    titulo: "Turnos online para Barbería Norte",
    resumen:
      "Tus clientes van a reservar con el barbero que prefieran desde el enlace de Instagram, y un recordatorio automático les avisa antes del turno. Menos huecos en la agenda y menos mensajes para responder.",
    planes: [
      {
        nombre: "Turnos online",
        descripcion: "Página, reservas por barbero y recordatorios automáticos.",
        funcionalidades: ["web-presentacion", "web-servicios", "web-galeria", "ges-agenda", "por-reservas", "por-reprogramar", "aut-recordatorios"],
        pagoUnico: 780000,
        abonoMensual: 38000,
        abonoIncluye: ["Hosting y dominio", "Copias de seguridad", "Soporte por WhatsApp"],
      },
    ],
    condiciones: {
      formaDePago: "50 % al aceptar y 50 % al publicar.",
      plazoEntrega: "3 semanas desde la aprobación.",
      validezDias: 30,
      incluye: ["Carga inicial de servicios y barberos", "Enlace listo para la biografía de Instagram"],
      noIncluye: ["Tienda online", "Mensajes por WhatsApp Business (se cotizan aparte)"],
      notas: [],
    },
  },
  {
    numero: "MC-2026-0103",
    version: 1,
    fecha: "2026-12-15",
    moneda: "USD",
    solicitudId: "demo-lead-003",
    cliente: { negocio: "Consultorio Dental Sosa", contacto: "Dra. Valeria Sosa", rubro: "odontologia" },
    titulo: "Agenda y historia clínica para tu consultorio",
    resumen:
      "Tres etapas para dejar la agenda de papel: primero la web, después la agenda compartida con recordatorios, y por último la historia clínica digital con acceso restringido por profesional.",
    planes: [
      {
        nombre: "Web",
        descripcion: "Presencia profesional con tratamientos, equipo y contacto.",
        funcionalidades: ["web-presentacion", "web-equipo", "web-servicios", "web-ubicacion", "web-whatsapp"],
        pagoUnico: 900,
        abonoMensual: 25,
        abonoIncluye: ["Hosting y dominio", "Soporte"],
      },
      {
        nombre: "Web + Agenda",
        descripcion: "La web más la agenda compartida y los recordatorios automáticos.",
        destacado: true,
        funcionalidades: ["web-presentacion", "web-equipo", "web-servicios", "ges-clientes", "ges-agenda", "ges-profesionales", "aut-recordatorios"],
        pagoUnico: 2100,
        abonoMensual: 55,
        abonoIncluye: ["Hosting y dominio", "Copias de seguridad", "Soporte"],
      },
      {
        nombre: "Integral",
        descripcion: "Todo lo anterior, con historia clínica, estudios y controles semestrales.",
        funcionalidades: ["web-presentacion", "ges-clientes", "ges-agenda", "ges-profesionales", "ges-fichas", "ges-archivos", "aut-recordatorios", "aut-controles", "ges-permisos"],
        pagoUnico: 3400,
        abonoMensual: 85,
        abonoIncluye: ["Hosting y dominio", "Copias de seguridad diarias", "Soporte prioritario"],
      },
    ],
    condiciones: {
      formaDePago: "50 % al aceptar y 50 % al publicar. Se puede pagar en pesos al tipo de cambio del día de pago.",
      plazoEntrega: "Web: 4 semanas. Web + Agenda: 7 semanas. Integral: 10 semanas.",
      validezDias: 20,
      incluye: ["Carga inicial de profesionales y obras sociales", "Capacitación para recepción y profesionales"],
      noIncluye: ["Migración de historias clínicas en papel", "Facturación electrónica"],
      notas: ["La historia clínica tiene acceso restringido por profesional y registro de cada consulta."],
    },
  },
];

/** Caso extremo para probar la paginación: 3 planes, todas las funcionalidades de gestión y condiciones largas. */
export const LARGO = {
  ...PRESUPUESTOS[2],
  numero: "MC-2026-0199",
  titulo: "Sistema integral para una red de consultorios con varias sedes y especialidades",
  planes: PRESUPUESTOS[2].planes.map((pl, i) => ({
    ...pl,
    funcionalidades: [
      "web-presentacion", "web-equipo", "web-servicios", "web-ubicacion", "web-whatsapp", "web-faq", "web-buscadores", "web-autogestion",
      "ges-clientes", "ges-agenda", "ges-profesionales", "ges-fichas", "ges-archivos", "ges-permisos", "ges-reportes", "ges-sedes", "ges-finanzas", "ges-importar",
      "por-reservas", "por-reprogramar", "por-cuenta", "por-documentos", "aut-recordatorios", "aut-controles", "aut-correos", "srv-capacitacion",
    ].slice(0, 10 + i * 8),
  })),
  condiciones: {
    ...PRESUPUESTOS[2].condiciones,
    incluye: ["Carga inicial de profesionales, sedes y obras sociales", "Capacitación para recepción y profesionales", "Migración desde planillas de Excel", "Acompañamiento durante el primer mes"],
    notas: ["La historia clínica tiene acceso restringido por profesional y registro de cada consulta.", "Los plazos corren desde la entrega de la información de cada sede."],
  },
};
