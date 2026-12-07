import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CONSULT_DATES_LABEL,
  DESTINOS_SORT_OPTIONS,
  departureBadgeSelectable,
  destinationHasActiveDepartureInMonth,
  filterDestinationsByDepartureMonth,
  formatCardOriginLine,
  formatDepartureDay,
  formatDepartureMonthLabel,
  formatHomeDepartureFacts,
  formatHomeDepartureOrigin,
  getActiveUpcomingDepartures,
  getCardOrigin,
  getDepartureBadge,
  addDaysIso,
  getDepartureMonthKey,
  getDestinationAvailability,
  getNearestActiveDeparture,
  getTodayInBuenosAires,
  getTodayIsoInBuenosAires,
  getQuoteSuggestionNames,
  getUpcomingDepartures,
  listAvailableDepartureMonths,
  readHomeDeparture,
  resolveSelectedDepartureMonth,
  selectHomeDepartures,
  sortDestinations,
} from "./logic";
import { homeDepartureZone } from "../clusters-data";
import type { Departure, DestinationPage } from "./types";
import {
  buildCataratasInquireDepartures,
  buildDestinationsData,
  CATARATAS_INQUIRE_DAYS_AHEAD,
  destinationsData,
  formatSeedDisplayDate,
} from "../../scripts/seed-data/destinations";

const today = new Date(2026, 8, 23);

function departure(overrides: Partial<Departure> = {}): Departure {
  return {
    date: "2026-10-09",
    displayDate: "9 de Octubre",
    status: "confirmed",
    transport: "aereo",
    nights: 7,
    ...overrides,
  };
}

function destination(overrides: Partial<DestinationPage> = {}): DestinationPage {
  return {
    slug: "cataratas-del-iguazu",
    name: "Cataratas del Iguazú",
    country: "Argentina",
    region: "nacional",
    metaTitle: "Cataratas",
    metaDescription: "Cataratas",
    heroImage: "/destinos/cataratas.jpg",
    description: "Selva",
    highlights: [],
    typicalInclusions: [],
    departures: [departure()],
    ...overrides,
  };
}

describe("sortDestinations", () => {
  const bariloche = destination({
    slug: "bariloche",
    name: "Bariloche",
    departures: [departure({ date: "2026-11-10" })],
  });
  const mendoza = destination({
    slug: "mendoza",
    name: "Mendoza",
    departures: [departure({ date: "2026-10-05" })],
  });
  const rio = destination({
    slug: "rio-de-janeiro",
    name: "Río de Janeiro",
    country: "Brasil",
    region: "internacional",
    departures: [departure({ date: "2026-10-20" })],
  });
  const cancun = destination({
    slug: "cancun",
    name: "Cancún",
    country: "México",
    region: "internacional",
    departures: [departure({ date: "2026-12-01" })],
  });
  const aMedida = destination({ slug: "a-medida", name: "Viaje a medida", departures: [] });
  const soloPasadas = destination({
    slug: "solo-pasadas",
    name: "Solo pasadas",
    departures: [departure({ date: "2026-09-01" }), departure({ date: "2026-12-10", status: "sold-out" })],
  });

  it("offers only Próxima salida (default) and Destacados", () => {
    assert.deepEqual(DESTINOS_SORT_OPTIONS, [
      { value: "next-departure", label: "Próxima salida" },
      { value: "featured", label: "Destacados" },
    ]);
  });

  it("keeps catalog order for Destacados", () => {
    const sorted = sortDestinations([rio, mendoza, bariloche], "featured", { today });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["rio-de-janeiro", "mendoza", "bariloche"],
    );
  });

  it("sorts by next active departure and leaves the rest last in catalog order", () => {
    const catalog = [soloPasadas, cancun, aMedida, mendoza, rio];
    const sorted = sortDestinations(catalog, "next-departure", { today });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["mendoza", "rio-de-janeiro", "cancun", "solo-pasadas", "a-medida"],
    );
  });

  it("counts a departure on today's date as upcoming", () => {
    const hoy = destination({ slug: "hoy", name: "Hoy", departures: [departure({ date: "2026-09-23" })] });
    const sorted = sortDestinations([mendoza, hoy], "next-departure", { today });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["hoy", "mendoza"],
    );
  });

  it("breaks date ties with catalog order, then name", () => {
    const alfa = destination({ slug: "alfa", name: "Alfa", departures: [departure({ date: "2026-10-05" })] });
    const sorted = sortDestinations([alfa, mendoza], "next-departure", {
      today,
      catalogOrder: [mendoza, alfa],
    });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["mendoza", "alfa"],
    );
  });

  it("an old price sort value falls back to the next-departure order", () => {
    const sorted = sortDestinations([cancun, mendoza], "price-asc" as never, { today });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["mendoza", "cancun"],
    );
  });
});

