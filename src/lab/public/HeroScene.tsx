import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { spring } from "../motion";
import { Icon } from "../ui/Icon";
import { Tooltip } from "../ui/Overlays";
import { ambientPose, BASE_X, BASE_Y } from "./ambient";

/**
 * Escena de la portada: el recorrido de un proyecto propio en capas
 * (diseño → código → interfaz) y el punto de MC extruido como cubo de cristal.
 *
 * Movimiento ambiental autónomo: la escena se balancea sola, lenta y continua,
 * como si alguien moviera el cursor con calma. No responde al puntero: pasar
 * el mouse por encima no la frena, ni la acelera, ni le cambia la dirección.
 * El bucle corre solo cuando la escena está en pantalla y la pestaña visible;
 * con movimiento reducido o en pausa, la escena queda quieta. La pausa es un
 * control de ícono discreto en la esquina de la escena.
 */
const PAUSE_KEY = "mc-ambient-paused";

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
      className={`absolute rounded-[2.4cqi] ${className}`}
      style={{ left: x, top: y, width: w, height: h, transformStyle: "preserve-3d" }}
      initial={{ z: "0cqi", opacity: 0 }}
      animate={{ z, opacity: 1 }}
      transition={{ ...spring.stage, delay, opacity: { duration: 0.4, delay } }}
    >
      {children}
      {/* Brillo que recorre el material según la inclinación */}
      <span className="scene-sheen pointer-events-none absolute inset-0 z-[3] rounded-[inherit]" aria-hidden />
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
      className="absolute inset-0 rounded-[1.2cqi]"
      style={{
        transform,
        backfaceVisibility: "hidden",
        background: `linear-gradient(150deg, rgb(196 181 253 / ${0.55 + light * 0.3}) 0%, rgb(124 58 237 / ${0.78 + light * 0.12}) 42%, rgb(76 29 149 / 0.92) 100%)`,
        boxShadow: `inset 0 0 0 0.25cqi rgb(237 233 254 / ${0.35 + light * 0.4}), inset 0 0 3cqi rgb(46 16 101 / 0.35)`,
      }}
    />
  );
}

function readPaused() {
  try {
    return localStorage.getItem(PAUSE_KEY) === "1";
  } catch {
    return false;
  }
}

