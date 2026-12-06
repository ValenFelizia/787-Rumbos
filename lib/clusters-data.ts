/**
 * lib/clusters-data.ts
 *
 * Hubs SEO de categoría ("desde Córdoba"). Listan solo destinos reales
 * del catálogo — sin copy genérico de guía turística.
 */
import {
  getActiveUpcomingDepartures,
  getTodayInBuenosAires,
  sortDestinations,
} from "@/lib/catalog/logic";
import type { DestinationListing } from "@/lib/catalog/listing";

export type ClusterId = "brasil" | "caribe" | "argentina-bus" | "salidas-grupales";

export interface ClusterPage {
  id: ClusterId;
  slug: string;
  title: string;
  /** Título corto para cards en `/destinos` (QOL-03). */
  shortTitle: string;
  /** Una línea de apoyo bajo el título corto. */
  cardLine: string;
  /** Imagen de la card en el listado (assets locales; no Payload aún — D8). */
  cardImage: string;
  cardImageAlt: string;
  metaTitle: string;
  metaDescription: string;
  /** Intro corta (~150–200 palabras máx. en total con bullets). */
  intro: string;
  howWeWork: string[];
  ctaLabel: string;
  ctaPlacement: "under-intro" | "closing";
  /** Slugs fijos; si vacío, se resuelve dinámicamente (salidas grupales). */
  destinationSlugs?: string[];
}

export const clustersData: ClusterPage[] = [
  {
    id: "brasil",
    slug: "brasil-desde-cordoba",
    title: "Paquetes a Brasil desde Córdoba",
    shortTitle: "Brasil desde Córdoba",
    cardLine: "Río, playa y eventos · a medida o grupales",
    cardImage: "/destinos/rio.jpg",
    cardImageAlt: "Río de Janeiro — paquetes a Brasil desde Córdoba",
    metaTitle: "Paquetes a Brasil desde Córdoba | 787 Rumbos",
    metaDescription:
      "Río, Porto de Galinhas, Camboriú y Bahía desde Córdoba. Paquetes a medida o grupales. Cotizá tu viaje por WhatsApp.",
    intro:
      "Armamos paquetes a Brasil desde Córdoba: playa, ciudad o eventos. Cotizás por WhatsApp con una persona real y te enviamos opciones claras según fechas y presupuesto.",
    howWeWork: [
      "Salidas grupales cuando hay cupos, o paquete 100% a tu medida.",
      "Aéreo, hotel y asistencia internacional. El plan y la ciudad de salida figuran en cada ficha.",
      "También salidas en bus a balnearios como Camboriú, por convenio terrestre.",
      "Oficina en el Aeropuerto de Córdoba y seguimiento durante el viaje.",
    ],
    ctaLabel: "Cotizar Brasil por WhatsApp",
    ctaPlacement: "under-intro",
    destinationSlugs: [
      "rio-de-janeiro",
      "porto-de-galinhas",
      "camboriu",
      "f1-grand-premio-sao-paulo",
      "salvador-de-bahia",
      "imbassai",
      "guarajuba",
      "praia-do-forte",
    ],
  },
  {
    id: "caribe",
    slug: "caribe-desde-cordoba",
    title: "Caribe desde Córdoba",
    shortTitle: "Caribe desde Córdoba",
    cardLine: "All Inclusive · Cancún, Riviera Maya y RD",
    cardImage: "/destinos/cancun.jpg",
    cardImageAlt: "Cancún — paquetes al Caribe desde Córdoba",
    metaTitle: "Paquetes al Caribe desde Córdoba | 787 Rumbos",
    metaDescription:
      "Cancún, Riviera Maya, Punta Cana y Bayahibe. All Inclusive, traslados y asistencia. La ciudad de salida se confirma al consultar.",
    intro:
      "El Caribe mexicano es uno de los pedidos más fuertes: playa, All Inclusive y resorts familiares. Cuando hay cupos, también publicamos República Dominicana. Te armamos opciones claras con vuelos, hotel y asistencia.",
    howWeWork: [
      "Paquetes a medida o salidas cuando hay cupos publicados.",
      "All Inclusive, Family Plan y hoteles según tu estilo de viaje.",
      "Aéreo, traslados y asistencia incluidos en el cupo. La ciudad de salida se confirma al consultar.",
      "Oficina en el Aeropuerto de Córdoba para resolver dudas en persona.",
    ],
    ctaLabel: "Cotizar Caribe por WhatsApp",
    ctaPlacement: "closing",
    destinationSlugs: ["cancun", "playa-del-carmen", "riviera-maya", "punta-cana", "bayahibe"],
  },
  {
    id: "argentina-bus",
    slug: "argentina-en-bus-desde-cordoba",
    title: "Argentina en bus desde Córdoba",
    shortTitle: "Argentina en bus",
    cardLine: "Bus y bus cama · Termas, Cataratas y más",
    cardImage: "/destinos/cataratas.jpg",
    cardImageAlt: "Cataratas del Iguazú — salidas en bus desde Córdoba",
    metaTitle: "Viajes en bus por Argentina desde Córdoba | 787 Rumbos",
    metaDescription:
      "Salidas en bus y bus cama desde Córdoba: Termas, Cataratas, Salar y más. Oficina en el hall de arribos del Aeropuerto de Córdoba.",
    intro:
      "Si preferís viajar por tierra, armamos salidas en bus desde Córdoba. También emitimos pasajes de ómnibus nacionales en nuestra oficina del hall de arribos del Aeropuerto de Córdoba.",
    howWeWork: [
      "Salidas grupales o paquetes 100% a tu medida, coordinadas con hotel y asistencia nacional.",
      "Opción de pasaje de ómnibus suelto si solo necesitás el traslado.",
      "Asesoramiento humano para elegir fechas y régimen (pensión, desayuno, etc.).",
    ],
    ctaLabel: "Consultar viaje en bus",
    ctaPlacement: "closing",
    destinationSlugs: [
      "termas-rio-hondo",
      "cataratas-del-iguazu",
      "salar-de-uyuni",
    ],
  },
  {
    id: "salidas-grupales",
    slug: "salidas-grupales-desde-cordoba",
    title: "Salidas grupales desde Córdoba",
    shortTitle: "Salidas grupales",
    cardLine: "Fechas publicadas y a consultar",
    cardImage: "/rumbos/grupal.jpg",
    cardImageAlt: "Salidas grupales confirmadas desde Córdoba",
    metaTitle: "Salidas grupales confirmadas desde Córdoba | 787 Rumbos",
    metaDescription:
      "Próximas salidas grupales de 787 Rumbos desde Córdoba: fechas, cupos y destinos. Cotizá por WhatsApp con atención humana.",
    intro:
      "Acá reunimos nuestros destinos de salidas grupales, con fechas publicadas o a consultar. Si buscás otra fecha, igual armamos tu viaje a medida.",
    howWeWork: [
      "Fecha, noches y transporte ya definidos: viajás con el grupo.",
      "Cupos limitados: te confirmamos disponibilidad al instante por WhatsApp.",
      "Si la salida se agotó, te proponemos la siguiente o un paquete a medida.",
    ],
    ctaLabel: "Consultar salidas grupales",
    ctaPlacement: "closing",
    // destinationSlugs omitido → se resuelve dinámicamente con destinos que tienen salidas configuradas
  },
];