describe("departure month helpers", () => {
  it("formats month keys with es-AR short labels", () => {
    assert.equal(getDepartureMonthKey("2026-10-09"), "2026-10");
    assert.equal(formatDepartureMonthLabel("2026-10"), "Oct 2026");
    assert.equal(formatDepartureMonthLabel("2027-01"), "Ene 2027");
  });

  it("lists only months in the window with active upcoming departures", () => {
    const catalog = [
      destination({
        slug: "oct-active",
        departures: [departure({ date: "2026-10-15", status: "confirmed" })],
      }),
      destination({
        slug: "nov-sold-out",
        departures: [departure({ date: "2026-11-10", status: "sold-out" })],
      }),
      destination({
        slug: "past-only",
        departures: [departure({ date: "2026-08-01", status: "confirmed" })],
      }),
      destination({
        slug: "dec-few",
        departures: [departure({ date: "2026-12-05", status: "few-seats" })],
      }),
      destination({
        slug: "far-future",
        departures: [departure({ date: "2027-05-01", status: "confirmed" })],
      }),
    ];

    // today = 2026-09-23 → window Sep–Feb; Sep empty, Nov only sold-out, May out of window.
    assert.deepEqual(listAvailableDepartureMonths(catalog, { today, monthsAhead: 6 }), [
      { key: "2026-10", label: "Oct 2026" },
      { key: "2026-12", label: "Dic 2026" },
    ]);
  });

  it("excludes sold-out and past when filtering by month", () => {
    const octLive = destination({
      slug: "oct-live",
      departures: [departure({ date: "2026-10-09", status: "confirmed" })],
    });
    const octSoldOut = destination({
      slug: "oct-sold",
      departures: [departure({ date: "2026-10-20", status: "sold-out" })],
    });
    const novOnly = destination({
      slug: "nov-only",
      departures: [departure({ date: "2026-11-01", status: "confirmed" })],
    });

    assert.equal(destinationHasActiveDepartureInMonth(octLive, "2026-10", today), true);
    assert.equal(destinationHasActiveDepartureInMonth(octSoldOut, "2026-10", today), false);
    assert.deepEqual(
      filterDestinationsByDepartureMonth([octLive, octSoldOut, novOnly], "2026-10", today).map(
        (d) => d.slug,
      ),
      ["oct-live"],
    );
    assert.deepEqual(
      filterDestinationsByDepartureMonth([octLive, novOnly], null, today).map((d) => d.slug),
      ["oct-live", "nov-only"],
    );
  });

  it("is deterministic for a fixed today across month boundaries", () => {
    const catalog = [
      destination({
        slug: "sep-edge",
        // Same calendar day as `today` still counts as upcoming.
        departures: [departure({ date: "2026-09-23", status: "confirmed" })],
      }),
      destination({
        slug: "feb-edge",
        departures: [departure({ date: "2027-02-28", status: "confirmed" })],
      }),
      destination({
        slug: "mar-out",
        departures: [departure({ date: "2027-03-01", status: "confirmed" })],
      }),
    ];

    assert.deepEqual(listAvailableDepartureMonths(catalog, { today, monthsAhead: 6 }), [
      { key: "2026-09", label: "Sep 2026" },
      { key: "2027-02", label: "Feb 2027" },
    ]);
  });

  it("scopes available months to the region-filtered list and clears an unavailable selection", () => {
    const nacionalOct = destination({
      slug: "salta",
      region: "nacional",
      departures: [departure({ date: "2026-10-10", status: "confirmed" })],
    });
    const internacionalSep = destination({
      slug: "rio-de-janeiro",
      region: "internacional",
      country: "Brasil",
      departures: [departure({ date: "2026-09-27", status: "confirmed" })],
    });
    const catalog = [nacionalOct, internacionalSep];

    const allMonths = listAvailableDepartureMonths(catalog, { today });
    const nacionales = catalog.filter((d) => d.region === "nacional");
    const nacionalMonths = listAvailableDepartureMonths(nacionales, { today });

    assert.deepEqual(
      allMonths.map((m) => m.key),
      ["2026-09", "2026-10"],
    );
    assert.deepEqual(
      nacionalMonths.map((m) => m.key),
      ["2026-10"],
    );

    // Sep was selected under Todos; after switching to Nacionales it is no longer available.
    assert.equal(resolveSelectedDepartureMonth("2026-09", nacionalMonths), null);
    assert.equal(resolveSelectedDepartureMonth("2026-10", nacionalMonths), "2026-10");
    assert.equal(resolveSelectedDepartureMonth(null, nacionalMonths), null);
  });
});

