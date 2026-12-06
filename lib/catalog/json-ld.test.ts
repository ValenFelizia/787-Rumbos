import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDestinationTouristTripJsonLd } from "./json-ld";
import { mapDestination, type DestinationDoc } from "./map";

/** Payload doc as stored in production: prices are still in the database. */
const storedDoc = {
  slug: "rio-de-janeiro",
  name: "Río de Janeiro",
  country: "Brasil",
  region: "internacional",
  metaTitle: "Río",
  metaDescription: "Río",
  heroImage: { url: "/destinos/rio.jpg" },
  description: "Cidade Maravilhosa",
  priceFrom: 980,
  currency: "USD",
  priceNote: "por persona en base doble",
  priceValidUntil: "2026-12-31T00:00:00.000Z",
  departures: [
    {
      date: "2026-12-30",
      displayDate: "30 de Diciembre",
      status: "confirmed",
      transport: "aereo",
      nights: 7,
      priceFrom: 1719,
      currency: "USD",
      priceIsFinal: true,
      priceValidUntil: "2026-11-15T00:00:00.000Z",
    },
  ],
} as unknown as DestinationDoc;

describe("buildDestinationTouristTripJsonLd", () => {
  it("publishes a TouristTrip without an Offer even when the CMS keeps prices", () => {
    const jsonLd = buildDestinationTouristTripJsonLd(mapDestination(storedDoc));
    assert.equal(jsonLd["@type"], "TouristTrip");
    assert.equal(jsonLd.name, "Paquete a Río de Janeiro");
    assert.equal(jsonLd.description, "Cidade Maravilhosa");
    assert.equal(jsonLd.provider["@type"], "TravelAgency");
    assert.equal("offers" in jsonLd, false);
    assert.doesNotMatch(JSON.stringify(jsonLd), /price|USD|ARS|Offer/i);
  });
});
