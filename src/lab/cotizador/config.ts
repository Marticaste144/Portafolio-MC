/**
 * Configuración pública del cotizador (variables VITE_*, visibles en el
 * navegador por diseño: ninguna es secreta).
 */

/** El envío solo se habilita donde el guardado está configurado y verificado. */
export const INTAKE_ENABLED = import.meta.env.VITE_INTAKE_ENABLED === "true";

/** Clave de sitio de Cloudflare Turnstile; vacía = sin CAPTCHA. */
export const TURNSTILE_SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? "";