describe("getQuoteSuggestionNames", () => {
  it("keeps catalog order for all published destinations regardless of departure status and respects the limit", () => {
    const catalog = [
      destination({ slug: "a", name: "Alpha", departures: [departure({ status: "sold-out" })] }),
      destination({ slug: "b", name: "Bravo", departures: [departure()] }),
      destination({ slug: "c", name: "Charlie", departures: [] }),
      destination({
        slug: "d",
        name: "Delta",
        departures: [departure({ date: "2026-11-01", status: "few-seats" })],
      }),
      destination({ slug: "e", name: "Echo", departures: [departure({ date: "2026-12-01" })] }),
      destination({ slug: "f", name: "Foxtrot", departures: [departure({ date: "2026-08-01" })] }),
    ];

    assert.deepEqual(getQuoteSuggestionNames(catalog, 2), ["Alpha", "Bravo"]);
    assert.deepEqual(getQuoteSuggestionNames(catalog, 4), [
      "Alpha",
      "Bravo",
      "Charlie",
      "Delta",
    ]);
    assert.deepEqual(getQuoteSuggestionNames(catalog, 10), [
      "Alpha",
      "Bravo",
      "Charlie",
      "Delta",
      "Echo",
      "Foxtrot",
    ]);
  });

  it("keeps published destinations when none have active upcoming dates and returns [] only when catalog is empty", () => {
    assert.deepEqual(
      getQuoteSuggestionNames(
        [
          destination({
            slug: "sold",
            name: "Sold Out",
            departures: [departure({ status: "sold-out" })],
          }),
          destination({
            slug: "past",
            name: "Solo Pasadas",
            departures: [departure({ date: "2026-08-01" })],
          }),
          destination({ slug: "empty", name: "Sin Salidas", departures: [] }),
        ],
        6,
      ),
      ["Sold Out", "Solo Pasadas", "Sin Salidas"],
    );
    assert.deepEqual(getQuoteSuggestionNames([], 6), []);
  });
});

