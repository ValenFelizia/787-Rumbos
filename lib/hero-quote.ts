/**
 * Cotizador del hero (la última fila del tablero de partidas).
 * Arma el mensaje y el enlace de WhatsApp sin tocar `waHref`, que sigue
 * sirviendo al resto de los CTAs.
 */
import { AGENCY_PHONE } from "@/lib/constants";

export const HERO_ROUTES = [
  { iata: "LIM", city: "Lima", tag: "Lima" },
  { iata: "GRU", city: "San Pablo", tag: "San Pablo" },
  { iata: "GIG", city: "Río de Janeiro", tag: "Rio" },
] as const;

export type HeroRoute = (typeof HERO_ROUTES)[number];
export type HeroRouteIata = HeroRoute["iata"];

/** Orígenes sugeridos; el primero viene cargado. El visitante puede escribir cualquier otro. */
export const HERO_ORIGIN_OPTIONS = ["Ciudad de Córdoba", "Ezeiza", "Aeroparque"] as const;
export const HERO_DEFAULT_ORIGIN = HERO_ORIGIN_OPTIONS[0];

function foldText(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

/** Sugerencias de origen. `null` (lista abierta con la flecha) muestra todas. */
export function heroOriginSuggestions(typed: string | null): string[] {
  const needle = typed === null ? "" : foldText(typed);
  return HERO_ORIGIN_OPTIONS.filter((option) => foldText(option).includes(needle));
}

export type HeroReturn =
  | { kind: "one-way" }
  | { kind: "round"; date: string }
  /** Ida y vuelta sin fecha de vuelta elegida todavía. */
  | { kind: "open" };

export type HeroQuote = {
  origin: string;
  destination: string;
  /** `YYYY-MM-DD`, como lo entrega `<input type="date">`. */
  departDate: string;
  return: HeroReturn;
  adults: number;
  minors: number;
  /** Fila del tablero que precargó el destino, si hubo una. */
  pickedRoute: HeroRouteIata | null;
};

export type HeroQuoteField = "origin" | "destination" | "departDate" | "returnDate";
export type HeroQuoteErrors = Partial<Record<HeroQuoteField, string>>;

function sameCity(a: string, b: string): boolean {
  return a.trim().localeCompare(b.trim(), "es", { sensitivity: "base" }) === 0;
}

/** La fila elegida, mientras el destino siga siendo el de esa fila. */
export function activeHeroRoute(
  quote: Pick<HeroQuote, "destination" | "pickedRoute">,
): HeroRoute | null {
  const route = HERO_ROUTES.find((candidate) => candidate.iata === quote.pickedRoute);
  return route && sameCity(quote.destination, route.city) ? route : null;
}

/** `Cotizador Lima` si el destino vino de una fila y sigue igual; si no, `Cotizador Home`. */
export function heroQuoteOrigin(quote: Pick<HeroQuote, "destination" | "pickedRoute">): string {
  const route = activeHeroRoute(quote);
  return route ? `Cotizador ${route.tag}` : "Cotizador Home";
}

function displayDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function returnLine(ret: HeroReturn): string {
  switch (ret.kind) {
    case "one-way":
      return "Vuelta: Solo ida";
    case "round":
      return `Vuelta: ${displayDate(ret.date)}`;
    case "open":
      return "Vuelta: a definir";
  }
}

function passengersLine(adults: number, minors: number): string {
  const adultText = `${adults} ${adults === 1 ? "adulto" : "adultos"}`;
  if (minors === 0) return `Pasajeros: ${adultText}`;
  return `Pasajeros: ${adultText}, ${minors} ${minors === 1 ? "menor" : "menores"}`;
}

export function buildHeroQuoteMessage(quote: HeroQuote): string {
  return [
    "Hola 787 Rumbos! Quiero cotizar un pasaje:",
    `Origen: ${quote.origin.trim()}`,
    `Destino: ${quote.destination.trim()}`,
    `Ida: ${displayDate(quote.departDate)}`,
    returnLine(quote.return),
    passengersLine(quote.adults, quote.minors),
    `(Web - ${heroQuoteOrigin(quote)})`,
  ].join("\n");
}

export function heroQuoteHref(quote: HeroQuote): string {
  return `https://wa.me/${AGENCY_PHONE.whatsapp}?text=${encodeURIComponent(
    buildHeroQuoteMessage(quote),
  )}`;
}

/** `today` en `YYYY-MM-DD` (fecha local del visitante). Sin errores, el objeto queda vacío. */
export function validateHeroQuote(quote: HeroQuote, today: string): HeroQuoteErrors {
  const errors: HeroQuoteErrors = {};
  if (!quote.origin.trim()) errors.origin = "Contanos desde qué ciudad salís.";
  if (!quote.destination.trim()) errors.destination = "Elegí una fila o escribí tu destino.";
  if (!quote.departDate) {
    errors.departDate = "Elegí la fecha de ida.";
  } else if (quote.departDate < today) {
    errors.departDate = "La ida no puede ser antes de hoy.";
  }
  if (
    quote.return.kind === "round" &&
    quote.departDate &&
    quote.return.date < quote.departDate
  ) {
    errors.returnDate = "La vuelta tiene que ser el mismo día de la ida o después.";
  }
  return errors;
}
