import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getFeaturedPromo, mapFeaturedPromo, type FeaturedPromoDoc } from "./promo";
import type { FeaturedPromo } from "./types";

const published: FeaturedPromo = {
  slug: "f1-grand-premio-sao-paulo",
  endsAt: "2026-11-05",
  topBarText: "barra",
  badgeText: "etiqueta",
  charterText: "charter",
  title: "Grand Premio",
  description: "Descripción",
  imageSrc: "/destinos/gp-sao-paulo.png",
  whatsappMsg: "Hola",
  inclusions: [{ label: "Aéreo", icon: "plane" }],
};

function doc(overrides: Partial<FeaturedPromoDoc> = {}): FeaturedPromoDoc {
  return {
    enabled: true,
    destination: { slug: published.slug },
    endsAt: published.endsAt,
    topBarText: published.topBarText,
    badgeText: published.badgeText,
    charterText: published.charterText,
    title: published.title,
    description: published.description,
    image: { url: published.imageSrc },
    whatsappMsg: published.whatsappMsg,
    inclusions: published.inclusions,
    ...overrides,
  };
}

describe("mapFeaturedPromo", () => {
  it("arma la forma pública de la promo", () => {
    assert.deepEqual(mapFeaturedPromo(doc()), published);
  });

  it("no pasa al sitio el precio que quedó guardado en el global", () => {
    const stored = {
      ...doc(),
      price: "USD 2.770",
      priceNote: "por persona en base doble",
      taxNote: "+ USD 260 de gastos e impuestos",
      priceValidUntil: "2026-12-31",
    };
    const promo = mapFeaturedPromo(stored);
    assert.deepEqual(promo, published);
    assert.doesNotMatch(JSON.stringify(promo), /USD|precio|price/i);
  });

  it("deshabilitada o sin slug no se publica", () => {
    assert.equal(mapFeaturedPromo(doc({ enabled: false })), null);
    assert.equal(mapFeaturedPromo(doc({ destination: 4 })), null);
  });
});

describe("getFeaturedPromo", () => {
  it("la barra está apagada (D-016): el sitio no la lee", async () => {
    assert.equal(await getFeaturedPromo(), null);
  });
});