describe("destination availability and past-only fixtures", () => {
  const decToday = new Date(2026, 11, 6);
  const decTodayIso = "2026-12-06";

  const cancunPast = destination({
    slug: "cancun",
    name: "Cancún",
    country: "México",
    region: "internacional",
    departures: [departure({ date: "2026-12-03", displayDate: "3 de Diciembre" })],
  });

  const saltaPast = destination({
    slug: "salta",
    name: "Salta",
    country: "Argentina",
    region: "nacional",
    departures: [departure({ date: "2026-10-10", displayDate: "10 de Octubre" })],
  });

  const mixed = destination({
    slug: "rio-de-janeiro",
    name: "Río de Janeiro",
    country: "Brasil",
    region: "internacional",
    departures: [
      departure({ date: "2026-10-10", displayDate: "10 de Octubre", status: "confirmed" }),
      departure({ date: "2026-12-20", displayDate: "20 de Diciembre", status: "sold-out" }),
      departure({ date: "2027-02-15", displayDate: "15 de Febrero", status: "confirmed" }),
      departure({ date: "2027-01-10", displayDate: "10 de Enero", status: "few-seats" }),
    ],
  });

  const laterUpcoming = destination({
    slug: "bariloche",
    name: "Bariloche",
    country: "Argentina",
    region: "nacional",
    departures: [departure({ date: "2027-01-20", displayDate: "20 de Enero" })],
  });

  const noDepartures = destination({
    slug: "a-medida",
    name: "Viaje a medida",
    country: "Argentina",
    region: "nacional",
    departures: [],
  });

  it("treats only-past destinations as consultable without advertising past dates", () => {
    for (const dest of [cancunPast, saltaPast]) {
      assert.deepEqual(getDestinationAvailability(dest, decToday), {
        kind: "consult",
        label: CONSULT_DATES_LABEL,
      });
      assert.equal(CONSULT_DATES_LABEL, "Fechas a consultar");
      assert.deepEqual(getUpcomingDepartures(dest, decToday), []);
      assert.deepEqual(getActiveUpcomingDepartures(dest, decToday), []);
      assert.equal(getNearestActiveDeparture(dest, decToday), undefined);
      assert.equal(readHomeDeparture(dest, decToday), null);
    }

    assert.deepEqual(
      selectHomeDepartures([cancunPast, saltaPast], {
        today: decTodayIso,
        zoneOf: homeDepartureZone,
      }),
      [],
    );

    const sorted = sortDestinations([cancunPast, saltaPast, laterUpcoming], "next-departure", {
      today: decToday,
    });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["bariloche", "cancun", "salta"],
    );

    assert.deepEqual(getQuoteSuggestionNames([cancunPast, laterUpcoming, saltaPast], 6), [
      "Cancún",
      "Bariloche",
      "Salta",
    ]);
  });

  it("picks the nearest active future departure for mixed past, sold-out, and unordered future dates", () => {
    const availability = getDestinationAvailability(mixed, decToday);
    assert.equal(availability.kind, "upcoming");
    assert.equal(availability.nextDeparture.date, "2027-01-10");
    assert.equal(availability.activeCount, 2);

    const sorted = sortDestinations([laterUpcoming, mixed], "next-departure", { today: decToday });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["rio-de-janeiro", "bariloche"],
    );

    const homeCards = selectHomeDepartures([mixed], {
      today: decTodayIso,
      zoneOf: homeDepartureZone,
    });
    assert.deepEqual(
      homeCards.map((c) => [c.slug, c.departure.date]),
      [["rio-de-janeiro", "2027-01-10"]],
    );

    const mixedWithLeadBlocked = destination({
      ...mixed,
      departures: [
        departure({ date: "2026-12-10", displayDate: "10 de Diciembre", status: "confirmed" }),
        ...mixed.departures,
      ],
    });
    const leadHomeCards = selectHomeDepartures([mixedWithLeadBlocked], {
      today: decTodayIso,
      zoneOf: homeDepartureZone,
    });
    assert.deepEqual(
      leadHomeCards.map((c) => [c.slug, c.departure.date]),
      [["rio-de-janeiro", "2027-01-10"]],
    );
  });

  it("treats destinations with no departures as consultable and keeps them in catalog and quote suggestions", () => {
    assert.deepEqual(getDestinationAvailability(noDepartures, decToday), {
      kind: "consult",
      label: "Fechas a consultar",
    });
    assert.equal(readHomeDeparture(noDepartures, decToday), null);
    assert.deepEqual(
      selectHomeDepartures([noDepartures], {
        today: decTodayIso,
        zoneOf: homeDepartureZone,
      }),
      [],
    );

    const sorted = sortDestinations([noDepartures, cancunPast, laterUpcoming], "next-departure", {
      today: decToday,
    });
    assert.deepEqual(
      sorted.map((d) => d.slug),
      ["bariloche", "a-medida", "cancun"],
    );

    assert.deepEqual(getQuoteSuggestionNames([noDepartures, laterUpcoming], 6), [
      "Viaje a medida",
      "Bariloche",
    ]);
  });
});

