/**
 * The public content reads — `content/INTEGRATION.md` §7. All anonymous, all on
 * the shared `storefront_read` budget (120/min/IP).
 *
 * In fixtures mode these answer "nothing published yet", which is exactly the
 * state that makes the storefront fall back to its built-in demo hero and
 * featured cards.
 */

import { get, listAll } from "@/lib/api";
import { ERROR, type ApiError } from "@/lib/errors";
import { FIXTURES_ENABLED, fixtureDelay } from "@/lib/mode";

import type {
  CollectionCard,
  CollectionPublic,
  HeroSlidePublic,
} from "./content.types";

/** `GET /content/public/hero/` — live slides, unpaginated, at most 20. */
export async function fetchHeroSlides(): Promise<HeroSlidePublic[]> {
  if (FIXTURES_ENABLED) return fixtureDelay([]);
  return listAll<HeroSlidePublic>("/content/public/hero/");
}

/** `GET /content/public/collections/` — the home featured cards, unpaginated. */
export async function fetchCollections(): Promise<CollectionCard[]> {
  if (FIXTURES_ENABLED) return fixtureDelay([]);
  return listAll<CollectionCard>("/content/public/collections/");
}

/**
 * `GET /content/public/collections/<slug>/` — one live collection's header, or
 * `null` when no live collection has that slug (unpublished, outside its window,
 * or never existed). Any other failure is thrown.
 */
export async function fetchCollection(
  slug: string,
): Promise<CollectionPublic | null> {
  if (FIXTURES_ENABLED) return fixtureDelay(null);
  try {
    return await get<CollectionPublic>(
      `/content/public/collections/${encodeURIComponent(slug)}/`,
    );
  } catch (thrown) {
    if ((thrown as ApiError)?.code === ERROR.NOT_FOUND) return null;
    throw thrown;
  }
}
