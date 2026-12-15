import { motion } from "framer-motion";
import { ease, reveal, revealItem } from "../motion";
import { AboutSection } from "../public/AboutSection";
import { GENERAL_MESSAGE, waLink } from "../data/contact";
import { HeroScene } from "../public/HeroScene";
import { ProjectsSection } from "../public/ProjectsSection";
import { PublicFooter } from "../public/PublicFooter";
import { PublicNav } from "../public/PublicNav";
import { goToSection, href, sectionHref } from "../router";
import { ButtonLink } from "../ui/Controls";
import { Icon } from "../ui/Icon";

/*
 * Recorrido comercial de la landing (una sola página):
 *   1. Hero: qué hago y para quién. Acción principal: pedir presupuesto.
 *   2. Servicios: el abanico completo, de una página web a un sistema.
 *   3. Proyectos: la prueba. Acción contextual: «Quiero … similar» (WhatsApp
 *      con el proyecto nombrado) y «Pedir presupuesto» con la referencia.
 *   4. Sobre mí: ingeniería y creatividad, formación, tecnologías e idiomas.
 *   5. Contacto: cierre con las dos vías (cotizador y WhatsApp) y qué pasa después.
 * «Pedir presupuesto» aparece en el hero y en el cierre; el del header se
 * muestra solo cuando ninguno de esos dos está en pantalla.
 */

const SERVICES = [
  {
    title: "Páginas web",
    text: "Para presentar tu negocio, mostrar lo que hacés y recibir consultas. Rápidas, claras y fáciles de actualizar.",
  },
  {
    title: "Sistemas de gestión",
    text: "Turnos, clientes, cuotas y reportes en un solo lugar, armados alrededor de cómo trabajás.",
  },
  {
    title: "Tiendas y portales",
    text: "Catálogos con pedidos, o un espacio privado donde tus clientes ven sus reservas, pagos y comprobantes.",
  },
  {
    title: "Pagos y automatizaciones",
    text: "Cobros online con Mercado Pago, recordatorios y avisos automáticos, y conexión con las herramientas que ya usás.",
  },
  {
    title: "Acompañamiento",
    text: "Después de publicar sigo a cargo: ajustes, mejoras y soporte de alguien que conoce el sistema por dentro.",
  },
];

const intro = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: ease.out, delay },
});

