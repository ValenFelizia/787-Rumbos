/**
 * JSON-LD de ficha de destino. Sin `Offer`: el sitio no publica precios (D-016).
 */
import { AGENCY_PHONE } from "../constants";
import { siteUrl } from "../site-url";
import type { DestinationPage } from "./types";

export type TouristTripJsonLd = {
  "@context": "https://schema.org";
  "@type": "TouristTrip";
  name: string;
  description: string;
  touristType: "Leisure";
  provider: {
    "@type": "TravelAgency";
    name: string;
    telephone: string;
    url: string;
  };
};

export function buildDestinationTouristTripJsonLd(dest: DestinationPage): TouristTripJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: `Paquete a ${dest.name}`,
    description: dest.description,
    touristType: "Leisure",
    provider: {
      "@type": "TravelAgency",
      name: "787 Rumbos",
      telephone: AGENCY_PHONE.tel,
      url: siteUrl("/"),
    },
  };
}
