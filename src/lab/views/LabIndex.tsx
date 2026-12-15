import { motion } from "framer-motion";
import { ease } from "../motion";
import { href, VIEWS } from "../router";
import { ThemeToggle } from "../ui/Controls";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";

export function LabIndex() {
  const views = VIEWS.filter((v) => v.id !== "indice");
  return (
    <div className="mc-ambient min-h-[100dvh]">
      <header className="mx-auto flex max-w-[64rem] items-center justify-between px-5 pt-6 sm:px-8">
        <Logo size={19} />
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-[64rem] px-5 pt-16 pb-36 sm:px-8 sm:pt-24">
        <h1 className="t-display max-w-[16ch] text-fg">Nueva versión</h1>
        <p className="t-lead mt-5 max-w-[58ch]">
          Identidad aprobada: titanio esmerilado, titulares en Sora y Geist para la interfaz. Nada de lo que hay acá envía datos ni modifica el sitio publicado.
        </p>

        <ol className="mt-14 border-t border-hairline">
          {views.map((v, i) => (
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

        <p className="t-caption mt-6">
          El sitio publicado actual sigue disponible en{" "}
          <a className="link" href="/">
            la raíz
          </a>
          . Las vistas se cambian desde el botón «Vistas», abajo a la izquierda.
        </p>
      </main>
    </div>
  );
}
