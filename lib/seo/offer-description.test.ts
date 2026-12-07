import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DepartureListing } from "@/lib/catalog/listing";
import { getClusterBySlug, getClusterDestinations } from "@/lib/clusters-data";
import { buildPageMetadata } from "@/lib/seo-metadata";
import { buildDestinationsData } from "../../scripts/seed-data/destinations";
import {
  describeClusterListings,
  describeDestinationListing,
  META_DESCRIPTION_MAX,
  type OfferDescriptionInput,
} from "./offer-description";

const TODAY_ISO = "2026-10-21";
const TODAY = new Date(2026, 9, 21);
const SEED_ON_TODAY = buildDestinationsData(TODAY_ISO);

const PORTO =
  "Porto de Galinhas: salida 8 de enero. Aéreo, hotel y traslados incluidos. Consultanos por WhatsApp.";
const RIO =
  "Río de Janeiro: salida 30 de diciembre. Aéreo, hotel y traslados incluidos. Consultanos por WhatsApp.";
const CATARATAS =
  "Cataratas del Iguazú: salida 25 de octubre. Hotel y traslados incluidos. Consultanos por WhatsApp.";
const BRASIL =
  "Paquetes a Brasil: Río, Porto de Galinhas, Camboriú y Salvador. Próxima salida: Salvador, 26 de diciembre. Aéreo, hotel y traslados.";

function departure(overrides: Partial<DepartureListing> = {}): DepartureListing {
  return {
    date: "2026-11-01",
    displayDate: "1 de Noviembre",
    status: "confirmed",
    transport: "aereo",
    nights: 7,
    ...overrides,
  };
}

function listing(overrides: Partial<OfferDescriptionInput> = {}): OfferDescriptionInput {
  return {
    slug: "playa",
    name: "Playa",
    country: "Brasil",
    region: "internacional",
    heroImage: "/destinos/playa.jpg",
    departures: [departure()],
    ...overrides,
  };
}

function seed(slug: string) {
  const dest = SEED_ON_TODAY.find((row) => row.slug === slug);
  assert.ok(dest, slug);
  return dest;
}

function playas(count: number): string {
  return Array.from({ length: count }, () => "Playa").join(" ");
}

