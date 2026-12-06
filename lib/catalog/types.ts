/**
 * Tipos públicos del catálogo: lo que el sitio puede renderizar. Los precios
 * quedan en la base y en el CMS, pero no entran en este modelo (D-016).
 */
import type { FaqItem } from "../constants";

export type TransportType = "aereo" | "bus" | "bus-cama" | "mix";

export type PromoIcon = "plane" | "calendar" | "ticket" | "map-pin";

/** Forma que renderiza SpecialPromo. Igual al objeto que antes vivía en el componente. */
export interface FeaturedPromo {
  slug: string;
  endsAt: string;
  topBarText: string;
  badgeText: string;
  charterText: string;
  title: string;
  description: string;
  imageSrc: string;
  whatsappMsg: string;
  inclusions: { label: string; icon: PromoIcon }[];
}

export interface Departure {
  date: string; // Formato ISO "YYYY-MM-DD"
  displayDate: string; // Ej: "8 de Julio"
  status: "confirmed" | "few-seats" | "sold-out" | "inquire";
  transport: TransportType;
  nights: number;
  note?: string;
  /** Nombre corto del programa, visible en la tarjeta de la salida. */
  program?: string;
  /** Si está, reemplaza el texto de noches (p. ej. un solo aéreo). */
  stayLabel?: string;
}

export interface DestinationPage {
  slug: string;
  name: string;
  country: string;
  region: "nacional" | "internacional";
  metaTitle: string;
  metaDescription: string;
  /** Override del H1 del hero; por defecto `Paquetes a {name}`. */
  h1?: string;
  heroImage: string;
  flyerImage?: string;
  description: string;
  highlights: string[];
  typicalInclusions: string[];
  optionalExcursions?: string[];
  travelTip?: string;
  departures: Departure[];
  /** FAQ específicas del destino. Opcional: solo destinos prioritarios. */
  faq?: FaqItem[];
}
