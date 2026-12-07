/**
 * Eventos cortos para Vercel Analytics: clics a WhatsApp y tiles de la home.
 * Props: strings/numbers/booleans únicamente (límite del SDK).
 */
import { track } from "@vercel/analytics";

export type AnalyticsEvent = readonly [name: string, props: Record<string, string | number>];

export type WaSurface =
  | "nav"
  | "footer"
  | "aereos_hub"
  | "airline_landing";

export type WaClickProps = {
  surface: WaSurface;
  /** id estable de aerolínea (`latam`, `gol`, …) cuando aplica */
  airline?: string;
};

export function waClickEvent({ surface, airline }: WaClickProps): AnalyticsEvent {
  return ["wa_click", airline ? { surface, airline } : { surface }];
}

export function trackWaClick(props: WaClickProps): void {
  track(...waClickEvent(props));
}

export type WaOriginClickProps = {
  /** Misma marca que el mensaje, sin `(Web - …)`: `Cotizador Lima`, `Inicio`. */
  origin: string;
  /** `window.location.pathname` del clic. */
  route: string;
};

export function waOriginEvent({ origin, route }: WaOriginClickProps): AnalyticsEvent {
  return ["wa_click", { origin, route }];
}

export function trackWaOrigin(props: WaOriginClickProps): void {
  track(...waOriginEvent(props));
}

export type RumboTile = "vuelos" | "playa" | "caribe" | "grupal" | "bus" | "a-medida";

export function rumboClickEvent(tile: RumboTile): AnalyticsEvent {
  return ["rumbo_click", { tile }];
}

export function trackRumboClick(tile: RumboTile): void {
  track(...rumboClickEvent(tile));
}

export type DestacadosClickProps = {
  /** Destination slug. */
  destino: string;
  /** 1-based position in the row. */
  slot: number;
  /** `ficha`: image, title or «Ver destino». `wa`: «Consultar este destino». */
  accion: "ficha" | "wa";
};

export function destacadosClickEvent({ destino, slot, accion }: DestacadosClickProps): AnalyticsEvent {
  return ["destacados_click", { destino, slot, accion }];
}

export function trackDestacadosClick(props: DestacadosClickProps): void {
  track(...destacadosClickEvent(props));
}
