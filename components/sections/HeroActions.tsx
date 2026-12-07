"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { SecondaryCta, CTA_MODAL_SUBMIT_LABEL, CTA_SLA_TEXT } from "@/components/conversion";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import {
  HERO_DEFAULT_ORIGIN,
  HERO_ROUTES,
  activeHeroRoute,
  heroOriginSuggestions,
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
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Dos letras de paso por paleta, fijas para que servidor y cliente rendericen igual. */
function passingGlyphs(char: string, index: number): string {
  const code = char.codePointAt(0) ?? 0;
  return `${ALPHABET[(code * 7 + index * 3) % 26]}\n${ALPHABET[(code * 11 + index * 5) % 26]}`;
}

/**
 * Paletas tipo Solari. Las letras de paso viven en CSS (`data-flap`), fuera del texto.
 * `delay` en ms escalona la animación por fila y columna.
 */
function Flaps({ text, delay, className = "inline-flex" }: { text: string; delay: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`gap-[2px] ${className}`}>
      {Array.from(text).map((char, index) =>
        char === " " ? (
          <span key={index} className="w-[0.45em]" />
        ) : (
          <span
            key={index}
            className="board-flap"
            style={{ "--flap-delay": `${delay + index * 12}ms` } as CSSProperties}
          >
            <span className="board-flap-strip" data-flap={passingGlyphs(char, index)}>
              {char}
            </span>
          </span>
        ),
      )}
    </span>
  );
}

const labelClass =
  "block font-mono text-[0.68rem] leading-4 font-semibold uppercase tracking-[0.16em] text-white/70";
const inputClass =
  "quote-field mt-1.5 block h-11 w-full min-w-0 rounded-[4px] border border-white/40 bg-[#021219] px-2.5 text-base sm:px-3 sm:font-mono sm:text-[0.95rem] text-[#f6f1e3] [color-scheme:dark] placeholder:text-white/50 hover:border-white/60 disabled:cursor-not-allowed disabled:opacity-45 aria-[invalid=true]:border-[#ff9d8a]";
const errorClass = "mt-1.5 text-sm text-[#ffb3a3]";

/**
 * Tablero de partidas. La última fila es el cotizador. `children` es el h1 y el
 * copy, que llegan renderizados desde el RSC padre.
 */
