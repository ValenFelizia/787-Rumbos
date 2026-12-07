import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GOOGLE_RATING } from "./constants";
import { formatGoogleRating } from "./google-rating";

describe("formatGoogleRating", () => {
  it("formats the verified Google rating with an es-AR decimal comma and plural noun", () => {
    const formatted = formatGoogleRating(GOOGLE_RATING);
    assert.equal(formatted.score, "5,0");
    assert.equal(formatted.countLabel, "9 reseñas");
    assert.equal(formatted.countWithSource, "9 reseñas en Google");
    assert.equal(
      formatted.ariaLabel,
      "Calificación en Google: 5,0 de 5 estrellas según 9 reseñas",
    );
  });

  it("uses singular for one review and formats decimal values with a comma", () => {
    const singular = formatGoogleRating({ value: 4.8, count: 1 });
    assert.equal(singular.score, "4,8");
    assert.equal(singular.countLabel, "1 reseña");
    assert.equal(singular.countWithSource, "1 reseña en Google");
    assert.equal(
      singular.ariaLabel,
      "Calificación en Google: 4,8 de 5 estrellas según 1 reseña",
    );
  });

  it("uses plural for zero or multiple reviews", () => {
    assert.equal(formatGoogleRating({ value: 5, count: 0 }).countLabel, "0 reseñas");
    assert.equal(formatGoogleRating({ value: 4.9, count: 12 }).countLabel, "12 reseñas");
  });
});
