import type { GoogleRatingSummary } from "@/lib/constants";

const RATING_FORMAT = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export interface FormattedGoogleRating {
  readonly score: string;
  readonly countLabel: string;
  readonly countWithSource: string;
  readonly ariaLabel: string;
}

export function formatGoogleRating(
  rating: Pick<GoogleRatingSummary, "value" | "count">,
): FormattedGoogleRating {
  const score = RATING_FORMAT.format(rating.value);
  const noun = rating.count === 1 ? "reseña" : "reseñas";
  const countLabel = `${rating.count} ${noun}`;

  return {
    score,
    countLabel,
    countWithSource: `${countLabel} en Google`,
    ariaLabel: `Calificación en Google: ${score} de 5 estrellas según ${countLabel}`,
  };
}
