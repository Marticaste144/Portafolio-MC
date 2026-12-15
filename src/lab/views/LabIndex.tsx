import { motion } from "framer-motion";
import { ease } from "../motion";
import { href, VIEWS } from "../router";
import { useTheme } from "../theme";
import { ThemeToggle } from "../ui/Controls";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";

export function LabIndex() {
  const { variant } = useTheme();
  return (
    <div className="mc-ambient min-h-[100dvh]">
      <header className="mx-auto flex max-w-[64rem] items-center justify-between px-5 pt-6 sm:px-8">
        <Logo size={19} />
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-[64rem] px-5 pt-16 pb-36 sm:px-8 sm:pt-24">
        <h1 className="t-display max-w-[16ch] text-fg">Laboratorio de identidad</h1>
        <p className="t-lead mt-5 max-w-[58ch]">
          Bloque 1. Vistas representativas para evaluar el lenguaje visual antes de extenderlo a toda la plataforma. Ninguna envía datos ni modifica el sitio publicado.
        </p>

        <ol className="mt-14 border-t border-hairline">
          {VIEWS.map((v, i) => (
            <motion.li
              key={v.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: ease.out, delay: 0.04 * i }}
              className="border-b border-hairline"
            >
              <a href={href(v.id)} className="group flex items-center gap-5 py-6 sm:py-7">
                <span className="min-w-0 flex-1">
                  <span className="t-h2 block text-fg transition-colors duration-150 group-hover:text-brand-ink">{v.label}</span>
                  <span className="t-body mt-1 block max-w-[60ch]">{v.description}</span>
                </span>
                <span className="glass glass--quiet grid size-11 shrink-0 place-items-center rounded-full text-fg transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-1">
                  <Icon name="arrowRight" size={18} className="relative z-[2]" />
                </span>
              </a>
            </motion.li>
          ))}
        </ol>

        <section aria-labelledby="propuestas" className="mt-16 grid gap-8 md:grid-cols-2">
          <h2 id="propuestas" className="sr-only">
            Propuestas
          </h2>
          {[
            {
              id: "a",
              title: "A · Cristal claro",
              text: "Principal. Titulares en Geist, cristal transparente con desenfoque amplio y radios generosos. Más luminosa y con más profundidad.",
            },
            {
              id: "b",
              title: "B · Titanio esmerilado",
              text: "Alternativa acotada. Titulares en Sora (eco del logo), cristal más opaco y radios más firmes. Más gráfica, menos etérea.",
            },
          ].map((p) => (
            <div key={p.id} className={`rounded-[var(--r-lg)] p-6 ${variant === p.id ? "slab" : "shadow-[inset_0_0_0_1px_var(--mc-hairline)]"}`}>
              <p className="flex items-center gap-2 font-semibold text-fg">
                {variant === p.id && <span className="size-2 rounded-[2px] bg-brand" aria-hidden />}
                {p.title}
                {variant === p.id && <span className="t-caption font-normal">(activa)</span>}
              </p>
              <p className="t-body mt-2">{p.text}</p>
            </div>
          ))}
        </section>
        <p className="t-caption mt-6">
          Cambiá de propuesta, tema y vista desde la barra inferior. El sitio publicado actual sigue disponible en{" "}
          <a className="link" href="/">
            la raíz
          </a>
          .
        </p>
      </main>
    </div>
  );
}
