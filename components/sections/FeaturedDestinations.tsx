import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bus, Calendar, Plane } from "lucide-react";
import {
  formatFeaturedDepartureFacts,
  formatFeaturedDepartureOrigin,
  type FeaturedDestinationCard,
} from "@/lib/catalog/logic";
import {
  FeaturedDestinationLink,
  FeaturedDestinationWaCta,
  FeaturedQuoteButton,
} from "./FeaturedDestinationsActions";

const GRID_LAYOUT = {
  1: { grid: "sm:max-w-sm", sizes: "(max-width: 640px) 100vw, 384px" },
  2: { grid: "sm:grid-cols-2 lg:max-w-3xl", sizes: "(max-width: 640px) 100vw, 384px" },
  3: {
    grid: "sm:grid-cols-2 lg:grid-cols-3",
    sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  },
} as const;

export function FeaturedDestinations({ cards }: { cards: FeaturedDestinationCard[] }) {
  const layout = GRID_LAYOUT[cards.length as keyof typeof GRID_LAYOUT];

  return (
    <section id="destinos" className="mx-auto w-full max-w-6xl px-6 py-14 md:py-16">
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3">
          <h2 className="font-[family-name:var(--font-brand-heading)] text-3xl font-extrabold tracking-tight md:text-4xl text-[#0b4058] text-balance">
            Destinos destacados
          </h2>
          <p className="max-w-xl text-[#0b4058]/80 text-sm md:text-base leading-relaxed text-pretty">
            Algunos destinos para arrancar. Si no está el que buscás, lo armamos a medida.
          </p>
        </div>
        <Link
          href="/destinos"
          className="font-[family-name:var(--font-brand-heading)] inline-flex shrink-0 items-center gap-2 self-start md:self-auto rounded-xl border-2 border-[#0b4058] bg-transparent px-5 py-2.5 text-xs font-bold text-[#0b4058] transition-all duration-200 hover:bg-[#0b4058] hover:text-white active:scale-[0.96]"
        >
          <span>Explorar todos</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </Link>
      </div>

      {layout ? (
        <div className={`grid gap-8 ${layout.grid}`}>
          {cards.map((card, index) => {
            const track = { destino: card.slug, slot: index + 1, href: `/destinos/${card.slug}` };

            return (
              <article
                key={card.slug}
                className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#0b4058]/10 bg-white shadow-sm shadow-[#0b4058]/5 transition-colors duration-200 hover:border-[#0b4058]/25"
              >
                <div className="relative h-56 w-full overflow-hidden bg-[#0b4058]">
                  <FeaturedDestinationLink
                    {...track}
                    className="relative block h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b4058]"
                  >
                    <Image
                      src={card.heroImage}
                      alt={`Ver destino: ${card.name}`}
                      fill
                      sizes={layout.sizes}
                      className="object-cover"
                    />
                    <div className="absolute inset-0 border border-black/5 rounded-t-2xl pointer-events-none" aria-hidden />
                  </FeaturedDestinationLink>
                  <span className="pointer-events-none absolute top-3 left-3 bg-[#0b4058]/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                    {card.region === "nacional" ? "Nacional" : "Internacional"}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <h3 className="font-[family-name:var(--font-brand-heading)] text-xl font-bold tracking-tight text-[#0b4058] group-hover:text-[#006183] transition-colors duration-200">
                      <FeaturedDestinationLink
                        {...track}
                        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b4058]"
                      >
                        {card.name}
                      </FeaturedDestinationLink>
                    </h3>
                    {card.availability.kind === "upcoming" ? (() => {
                      const { departure } = card.availability;
                      const [dateFact, ...details] = formatFeaturedDepartureFacts(departure);
                      const originLine = formatFeaturedDepartureOrigin(departure.origin);
                      const TransportIcon =
                        departure.transport === "aereo" || departure.transport === "mix"
                          ? Plane
                          : Bus;

                      return (
                        <div className="space-y-0.5">
                          <p className="flex items-center gap-1.5 text-sm font-bold text-[#0b4058]">
                            <TransportIcon
                              className="h-3.5 w-3.5 shrink-0 text-[#006183]"
                              aria-hidden
                            />
                            {dateFact}
                          </p>
                          <p className="pl-5 text-sm text-[#0b4058]/80">{details.join(" · ")}</p>
                          {originLine ? (
                            <p className="pl-5 text-xs text-[#0b4058]/70">{originLine}</p>
                          ) : null}
                        </div>
                      );
                    })() : (
                      <div className="space-y-0.5">
                        <p className="flex items-center gap-1.5 text-sm font-bold text-[#0b4058]">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0 text-[#006183]"
                            aria-hidden
                          />
                          {card.availability.label}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 pt-4 border-t border-[#0b4058]/5">
                    <FeaturedDestinationLink
                      {...track}
                      aria-label={`Ver destino: ${card.name}`}
                      className="font-[family-name:var(--font-brand-heading)] flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0b4058] hover:bg-[#006183] text-white py-2.5 text-xs font-bold transition-all duration-200 active:scale-[0.96]"
                    >
                      <span>Ver destino</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </FeaturedDestinationLink>
                    <FeaturedDestinationWaCta
                      destino={card.slug}
                      slot={index + 1}
                      destinationName={card.name}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      <div className="mt-14 border-t border-[#0b4058]/15 pt-10 text-center">
        <div className="mx-auto max-w-2xl space-y-3">
          <h3 className="font-[family-name:var(--font-brand-heading)] text-xl font-bold tracking-tight text-[#0b4058] md:text-2xl text-balance">
            ¿Buscás otro destino?
          </h3>
          <p className="text-sm leading-relaxed text-[#0b4058]/80 text-pretty">
            Armamos viajes a medida, nacionales e internacionales.
          </p>
        </div>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
          <FeaturedQuoteButton />
          <Link
            href="/destinos"
            className="font-[family-name:var(--font-brand-heading)] inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap py-2 text-sm font-bold text-[#006183] transition-colors hover:text-[#0b4058] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b4058]"
          >
            <span>Explorar todos los destinos</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
