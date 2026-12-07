import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDestinationTouristTripJsonLd } from "./json-ld";
import { mapDestination, type DestinationDoc } from "./map";
import type { DestinationPage } from "./types";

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

function fixture(overrides: Partial<DestinationPage>): DestinationPage {
  return {
    slug: "cancun",
    name: "Cancún",
    country: "México",
    region: "internacional",
    metaTitle: "Cancún",
    metaDescription: "Cancún",
    heroImage: "/destinos/cancun.jpg",
    description: "Playas del Caribe mexicano",
    highlights: [],
    typicalInclusions: [],
    departures: [],
    ...overrides,
  };
}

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

  it("omits startDate, endDate, Event, Offer, and past date strings for only-past, mixed, and empty fixtures", () => {
    const cases: DestinationPage[] = [
      fixture({
        slug: "cancun",
        name: "Cancún",
        departures: [
          {
            date: "2026-12-03",
            displayDate: "3 de Diciembre",
            status: "confirmed",
            transport: "aereo",
            nights: 7,
          },
          {
            date: "2026-10-10",
            displayDate: "10 de Octubre",
            status: "confirmed",
            transport: "aereo",
            nights: 7,
          },
        ],
      }),
      fixture({
        slug: "rio-de-janeiro",
        name: "Río de Janeiro",
        country: "Brasil",
        departures: [
          {
            date: "2026-10-10",
            displayDate: "10 de Octubre",
            status: "confirmed",
            transport: "aereo",
            nights: 7,
          },
          {
            date: "2027-01-10",
            displayDate: "10 de Enero",
            status: "confirmed",
            transport: "aereo",
            nights: 7,
          },
        ],
      }),
      fixture({
        slug: "a-medida",
        name: "Viaje a medida",
        departures: [],
      }),
    ];

    for (const dest of cases) {
      const jsonLd = buildDestinationTouristTripJsonLd(dest);
      const serialized = JSON.stringify(jsonLd);
      assert.equal(jsonLd["@type"], "TouristTrip");
      assert.equal("startDate" in jsonLd, false);
      assert.equal("endDate" in jsonLd, false);
      assert.equal("offers" in jsonLd, false);
      assert.doesNotMatch(serialized, /startDate|endDate|\bEvent\b|\bOffer\b/);
      assert.doesNotMatch(serialized, /2026-12-03|2026-10-10|3 de Diciembre|10 de Octubre/i);
    }
  });
});
