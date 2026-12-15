interface LogoProps {
  /** Tamaño en px de la tipografía. El logo de producción usa 18px en el Nav. */
  size?: number;
  className?: string;
  /** Si es true, se anuncia como texto accesible "MC". */
  labelled?: boolean;
}

/**
 * Logo MC. original, recuperado de producción (portafolio-mc.vercel.app):
 * "MC" en Sora 700 con tracking -0.025em y el punto en #7C3AED.
 * El punto de Sora es cuadrado: por eso el logo es texto vivo y no un SVG redibujado.
 * No modificar tipografía, proporción, composición ni color.
 */
export function Logo({ size = 18, className = "", labelled = true }: LogoProps) {
  return (
    <span
      className={`mc-logo ${className}`}
      style={{ fontSize: size }}
      aria-label={labelled ? "MC" : undefined}
      aria-hidden={labelled ? undefined : true}
    >
      <span aria-hidden>MC</span>
      <span className="mc-logo__dot" aria-hidden>
        .
      </span>
    </span>
  );
}
