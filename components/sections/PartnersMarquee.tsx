/**
 * components/sections/PartnersMarquee.tsx
 *
 * Franja de compañías con las que trabaja 787 Rumbos (D-012).
 *
 * El loop es solo CSS (`.partners-*` en globals.css). Cada logo tiene un tamaño
 * fijo en px enteros, así que el ancho de la pista no depende de que carguen
 * las imágenes, y la animación mueve exactamente el ancho de una copia.
 */
import type { CSSProperties } from "react";
import { partnerLogos, type Partner } from "@/lib/constants";

const CELL_GAP_PX = 56;
const SPEED_PX_PER_S = 25;
const MIN_COVERED_PX = 3840;

const groupWidth = partnerLogos.reduce((sum, logo) => sum + logo.width + CELL_GAP_PX, 0);
const groupsPerCopy = Math.ceil(MIN_COVERED_PX / groupWidth);
const copyWidth = groupWidth * groupsPerCopy;

const trackStyle = {
  "--partners-gap": `${CELL_GAP_PX}px`,
  "--partners-shift": `-${copyWidth}px`,
  "--partners-duration": `${copyWidth / SPEED_PX_PER_S}s`,
} as CSSProperties;

function Logo({ logo, decorative }: { logo: Partner; decorative: boolean }) {
  return (
    // next/image es un client component: 60 instancias se hidratarían para
    // servir el mismo archivo sin srcset. Este <img> sale del servidor y listo.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo.imageSrc}
      alt={decorative ? "" : logo.name}
      width={logo.width}
      height={logo.height}
      loading="eager"
      decoding="async"
      fetchPriority="low"
      style={{ width: logo.width, height: logo.height }}
    />
  );
}

export function PartnersMarquee() {
  const hiddenGroups = Array.from({ length: groupsPerCopy * 2 - 1 }, (_, group) => group);

  return (
    <section
      aria-label="Compañías con las que trabajamos"
      className="w-full overflow-hidden border-y border-[#0b4058]/5 bg-white py-6 md:py-8"
    >
      <p className="mb-5 px-6 text-center font-[family-name:var(--font-elaine)] text-xs font-semibold uppercase tracking-wider text-[#0b4058]/80">
        Trabajamos con
      </p>

      <div className="partners-marquee">
        <div className="partners-track" style={trackStyle}>
          <ul className="partners-set" role="list">
            {partnerLogos.map((logo) => (
              <li key={logo.name} className="partners-cell">
                <Logo logo={logo} decorative={false} />
              </li>
            ))}
          </ul>
          <div className="partners-set" aria-hidden="true">
            {hiddenGroups.flatMap((group) =>
              partnerLogos.map((logo) => (
                <div key={`${group}-${logo.name}`} className="partners-cell">
                  <Logo logo={logo} decorative />
                </div>
              )),
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
