/**
 * Hero "tablero de partidas" sobre la foto del ala al atardecer, oscurecida para
 * que el tablero tenga contraste. El h1 y el copy se renderizan en el servidor;
 * el tablero y la fila que cotiza viven en HeroActions (isla cliente).
 */
import Image from "next/image";
import { HeroActions } from "@/components/sections/HeroActions";

export function Hero() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-[#0b4058] text-white"
    >
      <Image
        src="/rumbos/vuelos.jpg"
        alt=""
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className="-z-20 object-cover object-[65%_35%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(11_64_88/0.86)_0%,rgb(8_48_67/0.84)_45%,rgb(4_29_41/0.95)_100%)]"
      />
      <HeroActions>
        <h1
          id="hero-title"
          className="font-[family-name:var(--font-elaine)] text-[1.85rem] font-extrabold leading-[1.08] tracking-tight text-balance sm:text-[2.6rem] lg:text-[3.25rem]"
        >
          787 Rumbos: tu agencia en el Aeropuerto de Córdoba
        </h1>
        <p className="font-[family-name:var(--font-elaine)] text-xl font-semibold text-[#f7a92a] sm:text-2xl">
          El viaje empieza donde despegás.
        </p>
        <p className="mx-auto max-w-2xl text-[0.95rem] leading-relaxed text-white/90 md:text-base">
          Estamos en el hall de arribos, Planta Baja, y emitimos tu pasaje en el momento.
        </p>
      </HeroActions>
    </section>
  );
}
