import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { spring } from "../motion";

/**
 * Escena de la portada: tres planos en profundidad que cuentan el recorrido
 * real de un proyecto (diseño → código → producción) y el punto de MC
 * extruido como cubo de cristal violeta: el punto final.
 *
 * CSS 3D puro (preserve-3d), sin WebGL ni dependencias. El giro responde al
 * puntero con springs (decorativo, por eso sí lleva inercia). Sin movimiento
 * constante: la escena queda quieta si nadie interactúa.
 */
const BASE_X = 7;
const BASE_Y = -20;

function Pane({
  z,
  x,
  y,
  w,
  h,
  delay,
  className = "",
  children,
}: {
  z: string;
  x: string;
  y: string;
  w: string;
  h: string;
  delay: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div
      className={`absolute rounded-[3.2cqi] ${className}`}
      style={{ left: x, top: y, width: w, height: h, transformStyle: "preserve-3d" }}
      initial={{ z: "0cqi", opacity: 0 }}
      animate={{ z, opacity: 1 }}
      transition={{ ...spring.stage, delay, opacity: { duration: 0.4, delay } }}
    >
      {children}
    </motion.div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-[1.2cqi] text-[2.5cqi] font-medium tracking-[-0.005em] text-fg-3">
      <span className="size-[1.3cqi] rounded-[0.3cqi] bg-current opacity-70" aria-hidden />
      {children}
    </span>
  );
}

/** Cara del cubo: cada una con su propia luz para leer el volumen. */
function Face({ transform, light }: { transform: string; light: number }) {
  return (
    <span
      className="absolute inset-0 rounded-[1.4cqi]"
      style={{
        transform,
        backfaceVisibility: "hidden",
        background: `linear-gradient(150deg, rgb(196 181 253 / ${0.55 + light * 0.3}) 0%, rgb(124 58 237 / ${0.78 + light * 0.12}) 42%, rgb(76 29 149 / 0.92) 100%)`,
        boxShadow: `inset 0 0 0 0.25cqi rgb(237 233 254 / ${0.35 + light * 0.4}), inset 0 0 3cqi rgb(46 16 101 / 0.35)`,
      }}
    />
  );
}

