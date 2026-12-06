/**
 * Prueba social cerca del catálogo.
 * Con testimonios autorizados en `lib/testimonials-data.ts`: muestra el resumen
 * manual de Google, las citas alineadas y el CTA primario hacia Google Maps.
 */
import { Star, ExternalLink } from "lucide-react";
import {
  GOOGLE_RATING,
  GOOGLE_REVIEWS_LINK,
  GOOGLE_WRITE_REVIEW_LINK,
} from "@/lib/constants";
import { formatGoogleRating } from "@/lib/google-rating";
import { testimonials, type Testimonial } from "@/lib/testimonials-data";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b4058]";

function Stars({ rating }: { rating: number }) {
  return (
    <div
      className="flex gap-0.5"
      role="img"
      aria-label={`Calificación: ${rating} de 5 estrellas`}
    >
      {Array.from({ length: rating }).map((_, i) => (
        <Star
          key={i}
          aria-hidden
          className="h-4 w-4 shrink-0 fill-[#e6b451] text-[#e6b451]"
        />
      ))}
    </div>
  );
}

function SourceLabel({ source }: { source?: Testimonial["source"] }) {
  if (source === "google") {
    return (
      <a
        href={GOOGLE_REVIEWS_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-1 inline-flex min-h-[28px] items-center gap-1 whitespace-nowrap py-1 text-xs font-medium text-[#0b4058]/80 transition-colors hover:text-[#006183] ${FOCUS_RING}`}
      >
        <span>Reseña en Google</span>
        <ExternalLink className="h-3 w-3 shrink-0 opacity-70" aria-hidden />
      </a>
    );
  }
  if (source === "instagram") {
    return <p className="mt-1 text-xs text-[#0b4058]/80">Desde Instagram</p>;
  }
  return null;
}

function TestimonialMeta({ t }: { t: Testimonial }) {
  const parts: string[] = [];
  if (t.destination) parts.push(`Viajó a ${t.destination}`);
  if (t.date) parts.push(t.date);

  return (
    <footer className="mt-auto pt-6">
      <div className="border-t border-[#0b4058]/10 pt-4">
        <p className="font-[family-name:var(--font-elaine)] text-sm font-bold text-[#0b4058]">
          {t.name}
        </p>
        {parts.length > 0 && (
          <p className="mt-0.5 text-xs text-[#0b4058]/75">
            {parts.join(" · ")}
          </p>
        )}
        <SourceLabel source={t.source} />
      </div>
    </footer>
  );
}

function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <article className="flex h-full min-w-0 flex-col bg-white">
      <Stars rating={t.rating} />
      <blockquote className="mt-4 text-sm leading-relaxed text-[#0b4058]/85 text-pretty">
        <p>&ldquo;{t.text}&rdquo;</p>
      </blockquote>
      <TestimonialMeta t={t} />
    </article>
  );
}

export function Testimonials() {
  const hasReviews = testimonials.length > 0;
  const googleRating = formatGoogleRating(GOOGLE_RATING);

  return (
    <section
      id="testimonios"
      className="border-y border-[#0b4058]/10 bg-white"
      aria-labelledby="testimonios-heading"
    >
      <div className="mx-auto w-full max-w-6xl px-6 py-16 md:py-20">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-3">
            <h2
              id="testimonios-heading"
              className="font-[family-name:var(--font-elaine)] text-3xl font-bold tracking-tight text-[#0b4058] md:text-4xl text-balance"
            >
              {hasReviews
                ? "Lo que cuentan quienes ya viajaron"
                : "Tu opinión también construye confianza"}
            </h2>
            {GOOGLE_RATING.count > 0 && (
              <p className="text-sm leading-normal text-[#0b4058]/80">
                <span
                  role="img"
                  aria-label={googleRating.ariaLabel}
                  className="inline-block font-medium"
                >
                  <span className="font-[family-name:var(--font-elaine)] text-base font-bold tabular-nums text-[#0b4058]">
                    {googleRating.score}
                  </span>{" "}
                  <Star
                    aria-hidden
                    className="inline-block h-4 w-4 align-[-0.1875em] fill-[#e6b451] text-[#e6b451]"
                  />{" "}
                  <span aria-hidden className="text-[#0b4058]/40">
                    ·
                  </span>{" "}
                  {googleRating.countWithSource}
                </span>
              </p>
            )}
            <p className="text-sm leading-relaxed text-[#0b4058]/75 md:text-base text-pretty">
              {hasReviews
                ? "Reseñas reales publicadas en Google. Si viajaste con nosotros, sumá la tuya."
                : "Estamos reuniendo reseñas reales en Google. Si ya viajaste con nosotros, tu experiencia ayuda a la próxima familia que está eligiendo agencia."}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-1.5 md:items-end">
            {hasReviews ? (
              <>
                <a
                  href={GOOGLE_REVIEWS_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`font-[family-name:var(--font-elaine)] inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0b4058] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors duration-200 hover:bg-[#006183] active:scale-[0.97] ${FOCUS_RING}`}
                >
                  <span>Ver todas en Google</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0 opacity-85"
                    aria-hidden
                  />
                </a>
                <a
                  href={GOOGLE_WRITE_REVIEW_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap py-1.5 text-xs font-medium text-[#006183] underline decoration-[#006183]/40 underline-offset-4 transition-colors hover:text-[#0b4058] hover:decoration-[#0b4058] ${FOCUS_RING}`}
                >
                  <span>Dejar reseña en Google</span>
                  <ExternalLink
                    className="h-3 w-3 shrink-0 opacity-75"
                    aria-hidden
                  />
                </a>
              </>
            ) : (
              <a
                href={GOOGLE_WRITE_REVIEW_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className={`font-[family-name:var(--font-elaine)] inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0b4058] px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors duration-200 hover:bg-[#006183] active:scale-[0.97] ${FOCUS_RING}`}
              >
                <span>Dejar reseña en Google</span>
                <ExternalLink
                  className="h-3.5 w-3.5 shrink-0 opacity-85"
                  aria-hidden
                />
              </a>
            )}
          </div>
        </div>

        {hasReviews && (
          <div className="mt-10 grid grid-cols-1 gap-10 border-t border-[#0b4058]/10 pt-10 md:mt-12 md:grid-cols-3 md:gap-8">
            {testimonials.map((t, idx) => (
              <TestimonialCard key={`${t.name}-${idx}`} t={t} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