export function getClusterBySlug(slug: string): ClusterPage | undefined {
  return clustersData.find((c) => c.slug === slug);
}

export function getClusterById(id: ClusterId): ClusterPage | undefined {
  return clustersData.find((c) => c.id === id);
}

/** Destinos del hub: slugs fijos o, en salidas grupales, destinos con salidas configuradas ordenados por próxima fecha. */
export function getClusterDestinations<T extends DestinationListing>(
  cluster: ClusterPage,
  destinations: T[],
  today = getTodayInBuenosAires(),
): T[] {
  if (cluster.id === "salidas-grupales") {
    const groupDestinations = destinations.filter((d) => d.departures.length > 0);
    return sortDestinations(groupDestinations, "next-departure", {
      today,
      catalogOrder: destinations,
    });
  }

  const slugs = cluster.destinationSlugs ?? [];
  return slugs
    .map((slug) => destinations.find((d) => d.slug === slug))
    .filter((d): d is T => Boolean(d));
}

/** Contadores para cards de cluster en `/destinos` (QOL-03). */
export function getClusterCardStats(
  cluster: ClusterPage,
  destinations: DestinationListing[],
  today = getTodayInBuenosAires(),
): { destinationCount: number; departureCount: number } {
  const items = getClusterDestinations(cluster, destinations, today);
  const departureCount = items.reduce(
    (sum, dest) => sum + getActiveUpcomingDepartures(dest, today).length,
    0,
  );
  return { destinationCount: items.length, departureCount };
}

/**
 * Pares de cluster fijo (QOL-09): slugs que comparten hub con `slug`.
 * Omite `salidas-grupales` (membership dinámica por cupos, no lista fija).
 * Fuente única: `destinationSlugs` en `clustersData` — sin arrays mágicos duplicados.
 */
export function getClusterMateSlugs(slug: string): string[] {
  const mates = new Set<string>();
  for (const cluster of clustersData) {
    if (cluster.id === "salidas-grupales") continue;
    const slugs = cluster.destinationSlugs ?? [];
    if (!slugs.includes(slug)) continue;
    for (const peer of slugs) {
      if (peer !== slug) mates.add(peer);
    }
  }
  return [...mates];
}

/** Primer cluster al que pertenece un destino (para breadcrumb / link de vuelta). */
export function getPrimaryClusterForDestination(
  slug: string,
  destinations: DestinationListing[],
): ClusterPage | undefined {
  const dest = destinations.find((d) => d.slug === slug);
  if (!dest) return undefined;

  const fixed = getFixedCluster(slug);
  if (fixed) return fixed;

  if (dest.departures.length > 0) {
    return getClusterById("salidas-grupales");
  }

  return undefined;
}

/** First hub that lists the slug. Never `salidas-grupales`. */
function getFixedCluster(slug: string): ClusterPage | undefined {
  return clustersData.find(
    (cluster) => cluster.id !== "salidas-grupales" && cluster.destinationSlugs?.includes(slug),
  );
}

/** Próximas salidas cap key: the fixed hub, else region and country. */
export function homeDepartureZone(
  dest: Pick<DestinationListing, "slug" | "region" | "country">,
): string {
  return getFixedCluster(dest.slug)?.id ?? `${dest.region}:${dest.country}`;
}

export function getAllClusterSlugs(): string[] {
  return clustersData.map((c) => c.slug);
}
