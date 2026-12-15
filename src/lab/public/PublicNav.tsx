import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { dur, ease, spring, useSpecular } from "../motion";
import { goToSection, goToTop, href, SECTIONS, sectionHref } from "../router";
import { ButtonLink, ThemeToggle } from "../ui/Controls";
import { Icon } from "../ui/Icon";
import { Logo } from "../ui/Logo";

/**
 * Sección activa: una banda delgada a ~40% del alto de la pantalla. La sección
 * que la cruza es la activa. IntersectionObserver, sin escuchar el scroll.
 */
function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        setActive(ids.find((id) => visible.has(id)) ?? null);
      },
      { rootMargin: "-38% 0px -58% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return active;
}

/**
 * El botón del header se retira mientras haya otro «Pedir presupuesto» en
 * pantalla (hero y contacto): nunca dos botones iguales a la vista.
 */
function usePrimaryCtaInView() {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-primary-cta]"));
    if (!els.length) {
      setInView(false);
      return;
    }
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setInView(visible.size > 0);
    });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return inView;
}

/**
 * Navegación pública: cápsula de cristal flotante. Es el único lugar del logo
 * en la landing y el lugar del selector de tema.
 */
export function PublicNav() {
  const [open, setOpen] = useState(false);
  const specular = useSpecular<HTMLDivElement>();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const ids = useRef(SECTIONS.map((s) => s.id)).current;
  const active = useActiveSection(ids);
  const ctaInView = usePrimaryCtaInView();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const navigate = (e: React.MouseEvent, id: string, fromMenu = false) => {
    e.preventDefault();
    if (fromMenu) {
      setOpen(false);
      // Espera a que se cierre la hoja para que el scroll no compita con la animación
      window.setTimeout(() => goToSection(id, { focus: true }), 120);
    } else {
      goToSection(id, { focus: true });
    }
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
      <div
        ref={specular}
        className="glass mx-auto flex h-[60px] max-w-[76rem] items-center justify-between gap-3 rounded-full pr-2 pl-5 sm:pl-6"
      >
        <a
          href="https://portafolio-mc.vercel.app/"
          onClick={(e) => {
            e.preventDefault();
            goToTop();
          }}
          className="relative z-[2] -m-2 rounded-full p-2"
          aria-label="MC, volver al inicio"
        >
          <Logo size={19} labelled={false} />
        </a>

        <nav aria-label="Secciones" className="relative z-[2] hidden md:block">
          <LayoutGroup id="nav">
            <ul className="flex items-center gap-1">
              {SECTIONS.map((s) => {
                const isActive = active === s.id;
                return (
                  <li key={s.id}>
                    <a
                      href={sectionHref(s.id)}
                      onClick={(e) => navigate(e, s.id)}
                      aria-current={isActive ? "true" : undefined}
                      className={`relative inline-flex h-9 items-center rounded-full px-3.5 text-[0.9375rem] transition-colors duration-150 ${
                        isActive ? "text-fg" : "text-fg-2 hover:text-fg"
                      }`}
                    >
                      {s.label}
                      {isActive && (
                        <motion.span
                          layoutId="nav-active"
                          transition={spring.snap}
                          className="absolute bottom-0.5 left-1/2 -ml-[3px] size-[6px] rounded-[1.5px] bg-brand"
                          aria-hidden
                        />
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
          </LayoutGroup>
        </nav>

        <motion.div layout="position" transition={{ duration: dur.base, ease: ease.out }} className="relative z-[2] flex items-center gap-2">
          <ThemeToggle />
          <AnimatePresence initial={false} mode="popLayout">
            {!ctaInView && (
              <motion.div
                key="cta"
                className="hidden sm:block"
                initial={{ opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.96, filter: "blur(2px)", transition: { duration: dur.fast } }}
                transition={{ duration: dur.base, ease: ease.out }}
              >
                <ButtonLink href={href("cotizador")} size="sm">
                  Pedir presupuesto
                </ButtonLink>
              </motion.div>
            )}
          </AnimatePresence>
          <button
            ref={toggleRef}
            type="button"
            className="press grid size-11 place-items-center rounded-full text-fg md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? "x" : "menu"} size={20} />
          </button>
        </motion.div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu-movil"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98, transition: { duration: dur.fast } }}
            transition={{ duration: dur.base, ease: ease.out }}
            style={{ transformOrigin: "top right" }}
            className="glass glass--strong glass--float mx-auto mt-2 max-w-[76rem] rounded-[var(--r-lg)] p-2 md:hidden"
          >
            <nav aria-label="Secciones (móvil)" className="relative z-[2]">
              <ul>
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={sectionHref(s.id)}
                      onClick={(e) => navigate(e, s.id, true)}
                      aria-current={active === s.id ? "true" : undefined}
                      className="flex min-h-12 items-center justify-between rounded-[var(--r-md)] px-4 text-[1.0625rem] text-fg active:bg-[color-mix(in_oklab,var(--mc-fg)_6%,transparent)]"
                    >
                      <span className="flex items-center gap-3">
                        {s.label}
                        {active === s.id && <span className="size-[6px] rounded-[1.5px] bg-brand" aria-hidden />}
                      </span>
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
