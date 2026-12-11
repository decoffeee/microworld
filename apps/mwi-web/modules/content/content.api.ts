/**
 * The public content reads — `content/INTEGRATION.md` §7. All anonymous, all on
 * the shared `storefront_read` budget (120/min/IP).
 *
 * In fixtures mode these answer "nothing published yet", which is exactly the
 * state that makes the storefront fall back to its built-in demo hero and
 * featured cards.
 */

import { buildParams, get, listAll, listTolerant } from "@/lib/api";
import type { Paginated } from "@/lib/envelope";
import { ERROR, type ApiError } from "@/lib/errors";
import { FIXTURES_ENABLED, fixtureDelay } from "@/lib/mode";

import * as fixtures from "./content.fixtures";
import type {
  BlogCard,
  BlogPost,
  CollectionCard,
  CollectionPublic,
  FaqItem,
  HeroSlidePublic,
  HomeSectionPublic,
} from "./content.types";

/** `GET /content/public/hero/` — live slides, unpaginated, at most 20. */
export async function fetchHeroSlides(): Promise<HeroSlidePublic[]> {
  if (FIXTURES_ENABLED) return fixtureDelay([]);
  return listAll<HeroSlidePublic>("/content/public/hero/");
}

/**
 * `GET /content/public/home-sections/` — the pinned categories the storefront
 * shows (published, visible, with ≥ 1 listed product), each with up to 16
 * cards. Unpaginated, at most 12; `[]` hides the home Browse section.
 */
export async function fetchHomeSections(): Promise<HomeSectionPublic[]> {
  if (FIXTURES_ENABLED) return fixtureDelay([]);
  return listAll<HomeSectionPublic>("/content/public/home-sections/");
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

/** `GET /content/public/faq/` — every published item, unpaginated, in order. */
export async function fetchFaq(): Promise<FaqItem[]> {
  if (FIXTURES_ENABLED) return fixtures.fetchFaq();
  return listAll<FaqItem>("/content/public/faq/");
}

/** Posts per blog page. */
export const BLOG_PAGE_SIZE = 12;

/**
 * `GET /content/public/blog/?page=` — published posts, newest first.
 * `listTolerant`: a page past the end is a 404, rendered as an empty page.
 */
export async function fetchBlogPosts(
  page: number,
): Promise<Paginated<BlogCard>> {
  if (FIXTURES_ENABLED) return fixtures.fetchBlogPosts(page, BLOG_PAGE_SIZE);
  const params = buildParams({ page, page_size: BLOG_PAGE_SIZE });
  return listTolerant<BlogCard>(`/content/public/blog/?${params.toString()}`);
}

/** `GET /content/public/blog/<slug>/` — a 404 when no published post has it. */
export async function fetchBlogPost(slug: string): Promise<BlogPost> {
  if (FIXTURES_ENABLED) return fixtures.fetchBlogPost(slug);
  return get<BlogPost>(`/content/public/blog/${encodeURIComponent(slug)}/`);
}
