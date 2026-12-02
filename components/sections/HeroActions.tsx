"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { SecondaryCta, CTA_MODAL_SUBMIT_LABEL, CTA_SLA_TEXT } from "@/components/conversion";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import {
  HERO_DEFAULT_ORIGIN,
  HERO_ROUTES,
  activeHeroRoute,
  heroQuoteHref,
  heroQuoteOrigin,
  validateHeroQuote,
  type HeroQuote,
  type HeroQuoteErrors,
  type HeroQuoteField,
  type HeroRoute,
  type HeroRouteIata,
} from "@/lib/hero-quote";
import { trackWaOrigin } from "@/lib/wa-analytics";
import { waHref } from "@/lib/wa-recipe";

const FIELD_ORDER: HeroQuoteField[] = ["origin", "destination", "departDate", "returnDate"];
const ADULT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const MINOR_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const INCOMPLETE_DATE = "Completá la fecha: día, mes y año.";

function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Celdas tipo split-flap. `start` escalona la animación entre filas. */
function Flaps({ text, start }: { text: string; start: number }) {
  return (
    <span className="inline-flex gap-[3px]">
      {Array.from(text).map((char, index) => (
        <span
          key={index}
          className="board-flap"
          style={{ "--flap-i": start + index } as CSSProperties}
        >
          {char}
        </span>
      ))}
    </span>
  );
}

const labelClass =
  "block font-mono text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white/75";
const inputClass =
  "mt-1.5 block h-11 w-full rounded-md border border-white/40 bg-[#05202d] px-3 text-base text-white [color-scheme:dark] placeholder:text-white/55 hover:border-white/60 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-[#ff9d8a]";
const errorClass = "mt-1.5 text-sm text-[#ffb3a3]";

/**
 * Tablero de partidas + "tu fila" (cotizador). `children` es el h1 y el copy,
 * que llegan renderizados desde el RSC padre.
 */
