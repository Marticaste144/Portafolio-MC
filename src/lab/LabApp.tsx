import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useLayoutEffect } from "react";
import { dur, ease } from "./motion";
import { goToSection, href, useRoute, VIEWS, type ViewId } from "./router";
import { ThemeProvider } from "./theme";
import { AmountVisibilityProvider } from "./ui/Data";
import { ToastProvider } from "./ui/Feedback";
import { Icon } from "./ui/Icon";
import { Menu } from "./ui/Overlays";
import { LabIndex } from "./views/LabIndex";
import { Landing } from "./views/Landing";
import { Cotizador } from "./views/Cotizador";
import { Admin } from "./views/Admin";
import { Acceso } from "./views/Acceso";
import { Privado } from "./views/Privado";
import { PresupuestoPDF } from "./views/PresupuestoPDF";
import { Sistema } from "./views/Sistema";

const TITLES: Record<ViewId, string> = {
  inicio: "Martina Castellani · Webs y sistemas a medida",
  cotizador: "Pedir presupuesto · MC.",
  admin: "Administración · MC.",
  acceso: "Acceso · MC.",
  privado: "Administración privada · MC.",
  pdf: "Presupuesto PDF · MC.",
  sistema: "Sistema de diseño · MC.",
  indice: "Índice · Nueva versión MC.",
};

const DESCRIPTION =
  "Diseño y desarrollo de páginas web, sistemas de gestión y plataformas a medida para negocios, del diseño a producción.";

function View({ view, params }: { view: ViewId; params: URLSearchParams }) {
  switch (view) {
    case "cotizador":
      return <Cotizador refId={params.get("ref")} />;
    case "admin":
      return <Admin />;
    case "acceso":
      return <Acceso />;
    case "privado":
      return <Privado />;
    case "pdf":
      return <PresupuestoPDF />;
    case "sistema":
      return <Sistema />;
    case "indice":
      return <LabIndex />;
    default:
      return <Landing />;
  }
}

/**
 * Acceso a las vistas de la nueva versión mientras se evalúa en local.
 * Es una herramienta de revisión, no parte del diseño: se retira al publicar.
 */
function LabSwitcher({ view }: { view: ViewId }) {
  return (
    <div className="lab-switcher fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 z-[45] print:hidden sm:left-5">
      <Menu
        label="Vistas de la nueva versión"
        align="start"
        side="top"
        items={VIEWS.map((v) => ({
          label: v.label,
          icon: v.id === view ? "check" : undefined,
          onSelect: () => (window.location.hash = href(v.id)),
        }))}
        trigger={(p) => (
          <button
            {...p}
            type="button"
            className="glass glass--strong glass--float press inline-flex h-10 items-center gap-2 rounded-full pr-3 pl-3.5 text-[0.8125rem] font-medium text-fg"
          >
            <span className="relative z-[2] size-2 rounded-[2px] bg-brand" aria-hidden />
            <span className="relative z-[2]">Vistas</span>
            <Icon name="chevronDown" size={14} className="relative z-[2] rotate-180 text-fg-3" />
            <span className="sr-only">: cambiar de vista (herramienta de revisión)</span>
          </button>
        )}
      />
    </div>
  );
}

function Shell() {
  const { view, params, anchor } = useRoute();

  useLayoutEffect(() => {
    document.body.dataset.surface = "lab";
    return () => {
      delete document.body.dataset.surface;
    };
  }, []);

  // Título y descripción por vista (la landing es la que se indexa al publicar)
  useEffect(() => {
    document.title = TITLES[view];
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) return;
    const prev = meta.content;
    meta.content = DESCRIPTION;
    return () => {
      meta.content = prev;
    };
  }, [view]);

  // Al cambiar de vista se empieza arriba; si la dirección trae una sección, se va directo a ella
  useEffect(() => {
    if (anchor) {
      const t = window.setTimeout(() => goToSection(anchor, { smooth: false }), 60);
      return () => window.clearTimeout(t);
    }
    window.scrollTo({ top: 0 });
  }, [view, anchor]);

  return (
    <div className="mc">
      <a
        href="#contenido"
        onClick={(e) => (e.preventDefault(), document.getElementById("contenido")?.focus())}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-raised focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          id="contenido"
          tabIndex={-1}
          className="outline-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: dur.fast, ease: ease.out }}
        >
          <View view={view} params={params} />
        </motion.div>
      </AnimatePresence>
      <LabSwitcher view={view} />
    </div>
  );
}

export default function LabApp() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <AmountVisibilityProvider>
          <ToastProvider>
            <Shell />
          </ToastProvider>
        </AmountVisibilityProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
