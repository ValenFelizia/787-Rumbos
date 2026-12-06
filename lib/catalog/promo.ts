import { unstable_cache } from "next/cache";
import { getPayload } from "payload";
import config from "@payload-config";
import { resolveMediaUrl, type MediaLike } from "@/lib/catalog/media-url";
import type { FeaturedPromo, PromoIcon } from "@/lib/catalog/types";

const PROMO_ICONS: readonly PromoIcon[] = ["plane", "calendar", "ticket", "map-pin"];

type DestinationRel = {
  slug?: string | null;
} | null;

export type FeaturedPromoDoc = {
  enabled?: boolean | null;
  destination?: DestinationRel | number | string | null;
  endsAt?: string | null;
  topBarText?: string | null;
  badgeText?: string | null;
  charterText?: string | null;
  title?: string | null;
  description?: string | null;
  image?: MediaLike | number | string | null;
  whatsappMsg?: string | null;
  inclusions?: { label?: string | null; icon?: string | null }[] | null;
};

function isoDay(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return match?.[1];
}

function destinationSlug(value: FeaturedPromoDoc["destination"]): string | undefined {
  if (!value || typeof value === "string" || typeof value === "number") return undefined;
  if (typeof value.slug === "string" && value.slug !== "") return value.slug;
  return undefined;
}

function isPromoIcon(value: string | null | undefined): value is PromoIcon {
  return PROMO_ICONS.some((icon) => icon === value);
}

/** Documento publicado → objeto de la home. Los campos de precio del global no se leen (D-016). */
export function mapFeaturedPromo(doc: FeaturedPromoDoc | null | undefined): FeaturedPromo | null {
  if (!doc || doc.enabled === false) return null;

  const slug = destinationSlug(doc.destination);
  const imageSrc = resolveMediaUrl(doc.image);
  const endsAt = isoDay(doc.endsAt);
  if (!slug || !imageSrc || !endsAt) return null;

  const inclusions = (doc.inclusions ?? []).flatMap((row) => {
    if (!row?.label || !isPromoIcon(row.icon)) return [];
    return [{ label: row.label, icon: row.icon }];
  });

  return {
    slug,
    endsAt,
    topBarText: doc.topBarText ?? "",
    badgeText: doc.badgeText ?? "",
    charterText: doc.charterText ?? "",
    title: doc.title ?? "",
    description: doc.description ?? "",
    imageSrc,
    whatsappMsg: doc.whatsappMsg ?? "",
    inclusions,
  };
}

async function loadFeaturedPromo(): Promise<FeaturedPromo | null> {
  const payload = await getPayload({ config });
  const doc = await payload.findGlobal({
    slug: "featuredPromo",
    depth: 1,
    overrideAccess: false,
  });
  return mapFeaturedPromo(doc as FeaturedPromoDoc);
}

const loadCachedFeaturedPromo = unstable_cache(loadFeaturedPromo, ["promo"], {
  tags: ["promo"],
  revalidate: 86_400,
});

/**
 * Barra de promo de la home y su badge en `/destinos`. Apagada por D-016: el
 * global sigue en el admin, pero el sitio no lo lee. Para reactivarla, pasá
 * esto a `true` y revisá que el texto del global no traiga montos.
 */
export const FEATURED_PROMO_ON = false;

export async function getFeaturedPromo(): Promise<FeaturedPromo | null> {
  if (!FEATURED_PROMO_ON) return null;
  return loadCachedFeaturedPromo();
}
