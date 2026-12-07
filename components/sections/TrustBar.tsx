/**
 * components/sections/TrustBar.tsx
 *
 * Franja de presencia bajo el hero: lugar físico, emisión en el mostrador y credenciales.
 * No es un strip de íconos genéricos — la firma es el aeropuerto de Córdoba.
 */
import Image from "next/image";
import { GOOGLE_MAPS_LINK } from "@/lib/constants";

const titleClass =
  "font-[family-name:var(--font-elaine)] block text-sm font-semibold text-balance text-white lg:text-base";
const detailClass = "mt-0.5 block text-xs text-white/75 lg:text-sm";

export function TrustBar() {
  return (
    <section
      aria-label="Presencia en el aeropuerto y credenciales"
      className="border-b border-white/10 bg-[#0b4058]"
    >
      <ul className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-y-4 px-6 py-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:py-5">
        <li className="col-span-2 min-w-0 lg:col-span-1 lg:pr-6">
          <a
            href={GOOGLE_MAPS_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-w-0 items-center gap-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#dae553] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b4058]"
          >
            <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-white/15 lg:h-[4.5rem] lg:w-28">
              <Image
                src="/nosotros-local.jpg"
                alt=""
                fill
                sizes="112px"
                className="object-cover object-[center_35%]"
                aria-hidden
              />
            </div>
            <span className="min-w-0 text-left">
              <span className={titleClass}>hall de arribos · Aeropuerto de Córdoba</span>
              <span className="mt-0.5 block text-xs text-[#dae553] underline-offset-2 group-hover:underline lg:text-sm">
                Cómo llegar
              </span>
            </span>
          </a>
        </li>

        <li className="min-w-0 border-t border-white/10 pt-4 pr-4 lg:border-t-0 lg:border-l lg:px-6 lg:pt-0">
          <span className={titleClass}>Emitimos en el momento</span>
          <span className={detailClass}>Tu pasaje, en el mostrador</span>
        </li>

        <li className="min-w-0 border-t border-l border-white/10 pt-4 pl-4 lg:border-t-0 lg:pt-0 lg:pl-6">
          <span className={titleClass}>
            Agencia habilitada
            <span aria-hidden="true" className="hidden lg:inline">
              {" ·"}
            </span>{" "}
            <span className="block lg:inline">Legajo 20455</span>
          </span>
          <a
            href="https://camaracbaturismo.org.ar/"
            target="_blank"
            rel="noopener noreferrer"
            className={`${detailClass} rounded underline decoration-white/35 underline-offset-2 outline-none transition-colors hover:text-[#dae553] hover:decoration-[#dae553] focus-visible:ring-2 focus-visible:ring-[#dae553]`}
          >
            Cámara de Turismo de la Provincia de Córdoba
          </a>
        </li>
      </ul>
    </section>
  );
}