const cardToday = new Date(2026, 9, 18);

describe("getCardOrigin", () => {
  it("reads Córdoba o Ezeiza from the note before transport", () => {
    assert.equal(
      getCardOrigin({ transport: "aereo", note: "Andes. Córdoba o Ezeiza" }),
      "cordoba-or-ezeiza",
    );
    assert.equal(
      getCardOrigin({ transport: "bus", note: "Salida en bus. Córdoba o Ezeiza" }),
      "cordoba-or-ezeiza",
    );
  });

  it("prints Bus only for bus transport without that phrase", () => {
    assert.equal(getCardOrigin({ transport: "bus", note: "Cupos limitados" }), "bus");
    assert.equal(getCardOrigin({ transport: "bus-cama" }), "bus");
  });

  it("omits a Córdoba-only note on a flight", () => {
    assert.equal(
      getCardOrigin({
        transport: "aereo",
        note: "Vuelo directo SKY desde Córdoba",
      }),
      "omit",
    );
    assert.equal(formatCardOriginLine("omit"), null);
    assert.equal(formatCardOriginLine("bus"), "Bus");
    assert.equal(formatCardOriginLine("cordoba-or-ezeiza"), "Córdoba o Ezeiza");
  });
});

describe("readHomeDeparture", () => {
  it("reads Salvador on 2026-10-18 as 26 de Diciembre, without a price", () => {
    const salvador = destinationsData.find((dest) => dest.slug === "salvador-de-bahia");
    assert.ok(salvador);
    const view = readHomeDeparture(salvador, cardToday);
    assert.equal(view?.dateIso, "2026-12-26");
    assert.equal(view?.displayDate, "26 de Diciembre");
    assert.equal(view?.origin, "cordoba-or-ezeiza");
    assert.doesNotMatch(JSON.stringify(view), /price|USD/i);
  });

  it("keeps the nearest departure", () => {
    const dest = destination({
      departures: [
        departure({ date: "2026-12-01", displayDate: "1 de Diciembre" }),
        departure({ date: "2026-11-01", displayDate: "1 de Noviembre" }),
      ],
    });
    const view = readHomeDeparture(dest, cardToday);
    assert.equal(view?.dateIso, "2026-11-01");
    assert.equal(view?.displayDate, "1 de Noviembre");
  });

  it("on the same date prefers the hotel package over solo aéreo, then catalog order", () => {
    const dest = destination({
      departures: [
        departure({
          date: "2026-11-01",
          displayDate: "1 de Noviembre",
          stayLabel: "Sin hotel",
          program: "Solo aéreo",
          nights: 0,
        }),
        departure({ date: "2026-11-01", displayDate: "1 de Noviembre", program: "Morro", nights: 7 }),
        departure({ date: "2026-11-01", displayDate: "1 de Noviembre", program: "Vila Galé", nights: 9 }),
      ],
    });
    const view = readHomeDeparture(dest, cardToday);
    assert.equal(view?.nights, 7);
  });

  it("returns null when every departure is past or sold out", () => {
    const dest = destination({
      departures: [
        departure({ date: "2026-09-01", status: "confirmed" }),
        departure({ date: "2026-11-01", status: "sold-out" }),
      ],
    });
    assert.equal(readHomeDeparture(dest, cardToday), null);
  });
});

