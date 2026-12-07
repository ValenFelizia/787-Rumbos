import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CONSULT_DATES_LABEL,
  DESTINOS_SORT_OPTIONS,
  HOME_FEATURED_LIMIT,
  departureBadgeSelectable,
  destinationHasActiveDepartureInMonth,
  filterDestinationsByDepartureMonth,
  formatCardOriginLine,
  formatDepartureDay,
  formatDepartureMonthLabel,
  formatFeaturedDepartureFacts,
  formatFeaturedDepartureOrigin,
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
  selectFeaturedDestinations,
  sortDestinations,
} from "./logic";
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
      selectFeaturedDestinations([cancunPast, saltaPast], { today: decTodayIso }),
      [
        {
          slug: "cancun",
          name: "Cancún",
          region: "internacional",
          heroImage: "/destinos/cataratas.jpg",
          availability: { kind: "consult", label: CONSULT_DATES_LABEL },
        },
        {
          slug: "salta",
          name: "Salta",
          region: "nacional",
          heroImage: "/destinos/cataratas.jpg",
          availability: { kind: "consult", label: CONSULT_DATES_LABEL },
        },
      ],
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

    const featuredCards = selectFeaturedDestinations([mixed], { today: decTodayIso });
    assert.deepEqual(
      featuredCards.map((c) => [
        c.slug,
        c.availability.kind === "upcoming" ? c.availability.departure.date : c.availability.kind,
      ]),
      [["rio-de-janeiro", "2027-01-10"]],
    );

    const mixedWithNearDeparture = destination({
      ...mixed,
      departures: [
        departure({ date: "2026-12-10", displayDate: "10 de Diciembre", status: "confirmed" }),
        ...mixed.departures,
      ],
    });
    const nearFeaturedCards = selectFeaturedDestinations([mixedWithNearDeparture], {
      today: decTodayIso,
    });
    assert.deepEqual(
      nearFeaturedCards.map((c) => [
        c.slug,
        c.availability.kind === "upcoming" ? c.availability.departure.date : c.availability.kind,
      ]),
      [["rio-de-janeiro", "2026-12-10"]],
    );
  });

  it("treats destinations with no departures as consultable and keeps them in catalog and quote suggestions", () => {
    assert.deepEqual(getDestinationAvailability(noDepartures, decToday), {
      kind: "consult",
      label: "Fechas a consultar",
    });
    assert.equal(readHomeDeparture(noDepartures, decToday), null);
    assert.deepEqual(selectFeaturedDestinations([noDepartures], { today: decTodayIso }), [
      {
        slug: "a-medida",
        name: "Viaje a medida",
        region: "nacional",
        heroImage: "/destinos/cataratas.jpg",
        availability: { kind: "consult", label: CONSULT_DATES_LABEL },
      },
    ]);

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

describe("selectFeaturedDestinations", () => {
  const baseToday = getTodayIsoInBuenosAires();
  const relDate = (offsetDays: number) => addDaysIso(baseToday, offsetDays);
  const select = (
    destinations: DestinationPage[],
    options?: { today?: string },
  ) => selectFeaturedDestinations(destinations, { today: baseToday, ...options });
  const dest = (slug: string, offsets: number[], overrides: Partial<DestinationPage> = {}) =>
    destination({
      slug,
      name: slug,
      region: "internacional",
      country: slug,
      departures: offsets.map((offset) => {
        const date = relDate(offset);
        return departure({ date, displayDate: formatSeedDisplayDate(date) });
      }),
      ...overrides,
    });

  it("picks the 3 nearest upcoming destinations by date and breaks ties by catalog order", () => {
    assert.equal(HOME_FEATURED_LIMIT, 3);
    const cards = select([
      dest("tarde", [30]),
      dest("empate-a", [10]),
      dest("temprano", [3]),
      dest("empate-b", [10]),
      dest("muy-tarde", [60]),
    ]);
    assert.deepEqual(
      cards.map((c) => [
        c.slug,
        c.availability.kind === "upcoming" ? c.availability.departure.date : c.availability.kind,
      ]),
      [
        ["temprano", relDate(3)],
        ["empate-a", relDate(10)],
        ["empate-b", relDate(10)],
      ],
    );
  });

  it("fills remaining slots with consult destinations in catalog order when only 2 have future departures", () => {
    const cards = select([
      dest("sin-fecha-1", []),
      dest("futuro-tarde", [15]),
      dest("sin-fecha-2", [-5]),
      dest("futuro-cerca", [2]),
      dest("sin-fecha-3", []),
    ]);
    assert.deepEqual(
      cards.map((c) => [
        c.slug,
        c.availability.kind === "upcoming" ? c.availability.departure.date : c.availability.label,
      ]),
      [
        ["futuro-cerca", relDate(2)],
        ["futuro-tarde", relDate(15)],
        ["sin-fecha-1", CONSULT_DATES_LABEL],
      ],
    );
  });

  it("returns 3 consult fillers in catalog order when no destination has future departures", () => {
    const cards = select([
      dest("primero", [-10]),
      dest("segundo", []),
      dest("tercero", [-1]),
      dest("cuarto", []),
    ]);
    assert.deepEqual(
      cards.map((c) => [c.slug, c.availability]),
      [
        ["primero", { kind: "consult", label: CONSULT_DATES_LABEL }],
        ["segundo", { kind: "consult", label: CONSULT_DATES_LABEL }],
        ["tercero", { kind: "consult", label: CONSULT_DATES_LABEL }],
      ],
    );
  });

  it("returns all destinations when the catalog has fewer than 3 (2, 1, 0)", () => {
    const two = select([dest("solo-consulta", []), dest("con-fecha", [5])]);
    assert.deepEqual(
      two.map((c) => [c.slug, c.availability.kind]),
      [
        ["con-fecha", "upcoming"],
        ["solo-consulta", "consult"],
      ],
    );

    const one = select([dest("unico", [])]);
    assert.deepEqual(
      one.map((c) => [c.slug, c.availability.kind]),
      [["unico", "consult"]],
    );

    assert.deepEqual(select([]), []);
  });

  it("deduplicates slugs and picks only one card per destination with multiple departures", () => {
    const cards = select([
      dest("lima", [20, 4, 12]),
      dest("lima", [1]),
      dest("quito", []),
      dest("quito", [2]),
      dest("cusco", [8]),
    ]);
    assert.deepEqual(
      cards.map((c) => [
        c.slug,
        c.availability.kind === "upcoming" ? c.availability.departure.date : c.availability.kind,
      ]),
      [
        ["lima", relDate(4)],
        ["cusco", relDate(8)],
        ["quito", "consult"],
      ],
    );
  });

  it("excludes sold-out departures from upcoming and falls back to consult when only sold-out remain", () => {
    const cards = select([
      dest("lima", [], {
        departures: [
          departure({ date: relDate(2), displayDate: formatSeedDisplayDate(relDate(2)), status: "sold-out" }),
          departure({ date: relDate(9), displayDate: formatSeedDisplayDate(relDate(9)), status: "confirmed" }),
        ],
      }),
      dest("quito", [], {
        departures: [
          departure({ date: relDate(1), displayDate: formatSeedDisplayDate(relDate(1)), status: "sold-out" }),
        ],
      }),
    ]);
    assert.deepEqual(
      cards.map((c) => [
        c.slug,
        c.availability.kind === "upcoming" ? c.availability.departure.date : c.availability.label,
      ]),
      [
        ["lima", relDate(9)],
        ["quito", CONSULT_DATES_LABEL],
      ],
    );
  });

  it("counts a departure on today (0 days lead) as upcoming and yesterday as consult", () => {
    const cards = select([dest("ayer", [-1]), dest("hoy", [0])]);
    assert.deepEqual(
      cards.map((c) => [
        c.slug,
        c.availability.kind === "upcoming" ? c.availability.departure.date : c.availability.kind,
      ]),
      [
        ["hoy", relDate(0)],
        ["ayer", "consult"],
      ],
    );
  });

  it("prefers the hotel package over solo aéreo on the same date", () => {
    const date = relDate(5);
    const displayDate = formatSeedDisplayDate(date);
    const [card] = select([
      dest("salvador-de-bahia", [], {
        departures: [
          departure({ date, displayDate, nights: 0, stayLabel: "Solo aéreo" }),
          departure({ date, displayDate, nights: 8 }),
        ],
      }),
    ]);
    assert.equal(card.availability.kind, "upcoming");
    assert.equal(card.availability.departure.nights, 8);
  });

  it("has no zone cap so 3 destinations from the same hub or country all appear", () => {
    const cards = select([
      dest("rio-de-janeiro", [2], { country: "Brasil" }),
      dest("salvador-de-bahia", [3], { country: "Brasil" }),
      dest("porto-de-galinhas", [4], { country: "Brasil" }),
      dest("punta-cana", [10], { country: "República Dominicana" }),
    ]);
    assert.deepEqual(
      cards.map((c) => c.slug),
      ["rio-de-janeiro", "salvador-de-bahia", "porto-de-galinhas"],
    );
  });

  it("selects 3 unique cards from the relative seed in valid order on any date, filling with consult cards once fixed dates expire", () => {
    const cards = selectFeaturedDestinations(buildDestinationsData(baseToday), {
      today: baseToday,
    });
    assert.equal(cards.length, HOME_FEATURED_LIMIT);
    assert.equal(new Set(cards.map((c) => c.slug)).size, HOME_FEATURED_LIMIT);

    const firstConsultIndex = cards.findIndex((c) => c.availability.kind === "consult");
    const upcomingCards =
      firstConsultIndex === -1 ? cards : cards.slice(0, firstConsultIndex);
    const tailCards = firstConsultIndex === -1 ? [] : cards.slice(firstConsultIndex);
    assert.ok(tailCards.every((c) => c.availability.kind === "consult"));
    const upcomingDates = upcomingCards.map((c) => {
      assert.equal(c.availability.kind, "upcoming");
      assert.ok(c.availability.departure.date >= baseToday);
      return c.availability.departure.date;
    });
    assert.deepEqual(upcomingDates, upcomingDates.slice().sort());

    const fixedDates = destinationsData
      .filter((d) => d.slug !== "cataratas-del-iguazu")
      .flatMap((d) => d.departures.map((dep) => dep.date));
    const maxFixedDate = fixedDates.reduce((max, d) => (d > max ? d : max), baseToday);
    const futureToday = addDaysIso(maxFixedDate, 30);
    const futureCards = selectFeaturedDestinations(buildDestinationsData(futureToday), {
      today: futureToday,
    });
    assert.deepEqual(
      futureCards.map((c) => [c.slug, c.availability.kind]),
      [
        ["cataratas-del-iguazu", "upcoming"],
        ["salta", "consult"],
        ["mendoza", "consult"],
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

  it("renders Consultar disponibilidad (never Salida Confirmada) and enters home Destinos destacados", () => {
    const seedTodayIso = getTodayIsoInBuenosAires();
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

    const laterDest = destination({
      slug: "later-dest",
      name: "Destino posterior",
      departures: [
        departure({
          date: addDaysIso(seedTodayIso, 20),
          displayDate: formatSeedDisplayDate(addDaysIso(seedTodayIso, 20)),
        }),
      ],
    });
    const featuredCards = selectFeaturedDestinations([laterDest, cataratas], {
      today: seedTodayIso,
    });
    assert.equal(featuredCards[0]?.slug, "cataratas-del-iguazu");
    assert.equal(featuredCards[0]?.availability.kind, "upcoming");
    assert.equal(featuredCards[0]?.availability.departure.date, addDaysIso(seedTodayIso, 4));
  });
});

describe("Destinos destacados card copy", () => {
  it("lowercases the month and leaves the rest of the date alone", () => {
    assert.equal(formatDepartureDay("8 de Enero"), "8 de enero");
    assert.equal(formatDepartureDay(" 26 de DICIEMBRE "), "26 de diciembre");
    assert.equal(formatDepartureDay("2 de enero"), "2 de enero");
  });

  it("joins the date, the real transport and the nights", () => {
    const line = (dep: Parameters<typeof formatFeaturedDepartureFacts>[0]) =>
      formatFeaturedDepartureFacts(dep).join(" · ");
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
    assert.equal(formatFeaturedDepartureOrigin("cordoba-or-ezeiza"), "Desde Córdoba o Ezeiza");
    assert.equal(formatFeaturedDepartureOrigin("bus"), null);
    assert.equal(formatFeaturedDepartureOrigin("omit"), null);
  });
});
