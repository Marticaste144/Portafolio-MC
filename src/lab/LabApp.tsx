import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useLayoutEffect } from "react";
import { dur, ease } from "./motion";
import { href, scrollToAnchor, useRoute, VIEWS, type ViewId } from "./router";
import { ThemeProvider, useTheme } from "./theme";
import { Segmented } from "./ui/Controls";
import { AmountVisibilityProvider } from "./ui/Data";
import { ToastProvider } from "./ui/Feedback";
import { Icon } from "./ui/Icon";
import { Menu } from "./ui/Overlays";
import { LabIndex } from "./views/LabIndex";
import { Portada } from "./views/Portada";
import { Proyectos } from "./views/Proyectos";
import { Cotizador } from "./views/Cotizador";
import { Admin } from "./views/Admin";
import { PresupuestoPDF } from "./views/PresupuestoPDF";
import { Sistema } from "./views/Sistema";

const TITLES: Record<ViewId, string> = {
  inicio: "Laboratorio",
  portada: "Portada",
  proyectos: "Proyectos",
  cotizador: "Cotizador",
  admin: "Administración",
  pdf: "Presupuesto PDF",
  sistema: "Sistema",
};

function View({ view, params }: { view: ViewId; params: URLSearchParams }) {
  switch (view) {
    case "portada":
      return <Portada />;
    case "proyectos":
      return <Proyectos />;
    case "cotizador":
      return <Cotizador refId={params.get("ref")} />;
    case "admin":
      return <Admin />;
    case "pdf":
      return <PresupuestoPDF />;
    case "sistema":
      return <Sistema />;
    default:
      return <LabIndex />;
  }
}

/** Barra del laboratorio: herramienta de evaluación, no parte del diseño del producto. */
function LabToolbar({ view }: { view: ViewId }) {
  const { variant, setVariant } = useTheme();
  return (
    <div className="lab-toolbar pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[80] flex justify-center px-3 print:hidden">
      <div
        role="toolbar"
        aria-label="Laboratorio de diseño"
        className="glass glass--strong glass--float pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full p-1.5"
      >
        <Menu
          label="Vistas del laboratorio"
          align="start"
          items={[{ id: "inicio", label: "Índice" }, ...VIEWS].map((v) => ({
            label: v.id === "inicio" ? "Índice del laboratorio" : v.label,
            icon: v.id === view ? "check" : undefined,
            onSelect: () => (window.location.hash = href(v.id as ViewId)),
          }))}
          trigger={(p) => (
            <button {...p} type="button" className="press relative z-[2] inline-flex h-9 items-center gap-2 rounded-full pr-3 pl-3.5 text-sm font-medium text-fg">
              <span className="size-2 rounded-[2px] bg-brand" aria-hidden />
              <span className="max-w-[8.5rem] truncate">{TITLES[view]}</span>
              <Icon name="chevronDown" size={15} className="text-fg-3" />
              <span className="sr-only">: cambiar de vista</span>
            </button>
          )}
        />
        <span className="h-5 w-px bg-hairline" aria-hidden />
        <Segmented
          label="Propuesta visual"
          size="sm"
          value={variant}
          onChange={(v) => setVariant(v)}
          options={[
            { value: "a", label: "A" },
            { value: "b", label: "B" },
          ]}
        />
        <span className="hidden h-5 w-px bg-hairline min-[400px]:block" aria-hidden />
        <div className="hidden min-[400px]:block">
          <ThemePreferenceCompact />
        </div>
      </div>
    </div>
  );
}

function ThemePreferenceCompact() {
  const { pref, setPref } = useTheme();
  return (
    <Segmented
      label="Tema"
      size="sm"
      hideLabels
      value={pref}
      onChange={(v, o) => setPref(v, o)}
      options={[
        { value: "system", label: "Tema del sistema", icon: "monitor" },
        { value: "light", label: "Tema claro", icon: "sun" },
        { value: "dark", label: "Tema oscuro", icon: "moon" },
      ]}
    />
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

  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.title = `${TITLES[view]} · Laboratorio MC.`;
  }, [view]);

  useEffect(() => {
    if (!anchor) return;
    const t = window.setTimeout(() => scrollToAnchor(anchor), 260);
    return () => window.clearTimeout(t);
  }, [anchor, view]);

  return (
    <div className="mc">
      <a href="#contenido" onClick={(e) => (e.preventDefault(), document.getElementById("contenido")?.focus())} className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-raised focus:px-4 focus:py-2">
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
      <LabToolbar view={view} />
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