describe("getDepartureBadge", () => {
  it("asks when the status is inquire", () => {
    const badge = getDepartureBadge(
      { date: "2026-11-18", status: "inquire" },
      cardToday,
    );
    assert.deepEqual(badge, { kind: "inquire", label: "Consultar disponibilidad" });
    assert.equal(departureBadgeSelectable(badge), true);
  });

  it("treats an unknown status as inquire", () => {
    const badge = getDepartureBadge(
      { date: "2026-11-18", status: "waitlist" },
      cardToday,
    );
    assert.equal(badge.label, "Consultar disponibilidad");
    assert.notEqual(badge.label, "Salida Confirmada");
  });

  it("keeps confirmed and few-seats outside the three-day window", () => {
    assert.deepEqual(
      getDepartureBadge({ date: "2026-10-22", status: "confirmed" }, cardToday),
      { kind: "confirmed", label: "Salida Confirmada" },
    );
    assert.deepEqual(
      getDepartureBadge({ date: "2026-10-22", status: "few-seats" }, cardToday),
      { kind: "few-seats", label: "Últimos Cupos" },
    );
  });

  it("asks for places inside three days, even when the fare was confirmed", () => {
    const soon = getDepartureBadge({ date: "2026-10-21", status: "confirmed" }, cardToday);
    assert.deepEqual(soon, { kind: "soon", label: "Consultar Lugares" });
    assert.equal(departureBadgeSelectable(soon), true);
    assert.equal(
      getDepartureBadge({ date: "2026-10-20", status: "few-seats" }, cardToday).kind,
      "soon",
    );
    assert.equal(JSON.stringify(soon).includes("animate-pulse"), false);
  });

  it("closes sold-out and past departures", () => {
    const sold = getDepartureBadge({ date: "2026-10-19", status: "sold-out" }, cardToday);
    assert.deepEqual(sold, { kind: "sold-out", label: "Cupos Completos" });
    assert.equal(departureBadgeSelectable(sold), false);
    const past = getDepartureBadge({ date: "2026-10-17", status: "confirmed" }, cardToday);
    assert.deepEqual(past, { kind: "past", label: "Viaje Realizado" });
    assert.equal(departureBadgeSelectable(past), false);
  });
});

describe("getTodayIsoInBuenosAires", () => {
  it("getTodayInBuenosAires is local midnight of the Buenos Aires day", () => {
    const lateUtc = new Date("2026-12-07T02:30:00Z");
    const day = getTodayInBuenosAires(lateUtc);
    assert.equal(day.getFullYear(), 2026);
    assert.equal(day.getMonth(), 11);
    assert.equal(day.getDate(), 6);
    assert.equal(day.getHours(), 0);
  });

  it("uses the Buenos Aires day, not the UTC day", () => {
    assert.equal(getTodayIsoInBuenosAires(new Date("2026-12-07T01:30:00Z")), "2026-12-06");
    assert.equal(getTodayIsoInBuenosAires(new Date("2026-12-07T03:00:00Z")), "2026-12-07");
  });

  it("adds days across month and year", () => {
    assert.equal(addDaysIso("2026-12-28", 7), "2027-01-04");
    assert.equal(addDaysIso("2026-12-06", 7), "2026-12-13");
  });
});

