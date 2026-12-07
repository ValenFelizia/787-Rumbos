import "server-only";

import { unstable_cache } from "next/cache";
import { getPayload } from "payload";
import config from "@payload-config";
import {
  getAllDestinationSlugs as slugsOf,
  getDestinationBySlug as findBySlug,
  getQuoteSuggestionNames as quoteSuggestionsOf,
  getTodayIsoInBuenosAires,
  QUOTE_SUGGESTION_LIMIT,
  selectFeaturedDestinations,
  type FeaturedDestinationCard,
} from "@/lib/catalog/logic";
import { getRelatedDestinations as relatedOf } from "@/lib/catalog/related";
import { mapDestination, type DestinationDoc } from "@/lib/catalog/map";
import type { DestinationPage } from "@/lib/catalog/types";

async function loadPublishedDestinations(): Promise<DestinationPage[]> {
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: "destinations",
    depth: 1,
    draft: false,
    limit: 0,
    overrideAccess: false,
    pagination: false,
    sort: "sortOrder",
    where: {
      _status: { equals: "published" },
    },
  });

  return result.docs.map((doc) => mapDestination(doc as DestinationDoc));
}

export const getAllDestinations = unstable_cache(
  loadPublishedDestinations,
  ["catalog"],
  { tags: ["catalog"], revalidate: 86_400 },
);

export async function getDestinationBySlug(slug: string): Promise<DestinationPage | undefined> {
  return findBySlug(await getAllDestinations(), slug);
}

/** Destinos destacados as of today in Buenos Aires (D-020). */
export async function getFeaturedDestinationCards(): Promise<FeaturedDestinationCard[]> {
  return selectFeaturedDestinations(await getAllDestinations(), {
    today: getTodayIsoInBuenosAires(),
  });
}

export async function getQuoteSuggestionNames(
  limit = QUOTE_SUGGESTION_LIMIT,
): Promise<string[]> {
  return quoteSuggestionsOf(await getAllDestinations(), limit);
}

export async function getRelatedDestinations(slug: string, limit = 3): Promise<DestinationPage[]> {
  return relatedOf(await getAllDestinations(), slug, limit);
}

export async function getAllDestinationSlugs(): Promise<string[]> {
  return slugsOf(await getAllDestinations());
}
