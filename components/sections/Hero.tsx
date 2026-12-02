/**
 * Hero "tablero de partidas": solo tipografía y CSS, sin foto de fondo, para que
 * el LCP sea el h1 renderizado en el servidor. El tablero y "tu fila" (el
 * cotizador) viven en HeroActions (isla cliente), que ubica este copy en su grilla.
 */
import { HeroActions } from "@/components/sections/HeroActions";

export function Hero() {
  return (
    <section id="hero" aria-labelledby="hero-title" className="bg-[#0b4058] text-white">
      <HeroActions>
        <h1
          id="hero-title"
          className="font-[family-name:var(--font-elaine)] text-[2rem] font-extrabold leading-[1.08] tracking-tight text-balance sm:text-[2.6rem] lg:text-[3.25rem]"
        >
          787 Rumbos: tu agencia en el Aeropuerto de Córdoba
        </h1>
        <p className="text-lg leading-snug text-[#f7a92a] md:text-xl">
          El viaje empieza donde despegás.
        </p>
        <p className="text-base leading-relaxed text-white/90 md:text-[1.05rem]">
          Estamos en el hall de arribos, Planta Baja, y emitimos tu pasaje en el momento.
          Pasajes aéreos, paquetes y pasajes terrestres, con nuestro respaldo de principio a fin.
        </p>
      </HeroActions>
    </section>
  );
}
