import { Icon } from "../ui/Icon";

/**
 * Espacio reservado para una captura real. No simula interfaces de clientes:
 * muestra el formato que hay que entregar.
 */
function ScreenSlot({ kind, src, srcSet, sizes, alt }: { kind: "desktop" | "mobile"; src?: string; srcSet?: string; sizes?: string; alt?: string }) {
  if (src) return <img src={src} srcSet={srcSet} sizes={sizes} alt={alt ?? ""} className="absolute inset-0 h-full w-full object-contain" loading="lazy" decoding="async" />;
  const desktop = kind === "desktop";
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-[6%] bg-surface-2 text-fg-3 [container-type:inline-size]">
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage: "repeating-linear-gradient(135deg, var(--mc-hairline) 0 1px, transparent 1px 12px)",
        }}
      />
      <span className="relative grid place-items-center rounded-[18%] bg-raised shadow-[inset_0_0_0_1px_var(--mc-hairline)]" style={{ width: desktop ? "9cqi" : "26cqi", height: desktop ? "9cqi" : "26cqi" }}>
        <Icon name="image" size={18} />
      </span>
      <span className="relative text-center leading-tight" style={{ fontSize: desktop ? "2.6cqi" : "7.4cqi" }}>
        <span className="block font-medium text-fg-2">Captura pendiente</span>
        <span className="tnum block">{desktop ? "1440 × 900" : "390 × 844"}</span>
      </span>
    </div>
  );
}

/** Computadora portátil: pantalla 16:10, marco de grafito, base con muesca. */
export function Laptop({ src, srcSet, sizes, alt }: { src?: string; srcSet?: string; sizes?: string; alt?: string }) {
  return (
    <div className="relative w-full" style={{ transformStyle: "preserve-3d" }}>
      <div
        className="relative mx-auto w-[88%] rounded-t-[2.4%_3.8%] bg-[#1f2128] p-[1.6%] pb-[2.2%] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),var(--elev-3)]"
        style={{ aspectRatio: "16 / 10.6" }}
      >
        <span className="absolute top-[0.7%] left-1/2 size-[0.7%] min-h-[3px] min-w-[3px] -translate-x-1/2 rounded-full bg-[#3a3d47]" aria-hidden />
        <div className="relative h-full w-full overflow-hidden rounded-[0.6%] bg-black">
          <ScreenSlot kind="desktop" src={src} srcSet={srcSet} sizes={sizes} alt={alt} />
          {/* Reflejo del vidrio */}
          <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgb(255_255_255/0.12)_0%,transparent_38%)]" aria-hidden />
        </div>
      </div>
      {/* Base */}
      <div className="relative mx-auto h-0 w-full pb-[2.6%]">
        <div className="absolute inset-0 rounded-b-[40%_100%] bg-[linear-gradient(180deg,#cfd2da_0%,#a9adb8_55%,#8e929d_100%)] shadow-[0_10px_24px_-10px_hsl(var(--shadow-hue)/0.6)]" />
        <span className="absolute top-0 left-1/2 h-[45%] w-[14%] -translate-x-1/2 rounded-b-[6px] bg-[#9a9ea9]" aria-hidden />
      </div>
    </div>
  );
}

/** Celular: relación 390 × 844, marco fino y cámara centrada. */
export function Phone({ src, srcSet, alt }: { src?: string; srcSet?: string; alt?: string }) {
  return (
    <div
      className="relative w-full rounded-[15%/7%] bg-[#1f2128] p-[3.6%] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),inset_0_0_0_2px_#3a3d47,var(--elev-3)]"
      style={{ aspectRatio: "390 / 844" }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[12%/5.6%] bg-black">
        <ScreenSlot kind="mobile" src={src} srcSet={srcSet} sizes="(min-width: 1024px) 145px, 19vw" alt={alt} />
        <span className="absolute top-[1.6%] left-1/2 h-[3.2%] w-[30%] -translate-x-1/2 rounded-full bg-[#0d0e12]" aria-hidden />
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgb(255_255_255/0.1)_0%,transparent_40%)]" aria-hidden />
      </div>
    </div>
  );
}
