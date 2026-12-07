/**
 * Compara el catálogo publicado en Postgres con e2e/golden/catalog.json.
 * Ignora clave ausente vs undefined. Si alguna parte FAQ quedó como
 * `whatsapp`, la reexpande al href antes de comparar. Los campos de imagen
 * (`heroImage`, `flyerImage` y `promo.imageSrc`) se comparan por nombre de
 * archivo porque el golden conserva la ruta de seed y el sitio sirve la URL
 * del archivo subido.
 *
 * Uso: npm run test:parity
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { getPayload } from "payload";
import config from "../payload.config";
import {
  getDepartureBadge,
  getTodayInBuenosAires,
  getTodayLocal,
  whatsappDestinoFaq,
} from "../lib/catalog/logic";
import { mapDestination, type DestinationDoc } from "../lib/catalog/map";
import { mapFeaturedPromo, type FeaturedPromoDoc } from "../lib/catalog/promo";
import type { DestinationPage, FeaturedPromo } from "../lib/catalog/types";
import { formatSeedDisplayDate } from "./seed-data/destinations";

const goldenPath = path.join(process.cwd(), "e2e/golden/catalog.json");

function expandWhatsapp(dest: DestinationPage): DestinationPage {
  if (!dest.faq) return dest;
  const href = whatsappDestinoFaq(dest.name);
  return {
    ...dest,
    faq: dest.faq.map((item) => ({
      ...item,
      answer: item.answer.map((part) => {
        if (part.type === "link") return part;
        const raw = part as { type?: string; label?: string };
        if (raw.type === "whatsapp") {
          return { type: "link" as const, label: raw.label ?? "WhatsApp", href, external: true };
        }
        return part;
      }),
    })),
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function diffAt(label: string, expected: unknown, actual: unknown, out: string[]): void {
  if (Object.is(expected, actual)) return;
  if (Array.isArray(expected) || Array.isArray(actual)) {
    if (!Array.isArray(expected) || !Array.isArray(actual)) {
      out.push(`${label}: tipo de array distinto`);
      return;
    }
    if (expected.length !== actual.length) {
      out.push(`${label}: largo ${expected.length} vs ${actual.length}`);
    }
    const length = Math.max(expected.length, actual.length);
    for (let index = 0; index < length; index += 1) {
      diffAt(`${label}[${index}]`, expected[index], actual[index], out);
    }
    return;
  }
  if (isObject(expected) || isObject(actual)) {
    if (!isObject(expected) || !isObject(actual)) {
      out.push(`${label}: ${JSON.stringify(expected)} !== ${JSON.stringify(actual)}`);
      return;
    }
    const keys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
    for (const key of keys) {
      const left = Object.prototype.hasOwnProperty.call(expected, key) ? expected[key] : undefined;
      const right = Object.prototype.hasOwnProperty.call(actual, key) ? actual[key] : undefined;
      if (left === undefined && right === undefined) continue;
      diffAt(`${label}.${key}`, left, right, out);
    }
    return;
  }
  out.push(`${label}: ${JSON.stringify(expected)} !== ${JSON.stringify(actual)}`);
}

const payload = await getPayload({ config });
const result = await payload.find({
  collection: "destinations",
  depth: 1,
  draft: false,
  limit: 0,
  overrideAccess: true,
  pagination: false,
  sort: "sortOrder",
  where: { _status: { equals: "published" } },
});

const actual = result.docs.map((doc) => expandWhatsapp(mapDestination(doc as DestinationDoc)));
const golden = JSON.parse(readFileSync(goldenPath, "utf8")) as {
  destinations: DestinationPage[];
  promo: FeaturedPromo;
};
const expected = golden.destinations.map((dest) => expandWhatsapp(JSON.parse(JSON.stringify(dest))));
const normalizedActual = JSON.parse(JSON.stringify(actual)) as DestinationPage[];

// The seed writes Cataratas `inquire` departure dates relative to the day it ran,
// so compare every other field against the golden and validate the stored dates below.
const RELATIVE_INQUIRE_SLUGS = new Set(["cataratas-del-iguazu"]);
const actualBySlug = new Map(normalizedActual.map((dest) => [dest.slug, dest]));
const expectedWithRelativeDates = expected.map((dest) => {
  if (!RELATIVE_INQUIRE_SLUGS.has(dest.slug)) return dest;
  const actualDest = actualBySlug.get(dest.slug);
  if (!actualDest || actualDest.departures.length !== dest.departures.length) return dest;
  return {
    ...dest,
    departures: dest.departures.map((dep, index) => ({
      ...dep,
      date: actualDest.departures[index].date,
      displayDate: actualDest.departures[index].displayDate,
    })),
  };
});

const promoDoc = await payload.findGlobal({
  slug: "featuredPromo",
  depth: 1,
  overrideAccess: true,
});
const promo = mapFeaturedPromo(promoDoc as FeaturedPromoDoc);
// The seed writes `endsAt` relative to the day it ran, so compare the rest of the
// promo with the golden and only require that the stored date is still active.
const expectedPromo: FeaturedPromo = promo ? { ...golden.promo, endsAt: promo.endsAt } : golden.promo;

function normalizeCatalogImages(
  destinations: DestinationPage[],
  promo: FeaturedPromo | null,
): { destinations: DestinationPage[]; promo: FeaturedPromo | null } {
  const fileName = (src: string): string => {
    const queryStart = src.indexOf("?");
    return path.posix.basename(queryStart === -1 ? src : src.slice(0, queryStart));
  };
  return {
    destinations: destinations.map((dest) => ({
      ...dest,
      heroImage: fileName(dest.heroImage),
      ...(dest.flyerImage !== undefined ? { flyerImage: fileName(dest.flyerImage) } : {}),
    })),
    promo: promo ? { ...promo, imageSrc: fileName(promo.imageSrc) } : null,
  };
}

const expectedNormalized = normalizeCatalogImages(expectedWithRelativeDates, expectedPromo);
const actualNormalized = normalizeCatalogImages(normalizedActual, promo);

const differences: string[] = [];
diffAt("destinations", expectedNormalized.destinations, actualNormalized.destinations, differences);
diffAt("promo", expectedNormalized.promo, actualNormalized.promo, differences);
const todayBuenosAires = getTodayInBuenosAires();
for (const slug of RELATIVE_INQUIRE_SLUGS) {
  const actualDest = actualBySlug.get(slug);
  if (!actualDest) continue;
  let hasActiveInquireBadge = false;
  for (const [index, dep] of actualDest.departures.entries()) {
    try {
      const expectedDisplay = formatSeedDisplayDate(dep.date);
      if (dep.displayDate !== expectedDisplay) {
        differences.push(
          `destinations[${slug}].departures[${index}].displayDate: ${JSON.stringify(expectedDisplay)} !== ${JSON.stringify(dep.displayDate)}`,
        );
      }
    } catch {
      differences.push(`destinations[${slug}].departures[${index}].date: invalid ISO date ${JSON.stringify(dep.date)}`);
    }
    if (getDepartureBadge(dep, todayBuenosAires).kind === "inquire") {
      hasActiveInquireBadge = true;
    }
  }
  if (!hasActiveInquireBadge) {
    differences.push(
      `destinations[${slug}].departures: no active inquire departure >3 days out; reseed the fixture`,
    );
  }
}
if (promo && new Date(`${promo.endsAt}T00:00:00`) < getTodayLocal()) {
  differences.push(`promo.endsAt: ${promo.endsAt} is in the past; reseed the fixture`);
}

if (differences.length === 0) {
  console.log(`parity: 0 differences (${actual.length} destinos, promo)`);
} else {
  console.error(`parity: ${differences.length} differences`);
  for (const line of differences.slice(0, 40)) console.error(line);
  if (differences.length > 40) console.error(`… y ${differences.length - 40} más`);
  // `payload run` calls process.exit(0) after importing the script, overriding process.exitCode.
  process.exit(1);
}
