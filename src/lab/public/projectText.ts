/** Primera oración de la descripción de un proyecto, sin incisos entre rayas. */
export function summarize(description: string) {
  return description.split(" —")[0].split(". ")[0].replace(/[.,]?$/, ".");
}
