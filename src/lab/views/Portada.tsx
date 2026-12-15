import { motion } from "framer-motion";
import { useRef } from "react";
import { profile } from "../../data/profile";
import { ease, reveal } from "../motion";
import { PublicFooter } from "../public/PublicFooter";
import { HeroScene } from "../public/HeroScene";
import { PublicNav } from "../public/PublicNav";
import { href } from "../router";
import { ButtonLink } from "../ui/Controls";
import { Icon } from "../ui/Icon";

const SERVICES = [
  {
    title: "Sitios web",
    text: "Para presentar tu negocio con claridad y recibir consultas. Rápidos, accesibles y fáciles de actualizar.",
  },
  {
    title: "Sistemas de gestión",
    text: "Turnos, clientes, cuotas y reportes en un mismo lugar, armados alrededor de cómo trabajás.",
  },
  {
    title: "Pagos e integraciones",
    text: "Cobros con Mercado Pago, avisos por correo y conexión con las herramientas que ya usás.",
  },
  {
    title: "Mantenimiento",
    text: "Ajustes y mejoras una vez publicado, con alguien que conoce el sistema por dentro.",
  },
];

const FACTS = [
  { k: "Formación", v: "Técnica en Programación. Estudiante de Ingeniería en Sistemas." },
  { k: "En producción", v: "MUV Gimnasia Postural, con turnos y pagos reales por Mercado Pago." },
  { k: "Herramientas", v: "React, Next.js, TypeScript, Supabase, Mercado Pago, Resend y Vercel." },
];

const intro = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: ease.out, delay },
});

export function Portada() {
  const heroRef = useRef<HTMLElement>(null);
  const whatsapp = `https://wa.me/549${profile.phone}`;

  return (
    <div className="mc-ambient">
      <PublicNav />

      <main>
        {/* Hero */}
        <section ref={heroRef} aria-labelledby="hero-title" className="relative overflow-hidden">
          <div className="mx-auto grid min-h-[100dvh] max-w-[76rem] items-center gap-6 px-5 pt-24 pb-16 sm:px-8 lg:grid-cols-12 lg:gap-4 lg:pt-20 lg:pb-10">
            <div className="lg:col-span-7">
              <motion.h1 id="hero-title" className="t-display max-w-[17ch] text-fg" {...intro(0)}>
                Webs y sistemas a medida, del diseño a producción<span className="text-brand">.</span>
              </motion.h1>
              <motion.p className="t-lead mt-6 max-w-[42ch]" {...intro(0.08)}>
                Soy Martina Castellani. Diseño la interfaz, programo el sistema y lo mantengo funcionando cuando ya lo usan clientes reales.
              </motion.p>
              <motion.div className="mt-9 flex flex-wrap items-center gap-3" {...intro(0.16)}>
                <ButtonLink href={href("cotizador")} size="lg" iconEnd="arrowRight">
                  Pedir presupuesto
                </ButtonLink>
                <ButtonLink href={href("proyectos")} size="lg" variant="glass">
                  Ver proyectos
                </ButtonLink>
              </motion.div>
            </div>
            <div className="relative mx-auto w-full max-w-[34rem] lg:col-span-5 lg:max-w-none lg:translate-x-[6%] lg:scale-[1.12]">
              <HeroScene pointerTarget={heroRef} />
            </div>
          </div>
        </section>

        {/* Presentación */}
        <section id="sobre-mi" aria-labelledby="sobre-titulo" className="scroll-mt-24">
          <div className="mx-auto grid max-w-[76rem] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:py-32">
            <motion.div className="lg:col-span-7" {...reveal}>
              <h2 id="sobre-titulo" className="t-h1 max-w-[20ch] text-fg">
                Trabajo con negocios que necesitan más que una página.
              </h2>
              <p className="t-lead mt-6 max-w-[56ch]">
                Turnos, pagos online, paneles para administrar el día a día. Me ocupo del proceso completo: entiendo cómo funciona tu negocio, diseño cada pantalla, desarrollo el sistema y lo publico. Después sigo a cargo, porque un sistema en uso siempre necesita ajustes.
              </p>
            </motion.div>

            <motion.div className="lg:col-span-5 lg:pt-3" {...reveal} transition={{ ...reveal.transition, delay: 0.08 }}>
              <dl className="divide-y divide-hairline border-y border-hairline">
                {FACTS.map((f) => (
                  <div key={f.k} className="grid gap-1 py-5 sm:grid-cols-[9rem_1fr] sm:gap-4">
                    <dt className="t-caption pt-0.5">{f.k}</dt>
                    <dd className="text-fg">{f.v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                <a href={profile.cvUrl} download className="link inline-flex items-center gap-1.5 font-medium">
                  <Icon name="download" size={17} />
                  Descargar CV
                </a>
                {profile.linkedinUrl && (
                  <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1.5 font-medium">
                    LinkedIn
                    <Icon name="arrowUpRight" size={16} />
                    <span className="sr-only">(se abre en una pestaña nueva)</span>
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Servicios */}
        <section id="servicios" aria-labelledby="servicios-titulo" className="scroll-mt-24">
          <div className="mx-auto grid max-w-[76rem] gap-10 px-5 pb-24 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:pb-32">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                <h2 id="servicios-titulo" className="t-h2 max-w-[16ch] text-fg">
                  Qué puedo resolver en tu negocio
                </h2>
                <p className="t-body mt-4 max-w-[36ch]">Si todavía no sabés qué necesitás, el cotizador te guía con preguntas simples.</p>
              </div>
            </div>
            <ol className="lg:col-span-8">
              {SERVICES.map((s, i) => (
                <motion.li
                  key={s.title}
                  className="group grid gap-2 border-t border-hairline py-7 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-8"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.5, ease: ease.out, delay: i * 0.05 }}
                >
                  <h3 className="t-h3 flex items-center gap-3 text-fg">
                    <span className="size-2 rounded-[2px] bg-hairline-strong transition-colors duration-200 group-hover:bg-brand" aria-hidden />
                    {s.title}
                  </h3>
                  <p className="t-body max-w-[48ch]">{s.text}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* Cierre */}
        <section id="contacto" aria-labelledby="contacto-titulo" className="scroll-mt-24 px-3 pb-28 sm:px-5">
          <motion.div className="glass glass--float mx-auto max-w-[76rem] overflow-hidden rounded-[var(--r-xl)]" {...reveal}>
            <div className="relative z-[2] grid gap-8 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <h2 id="contacto-titulo" className="t-h1 text-fg">
                  ¿Tenés un proyecto en mente?
                </h2>
                <p className="t-lead mt-4 max-w-[46ch]">
                  Contame qué necesitás. Te respondo en menos de 24 horas para conversar y armar una propuesta.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
                <ButtonLink href={href("cotizador")} size="lg" iconEnd="arrowRight">
                  Pedir presupuesto
                </ButtonLink>
                <ButtonLink href={whatsapp} size="lg" variant="ghost" icon="whatsapp" external>
                  WhatsApp
                </ButtonLink>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
