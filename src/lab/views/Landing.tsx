import { motion } from "framer-motion";
import { profile } from "../../data/profile";
import { ease, reveal } from "../motion";
import { ArtEngineering, WatercolorSlot } from "../public/ArtEngineering";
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
 *   3. Proyectos: la prueba. Acción contextual: «Quiero un sistema similar».
 *   4. Sobre mí: arte e ingeniería, formación y herramientas.
 *   5. Contacto: cierre con las dos vías (cotizador y WhatsApp).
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

const stackOf = (category: string) => profile.stack.find((s) => s.category === category)?.items.join(", ") ?? "";

const FACTS = [
  { k: "Formación", v: "Técnica en Programación. Estudiante de Ingeniería en Sistemas." },
  { k: "Desarrollo", v: stackOf("Frontend") },
  { k: "Datos e integraciones", v: stackOf("Backend / Datos") },
  { k: "Herramientas", v: stackOf("Herramientas") },
  { k: "Idiomas", v: profile.languages.map((l) => `${l.name} ${l.level.toLowerCase()}`).join(" · ") },
];

const intro = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: ease.out, delay },
});

export function Landing() {
  const whatsapp = `https://wa.me/549${profile.phone}`;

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

        {/* 4 · Sobre mí: arte e ingeniería */}
        <section id="sobre-mi" tabIndex={-1} aria-labelledby="sobre-titulo" className="outline-none">
          <div className="mx-auto max-w-[76rem] px-5 py-24 sm:px-8 lg:py-32">
            <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
              <motion.div className="min-w-0 lg:col-span-5" {...reveal}>
                <p className="t-label text-brand-ink">Sobre mí</p>
                <h2 id="sobre-titulo" className="t-h1 mt-3 max-w-[14ch] text-fg">
                  Entre la lógica y la creatividad<span className="text-brand">.</span>
                </h2>
                <p className="t-lead mt-6 max-w-[42ch]">
                  La ingeniería me enseñó a entender cómo funcionan las cosas. Pintar con acuarelas, a imaginar cómo podrían ser.
                </p>
                <p className="t-body mt-4 max-w-[46ch]">
                  Disfruto tanto de resolver un problema complejo con código como de probar colores y composiciones en el papel. Esa combinación es mi forma de trabajar: precisión técnica, sensibilidad estética y atención a los detalles en cada proyecto.
                </p>
              </motion.div>
              <motion.div className="min-w-0 lg:col-span-7" {...reveal} transition={{ ...reveal.transition, delay: 0.08 }}>
                <ArtEngineering />
              </motion.div>
            </div>

            {/* Acuarelas reales: espacios reservados para sus fotos */}
            <div className="mt-16 grid gap-6 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-5">
                <h3 className="t-h3 text-fg">En el papel</h3>
                <p className="t-body mt-2 max-w-[40ch]">Algunas de mis acuarelas. Las fotos se suman en estos espacios.</p>
              </div>
              <ul className="grid grid-cols-3 gap-3 sm:gap-4 lg:col-span-7" aria-label="Acuarelas (fotos pendientes)">
                {[1, 2, 3].map((n) => (
                  <WatercolorSlot key={n} n={n} />
                ))}
              </ul>
            </div>

            {/* Formación y herramientas */}
            <div id="formacion" className="mt-24 grid gap-8 lg:grid-cols-12 lg:gap-10">
              <motion.div className="lg:col-span-5" {...reveal}>
                <h3 className="t-h2 text-fg">Formación y herramientas</h3>
                <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                  <a href={profile.cvUrl} download className="link inline-flex min-h-11 items-center gap-1.5 font-medium">
                    <Icon name="download" size={17} />
                    Descargar CV
                  </a>
                  {profile.linkedinUrl && (
                    <a href={profile.linkedinUrl} target="_blank" rel="noreferrer" className="link inline-flex min-h-11 items-center gap-1.5 font-medium">
                      LinkedIn
                      <Icon name="arrowUpRight" size={16} />
                      <span className="sr-only">(se abre en una pestaña nueva)</span>
                    </a>
                  )}
                </div>
              </motion.div>
              <motion.dl className="min-w-0 divide-y divide-hairline border-y border-hairline lg:col-span-7" {...reveal} transition={{ ...reveal.transition, delay: 0.06 }}>
                {FACTS.map((f) => (
                  <div key={f.k} className="grid gap-1 py-5 sm:grid-cols-[11rem_1fr] sm:gap-4">
                    <dt className="t-caption pt-0.5">{f.k}</dt>
                    <dd className="text-fg">{f.v}</dd>
                  </div>
                ))}
              </motion.dl>
            </div>
          </div>
        </section>

        {/* 5 · Contacto */}
        <section id="contacto" tabIndex={-1} aria-labelledby="contacto-titulo" className="px-3 pb-24 outline-none sm:px-5">
          <motion.div className="glass glass--float mx-auto max-w-[76rem] overflow-hidden rounded-[var(--r-xl)]" {...reveal}>
            <div className="relative z-[2] grid gap-8 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <h2 id="contacto-titulo" className="t-h1 text-fg">
                  ¿Tenés un proyecto en mente?
                </h2>
                <p className="t-lead mt-4 max-w-[46ch]">
                  Contame qué necesitás con el cotizador, o escribime directo. Te respondo en menos de 24 horas.
                </p>
              </div>
              <div className="flex flex-col gap-3 min-[26rem]:flex-row min-[26rem]:flex-wrap lg:col-span-5 lg:justify-end">
                <ButtonLink href={href("cotizador")} size="lg" iconEnd="arrowRight" data-primary-cta>
                  Pedir presupuesto
                </ButtonLink>
                <ButtonLink href={whatsapp} size="lg" variant="ghost" icon="whatsapp" external>
                  Escribime por WhatsApp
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
