import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";
import { ease } from "../motion";

/**
 * Arte e ingeniería: una lámina donde el dibujo técnico (cuadrícula, círculos
 * de construcción, cotas) se convierte en aguadas de pigmento que desbordan
 * la geometría. Es una ilustración generativa hecha con código, no una obra
 * de Martina: lo aclara la leyenda. Sus acuarelas reales van en los espacios
 * reservados de la sección.
 *
 * El papel es un objeto físico: se mantiene claro en ambos temas, como una
 * hoja apoyada sobre el escritorio de grafito.
 */

/** Aguadas: centro, radios, color y una semilla de deformación propia. */
const WASHES = [
  { cx: 350, cy: 300, rx: 162, ry: 146, color: "#7c3aed", a: 0.52, seed: 4, delay: 0.15 },
  { cx: 300, cy: 250, rx: 70, ry: 62, color: "#5b21b6", a: 0.4, seed: 23, delay: 0.3 },
  { cx: 236, cy: 432, rx: 116, ry: 100, color: "#2f3aa8", a: 0.46, seed: 11, delay: 0.4 },
  { cx: 432, cy: 470, rx: 124, ry: 112, color: "#a58df0", a: 0.6, seed: 7, delay: 0.55 },
  { cx: 214, cy: 236, rx: 80, ry: 72, color: "#4f74b3", a: 0.38, seed: 19, delay: 0.7 },
  { cx: 470, cy: 196, rx: 44, ry: 40, color: "#262b36", a: 0.32, seed: 2, delay: 0.85 },
  { cx: 520, cy: 560, rx: 30, ry: 26, color: "#7c3aed", a: 0.36, seed: 31, delay: 1 },
]