export function HeroScene({ pointerTarget }: { pointerTarget: React.RefObject<HTMLElement | null> }) {
  const reduce = useReducedMotion();
  const nx = useMotionValue(0);
  const ny = useMotionValue(0);
  const sx = useSpring(nx, spring.follow);
  const sy = useSpring(ny, spring.follow);
  const rotateY = useTransform(sx, (v) => BASE_Y + v * 14);
  const rotateX = useTransform(sy, (v) => BASE_X - v * 10);
  const cubeRY = useTransform(sx, (v) => 38 + v * 70);
  const cubeRX = useTransform(sy, (v) => -24 - v * 50);

  useEffect(() => {
    const el = pointerTarget.current;
    if (!el || reduce) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      nx.set((e.clientX - r.left) / r.width - 0.5);
      ny.set((e.clientY - r.top) / r.height - 0.5);
    };
    const onLeave = () => {
      nx.set(0);
      ny.set(0);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [pointerTarget, reduce, nx, ny]);

  return (
    <div className="relative aspect-[1/0.9] w-full [container-type:inline-size]" aria-hidden>
      {/* Luz ambiental: un único foco violeta detrás del cubo, más una sombra de contacto */}
      <div className="absolute top-[38%] left-[52%] size-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,var(--ambient-violet),transparent)] blur-[2cqi]" />
      <div className="absolute bottom-[3%] left-[14%] h-[9%] w-[74%] rounded-[50%] bg-[radial-gradient(closest-side,hsl(var(--shadow-hue)/0.32),transparent)] blur-[1.5cqi]" />

      <div className="absolute inset-0" style={{ perspective: "420cqi", perspectiveOrigin: "50% 45%" }}>
        <motion.div
          className="absolute inset-[8%_12%_10%_4%]"
          style={{ transformStyle: "preserve-3d", rotateX, rotateY }}
          initial={{ scale: 0.94 }}
          animate={{ scale: 1 }}
          transition={spring.stage}
        >
          {/* Diseño: plano de titanio con especimen tipográfico y paleta */}
          <Pane z="-14cqi" x="0%" y="2%" w="66%" h="52%" delay={0.05} className="slab overflow-hidden">
            <div
              className="absolute inset-0 opacity-60"
              style={{
                backgroundImage: "linear-gradient(var(--mc-hairline) 1px, transparent 1px), linear-gradient(90deg, var(--mc-hairline) 1px, transparent 1px)",
                backgroundSize: "4cqi 4cqi",
              }}
            />
            <div className="relative flex h-full flex-col gap-[3cqi] p-[4cqi]">
              <Label>Diseño</Label>
              <div className="flex items-end gap-[4cqi]">
                <span className="font-heading text-[12cqi] leading-[0.8] font-semibold tracking-[-0.05em] text-fg">Aa</span>
                <span className="mb-[0.6cqi] flex gap-[1.2cqi]">
                  {["var(--mc-fg)", "var(--mc-fg-3)", "var(--mc-canvas-deep)", "#7c3aed", "#c4b5fd"].map((c) => (
                    <span key={c} className="size-[4.4cqi] rounded-[1cqi] shadow-[inset_0_0_0_1px_var(--mc-hairline)]" style={{ background: c }} />
                  ))}
                </span>
              </div>
            </div>
          </Pane>

          {/* Código: cristal con un fragmento legible */}
          <Pane z="0cqi" x="24%" y="35%" w="66%" h="42%" delay={0.14} className="glass glass--strong">
            <div className="relative z-[2] flex h-full flex-col p-[4cqi]">
              <Label>Código</Label>
              <pre className="mt-[2cqi] overflow-hidden font-code text-[2.45cqi] leading-[1.55] text-fg-2">
                <code>
                  <span className="text-brand-ink">export function</span> <span className="text-fg">Turnos</span>() {"{"}
                  {"\n"}  <span className="text-brand-ink">const</span> {"{"} agenda {"}"} = useAgenda();
                  {"\n"}  <span className="text-brand-ink">return</span> agenda.map((t) =&gt;
                  {"\n"}    &lt;<span className="text-fg">Turno</span> key={"{"}t.id{"}"} {"{"}...t{"}"} /&gt;
                  {"\n"}  );
                  {"\n"}
                  {"}"}
                </code>
              </pre>
            </div>
          </Pane>

          {/* Producción: un hecho verificable, no una métrica inventada */}
          <Pane z="14cqi" x="40%" y="64%" w="56%" h="33%" delay={0.24} className="glass glass--float">
            <div className="relative z-[2] flex h-full flex-col justify-between p-[4cqi]">
              <div className="flex items-center justify-between">
                <Label>Producción</Label>
                <span className="inline-flex items-center gap-[1cqi] rounded-full bg-ok-soft px-[2cqi] py-[0.7cqi] text-[2.3cqi] font-medium text-ok">
                  <span className="size-[1.2cqi] rounded-[0.3cqi] bg-current" />
                  En producción
                </span>
              </div>
              <div>
                <p className="text-[3.6cqi] leading-tight font-semibold tracking-[-0.02em] text-fg">MUV Gimnasia Postural</p>
                <p className="mt-[0.8cqi] text-[2.5cqi] leading-snug text-fg-2">Turnos, pagos con Mercado Pago y panel de administración.</p>
              </div>
            </div>
          </Pane>

          {/* El punto de MC, extruido */}
          <motion.div
            className="absolute"
            style={{ left: "99%", top: "86%", width: "10cqi", height: "10cqi", transformStyle: "preserve-3d", z: "14cqi" }}
            initial={{ opacity: 0, y: "-40cqi" }}
            animate={{ opacity: 1, y: "0cqi" }}
            transition={{ ...spring.stage, delay: 0.42, opacity: { duration: 0.3, delay: 0.42 } }}
          >
            <motion.div className="absolute inset-0" style={{ transformStyle: "preserve-3d", rotateX: cubeRX, rotateY: cubeRY }}>
              <Face transform="translateZ(5cqi)" light={0.6} />
              <Face transform="rotateY(180deg) translateZ(5cqi)" light={0.1} />
              <Face transform="rotateY(90deg) translateZ(5cqi)" light={0.35} />
              <Face transform="rotateY(-90deg) translateZ(5cqi)" light={0.2} />
              <Face transform="rotateX(90deg) translateZ(5cqi)" light={1} />
              <Face transform="rotateX(-90deg) translateZ(5cqi)" light={0} />
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
