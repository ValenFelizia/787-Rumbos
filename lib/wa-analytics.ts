/**
 * Eventos cortos de WhatsApp para Vercel Analytics.
 * Props: strings/numbers/booleans únicamente (límite del SDK).
 */
import { track } from "@vercel/analytics";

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

export function trackWaClick({ surface, airline }: WaClickProps): void {
  if (airline) {
    track("wa_click", { surface, airline });
    return;
  }
  track("wa_click", { surface });
}

export type WaOriginClickProps = {
  /** Misma marca que el mensaje, sin `(Web - …)`: `Cotizador Lima`, `Inicio`. */
  origin: string;
  /** `window.location.pathname` del clic. */
  route: string;
};

export function trackWaOrigin({ origin, route }: WaOriginClickProps): void {
  track("wa_click", { origin, route });
}