export function Landing() {
  return (
    <div className="mc-ambient">
      <PublicNav />

      <main>
        {/* 1 · Hero */}
        <section id="inicio" tabIndex={-1} aria-labelledby="hero-title" className="relative overflow-hidden outline-none">
          <div className="mx-auto grid min-h-[100svh] max-w-[76rem] items-center gap-6 px-5 pt-24 pb-14 sm:px-8 lg:grid-cols-12 lg:gap-4 lg:pt-20 lg:pb-10">
            <div className="min-w-0 lg:col-span-7">
              <motion.h1 id="hero-title" className="t-display max-w-[17ch] text-fg" {...intro(0)}>
                Webs y sistemas a{"\u00a0"}medida, del diseño a{"\u00a0"}producción<span className="text-brand">.</span>
              </motion.h1>
              <motion.p className="t-lead mt-6 max-w-[42ch]" {...intro(0.08)}>
                Soy Martina Castellani. Diseño la interfaz, programo el sistema y lo mantengo funcionando cuando ya lo usan clientes reales.
              </motion.p>
              <motion.div className="mt-9 flex flex-col gap-3 min-[26rem]:flex-row min-[26rem]:flex-wrap min-[26rem]:items-center" {...intro(0.16)}>
                <ButtonLink href={href("cotizador")} size="lg" iconEnd="arrowRight" data-primary-cta>
                  Pedir presupuesto
                </ButtonLink>
                <ButtonLink
                  href={sectionHref("proyectos")}
                  size="lg"
                  variant="glass"
                  onClick={(e) => {
                    e.preventDefault();
                    goToSection("proyectos", { focus: true });
                  }}
                >
                  Ver proyectos
                </ButtonLink>
              </motion.div>
            </div>
            <div className="relative mx-auto w-full max-w-[34rem] lg:col-span-5 lg:max-w-none lg:translate-x-[6%] lg:scale-[1.12]">
              <HeroScene />
            </div>
          </div>
        </section>

        {/* 2 · Servicios */}
        <section id="servicios" tabIndex={-1} aria-labelledby="servicios-titulo" className="outline-none">
          <div className="mx-auto grid max-w-[76rem] gap-10 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:py-32">
            <motion.div className="lg:col-span-5" {...reveal}>
              <div className="lg:sticky lg:top-28">
                <h2 id="servicios-titulo" className="t-h1 max-w-[16ch] text-fg">
                  Diseño con propósito. Tecnología que resuelve<span className="text-brand">.</span>
                </h2>
                <p className="t-lead mt-6 max-w-[44ch]">
                  Desde una página para presentar tu negocio hasta un sistema que ordena turnos, clientes y cobros. Primero entiendo cómo trabajás; después diseño y programo la solución, simple de usar para vos y para tus clientes.
                </p>
              </div>
            </motion.div>
            <ol className="min-w-0 lg:col-span-7">
              {SERVICES.map((s, i) => (
                <motion.li
                  key={s.title}
                  className="group grid gap-2 border-t border-hairline py-7 last:border-b sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-8"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.5, ease: ease.out, delay: i * 0.05 }}
                >
                  <h3 className="t-h3 flex items-center gap-3 text-fg">
                    <span className="size-2 shrink-0 rounded-[2px] bg-hairline-strong transition-colors duration-200 group-hover:bg-brand" aria-hidden />
                    {s.title}
                  </h3>
                  <p className="t-body max-w-[48ch]">{s.text}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* 3 · Proyectos */}
        <ProjectsSection />

        {/* 4 · Sobre mí, formación y tecnologías */}
        <AboutSection />

        {/* 5 · Contacto */}
        <section id="contacto" tabIndex={-1} aria-labelledby="contacto-titulo" className="px-3 pb-24 outline-none sm:px-5">
          <motion.div className="glass glass--float mx-auto max-w-[76rem] overflow-hidden rounded-[var(--r-xl)]" {...reveal}>
            <div className="relative z-[2] grid gap-10 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 lg:col-span-7">
                <h2 id="contacto-titulo" className="t-h1 text-fg">
                  ¿Tenés un proyecto en mente?
                </h2>
                <p className="t-lead mt-4 max-w-[46ch]">Contame qué necesitás con el cotizador, o escribime directo. Te respondo en menos de 24 horas.</p>
                {/* Mismo alto, mismo ancho y mismo radio: dos caminos del mismo peso visual, con el principal en violeta */}
                <div className="contact-actions mt-9 grid max-w-[36rem] gap-3 sm:grid-cols-2">
                  <ButtonLink href={href("cotizador")} size="lg" iconEnd="arrowRight" className="w-full" data-primary-cta>
                    Pedir presupuesto
                  </ButtonLink>
                  <ButtonLink href={waLink(GENERAL_MESSAGE)} size="lg" variant="glass" external className="w-full" data-whatsapp>
                    <Icon name="whatsapp" size={19} className="wa-glyph relative z-[2]" />
                    <span className="relative z-[2]">Escribime por WhatsApp</span>
                  </ButtonLink>
                </div>
              </div>
              <ol className="min-w-0 self-end lg:col-span-5">
                {[
                  { t: "Me contás tu idea", d: "Con el cotizador o por WhatsApp, con tus palabras." },
                  { t: "Te respondo en menos de 24 horas", d: "Si hace falta, te hago algunas preguntas para entender bien el caso." },
                  { t: "Te preparo una propuesta a medida", d: "Con el alcance, los tiempos y el presupuesto." },
                ].map((s, i) => (
                  <motion.li key={s.t} className="grid grid-cols-[1.75rem_1fr] gap-x-3 border-t border-hairline py-4 first:border-t-0 first:pt-0 last:pb-0" {...revealItem(i + 2)}>
                    <span className="tnum pt-0.5 font-code text-[0.875rem] text-brand-ink" aria-hidden>
                      {i + 1}
                    </span>
                    <span>
                      <span className="block font-medium text-fg">{s.t}</span>
                      <span className="t-caption mt-0.5 block">{s.d}</span>
                    </span>
                  </motion.li>
                ))}
              </ol>
            </div>
          </motion.div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