export function HeroScene() {
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(readPaused);
  const rootRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(0);

  const base = ambientPose(0);
  const rotateY = useMotionValue(base.rotateY);
  const rotateX = useMotionValue(base.rotateX);
  const originX = useMotionValue(base.originX);
  const originY = useMotionValue(base.originY);
  const cubeY = useMotionValue(base.cubeY);
  const cubeX = useMotionValue(base.cubeX);
  const perspectiveOrigin = useMotionTemplate`${originX}% ${originY}%`;
  // Reflejos coherentes con el giro: el brillo se desplaza al revés que la inclinación
  const sheen = useTransform(rotateY, (v) => `${50 - ((v - BASE_Y) / 10.4) * 38}%`);
  const specX = useTransform(rotateY, (v) => `${30 - ((v - BASE_Y) / 10.4) * 40}%`);
  const specY = useTransform(rotateX, (v) => `${-20 + ((v - BASE_X) / 5.3) * 30}%`);

  const running = !reduce && !paused;

  useEffect(() => {
    if (!running) return;
    const el = rootRef.current;
    if (!el) return;
    let frame = 0;
    let last = 0;
    let onScreen = true;

    const tick = (now: number) => {
      // El tiempo solo avanza mientras corre: al reanudar sigue desde donde quedó
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      timeRef.current += dt;
      const p = ambientPose(timeRef.current);
      rotateY.set(p.rotateY);
      rotateX.set(p.rotateX);
      originX.set(p.originX);
      originY.set(p.originY);
      cubeY.set(p.cubeY);
      cubeX.set(p.cubeX);
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame || !onScreen || document.visibilityState !== "visible") return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    io.observe(el);
    const onVisibility = () => (document.visibilityState === "visible" ? start() : stop());
    document.addEventListener("visibilitychange", onVisibility);
    start();
    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [running, rotateY, rotateX, originX, originY, cubeY, cubeX]);

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    try {
      localStorage.setItem(PAUSE_KEY, next ? "1" : "0");
    } catch {
      /* sin persistencia */
    }
  };

  return (
    <div className="hero-wrap relative">
      <div ref={rootRef} className="hero-scene relative aspect-[1/0.9] w-full [container-type:inline-size]" data-running={running} aria-hidden>
        {/* Luz ambiental: un único foco violeta detrás del cubo, más una sombra de contacto */}
        <div className="absolute top-[40%] left-[54%] size-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,var(--ambient-violet),transparent)] blur-[2cqi]" />
        <div className="absolute bottom-[3%] left-[12%] h-[9%] w-[76%] rounded-[50%] bg-[radial-gradient(closest-side,hsl(var(--shadow-hue)/0.32),transparent)] blur-[1.5cqi]" />

        <motion.div className="absolute inset-0" style={{ perspective: "420cqi", perspectiveOrigin }}>
          <motion.div
            className="scene-rig absolute inset-[8%_9%_10%_5%]"
            style={{ transformStyle: "preserve-3d", rotateX, rotateY, "--sheen": sheen, "--mx": specX, "--my": specY } as never}
            initial={{ scale: 0.94 }}
            animate={{ scale: 1 }}
            transition={spring.stage}
          >
            {/* Diseño: plano de titanio con especimen tipográfico y paleta */}
            <Pane z="-12cqi" x="0%" y="3%" w="64%" h="50%" delay={0.05} className="slab overflow-hidden">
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
                      <span key={c} className="size-[4.4cqi] rounded-[0.8cqi] shadow-[inset_0_0_0_1px_var(--mc-hairline)]" style={{ background: c }} />
                    ))}
                  </span>
                </div>
              </div>
            </Pane>

            {/* Código: cristal con un fragmento legible */}
            <Pane z="2cqi" x="28%" y="34%" w="68%" h="44%" delay={0.14} className="glass glass--strong">
              <div className="relative z-[2] flex h-full flex-col p-[4cqi]">
                <Label>Código</Label>
                <pre className="mt-[2cqi] overflow-hidden font-code text-[2.45cqi] leading-[1.6] text-fg-2">
                  <code>
                    <span className="text-brand-ink">export function</span> <span className="text-fg">Agenda</span>() {"{"}
                    {"\n"}  <span className="text-brand-ink">const</span> {"{"} turnos {"}"} = useTurnos();
                    {"\n"}  <span className="text-brand-ink">return</span> turnos.map((t) =&gt;
                    {"\n"}    &lt;<span className="text-fg">Turno</span> key={"{"}t.id{"}"} {"{"}...t{"}"} /&gt;
                    {"\n"}  );
                    {"\n"}
                    {"}"}
                  </code>
                </pre>
              </div>
            </Pane>

            {/* Interfaz: componentes del propio sistema MC, no la pantalla de un cliente */}
            <Pane z="16cqi" x="4%" y="68%" w="44%" h="25%" delay={0.24} className="glass glass--float">
              <div className="relative z-[2] flex h-full flex-col justify-between p-[3.4cqi]">
                <Label>Interfaz</Label>
                <div className="flex items-center justify-between gap-[2cqi]">
                  <span className="relative inline-flex h-[5.2cqi] w-[9.6cqi] items-center rounded-[1.6cqi] bg-[color-mix(in_oklab,var(--mc-fg)_10%,transparent)] p-[0.7cqi]">
                    <span className="ml-auto size-[3.8cqi] rounded-[1.1cqi] bg-brand" />
                  </span>
                  <span className="inline-flex h-[5.6cqi] items-center gap-[1cqi] rounded-full bg-brand px-[2.6cqi] text-[2.3cqi] font-semibold text-on-brand">
                    Continuar
                    <svg viewBox="0 0 24 24" className="size-[2.6cqi]" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </div>
            </Pane>

            {/* El punto de MC, extruido */}
            <motion.div
              className="absolute"
              style={{ left: "86%", top: "80%", width: "10cqi", height: "10cqi", transformStyle: "preserve-3d", z: "18cqi" }}
              initial={{ opacity: 0, y: "-40cqi" }}
              animate={{ opacity: 1, y: "0cqi" }}
              transition={{ ...spring.stage, delay: 0.42, opacity: { duration: 0.3, delay: 0.42 } }}
            >
              <motion.div className="absolute inset-0" style={{ transformStyle: "preserve-3d", rotateX: cubeX, rotateY: cubeY }}>
                <Face transform="translateZ(5cqi)" light={0.6} />
                <Face transform="rotateY(180deg) translateZ(5cqi)" light={0.1} />
                <Face transform="rotateY(90deg) translateZ(5cqi)" light={0.35} />
                <Face transform="rotateY(-90deg) translateZ(5cqi)" light={0.2} />
                <Face transform="rotateX(90deg) translateZ(5cqi)" light={1} />
                <Face transform="rotateX(-90deg) translateZ(5cqi)" light={0} />
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/*
        Pausa del movimiento continuo (WCAG 2.2.2): un control de ícono sobre la
        esquina de la escena, sin texto visible ni espacio propio. Tiene nombre
        accesible, estado y tooltip; se recuerda entre visitas. Con movimiento
        reducido no hace falta: la escena ya está quieta.
      */}
      {!reduce && (
        <div className="absolute right-[3%] bottom-[2%] z-[4]">
          <Tooltip content={paused ? "Reanudar animación" : "Pausar animación"} side="top">
          <button
            type="button"
            onClick={togglePause}
            aria-pressed={paused}
            aria-label="Pausar la animación de la portada"
            className="scene-pause glass glass--quiet press grid size-8 place-items-center rounded-full text-fg-2"
          >
            <Icon name={paused ? "play" : "pause"} size={14} className="relative z-[2]" />
          </button>
          </Tooltip>
        </div>
      )}
    </div>
  );
}