describe("describeDestinationListing", () => {
  it("quotes Porto, Río, and Cataratas on 2026-10-21", () => {
    const porto = seed("porto-de-galinhas");
    const rio = seed("rio-de-janeiro");
    const cataratas = seed("cataratas-del-iguazu");
    const portoText = describeDestinationListing(porto, TODAY);
    const rioText = describeDestinationListing(rio, TODAY);
    const cataratasText = describeDestinationListing(cataratas, TODAY);

    assert.equal(portoText, PORTO);
    assert.equal(rioText, RIO);
    assert.equal(cataratasText, CATARATAS);
    for (const text of [portoText, rioText, cataratasText]) {
      assert.ok(text.length >= 90 && text.length <= META_DESCRIPTION_MAX);
      assert.equal(META_DESCRIPTION_MAX, 155);
      assert.match(text, /: salida /);
      assert.match(text, / de (enero|octubre|diciembre)/);
      assert.doesNotMatch(text, / de (Enero|Octubre|Diciembre)/);
      assert.doesNotMatch(text, /Paquete a |Paquete con/);
      assert.doesNotMatch(text, /desde córdoba/i);
      assert.doesNotMatch(text, /ezeiza/i);
      assert.doesNotMatch(text, /atenci[oó]n humana/i);
      assert.doesNotMatch(text, /v[ií]a bariloche/i);
      assert.doesNotMatch(text, /andes/i);
    }
    assert.match(portoText, /Aéreo, hotel y traslados incluidos/);
    assert.match(rioText, /Aéreo, hotel y traslados incluidos/);
    assert.match(cataratasText, /Hotel y traslados incluidos/);
    assert.doesNotMatch(cataratasText, /[Aa]éreo/);
  });

  it("keeps a desde Córdoba title and copies one description to og and twitter", () => {
    const porto = seed("porto-de-galinhas");
    const description = describeDestinationListing(porto, TODAY);
    const meta = buildPageMetadata({
      title: porto.metaTitle,
      description,
      path: "/destinos/porto-de-galinhas",
    });

    assert.match(String(porto.metaTitle), /desde Córdoba/);
    assert.equal(meta.title, porto.metaTitle);
    assert.equal(meta.description, description);
    const og = meta.openGraph as { description?: string } | undefined;
    const twitter = meta.twitter as { description?: string } | undefined;
    assert.equal(og?.description, description);
    assert.equal(twitter?.description, description);
  });

  it("returns the same string on a second call and does not change departures", () => {
    const porto = seed("porto-de-galinhas");
    const before = JSON.stringify(porto.departures);
    const once = describeDestinationListing(porto, TODAY);
    const twice = describeDestinationListing(porto, TODAY);
    assert.equal(once, twice);
    assert.equal(once, PORTO);
    assert.equal(JSON.stringify(porto.departures), before);
  });

  it("names the nearest date", () => {
    const text = describeDestinationListing(
      listing({
        name: "Río de Janeiro",
        departures: [
          departure({ date: "2026-11-01", displayDate: "1 de Noviembre" }),
          departure({
            date: "2026-12-30",
            displayDate: "30 de Diciembre",
          }),
        ],
      }),
      TODAY,
    );
    assert.equal(
      text,
      "Río de Janeiro: salida 1 de noviembre. Aéreo incluidos. Consultanos por WhatsApp.",
    );
    assert.doesNotMatch(text, /1719|980/);
    assert.doesNotMatch(text, /desde córdoba/i);
  });

  it("invites a WhatsApp chat when the listing has no departure", () => {
    const text = describeDestinationListing(
      listing({ name: "Camboriú", departures: [] }),
      TODAY,
    );
    assert.equal(text, "Camboriú. Consultanos por WhatsApp.");
    assert.doesNotMatch(text, /599/);
  });

  it("does not copy a wholesaler note or a dual-origin note", () => {
    const bariloche = describeDestinationListing(
      listing({
        name: "Mendoza",
        departures: [departure({ note: "Vía Bariloche"})],
      }),
      TODAY,
    );
    const andes = describeDestinationListing(
      listing({
        name: "Mendoza",
        departures: [
          departure({ note: "Andes. Córdoba o Ezeiza"}),
        ],
      }),
      TODAY,
    );
    assert.equal(
      bariloche,
      "Mendoza: salida 1 de noviembre. Aéreo incluidos. Consultanos por WhatsApp.",
    );
    assert.equal(
      andes,
      "Mendoza: salida 1 de noviembre. Aéreo incluidos. Consultanos por WhatsApp.",
    );
    assert.doesNotMatch(andes, /desde córdoba|andes|ezeiza/i);
    assert.doesNotMatch(bariloche, /bariloche/i);
  });

  it("keeps All Inclusive from the quoted row and drops a wholesaler phrase in that note", () => {
    const text = describeDestinationListing(
      listing({
        name: "Cancún",
        departures: [
          departure({
            note: "Vía Bariloche. All Inclusive",
          }),
        ],
      }),
      TODAY,
    );
    assert.equal(
      text,
      "Cancún: salida 1 de noviembre. 7 noches All Inclusive. Consultanos por WhatsApp.",
    );
    assert.doesNotMatch(text, /bariloche/i);
  });

  it("prefers All Inclusive over the package nouns when inclusions say both", () => {
    const text = describeDestinationListing(
      listing({
        name: "Cancún",
        typicalInclusions: ["Aéreo desde Córdoba", "Hotel All Inclusive", "Traslados"],
        departures: [departure()],
      }),
      TODAY,
    );
    assert.equal(
      text,
      "Cancún: salida 1 de noviembre. 7 noches All Inclusive. Consultanos por WhatsApp.",
    );
    assert.doesNotMatch(text, /Paquete con|córdoba/i);
  });

  it("reads All Inclusive from the hotel row, not from a same-day solo aéreo", () => {
    const ignored = describeDestinationListing(
      listing({
        name: "Salvador",
        departures: [
          departure({
            stayLabel: "Sin hotel",
            note: "All Inclusive solo",
          }),
          departure({
            note: "8 noches con desayuno",
          }),
        ],
      }),
      TODAY,
    );
    assert.equal(
      ignored,
      "Salvador: salida 1 de noviembre. Aéreo incluidos. Consultanos por WhatsApp.",
    );
    assert.doesNotMatch(ignored, /All Inclusive|final/);

    const quoted = describeDestinationListing(
      listing({
        name: "Salvador",
        departures: [
          departure({
            stayLabel: "Sin hotel",
            note: "Solo aéreo",
          }),
          {
            ...departure({
              note: "8 noches con desayuno",
            }),
            program: "Grand Palladium All Inclusive",
          },
        ],
      }),
      TODAY,
    );
    assert.equal(
      quoted,
      "Salvador: salida 1 de noviembre. 7 noches All Inclusive. Consultanos por WhatsApp.",
    );
  });

  it("names evidenced package nouns and falls back to nights when inclusions do not", () => {
    const partial = describeDestinationListing(
      listing({
        typicalInclusions: ["Traslados in/out"],
        departures: [departure()],
      }),
      TODAY,
    );
    const nightsOnly = describeDestinationListing(
      listing({
        name: "Termas",
        departures: [
          departure({ transport: "bus", nights: 4}),
        ],
      }),
      TODAY,
    );
    assert.equal(
      partial,
      "Playa: salida 1 de noviembre. Aéreo y traslados incluidos. Consultanos por WhatsApp.",
    );
    assert.equal(
      nightsOnly,
      "Termas: salida 1 de noviembre. 4 noches. Consultanos por WhatsApp.",
    );
  });

  it("replaces a banned sentence instead of deleting the phrase", () => {
    const named = describeDestinationListing(
      listing({
        name: "Playa desde Córdoba",
        departures: [departure()],
      }),
      TODAY,
    );
    const wholesaler = describeDestinationListing(
      listing({
        name: "Vía  Bariloche",
        departures: [departure()],
      }),
      TODAY,
    );
    assert.equal(named, "Este destino.");
    assert.equal(wholesaler, "Este destino.");
    assert.doesNotMatch(named, /desde córdoba|USD/i);
  });

  it("ignores a display date that is not a day-and-month label", () => {
    const text = describeDestinationListing(
      listing({
        departures: [
          departure({
            date: "2026-11-05",
            displayDate: "sale con Via Tac",
          }),
        ],
      }),
      TODAY,
    );
    assert.equal(
      text,
      "Playa: salida 5 de noviembre. Aéreo incluidos. Consultanos por WhatsApp.",
    );
    assert.doesNotMatch(text, /tac/i);
  });

  it("keeps the date when the middle still fits under 155", () => {
    const name = playas(18);
    const text = describeDestinationListing(
      listing({
        name,
        departures: [departure()],
      }),
      TODAY,
    );
    assert.equal(
      text,
      "Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa Playa: salida 1 de noviembre. Aéreo incluidos.",
    );
    assert.equal(text.includes("noviembre"), true);
    assert.equal(text.includes("USD"), false);
    assert.ok(text.length <= META_DESCRIPTION_MAX);
  });

  it("cuts on a word boundary with no ellipsis", () => {
    const name = playas(25);
    const full = `${name}.`;
    const text = describeDestinationListing(
      listing({
        name,
        departures: [departure()],
      }),
      TODAY,
    );
    assert.equal(text.includes("..."), false);
    assert.equal(text.includes("…"), false);
    assert.equal(text.includes("USD"), false);
    assert.ok(text.length <= META_DESCRIPTION_MAX);
    assert.equal(full, text);
  });

  it("leaves out a token that is itself longer than 155", () => {
    const text = describeDestinationListing(
      listing({
        name: "A".repeat(180),
        departures: [departure()],
      }),
      TODAY,
    );
    assert.equal(text, "Consultá las próximas salidas.");
    assert.equal(text.includes("A"), false);
    assert.ok(text.length <= META_DESCRIPTION_MAX);
  });
});

