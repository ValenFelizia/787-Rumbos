import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapDestination, type DestinationDoc } from "./map";

describe("mapDestination", () => {
  it("leaves the stored prices in the database and out of the public model", () => {
    const stored = {
      slug: "salvador-de-bahia",
      name: "Salvador de Bahía",
      country: "Brasil",
      region: "internacional",
      heroImage: { url: "/destinos/salvador.jpg" },
      description: "Pelourinho",
      priceFrom: 1545,
      currency: "USD",
      priceNote: "por persona en base doble",
      priceValidUntil: "2026-12-31T00:00:00.000Z",
      departures: [
        {
          date: "2027-01-02",
          displayDate: "2 de Enero",
          status: "confirmed",
          transport: "aereo",
          nights: 7,
          priceFrom: 850,
          currency: "USD",
          priceIsFinal: true,
          priceValidUntil: "2026-12-15T00:00:00.000Z",
          stayLabel: "Solo aéreo",
        },
      ],
    } as unknown as DestinationDoc;

    const dest = mapDestination(stored);

    assert.equal(dest.departures[0].displayDate, "2 de Enero");
    assert.equal(dest.departures[0].stayLabel, "Solo aéreo");
    assert.doesNotMatch(JSON.stringify(dest), /price|currency|USD/i);
  });
});
