import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { dur, ease, useSpecular } from "../motion";
import { href } from "../router";
import { ButtonLink, ThemeToggle } from "../ui/Controls";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";

const LINKS = [
  { label: "Proyectos", to: href("proyectos") },
  { label: "Servicios", to: `${href("portada")}#servicios` },
  { label: "Sobre mí", to: `${href("portada")}#sobre-mi` },
  { label: "Contacto", to: `${href("portada")}#contacto` },
];

/**
 * Navegación pública: una cápsula de cristal flotante. Es el lugar principal
 * del logo en el sitio (no se repite en el hero). El selector de tema vive acá.
 */
export function PublicNav({ current }: { current?: string }) {
  const [open, setOpen] = useState(false);
  const specular = useSpecular<HTMLDivElement>();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
      <div
        ref={specular}
        className="glass mx-auto flex h-[60px] max-w-[76rem] items-center justify-between gap-3 rounded-full pr-2 pl-5 sm:pl-6"
      >
        <a href={href("portada")} className="relative z-[2] -m-2 rounded-full p-2" aria-label="MC, inicio">
          <Logo size={19} labelled={false} />
        </a>

        <nav aria-label="Principal" className="relative z-[2] hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((l) => {
              const active = current === l.label;
              return (
                <li key={l.label}>
                  <a
                    href={l.to}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex h-9 items-center rounded-full px-3.5 text-[0.9375rem] transition-colors duration-150 ${
                      active ? "font-medium text-fg" : "text-fg-2 hover:text-fg"
                    }`}
                  >
                    {l.label}
                    {active && <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-[1px] bg-brand" aria-hidden />}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="relative z-[2] flex items-center gap-2">
          <ThemeToggle />
          <ButtonLink href={href("cotizador")} size="sm" className="hidden sm:inline-flex">
            Pedir presupuesto
          </ButtonLink>
          <button
            type="button"
            className="press grid size-10 place-items-center rounded-full text-fg md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? "x" : "menu"} size={20} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id="menu-movil"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98, transition: { duration: dur.fast } }}
            transition={{ duration: dur.base, ease: ease.out }}
            style={{ transformOrigin: "top right" }}
            className="glass glass--strong glass--float mx-auto mt-2 max-w-[76rem] rounded-[var(--r-lg)] p-2 md:hidden"
          >
            <nav aria-label="Principal (móvil)" className="relative z-[2]">
              <ul>
                {LINKS.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.to}
                      onClick={() => setOpen(false)}
                      className="flex min-h-12 items-center justify-between rounded-[var(--r-md)] px-4 text-[1.0625rem] text-fg active:bg-[color-mix(in_oklab,var(--mc-fg)_6%,transparent)]"
                    >
                      {l.label}
                      <Icon name="chevronRight" size={18} className="text-fg-3" />
                    </a>
                  </li>
                ))}
              </ul>
              <div className="p-2 pt-3">
                <ButtonLink href={href("cotizador")} className="w-full" size="lg" onClick={() => setOpen(false)}>
                  Pedir presupuesto
                </ButtonLink>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