export function ArtEngineering() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const id = (s: string) => `${s}-${uid}`;

  const draw = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0 },
          whileInView: { pathLength: 1, opacity: 1 },
          viewport: { once: true, amount: 0.3 },
          transition: { pathLength: { duration: 1.6, ease: ease.inOut, delay }, opacity: { duration: 0.2, delay } },
        };

  return (
    <figure className="relative">
      <div className="art-sheet relative overflow-hidden rounded-[var(--r-xl)]">
        <svg viewBox="0 0 600 720" className="block h-auto w-full" role="img" aria-labelledby={id("t")}>
          <title id={id("t")}>Ilustración generativa: un dibujo técnico de cuadrícula y círculos que se transforma en aguadas de acuarela violeta y azul.</title>
          <defs>
            <pattern id={id("grid")} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="#1b1d25" strokeOpacity="0.07" strokeWidth="1" />
            </pattern>
            <pattern id={id("grid-major")} width="100" height="100" patternUnits="userSpaceOnUse">
              <path d="M100 0H0V100" fill="none" stroke="#1b1d25" strokeOpacity="0.12" strokeWidth="1" />
            </pattern>
            {/* La precisión se disuelve hacia donde manda el pigmento */}
            <linearGradient id={id("fade")} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="1" />
              <stop offset="0.55" stopColor="#fff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#fff" stopOpacity="0.15" />
            </linearGradient>
            <mask id={id("grid-mask")}>
              <rect width="600" height="720" fill={`url(#${id("fade")})`} />
            </mask>

            {/* Textura del papel */}
            <filter id={id("paper")} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="5" />
              <feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.11  0 0 0 0 0.14  0 0 0 0.05 0" />
            </filter>

            {/*
              Acuarela: borde irregular (turbulencia + desplazamiento), borde más
              oscuro donde se seca el agua (dos desenfoques restados) y
              granulación del pigmento (ruido fino como máscara).
            */}
            {WASHES.map((w) => (
              <filter key={w.seed} id={id(`wc${w.seed}`)} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
                {/* Forma general y borde irregular a dos escalas */}
                <feTurbulence type="fractalNoise" baseFrequency="0.008" numOctaves="3" seed={w.seed} result="warp" />
                <feDisplacementMap in="SourceGraphic" in2="warp" scale="72" xChannelSelector="R" yChannelSelector="G" result="shape" />
                <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="3" seed={w.seed + 10} result="edgeNoise" />
                <feDisplacementMap in="shape" in2="edgeNoise" scale="9" xChannelSelector="R" yChannelSelector="G" result="ragged" />
                {/* Borde de secado: el centro queda más claro que el contorno */}
                <feGaussianBlur in="ragged" stdDeviation="1.1" result="soft" />
                <feGaussianBlur in="ragged" stdDeviation="14" result="softer" />
                <feComposite in="soft" in2="softer" operator="arithmetic" k1="0" k2="1.9" k3="-0.95" k4="0" result="edged" />
                {/* Acumulación desigual del pigmento */}
                <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="2" seed={w.seed + 20} result="pool" />
                <feColorMatrix in="pool" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.15 0 0 0 0.05" result="poolAlpha" />
                <feComposite in="edged" in2="poolAlpha" operator="in" result="pooled" />
                {/* Granulado fino y suave */}
                <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed={w.seed + 30} result="grain" />
                <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -0.45 0 0 0 1.12" result="grainAlpha" />
                <feComposite in="pooled" in2="grainAlpha" operator="in" />
              </filter>
            ))}
          </defs>

          {/* Papel */}
          <rect width="600" height="720" fill="#eef0f3" />
          <rect width="600" height="720" filter={`url(#${id("paper")})`} />

          {/* Ingeniería: cuadrícula */}
          <g mask={`url(#${id("grid-mask")})`}>
            <rect width="600" height="720" fill={`url(#${id("grid")})`} />
            <rect width="600" height="720" fill={`url(#${id("grid-major")})`} />
          </g>

          {/* Arte: aguadas superpuestas como capas de pigmento */}
          <g style={{ mixBlendMode: "multiply" }}>
            {WASHES.map((w) => (
              <motion.ellipse
                key={w.seed}
                cx={w.cx}
                cy={w.cy}
                rx={w.rx}
                ry={w.ry}
                fill={w.color}
                fillOpacity={w.a}
                filter={`url(#${id(`wc${w.seed}`)})`}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
                {...(reduce
                  ? {}
                  : {
                      initial: { opacity: 0, scale: 0.86 },
                      whileInView: { opacity: 1, scale: 1 },
                      viewport: { once: true, amount: 0.3 },
                      transition: { duration: 1.4, ease: ease.out, delay: w.delay },
                    })}
              />
            ))}
          </g>

          {/* Ingeniería: construcción sobre el pigmento, con trazo preciso */}
          <g fill="none" stroke="#1b1d25" strokeWidth="1.1" strokeLinecap="round">
            <motion.circle cx="350" cy="300" r="150" strokeOpacity="0.55" {...draw(0.1)} />
            <motion.circle cx="238" cy="430" r="104" strokeOpacity="0.4" strokeDasharray="0" {...draw(0.3)} />
            <motion.path d="M60 640 L560 80" strokeOpacity="0.35" {...draw(0.45)} />
            <motion.path d="M350 120 V480 M170 300 H530" strokeOpacity="0.28" strokeDasharray="3 5" {...draw(0.55)} />
            {/* Arco de ángulo y cota inferior */}
            <motion.path d="M140 640 A80 80 0 0 0 113 581" strokeOpacity="0.5" {...draw(0.7)} />
            <motion.path d="M200 676 H500 M200 668 V684 M500 668 V684" strokeOpacity="0.5" {...draw(0.8)} />
          </g>
          {/* Marcas de centro */}
          <g stroke="#7c3aed" strokeWidth="1.4" strokeLinecap="round">
            <path d="M343 300h14M350 293v14" />
            <path d="M231 430h14M238 423v14" />
          </g>
          <g fontFamily="Geist Mono, ui-monospace, monospace" fontSize="12" fill="#1b1d25" fillOpacity="0.62">
            <text x="362" y="292">r 150</text>
            <text x="250" y="458">r 104</text>
            <text x="150" y="622">48°</text>
            <text x="330" y="700" textAnchor="middle">300</text>
            <text x="24" y="36" fillOpacity="0.45">x 350 · y 300</text>
          </g>
        </svg>
      </div>

      {/* Leyenda honesta, sobre cristal */}
      <figcaption className="glass glass--strong absolute right-3 bottom-3 left-3 rounded-[var(--r-md)] px-4 py-3 sm:right-auto sm:left-4 sm:max-w-[19rem]">
        <span className="relative z-[2] flex items-start gap-2.5 text-[0.8125rem] leading-snug text-fg-2">
          <span className="mt-[5px] size-2 shrink-0 rounded-[2px] bg-brand" aria-hidden />
          <span>
            <span className="font-medium text-fg">Ilustración generativa.</span> Geometría y pigmento simulados con código; no es una de mis acuarelas.
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

/** Espacio reservado para la foto de una acuarela real. */
export function WatercolorSlot({ n }: { n: number }) {
  return (
    <li className="relative aspect-[4/5] overflow-hidden rounded-[var(--r-lg)] bg-surface-2 shadow-[inset_0_0_0_1px_var(--mc-hairline)]">
      <div className="absolute inset-0 opacity-70" style={{ backgroundImage: "repeating-linear-gradient(135deg, var(--mc-hairline) 0 1px, transparent 1px 12px)" }} aria-hidden />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-3 text-center">
        <span className="t-caption font-medium text-fg-2">Acuarela {n}</span>
        <span className="t-caption">Foto pendiente</span>
      </div>
    </li>
  );
}
