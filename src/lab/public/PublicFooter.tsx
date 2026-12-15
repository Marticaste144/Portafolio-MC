import { profile } from "../../data/profile";
import { goToTop } from "../router";
import { Icon } from "../ui/Icon";

/** URL pública del portafolio: la misma que usa la firma en los sitios de clientes. */
export const PORTFOLIO_URL = "https://portafolio-mc.vercel.app/";

/**
 * Pie: copyright, la firma que uso en los sitios de mis clientes
 * («Diseño & desarrollo por MC», verificada en Graan Studio y Pilates) y
 * volver arriba. Acá la firma apunta a este mismo sitio, así que vuelve al
 * inicio de la landing sin recargar.
 */
export function PublicFooter() {
  return (
    <footer className="border-t border-hairline">
      <div className="mx-auto grid max-w-[76rem] grid-cols-1 items-center justify-items-center gap-3 px-5 pt-8 pb-24 text-center text-[0.875rem] text-fg-3 sm:grid-cols-3 sm:gap-4 sm:px-8 sm:pb-10">
        <p className="sm:justify-self-start sm:text-left">
          © {new Date().getFullYear()} {profile.name}
        </p>
        <a
          href={PORTFOLIO_URL}
          onClick={(e) => {
            e.preventDefault();
            goToTop();
          }}
          className="rounded-[4px] underline-offset-4 transition-colors duration-150 hover:text-fg hover:underline"
        >
          Diseño &amp; desarrollo por MC
        </a>
        <button
          type="button"
          onClick={goToTop}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-[4px] transition-colors duration-150 hover:text-fg sm:justify-self-end"
        >
          Volver arriba
          <Icon name="arrowRight" size={14} className="-rotate-90" />
        </button>
      </div>
    </footer>
  );
}
