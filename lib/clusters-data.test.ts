import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DepartureListing, DestinationListing } from "@/lib/catalog/listing";
import {
  getClusterById,
  getClusterCardStats,
  getClusterDestinations,
  getPrimaryClusterForDestination,
} from "./clusters-data";

const TODAY = new Date(2026, 11, 6);

function departure(overrides: Partial<DepartureListing> = {}): DepartureListing {
  return {
    date: "2027-01-10",
    displayDate: "10 de Enero",
    status: "confirmed",
    transport: "aereo",
    nights: 7,
    ...overrides,
  };
}

function dest(overrides: Partial<DestinationListing> & Pick<DestinationListing, "slug" | "name">): DestinationListing {
  return {
    country: "Argentina",
    region: "nacional",
    heroImage: "/destinos/test.jpg",
    departures: [],
    ...overrides,
  };
}

describe("clusters-data", () => {
  const cancunPast = dest({
    slug: "cancun",
    name: "Cancún",
    country: "México",
    region: "internacional",
    departures: [departure({ date: "2026-12-03", displayDate: "3 de Diciembre" })],
  });
  const playaEmpty = dest({
    slug: "playa-del-carmen",
    name: "Playa del Carmen",
    country: "México",
    region: "internacional",
    departures: [],
  });
  const puntaCanaUpcoming = dest({
    slug: "punta-cana",
    name: "Punta Cana",
    country: "República Dominicana",
    region: "internacional",
    departures: [
      departure({ date: "2026-12-28", displayDate: "28 de Diciembre" }),
      departure({ date: "2027-01-15", displayDate: "15 de Enero", status: "sold-out" }),
    ],
  });
  const rioMixed = dest({
    slug: "rio-de-janeiro",
    name: "Río de Janeiro",
    country: "Brasil",
    region: "internacional",
    departures: [
      departure({ date: "2026-10-10", displayDate: "10 de Octubre" }),
      departure({ date: "2027-02-15", displayDate: "15 de Febrero" }),
      departure({ date: "2027-01-10", displayDate: "10 de Enero" }),
    ],
  });
  const camboriuEmpty = dest({
    slug: "camboriu",
    name: "Camboriú",
    country: "Brasil",
    region: "internacional",
    departures: [],
  });
  const termasPast = dest({
    slug: "termas-rio-hondo",
    name: "Termas de Río Hondo",
    departures: [departure({ date: "2026-10-10", displayDate: "10 de Octubre", transport: "bus" })],
  });
  const cataratasEmpty = dest({
    slug: "cataratas-del-iguazu",
    name: "Cataratas del Iguazú",
    departures: [],
  });
  const saltaPast = dest({
    slug: "salta",
    name: "Salta",
    departures: [departure({ date: "2026-10-10", displayDate: "10 de Octubre" })],
  });
  const bespoke = dest({
    slug: "europa-a-medida",
    name: "Europa a medida",
    country: "España",
    region: "internacional",
    departures: [],
  });

  const catalog = [
    saltaPast,
    cancunPast,
    playaEmpty,
    puntaCanaUpcoming,
    rioMixed,
    camboriuEmpty,
    termasPast,
    cataratasEmpty,
    bespoke,
  ];

  it("keeps past-only and no-departure destinations in fixed hubs in fixed slug order", () => {
    const caribe = getClusterById("caribe");
    const brasil = getClusterById("brasil");
    const argentinaBus = getClusterById("argentina-bus");
    assert.ok(caribe && brasil && argentinaBus);

    assert.deepEqual(
      getClusterDestinations(caribe, catalog, TODAY).map((d) => d.slug),
      ["cancun", "playa-del-carmen", "punta-cana"],
    );
    assert.deepEqual(
      getClusterDestinations(brasil, catalog, TODAY).map((d) => d.slug),
      ["rio-de-janeiro", "camboriu"],
    );
    assert.deepEqual(
      getClusterDestinations(argentinaBus, catalog, TODAY).map((d) => d.slug),
      ["termas-rio-hondo", "cataratas-del-iguazu"],
    );
  });

  it("keeps past-only group destinations in salidas-grupales, orders active upcoming first, and excludes bespoke", () => {
    const grupales = getClusterById("salidas-grupales");
    assert.ok(grupales);
    assert.equal(grupales.cardLine, "Fechas publicadas y a consultar");
    assert.equal(
      grupales.intro,
      "Acá reunimos nuestros destinos de salidas grupales, con fechas publicadas o a consultar. Si buscás otra fecha, igual armamos tu viaje a medida.",
    );

    const items = getClusterDestinations(grupales, catalog, TODAY);
    assert.deepEqual(
      items.map((d) => d.slug),
      ["punta-cana", "rio-de-janeiro", "salta", "cancun", "termas-rio-hondo"],
    );
  });

  it("counts only active upcoming departures in getClusterCardStats", () => {
    const grupales = getClusterById("salidas-grupales");
    const caribe = getClusterById("caribe");
    const argentinaBus = getClusterById("argentina-bus");
    assert.ok(grupales && caribe && argentinaBus);

    assert.deepEqual(getClusterCardStats(grupales, catalog, TODAY), {
      destinationCount: 5,
      departureCount: 3,
    });
    assert.deepEqual(getClusterCardStats(caribe, catalog, TODAY), {
      destinationCount: 3,
      departureCount: 1,
    });
    assert.deepEqual(getClusterCardStats(argentinaBus, catalog, TODAY), {
      destinationCount: 2,
      departureCount: 0,
    });
  });

  it("maps past-only non-fixed group destinations to salidas-grupales in getPrimaryClusterForDestination", () => {
    assert.equal(getPrimaryClusterForDestination("salta", catalog)?.id, "salidas-grupales");
    assert.equal(getPrimaryClusterForDestination("europa-a-medida", catalog), undefined);
    assert.equal(getPrimaryClusterForDestination("cancun", catalog)?.id, "caribe");
  });
});