describe("selectHomeDepartures", () => {
  const homeToday = "2026-12-06";
  const select = (destinations: DestinationPage[]) =>
    selectHomeDepartures(destinations, { today: homeToday, zoneOf: homeDepartureZone });
  const slugs = (destinations: DestinationPage[]) => select(destinations).map((card) => card.slug);
  const dest = (slug: string, dates: string[], overrides: Partial<DestinationPage> = {}) =>
    destination({
      slug,
      name: slug,
      region: "internacional",
      country: slug,
      departures: dates.map((date) => departure({ date, displayDate: date })),
      ...overrides,
    });

  it("includes a departure exactly seven days out and drops one six days out", () => {
    const cards = select([dest("seis", ["2026-12-12"]), dest("siete", ["2026-12-13"])]);
    assert.deepEqual(cards.map((card) => [card.slug, card.departure.date]), [
      ["siete", "2026-12-13"],
    ]);
  });

  it("shows the nearest eligible departure, not the nearest overall", () => {
    const [card] = select([dest("lima", ["2026-12-10", "2027-01-20", "2026-12-20"])]);
    assert.equal(card.departure.date, "2026-12-20");
  });

  it("skips sold-out departures and destinations with only sold-out dates", () => {
    const cards = select([
      dest("lima", ["2026-12-20", "2026-12-27"], {
        departures: [
          departure({ date: "2026-12-20", status: "sold-out" }),
          departure({ date: "2026-12-27" }),
        ],
      }),
      dest("quito", [], { departures: [departure({ date: "2026-12-15", status: "sold-out" })] }),
    ]);
    assert.deepEqual(cards.map((card) => [card.slug, card.departure.date]), [
      ["lima", "2026-12-27"],
    ]);
  });

  it("orders by nearest date and keeps catalog order on a tie", () => {
    assert.deepEqual(
      slugs([
        dest("tarde", ["2027-02-01"]),
        dest("empate-a", ["2026-12-20"]),
        dest("temprano", ["2026-12-14"]),
        dest("empate-b", ["2026-12-20"]),
      ]),
      ["temprano", "empate-a", "empate-b", "tarde"],
    );
  });

  it("keeps two per fixed cluster and leaves the cap unrelaxed when fewer than four remain", () => {
    assert.deepEqual(
      slugs([
        dest("rio-de-janeiro", ["2026-12-14"]),
        dest("salvador-de-bahia", ["2026-12-15"]),
        dest("porto-de-galinhas", ["2026-12-16"]),
        dest("imbassai", ["2026-12-17"]),
        dest("punta-cana", ["2026-12-18"]),
      ]),
      ["rio-de-janeiro", "salvador-de-bahia", "punta-cana"],
    );
  });

  it("caps destinations outside any hub by region and country", () => {
    const argentina = { region: "nacional" as const, country: "Argentina" };
    assert.deepEqual(
      slugs([
        dest("salta", ["2026-12-14"], argentina),
        dest("ushuaia", ["2026-12-15"], argentina),
        dest("mendoza", ["2026-12-16"], argentina),
        dest("peru", ["2026-12-17"], { country: "Perú" }),
      ]),
      ["salta", "ushuaia", "peru"],
    );
  });

  it("stops at four cards", () => {
    assert.deepEqual(
      slugs(["a", "b", "c", "d", "e"].map((slug, i) => dest(slug, [`2026-12-2${i}`]))),
      ["a", "b", "c", "d"],
    );
  });

  it("returns no cards when nothing is seven days out", () => {
    assert.deepEqual(select([dest("lima", ["2026-12-01", "2026-12-12"])]), []);
  });

  it("prefers the hotel package over solo aéreo on the same date", () => {
    const [card] = select([
      dest("salvador-de-bahia", [], {
        departures: [
          departure({ date: "2027-01-02", nights: 0, stayLabel: "Solo aéreo" }),
          departure({ date: "2027-01-02", nights: 8 }),
        ],
      }),
    ]);
    assert.equal(card.departure.nights, 8);
  });

  it("picks Salvador, Punta Cana and Río from the seed on 2026-12-06", () => {
    const cards = selectHomeDepartures(buildDestinationsData(homeToday), {
      today: homeToday,
      zoneOf: homeDepartureZone,
    });
    assert.deepEqual(
      cards.map((card) => [card.slug, card.departure.date, card.departure.origin]),
      [
        ["salvador-de-bahia", "2026-12-26", "cordoba-or-ezeiza"],
        ["punta-cana", "2026-12-28", "cordoba-or-ezeiza"],
        ["rio-de-janeiro", "2026-12-30", "cordoba-or-ezeiza"],
      ],
    );
  });
});