export function HeroActions({ children }: { children: ReactNode }) {
  const id = useId();
  const fieldId = (field: string) => `${id}-${field}`;
  const formRef = useRef<HTMLFormElement>(null);
  const departRef = useRef<HTMLInputElement>(null);
  const returnRef = useRef<HTMLInputElement>(null);

  const [origin, setOrigin] = useState(HERO_DEFAULT_ORIGIN);
  const [destination, setDestination] = useState("");
  const [departDate, setDepartDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [oneWay, setOneWay] = useState(false);
  const [adults, setAdults] = useState(1);
  const [minors, setMinors] = useState(0);
  const [pickedRoute, setPickedRoute] = useState<HeroRouteIata | null>(null);
  const [errors, setErrors] = useState<HeroQuoteErrors>({});
  const [announcement, setAnnouncement] = useState("");
  const [today, setToday] = useState<string | undefined>(undefined);

  useEffect(() => setToday(localToday()), []);

  const quote: HeroQuote = {
    origin,
    destination,
    departDate,
    return: oneWay
      ? { kind: "one-way" }
      : returnDate
        ? { kind: "round", date: returnDate }
        : { kind: "open" },
    adults,
    minors,
    pickedRoute,
  };
  const activeIata = activeHeroRoute(quote)?.iata ?? null;

  function clearError(field: HeroQuoteField) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function pickRoute(route: HeroRoute) {
    setDestination(route.city);
    setPickedRoute(route.iata);
    clearError("destination");
    setAnnouncement(`${route.city} quedó como destino en tu fila.`);
    formRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateHeroQuote(quote, localToday());
    // Con noValidate, una fecha a medio tipear llega como "": hay que leer el input.
    if (departRef.current?.validity.badInput) found.departDate = INCOMPLETE_DATE;
    if (!oneWay && returnRef.current?.validity.badInput) found.returnDate = INCOMPLETE_DATE;
    const firstInvalid = FIELD_ORDER.find((field) => found[field]);
    // El error tiene que estar en el DOM antes del foco para que el lector lo lea.
    flushSync(() => {
      setErrors(found);
      setAnnouncement(firstInvalid ? `Revisá tu fila: ${found[firstInvalid]}` : "");
    });
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }
    trackWaOrigin({ origin: heroQuoteOrigin(quote), route: window.location.pathname });
    window.open(heroQuoteHref(quote), "_blank", "noopener,noreferrer");
  }

  function describedBy(field: HeroQuoteField, extra?: string) {
    const ids = [errors[field] ? fieldId(`${field}-error`) : null, extra].filter(Boolean);
    return ids.length ? ids.join(" ") : undefined;
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pt-12 pb-16 md:pt-16 md:pb-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14">
      <div className="max-w-xl space-y-5 lg:pt-4">{children}</div>

      <div className="min-w-0 rounded-xl lg:col-start-2 lg:row-span-2 lg:row-start-1 bg-[#062a3a] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
        <div className="flex items-baseline justify-between gap-4 border-b border-white/15 px-4 py-3 sm:px-5">
          <h2 className="font-mono text-sm font-bold uppercase tracking-[0.22em] text-[#f7a92a]">
            Partidas
          </h2>
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-white/70">
            Hall de arribos · PB
          </p>
        </div>

        <div
          aria-hidden="true"
          className="hidden grid-cols-[9.5rem_minmax(0,1fr)_auto] gap-x-5 px-5 pt-3 pb-1 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-white/60 sm:grid"
        >
          <span>Ruta</span>
          <span>Destino</span>
          <span>Estado</span>
        </div>

        <ul className="divide-y divide-white/10">
          {HERO_ROUTES.map((route, row) => {
            const active = route.iata === activeIata;
            return (
              <li key={route.iata}>
                <button
                  type="button"
                  onClick={() => pickRoute(route)}
                  aria-label={
                    active
                      ? `${route.city} (${route.iata}), en tu fila`
                      : `Cotizar ${route.city} (${route.iata}): carga el destino en tu fila`
                  }
                  data-active={active || undefined}
                  className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left transition-colors hover:bg-white/[0.06] focus-visible:outline-offset-[-3px] data-[active]:bg-white/[0.08] sm:grid-cols-[9.5rem_minmax(0,1fr)_auto] sm:gap-x-5 sm:px-5"
                >
                  <span className="flex items-center gap-1.5 font-mono text-lg font-bold text-[#f6f1e3]">
                    <Flaps text="COR" start={row * 6} />
                    <span aria-hidden="true" className="text-white/60">
                      →
                    </span>
                    <Flaps text={route.iata} start={row * 6 + 3} />
                  </span>
                  <span className="col-start-1 row-start-2 font-mono text-sm uppercase tracking-[0.08em] text-white sm:col-start-2 sm:row-start-1 sm:text-base">
                    {route.city}
                  </span>
                  <span
                    className={`col-start-2 row-span-2 row-start-1 font-mono text-xs font-bold uppercase tracking-[0.16em] sm:col-start-3 sm:row-span-1 sm:text-sm ${
                      active ? "text-[#dae553]" : "text-[#f7a92a]"
                    }`}
                  >
                    {active ? "En tu fila" : "Cotizar"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <form
          ref={formRef}
          tabIndex={-1}
          noValidate
          onSubmit={handleSubmit}
          aria-labelledby={fieldId("title")}
          aria-describedby={fieldId("intro")}
          className="border-t border-dashed border-white/30 px-4 pt-4 pb-5 sm:px-5"
        >
          <h2
            id={fieldId("title")}
            className="font-mono text-sm font-bold uppercase tracking-[0.22em] text-[#dae553]"
          >
            Tu fila
          </h2>
          <p id={fieldId("intro")} className="mt-1 text-sm text-white/80">
            La que falta en el tablero. Completala y te cotizamos por WhatsApp.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            <div>
              <label htmlFor={fieldId("origin")} className={labelClass}>
                Origen
              </label>
              <input
                id={fieldId("origin")}
                name="origen"
                type="text"
                autoComplete="off"
                value={origin}
                onChange={(event) => {
                  setOrigin(event.target.value);
                  clearError("origin");
                }}
                aria-required="true"
                aria-invalid={errors.origin ? true : undefined}
                aria-describedby={describedBy("origin")}
                className={inputClass}
              />
              {errors.origin ? (
                <p id={fieldId("origin-error")} className={errorClass}>
                  {errors.origin}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor={fieldId("destination")} className={labelClass}>
                Destino
              </label>
              <input
                id={fieldId("destination")}
                name="destino"
                type="text"
                autoComplete="off"
                placeholder="Ciudad o país"
                value={destination}
                onChange={(event) => {
                  const next = event.target.value;
                  setDestination(next);
                  clearError("destination");
                  if (!activeHeroRoute({ destination: next, pickedRoute })) {
                    setPickedRoute(null);
                    setAnnouncement("");
                  }
                }}
                aria-required="true"
                aria-invalid={errors.destination ? true : undefined}
                aria-describedby={describedBy("destination")}
                className={inputClass}
              />
              {errors.destination ? (
                <p id={fieldId("destination-error")} className={errorClass}>
                  {errors.destination}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor={fieldId("departDate")} className={labelClass}>
                Ida
              </label>
              <input
                ref={departRef}
                id={fieldId("departDate")}
                name="ida"
                type="date"
                min={today}
                value={departDate}
                onChange={(event) => {
                  setDepartDate(event.target.value);
                  clearError("departDate");
                  clearError("returnDate");
                }}
                aria-required="true"
                aria-invalid={errors.departDate ? true : undefined}
                aria-describedby={describedBy("departDate")}
                className={inputClass}
              />
              {errors.departDate ? (
                <p id={fieldId("departDate-error")} className={errorClass}>
                  {errors.departDate}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor={fieldId("returnDate")} className={labelClass}>
                Vuelta
              </label>
              <input
                ref={returnRef}
                id={fieldId("returnDate")}
                name="vuelta"
                type="date"
                min={departDate || today}
                value={returnDate}
                disabled={oneWay}
                onChange={(event) => {
                  setReturnDate(event.target.value);
                  clearError("returnDate");
                }}
                aria-invalid={errors.returnDate ? true : undefined}
                aria-describedby={describedBy("returnDate")}
                className={inputClass}
              />
              {errors.returnDate ? (
                <p id={fieldId("returnDate-error")} className={errorClass}>
                  {errors.returnDate}
                </p>
              ) : null}
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm text-white/90">
                <input
                  type="checkbox"
                  name="solo-ida"
                  checked={oneWay}
                  onChange={(event) => {
                    setOneWay(event.target.checked);
                    clearError("returnDate");
                  }}
                  className="h-4 w-4 cursor-pointer accent-[#f7a92a]"
                />
                Solo ida
              </label>
            </div>

            <div>
              <label htmlFor={fieldId("adults")} className={labelClass}>
                Adultos
              </label>
              <select
                id={fieldId("adults")}
                name="adultos"
                value={adults}
                onChange={(event) => setAdults(Number(event.target.value))}
                className={inputClass}
              >
                {ADULT_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={fieldId("minors")} className={labelClass}>
                Menores
              </label>
              <select
                id={fieldId("minors")}
                name="menores"
                value={minors}
                onChange={(event) => setMinors(Number(event.target.value))}
                className={inputClass}
              >
                {MINOR_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            aria-describedby={fieldId("submit-note")}
            className="font-[family-name:var(--font-elaine)] mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#f7a92a] py-3.5 text-base font-bold text-[#0b4058] shadow-[0_8px_20px_-10px_rgb(247_169_42/0.7)] transition-[background-color,transform] hover:bg-[#ffb840] active:scale-[0.98]"
          >
            <WhatsAppIcon size={18} className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {CTA_MODAL_SUBMIT_LABEL}
          </button>
          <p id={fieldId("submit-note")} className="mt-2 text-xs text-white/75">
            Se abre WhatsApp con tu consulta escrita. La podés editar antes de enviarla.
          </p>
        </form>
      </div>

      <div className="space-y-3 lg:col-start-1 lg:row-start-2">
        <p className="text-sm text-white/85">¿Preferís contarnos con tus palabras?</p>
        <SecondaryCta
          href={waHref({ id: "home-hero" })}
          onClick={() => trackWaOrigin({ origin: "Inicio", route: window.location.pathname })}
          aria-label="Escribinos por WhatsApp — abre el chat directo"
        />
        <p className="text-xs text-white/75">{CTA_SLA_TEXT}</p>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
