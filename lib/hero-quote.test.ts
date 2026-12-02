import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  HERO_DEFAULT_ORIGIN,
  HERO_ORIGIN_OPTIONS,
  buildHeroQuoteMessage,
  heroOriginSuggestions,
  heroQuoteHref,
  validateHeroQuote,
  type HeroQuote,
} from "./hero-quote";

function quote(overrides: Partial<HeroQuote> = {}): HeroQuote {
  return {
    origin: "Ciudad de Córdoba",
    destination: "Lima",
    departDate: "2027-01-15",
    return: { kind: "round", date: "2027-01-25" },
    adults: 2,
    minors: 1,
    pickedRoute: null,
    ...overrides,
  };
}

function lastLine(text: string): string {
  return text.split("\n").at(-1)!;
}

describe("buildHeroQuoteMessage", () => {
  it("writes the full message for a row picked from the board", () => {
    assert.equal(
      buildHeroQuoteMessage(quote({ pickedRoute: "LIM" })),
      [
        "Hola 787 Rumbos! Quiero cotizar un pasaje:",
        "Origen: Ciudad de Córdoba",
        "Destino: Lima",
        "Ida: 15/01/2027",
        "Vuelta: 25/01/2027",
        "Pasajeros: 2 adultos, 1 menor",
        "(Web - Cotizador Lima)",
      ].join("\n"),
    );
  });

  it("tags each board row with its own label", () => {
    const cases = [
      { pickedRoute: "LIM", destination: "Lima", tag: "(Web - Cotizador Lima)" },
      { pickedRoute: "GRU", destination: "San Pablo", tag: "(Web - Cotizador San Pablo)" },
      { pickedRoute: "GIG", destination: "Río de Janeiro", tag: "(Web - Cotizador Rio)" },
    ] as const;
    for (const { pickedRoute, destination, tag } of cases) {
      assert.equal(lastLine(buildHeroQuoteMessage(quote({ pickedRoute, destination }))), tag);
    }
  });

  it("uses the Home tag when no row was picked", () => {
    assert.equal(
      lastLine(buildHeroQuoteMessage(quote({ destination: "Madrid" }))),
      "(Web - Cotizador Home)",
    );
  });

  it("falls back to the Home tag when the picked destination was changed", () => {
    const text = buildHeroQuoteMessage(quote({ pickedRoute: "GIG", destination: "Florianópolis" }));
    assert.equal(lastLine(text), "(Web - Cotizador Home)");
    assert.match(text, /^Destino: Florianópolis$/m);
  });

  it("writes Solo ida for one-way trips", () => {
    const text = buildHeroQuoteMessage(quote({ return: { kind: "one-way" } }));
    assert.match(text, /^Vuelta: Solo ida$/m);
    assert.equal(text.match(/\d{2}\/\d{2}\/\d{4}/g)?.length, 1);
  });

  it("keeps a round trip without a return date open", () => {
    assert.match(buildHeroQuoteMessage(quote({ return: { kind: "open" } })), /^Vuelta: a definir$/m);
  });

  it("never mentions Córdoba when the visitor leaves from another city", () => {
    const text = buildHeroQuoteMessage(quote({ origin: "Rosario", pickedRoute: "LIM" }));
    assert.match(text, /^Origen: Rosario$/m);
    assert.doesNotMatch(text, /Córdoba/);
    assert.equal(lastLine(text), "(Web - Cotizador Lima)");
  });

  it("singularizes passengers and omits zero minors", () => {
    assert.match(
      buildHeroQuoteMessage(quote({ adults: 1, minors: 0 })),
      /^Pasajeros: 1 adulto$/m,
    );
    assert.match(
      buildHeroQuoteMessage(quote({ adults: 3, minors: 2 })),
      /^Pasajeros: 3 adultos, 2 menores$/m,
    );
  });
});

describe("hero origin", () => {
  it("offers Córdoba first, then Ezeiza and Aeroparque", () => {
    assert.deepEqual([...HERO_ORIGIN_OPTIONS], ["Ciudad de Córdoba", "Ezeiza", "Aeroparque"]);
    assert.equal(HERO_DEFAULT_ORIGIN, HERO_ORIGIN_OPTIONS[0]);
  });

  it("writes the chosen or typed origin in the message and the wa.me link", () => {
    for (const origin of ["Ciudad de Córdoba", "Ezeiza", "Aeroparque", "Mendoza"]) {
      const url = new URL(heroQuoteHref(quote({ origin })));
      assert.equal(url.origin + url.pathname, "https://wa.me/5493517688623");
      assert.equal(url.searchParams.get("text")!.split("\n")[1], `Origen: ${origin}`);
    }
  });

  it("trims a typed origin", () => {
    assert.match(buildHeroQuoteMessage(quote({ origin: "  San Juan " })), /^Origen: San Juan$/m);
  });

  it("lists every suggestion when the list opens without a filter", () => {
    assert.deepEqual(heroOriginSuggestions(null), [...HERO_ORIGIN_OPTIONS]);
  });

  it("filters suggestions by what the visitor types, ignoring case and accents", () => {
    assert.deepEqual(heroOriginSuggestions("eze"), ["Ezeiza"]);
    assert.deepEqual(heroOriginSuggestions("AERO"), ["Aeroparque"]);
    assert.deepEqual(heroOriginSuggestions("cordoba"), ["Ciudad de Córdoba"]);
    assert.deepEqual(heroOriginSuggestions("  "), [...HERO_ORIGIN_OPTIONS]);
    assert.deepEqual(heroOriginSuggestions("Rosario"), []);
  });
});

describe("heroQuoteHref", () => {
  it("opens the agency chat on wa.me with the url-encoded message", () => {
    const q = quote({ pickedRoute: "LIM" });
    const url = new URL(heroQuoteHref(q));
    assert.equal(url.origin + url.pathname, "https://wa.me/5493517688623");
    assert.equal(url.searchParams.get("text"), buildHeroQuoteMessage(q));
  });
});

describe("validateHeroQuote", () => {
  const today = "2026-12-01";

  it("accepts a complete quote", () => {
    assert.deepEqual(validateHeroQuote(quote(), today), {});
  });

  it("requires destination and departure date", () => {
    const errors = validateHeroQuote(quote({ destination: "  ", departDate: "" }), today);
    assert.deepEqual(Object.keys(errors).sort(), ["departDate", "destination"]);
  });

  it("rejects a return before the departure and accepts the same day", () => {
    assert.ok(
      validateHeroQuote(quote({ return: { kind: "round", date: "2027-01-14" } }), today).returnDate,
    );
    assert.deepEqual(
      validateHeroQuote(quote({ return: { kind: "round", date: "2027-01-15" } }), today),
      {},
    );
  });

  it("rejects a departure in the past", () => {
    assert.ok(validateHeroQuote(quote({ departDate: "2026-11-30" }), today).departDate);
  });
});