describe("cataratas relative seed departures", () => {
  it("computes inquire departures with synced Spanish displayDate across month and year boundaries", () => {
    assert.deepEqual(CATARATAS_INQUIRE_DAYS_AHEAD, [4, 5, 6]);
    assert.deepEqual(
      buildCataratasInquireDepartures("2026-12-07").map((dep) => [
        dep.date,
        dep.displayDate,
        dep.status,
      ]),
      [
        ["2026-12-11", "11 de Diciembre", "inquire"],
        ["2026-12-12", "12 de Diciembre", "inquire"],
        ["2026-12-13", "13 de Diciembre", "inquire"],
      ],
    );
    assert.deepEqual(
      buildCataratasInquireDepartures("2026-12-29").map((dep) => [dep.date, dep.displayDate]),
      [
        ["2027-01-02", "2 de Enero"],
        ["2027-01-03", "3 de Enero"],
        ["2027-01-04", "4 de Enero"],
      ],
    );
    assert.equal(formatSeedDisplayDate("2027-02-05"), "5 de Febrero");
  });

  it("renders Consultar disponibilidad (never Salida Confirmada) and stays outside home Próximas salidas", () => {
    const seedTodayIso = "2026-12-07";
    const seedToday = new Date(`${seedTodayIso}T00:00:00`);
    const nextDay = new Date(`${addDaysIso(seedTodayIso, 1)}T00:00:00`);
    const catalog = buildDestinationsData(seedTodayIso);
    const cataratas = catalog.find((dest) => dest.slug === "cataratas-del-iguazu");
    assert.ok(cataratas);

    const active = getActiveUpcomingDepartures(cataratas, seedToday);
    assert.equal(active.length, 3);
    for (const dep of active) {
      assert.deepEqual(getDepartureBadge(dep, seedToday), {
        kind: "inquire",
        label: "Consultar disponibilidad",
      });
    }

    // Even after a midnight rollover (day + 1), inquire rows still render Consultar disponibilidad.
    const nextDayBadges = getActiveUpcomingDepartures(cataratas, nextDay).map((dep) =>
      getDepartureBadge(dep, nextDay),
    );
    assert.ok(nextDayBadges.some((badge) => badge.kind === "inquire"));
    assert.ok(nextDayBadges.every((badge) => badge.kind !== "confirmed"));

    const homeCards = selectHomeDepartures(catalog, {
      today: seedTodayIso,
      zoneOf: homeDepartureZone,
    });
    assert.equal(
      homeCards.some((card) => card.slug === "cataratas-del-iguazu"),
      false,
    );
  });
});

describe("Próximas salidas card copy", () => {
  it("lowercases the month and leaves the rest of the date alone", () => {
    assert.equal(formatDepartureDay("8 de Enero"), "8 de enero");
    assert.equal(formatDepartureDay(" 26 de DICIEMBRE "), "26 de diciembre");
    assert.equal(formatDepartureDay("2 de enero"), "2 de enero");
  });

  it("joins the date, the real transport and the nights", () => {
    const line = (dep: Parameters<typeof formatHomeDepartureFacts>[0]) =>
      formatHomeDepartureFacts(dep).join(" · ");
    assert.equal(
      line({ displayDate: "26 de Diciembre", transport: "aereo", nights: 8 }),
      "Sale el 26 de diciembre · Aéreo · 8 noches",
    );
    assert.equal(
      line({ displayDate: "18 de Noviembre", transport: "bus-cama", nights: 3 }),
      "Sale el 18 de noviembre · Bus Coche Cama · 3 noches",
    );
    assert.equal(
      line({ displayDate: "2 de Enero", transport: "aereo", nights: 1 }),
      "Sale el 2 de enero · Aéreo · 1 noche",
    );
    assert.equal(
      line({ displayDate: "2 de Enero", transport: "aereo", nights: 0 }),
      "Sale el 2 de enero · Aéreo",
    );
  });

  it("prints Desde Córdoba o Ezeiza only when the departure note says so", () => {
    assert.equal(formatHomeDepartureOrigin("cordoba-or-ezeiza"), "Desde Córdoba o Ezeiza");
    assert.equal(formatHomeDepartureOrigin("bus"), null);
    assert.equal(formatHomeDepartureOrigin("omit"), null);
  });
});