describe("describeClusterListings", () => {
  it("quotes the earliest departure, names that destination, and lists hub beaches", () => {
    const cluster = getClusterBySlug("brasil-desde-cordoba");
    assert.ok(cluster);
    const members = getClusterDestinations(cluster, SEED_ON_TODAY);
    const before = members.map((member) => member.slug);
    const text = describeClusterListings(members, TODAY);
    assert.equal(text, BRASIL);
    assert.equal(describeClusterListings(members, TODAY), text);
    assert.deepEqual(
      members.map((member) => member.slug),
      before,
    );
    assert.ok(text.length >= 120 && text.length <= META_DESCRIPTION_MAX);
    assert.match(text, /Próxima salida: Salvador, 26 de diciembre/);
    assert.match(text, /Río, Porto de Galinhas, Camboriú y Salvador/);
    assert.doesNotMatch(text, /f1|grand premio|fórmula|formula|são paulo|sao paulo/i);
    assert.doesNotMatch(text, /desde córdoba/i);
    assert.doesNotMatch(text, /atenci[oó]n humana/i);
    assert.doesNotMatch(cluster.metaDescription, /atenci[oó]n humana/i);
    assert.match(cluster.metaTitle, /desde Córdoba/);

    const meta = buildPageMetadata({
      title: cluster.metaTitle,
      description: text,
      path: "/destinos/brasil-desde-cordoba",
    });
    assert.equal(meta.title, cluster.metaTitle);
    assert.equal(meta.description, text);
    const og = meta.openGraph as { description?: string } | undefined;
    const twitter = meta.twitter as { description?: string } | undefined;
    assert.equal(og?.description, text);
    assert.equal(twitter?.description, text);
  });

  it("lists beaches and skips event packages", () => {
    const text = describeClusterListings(
      [
        listing({
          slug: "f1-grand-premio-sao-paulo",
          name: "F1 Grand Premio de São Paulo",
          departures: [
            departure({
              date: "2026-11-05",
              displayDate: "5 de Noviembre",
            }),
          ],
        }),
        listing({
          slug: "rio-de-janeiro",
          name: "Río de Janeiro",
          departures: [departure()],
        }),
        listing({
          slug: "formula-1-extra",
          name: "Fórmula 1",
          departures: [departure()],
        }),
        listing({
          slug: "porto-de-galinhas",
          name: "Porto de Galinhas",
          departures: [],
        }),
        listing({
          slug: "monaco-gp",
          name: "Grand Premio de Mónaco",
          departures: [departure()],
        }),
        listing({
          slug: "camboriu",
          name: "Camboriú",
          departures: [],
        }),
      ],
      TODAY,
    );
    assert.equal(
      text,
      "Paquetes a Brasil: Río, Porto de Galinhas y Camboriú. Próxima salida: Río, 1 de noviembre. Aéreo.",
    );
    assert.doesNotMatch(text, /f1|grand premio|fórmula|formula|são paulo|2770|599|USD|\$/i);
  });

  it("keeps a short head and does not strip do", () => {
    const text = describeClusterListings(
      [
        listing({
          slug: "fe-de-mar",
          name: "Fe de Mar",
          departures: [
            departure({
              date: "2026-11-05",
              displayDate: "5 de Noviembre",
            }),
          ],
        }),
        listing({
          slug: "praia-do-forte",
          name: "Praia do Forte",
          departures: [
            departure({
              date: "2026-12-01",
              displayDate: "1 de Diciembre",
            }),
          ],
        }),
      ],
      TODAY,
    );
    assert.equal(
      text,
      "Paquetes a Brasil: Fe de Mar y Praia do Forte. Próxima salida: Fe de Mar, 5 de noviembre. Aéreo.",
    );
  });

  it("breaks a same-day tie by earlier index", () => {
    const sameCurrency = describeClusterListings(
      [
        listing({
          slug: "caro",
          name: "Caro",
          departures: [
            departure({
              date: "2026-11-05",
              displayDate: "5 de Noviembre",
            }),
          ],
        }),
        listing({
          slug: "barato",
          name: "Barato",
          departures: [
            departure({
              date: "2026-11-05",
              displayDate: "5 de Noviembre",
            }),
          ],
        }),
      ],
      TODAY,
    );
    const mixed = describeClusterListings(
      [
        listing({
          slug: "pesos",
          name: "Pesos",
          departures: [
            departure({
              date: "2026-11-05",
              displayDate: "5 de Noviembre",
            }),
          ],
        }),
        listing({
          slug: "dolares",
          name: "Dolares",
          departures: [
            departure({
              date: "2026-11-05",
              displayDate: "5 de Noviembre",
            }),
          ],
        }),
      ],
      TODAY,
    );
    assert.equal(
      sameCurrency,
      "Paquetes a Brasil: Caro y Barato. Próxima salida: Caro, 5 de noviembre. Aéreo.",
    );
    assert.equal(
      mixed,
      "Paquetes a Brasil: Pesos y Dolares. Próxima salida: Pesos, 5 de noviembre. Aéreo.",
    );
  });

  it("omits the country prefix when members disagree", () => {
    const text = describeClusterListings(
      [
        listing({
          slug: "cataratas",
          name: "Cataratas",
          country: "Argentina",
          departures: [departure()],
        }),
        listing({
          slug: "rio",
          name: "Río",
          country: "Brasil",
          departures: [
            departure({
              date: "2026-12-30",
              displayDate: "30 de Diciembre",
            }),
          ],
        }),
      ],
      TODAY,
    );
    assert.equal(
      text,
      "Paquetes: Cataratas y Río. Próxima salida: Cataratas, 1 de noviembre. Aéreo.",
    );
    assert.doesNotMatch(text, /Argentina|Brasil/);
  });

  it("asks for departures when no member has an active date", () => {
    const shared = describeClusterListings(
      [
        listing({ slug: "a", name: "Uno", departures: [] }),
        listing({ slug: "b", name: "Dos", departures: [] }),
      ],
      TODAY,
    );
    const mixed = describeClusterListings(
      [
        listing({ slug: "a", name: "Uno", country: "Argentina", departures: [] }),
        listing({ slug: "b", name: "Dos", country: "Brasil", departures: [] }),
      ],
      TODAY,
    );
    assert.equal(shared, "Paquetes a Brasil: Uno y Dos. Consultá las próximas salidas.");
    assert.equal(mixed, "Paquetes: Uno y Dos. Consultá las próximas salidas.");
  });

  it("shortens the beach list before it drops the next departure", () => {
    const beach = "B".repeat(28);
    const text = describeClusterListings(
      [
        listing({
          slug: "a",
          name: beach,
          departures: [departure()],
        }),
        listing({
          slug: "b",
          name: beach,
          departures: [departure()],
        }),
        listing({
          slug: "c",
          name: beach,
          departures: [departure()],
        }),
      ],
      TODAY,
    );
    assert.equal(
      text,
      `Paquetes a Brasil: ${beach} y ${beach}. Próxima salida: ${beach}, 1 de noviembre. Aéreo.`,
    );
    assert.match(text, /Próxima salida: B{28},/);
    assert.ok(text.length <= META_DESCRIPTION_MAX);
  });
});

