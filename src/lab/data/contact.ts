import type { PortfolioProject, SolutionKind } from "./portfolio";

/**
 * Contacto por WhatsApp: solo enlaces oficiales `wa.me` con el mensaje
 * prellenado. Nunca se envía nada automáticamente: WhatsApp abre el chat con
 * el texto listo y la persona decide si lo manda.
 */

/** Número configurado en el perfil (código de área 2344, sin 0 ni 15). */
export const WHATSAPP_NUMBER = "2344504300";

/** Formato internacional para celulares de Argentina: 54 + 9 + área + número. */
export const waNumber = (local: string = WHATSAPP_NUMBER) => `549${local.replace(/\D/g, "")}`;

export const waLink = (message?: string, local?: string) =>
  `https://wa.me/${waNumber(local)}${message ? `?text=${encodeURIComponent(message)}` : ""}`;

const NOUN: Record<SolutionKind, { article: string; noun: string; one: string; done: string }> = {
  pagina: { article: "la", noun: "página", one: "una página", done: "desarrollada" },
  sistema: { article: "el", noun: "sistema", one: "un sistema", done: "desarrollado" },
  plataforma: { article: "la", noun: "plataforma", one: "una plataforma", done: "desarrollada" },
};

/** «Quiero una página similar», «Quiero un sistema similar», «Quiero una plataforma similar». */
export const similarLabel = (kind: SolutionKind) => `Quiero ${NOUN[kind].one} similar`;

/** Mensaje natural, cercano y corto que nombra el proyecto. */
export function similarMessage(project: Pick<PortfolioProject, "name" | "kind">) {
  const n = NOUN[project.kind];
  return `¡Hola, Martina! Estuve viendo tu portafolio y me interesó mucho cómo está ${n.done} ${n.article} ${n.noun} de ${project.name}. Tengo una idea en mente y me gustaría conversar con vos para ver cómo podríamos llevarla a cabo.`;
}

/** Mensaje del cierre de la landing, sin proyecto de referencia. */
export const GENERAL_MESSAGE = "¡Hola, Martina! Estuve viendo tu portafolio y me gustaría conversar con vos sobre un proyecto.";