export function HeroActions({ children }: { children: ReactNode }) {
  const id = useId();
  const fieldId = (field: string) => `${id}-${field}`;
  const boardRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const departRef = useRef<HTMLInputElement>(null);
  const returnRef = useRef<HTMLInputElement>(null);

  const [origin, setOrigin] = useState<string>(HERO_DEFAULT_ORIGIN);
  const [destination, setDestination] = useState("");
  const [departDate, setDepartDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [oneWay, setOneWay] = useState(false);
  const [adults, setAdults] = useState(1);
  const [minors, setMinors] = useState(0);
  const [pickedRoute, setPickedRoute] = useState<HeroRouteIata | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [errors, setErrors] = useState<HeroQuoteErrors>({});
  const [announcement, setAnnouncement] = useState("");
  const [today, setToday] = useState<string | undefined>(undefined);
  // Combobox de origen: `null` en el filtro lista todas las sugerencias.
  const originBoxRef = useRef<HTMLDivElement>(null);
  const originInputRef = useRef<HTMLInputElement>(null);
  const chevronPointer = useRef("");
  const [originOpen, setOriginOpen] = useState(false);
  const [originFilter, setOriginFilter] = useState<string | null>(null);
  const [originActive, setOriginActive] = useState(-1);
  const originSuggestions = heroOriginSuggestions(originFilter);
  const originListOpen = originOpen && originSuggestions.length > 0;

  useEffect(() => setToday(localToday()), []);

  // Los campos de texto cumplen :focus-visible también con mouse o dedo. La línea
  // ámbar de foco (globals.css) se muestra solo si se llegó con Tab.
  useEffect(() => {
    const setInput = (input: "pointer" | "keyboard") => {
      if (boardRef.current) boardRef.current.dataset.input = input;
    };
    const onPointerDown = () => setInput("pointer");
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Tab") setInput("keyboard");
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, []);

  useEffect(() => {
    if (!originOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (originBoxRef.current?.contains(event.target as Node)) return;
      setOriginOpen(false);
      setOriginActive(-1);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [originOpen]);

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
  const moreSummary = `${oneWay ? "Solo ida" : "Ida y vuelta"} · ${adults} ${
    adults === 1 ? "adulto" : "adultos"
  }${minors > 0 ? ` · ${minors} ${minors === 1 ? "menor" : "menores"}` : ""}`;

  function clearError(field: HeroQuoteField) {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function showAllOrigins(active: number) {
    setOriginFilter(null);
    setOriginOpen(true);
    setOriginActive(active);
  }

  function closeOrigin() {
    setOriginOpen(false);
    setOriginActive(-1);
  }

  function chooseOrigin(value: string) {
    setOrigin(value);
    clearError("origin");
    closeOrigin();
  }

  function handleOriginKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const count = originSuggestions.length;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const down = event.key === "ArrowDown";
      if (!originListOpen) {
        showAllOrigins(down ? 0 : heroOriginSuggestions(null).length - 1);
      } else {
        setOriginActive((index) =>
          down ? (index + 1) % count : index <= 0 ? count - 1 : index - 1,
        );
      }
    } else if (event.key === "Enter" && originListOpen && originActive >= 0) {
      event.preventDefault();
      chooseOrigin(originSuggestions[originActive]);
    } else if (event.key === "Escape" && originListOpen) {
      event.preventDefault();
      closeOrigin();
    }
  }

  function pickRoute(route: HeroRoute) {
    setDestination(route.city);
    setPickedRoute(route.iata);
    clearError("destination");
    setAnnouncement(`${route.city} quedó como destino.`);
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
      setAnnouncement(firstInvalid ? `Revisá la cotización: ${found[firstInvalid]}` : "");
      if (found.returnDate) setMoreOpen(true);
    });
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }
    trackWaOrigin({ origin: heroQuoteOrigin(quote), route: window.location.pathname });
    window.open(heroQuoteHref(quote), "_blank", "noopener,noreferrer");
  }

  function describedBy(field: HeroQuoteField) {
    return errors[field] ? fieldId(`${field}-error`) : undefined;
  }

  function fieldError(field: HeroQuoteField) {
    return errors[field] ? (
      <p id={fieldId(`${field}-error`)} className={errorClass}>
        {errors[field]}
      </p>
    ) : null;
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-7 pb-14 sm:px-6 md:pt-14 md:pb-20">
      <div className="max-w-3xl space-y-3 text-center md:space-y-4">{children}</div>

      <div
        ref={boardRef}
        className="quote-board mt-6 w-full rounded-lg bg-[#041d29]/95 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.85)] ring-1 ring-white/10 md:mt-10"
      >
        <div className="flex items-baseline justify-between gap-4 border-b border-white/15 px-4 py-2.5 sm:px-6 sm:py-3">
          <h2 className="font-mono text-sm font-bold uppercase tracking-[0.24em] text-[#f7a92a]">
            Partidas
          </h2>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-white/70">
            Hall de arribos · PB
          </p>
        </div>

        <div
          aria-hidden="true"
          className="hidden grid-cols-[11rem_minmax(0,1fr)_auto] gap-x-6 px-6 pt-3 pb-1 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-white/60 sm:grid"
        >
          <span>Ruta</span>
          <span>Destino</span>
          <span>Estado</span>
        </div>

        <ul className="divide-y divide-white/10">
          {HERO_ROUTES.map((route, row) => {
            const active = route.iata === activeIata;
            const rowDelay = row * 70;
            return (
              <li key={route.iata}>
                <button
                  type="button"
                  onClick={() => pickRoute(route)}
                  aria-label={
                    active
                      ? `${route.city} (${route.iata}), elegido`
                      : `Cotizar ${route.city} (${route.iata}): carga el destino`
                  }
                  data-active={active || undefined}
                  className="quote-row grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-2.5 text-left transition-colors hover:bg-white/[0.06] data-[active]:bg-white/[0.09] sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:gap-x-6 sm:px-6 sm:py-3"
                >
                  <span className="flex items-center gap-1.5 font-mono text-base font-bold text-[#f6f1e3] sm:text-lg">
                    <span className="hidden items-center gap-1.5 sm:flex">
                      <Flaps text="COR" delay={rowDelay} />
                      <span aria-hidden="true" className="text-white/55">
                        →
                      </span>
                    </span>
                    <Flaps text={route.iata} delay={rowDelay + 42} />
                  </span>
                  <span className="min-w-0 font-mono text-sm uppercase tracking-[0.08em] text-white sm:text-base">
                    <span aria-hidden="true" className="md:hidden">
                      {route.city}
                    </span>
                    <Flaps
                      text={route.city.toUpperCase()}
                      delay={rowDelay + 84}
                      className="hidden md:inline-flex"
                    />
                  </span>
                  <span
                    aria-hidden="true"
                    className={`font-mono text-xs font-bold uppercase tracking-[0.18em] sm:text-sm ${
                      active ? "text-[#dae553]" : "text-[#f7a92a]"
                    }`}
                  >
                    {active ? "Elegido" : "Cotizar"}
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
          aria-label="Cotizá tu pasaje"
          className="quote-form grid grid-cols-2 gap-x-3 gap-y-3 border-t border-dashed border-white/30 px-4 pt-3.5 pb-4 sm:gap-x-4 sm:gap-y-4 sm:px-6 sm:pt-4 sm:pb-5 lg:grid-cols-4"
        >
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <label htmlFor={fieldId("origin")} className={labelClass}>
              Origen
            </label>
            <div ref={originBoxRef} className="relative">
              <input
                ref={originInputRef}
                id={fieldId("origin")}
                name="origen"
                type="text"
                role="combobox"
                autoComplete="off"
                value={origin}
                onChange={(event) => {
                  setOrigin(event.target.value);
                  clearError("origin");
                  setOriginFilter(event.target.value);
                  setOriginOpen(true);
                  setOriginActive(-1);
                }}
                onKeyDown={handleOriginKeyDown}
                onBlur={(event) => {
                  // Sin `relatedTarget` (teclado móvil que se cierra, lector de pantalla) la
                  // lista sigue abierta; los toques afuera la cierran por `pointerdown`.
                  const next = event.relatedTarget;
                  if (next && !originBoxRef.current?.contains(next)) closeOrigin();
                }}
                aria-autocomplete="list"
                aria-expanded={originListOpen}
                aria-controls={fieldId("origin-list")}
                aria-activedescendant={
                  originListOpen && originActive >= 0
                    ? fieldId(`origin-option-${originActive}`)
                    : undefined
                }
                aria-required="true"
                aria-invalid={errors.origin ? true : undefined}
                aria-describedby={describedBy("origin")}
                className={`${inputClass} pr-11 sm:pr-11 sm:uppercase`}
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label="Orígenes sugeridos"
                aria-expanded={originListOpen}
                aria-controls={fieldId("origin-list")}
                onPointerDown={(event) => {
                  chevronPointer.current = event.pointerType;
                }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (originListOpen) return closeOrigin();
                  showAllOrigins(-1);
                  // Con mouse el foco va al input para seguir con las flechas; con el
                  // dedo no, así el teclado del teléfono no tapa la lista.
                  if (chevronPointer.current !== "touch") originInputRef.current?.focus();
                }}
                className="absolute right-0 bottom-0 flex h-11 w-11 cursor-pointer items-center justify-center text-white/70 hover:text-white"
              >
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 ${originListOpen ? "rotate-180" : ""}`}
                />
              </button>
              <ul
                id={fieldId("origin-list")}
                role="listbox"
                aria-label="Orígenes sugeridos"
                hidden={!originListOpen}
                onMouseDown={(event) => event.preventDefault()}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse") setOriginActive(-1);
                }}
                className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-[4px] bg-[#021219] py-1 shadow-[0_16px_32px_-12px_rgb(0_0_0/0.8)] ring-1 ring-white/40"
              >
                {originSuggestions.map((option, index) => (
                  <li
                    key={option}
                    id={fieldId(`origin-option-${index}`)}
                    role="option"
                    aria-selected={index === originActive}
                    onClick={() => chooseOrigin(option)}
                    onPointerMove={(event) => {
                      if (event.pointerType === "mouse") setOriginActive(index);
                    }}
                    className="flex h-10 cursor-pointer items-center justify-between gap-3 px-3 text-base text-[#f6f1e3] aria-selected:bg-white/10 sm:font-mono sm:text-[0.95rem] sm:uppercase"
                  >
                    {option}
                    {option === origin.trim() ? (
                      <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-[#f7a92a]" />
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
            {fieldError("origin")}
          </div>

          <div className="min-w-0">
            <label htmlFor={fieldId("destination")} className={labelClass}>
              Destino
            </label>
            <input
              id={fieldId("destination")}
              name="destino"
              type="text"
              autoComplete="off"
              placeholder="¿A dónde?"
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
              className={`${inputClass} sm:uppercase`}
            />
            {fieldError("destination")}
          </div>

          <div className="min-w-0">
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
            {fieldError("departDate")}
          </div>

          <div className="col-span-2 min-w-0 sm:hidden">
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls={fieldId("more")}
              onClick={() => setMoreOpen((open) => !open)}
              className="quote-field flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-[4px] border border-white/40 px-3 text-left hover:border-white/60"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">Más opciones</span>
                <span className="block truncate font-mono text-[0.65rem] uppercase tracking-[0.08em] text-white/70">
                  {moreSummary}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-white/80 ${moreOpen ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          <div
            id={fieldId("more")}
            className={`${moreOpen ? "grid" : "hidden"} col-span-2 grid-cols-2 gap-x-3 gap-y-3 sm:contents`}
          >
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <div className="flex h-4 items-center justify-between gap-2">
                <label htmlFor={fieldId("returnDate")} className={labelClass}>
                  Vuelta
                </label>
                <label className="quote-check inline-flex cursor-pointer items-center gap-1.5 font-mono text-[0.68rem] leading-4 uppercase tracking-[0.12em] text-white/85">
                  <input
                    type="checkbox"
                    name="solo-ida"
                    checked={oneWay}
                    onChange={(event) => {
                      setOneWay(event.target.checked);
                      clearError("returnDate");
                    }}
                    className="h-3.5 w-3.5 cursor-pointer accent-[#f7a92a]"
                  />
                  Solo ida
                </label>
              </div>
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
              {fieldError("returnDate")}
            </div>

            <div className="min-w-0">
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

            <div className="min-w-0">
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

          <div className="col-span-2 flex items-end">
            <button
              type="submit"
              className="quote-submit font-[family-name:var(--font-elaine)] inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#f7a92a] px-5 text-base font-bold whitespace-nowrap text-[#0b4058] transition-[background-color,transform] hover:bg-[#ffb840] active:scale-[0.98]"
            >
              <WhatsAppIcon size={18} className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {CTA_MODAL_SUBMIT_LABEL}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-6 flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-5">
        <SecondaryCta
          size="sm"
          href={waHref({ id: "home-hero" })}
          onClick={() => trackWaOrigin({ origin: "Inicio", route: window.location.pathname })}
          aria-label="Escribinos por WhatsApp — abre el chat directo"
        />
        <p className="text-xs text-white/80">{CTA_SLA_TEXT}</p>
      </div>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
