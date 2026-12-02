/**
 * components/sections/AboutUs.tsx
 *
 * «Ida y vuelta»: el mostrador del hall de arribos en tres momentos del viaje.
 * Los rótulos retoman el tablero del hero (mono, ámbar sobre petróleo) sin
 * split-flap ni animación. El copy habla del equipo: no promete qué persona atiende.
 */
import Image from "next/image";
import { MapPin } from "lucide-react";
import { GOOGLE_MAPS_LINK } from "@/lib/constants";

const moments = [
  {
    label: "Antes",
    text: "Pasás por el mostrador del hall de arribos, en Planta Baja del Aeropuerto de Córdoba, y nos contás a dónde querés ir.",
  },
  {
    label: "En el momento",
    text: "Cotizamos con vos y, si te cierra, emitimos tu pasaje en el momento.",
  },
  {
    label: "A la vuelta",
    text: "Como estamos en arribos, muchos clientes pasan a saludarnos al volver y nos cuentan el viaje.",
  },
];

export function AboutUs() {
  return (
    <section id="nosotros" aria-labelledby="ida-y-vuelta-title" className="bg-[#f9f9f9]">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-14 md:grid-cols-12 md:items-center md:gap-12 md:py-16">
        <div className="md:col-span-5 lg:col-span-4 lg:col-start-2">
          <Image
            src="/nosotros.jpg"
            alt="Fer, del equipo de 787 Rumbos, en la feria FIT América Latina"
            width={640}
            height={615}
            sizes="(max-width: 767px) calc(100vw - 48px), (max-width: 1151px) 36vw, 352px"
            className="aspect-[5/4] w-full rounded-lg object-cover object-[45%_100%] ring-1 ring-[#0b4058]/10 md:aspect-[4/5]"
          />
        </div>

        <div className="md:col-span-7 lg:col-span-6">
          <h2
            id="ida-y-vuelta-title"
            className="font-[family-name:var(--font-elaine)] text-3xl font-bold tracking-tight text-balance md:text-4xl"
          >
            Ida y vuelta
          </h2>

          <ol className="mt-8 space-y-7 border-l border-[#0b4058]/20 pl-6">
            {moments.map((moment) => (
              <li key={moment.label} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute top-2 -left-[28px] h-[7px] w-[7px] rounded-[1px] bg-[#f7a92a]"
                />
                <p className="inline-block rounded-[3px] bg-[#041d29] px-2 py-1 font-mono text-[0.7rem] leading-4 font-bold tracking-[0.2em] text-[#f7a92a] uppercase">
                  {moment.label}
                </p>
                <p className="mt-2.5 max-w-xl text-[1.03rem] leading-relaxed text-pretty text-[#0b4058]/85">
                  {moment.text}
                </p>
              </li>
            ))}
          </ol>

          <a
            href={GOOGLE_MAPS_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#0b4058] px-6 py-3 text-sm font-bold text-[#0b4058] shadow-sm transition-all duration-200 hover:bg-[#0b4058] hover:text-white active:scale-[0.97]"
          >
            <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-current" />
            <span>Cómo llegar al mostrador</span>
          </a>
        </div>
      </div>
    </section>
  );
}