describe("past-only, mixed, and empty fixtures as of 2026-12-06", () => {
  const DEC_TODAY = new Date(2026, 11, 6);

  const cancunPast = listing({
    slug: "cancun",
    name: "Cancún",
    country: "México",
    typicalInclusions: ["Aéreo", "Hotel All Inclusive", "Traslados"],
    departures: [departure({ date: "2026-12-03", displayDate: "3 de Diciembre" })],
  });

  const saltaPast = listing({
    slug: "salta",
    name: "Salta",
    country: "Argentina",
    region: "nacional",
    departures: [departure({ date: "2026-10-10", displayDate: "10 de Octubre", transport: "bus" })],
  });

  const mixed = listing({
    slug: "rio-de-janeiro",
    name: "Río de Janeiro",
    country: "Brasil",
    departures: [
      departure({ date: "2026-10-10", displayDate: "10 de Octubre", status: "confirmed" }),
      departure({ date: "2026-12-20", displayDate: "20 de Diciembre", status: "sold-out" }),
      departure({ date: "2027-02-15", displayDate: "15 de Febrero", status: "confirmed" }),
      departure({ date: "2027-01-10", displayDate: "10 de Enero", status: "confirmed" }),
    ],
  });

  const noDepartures = listing({
    slug: "bayahibe",
    name: "Bayahibe",
    country: "República Dominicana",
    departures: [],
  });

  it("never advertises past dates for destination listings and falls back to WhatsApp consultation", () => {
    const cancunText = describeDestinationListing(cancunPast, DEC_TODAY);
    const saltaText = describeDestinationListing(saltaPast, DEC_TODAY);
    const emptyText = describeDestinationListing(noDepartures, DEC_TODAY);

    assert.doesNotMatch(cancunText, /3 de diciembre|salida /i);
    assert.match(cancunText, /Consultanos por WhatsApp\.$/);

    assert.doesNotMatch(saltaText, /10 de octubre|salida /i);
    assert.equal(saltaText, "Salta. Consultanos por WhatsApp.");

    assert.doesNotMatch(emptyText, /salida /i);
    assert.equal(emptyText, "Bayahibe. Consultanos por WhatsApp.");
  });

  it("advertises only the nearest active future date for mixed fixtures", () => {
    const mixedText = describeDestinationListing(mixed, DEC_TODAY);
    assert.match(mixedText, /Río de Janeiro: salida 10 de enero\./);
    assert.doesNotMatch(mixedText, /10 de octubre|20 de diciembre|15 de febrero/i);
    assert.match(mixedText, /Consultanos por WhatsApp\.$/);
  });

  it("handles past-only, mixed, and empty members in cluster descriptions without past dates", () => {
    const pastOnlyCluster = describeClusterListings([cancunPast, saltaPast], DEC_TODAY);
    assert.equal(
      pastOnlyCluster,
      "Paquetes: Cancún y Salta. Consultá las próximas salidas.",
    );
    assert.doesNotMatch(pastOnlyCluster, /3 de diciembre|10 de octubre/i);

    const emptyCluster = describeClusterListings([noDepartures], DEC_TODAY);
    assert.equal(
      emptyCluster,
      "Paquetes a República Dominicana: Bayahibe. Consultá las próximas salidas.",
    );

    const mixedCluster = describeClusterListings([cancunPast, mixed, noDepartures], DEC_TODAY);
    assert.match(mixedCluster, /Próxima salida: Río, 10 de enero\./);
    assert.doesNotMatch(mixedCluster, /3 de diciembre|10 de octubre|20 de diciembre|15 de febrero/i);
  });
});
