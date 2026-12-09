/**
 * The five public catalogue endpoints — `inventory/INTEGRATION.md` §7.
 *
 * All five are **unauthenticated** and governed by their own per-IP throttle
 * scopes, which *replace* the project's 100/hour anonymous default rather than
 * stacking on it: `storefront_read` at 120/min for four of them, and
 * `storefront_search` at 60/min for autocomplete.
 *
 * That budget is per IP and shared by every visitor behind one NAT, so it is worth
 * knowing what a single page load costs: the megamenu, the brand strip and a
 * listing with facets is **three** `storefront_read` calls before the grid renders.
 * Hence the long `staleTime` on navigation and brands in `catalogue.hooks.ts` —
 * they change on the order of days.
 */

import { buildParams, get, listAll, listTolerant, post } from "@/lib/api";
import type { Paginated } from "@/lib/envelope";
import { FIXTURES_ENABLED } from "@/lib/mode";

import * as fixtures from "./catalogue.fixtures";
import type {
  Autocomplete,
  BestsellerQuery,
  BrandPublic,
  NavDepartment,
  ProductCard,
  ProductDetailPublic,
  ProductQuery,
} from "./catalogue.types";

/**
 * Turns a `ProductQuery` into the query string the listing accepts.
 *
 * `buildParams` handles the two rules that matter: a `false` boolean is **omitted**
 * rather than sent (sending `false` deactivates the filter instead of inverting
 * it), and arrays are joined comma-separated as `brands` and `values` expect.
 */
export function productQueryParams(query: ProductQuery): URLSearchParams {
  return buildParams({
    category: query.category,
    department: query.department,
    collection: query.collection,
    brands: query.brands,
    price_min: query.price_min,
    price_max: query.price_max,
    in_stock: query.in_stock,
    featured: query.featured,
    on_sale: query.on_sale,
    release_years: query.release_years?.map(String),
    values: query.values,
    q: query.q,
    ordering: query.ordering,
    page: query.page,
    page_size: query.page_size,
    include_facets: query.include_facets,
  });
}

/**
 * `GET /inventory/public/navigation/` — **unpaginated**, active only.
 *
 * Returns departments each carrying a **flat** category list. Rebuild the tree with
 * `buildCategoryTree` before rendering; the response has no nesting.
 */
export async function fetchNavigation(): Promise<NavDepartment[]> {
  if (FIXTURES_ENABLED) return fixtures.fetchNavigation();
  return listAll<NavDepartment>("/inventory/public/navigation/");
}

/** `GET /inventory/public/brands/` — **unpaginated**, active brands only. */
export async function fetchBrands(): Promise<BrandPublic[]> {
  if (FIXTURES_ENABLED) return fixtures.fetchBrands();
  return listAll<BrandPublic>("/inventory/public/brands/");
}

/**
 * `GET /inventory/public/products/` — the one endpoint behind every grid and rail
 * in the app: home strips, explore, featured collections, search results.
 *
 * `listTolerant`, not `list`, on purpose. An out-of-range `?page=` returns a
 * generic **404, not an empty page** — DRF's paginator behaviour, documented at
 * `inventory` §9 — and a listing must render "no results" for that, never an error
 * screen. A shopper who deep-links page 7 of a result set that shrank to 3 pages
 * should see an empty grid, not a crash.
 *
 * An empty result is explicitly valid and is not an error.
 */
export async function fetchProducts(
  query: ProductQuery = {},
): Promise<Paginated<ProductCard>> {
  if (FIXTURES_ENABLED) return fixtures.fetchProducts(query);
  const params = productQueryParams(query);
  return listTolerant<ProductCard>(
    `/inventory/public/products/?${params.toString()}`,
  );
}

/**
 * `GET /inventory/public/products/<slug>/` — addressed by **slug**, not UUID.
 *
 * A draft or archived product 404s here. That is a `not-found.tsx`, not an error
 * boundary: the product genuinely is not part of the store any more, and an error
 * screen would suggest the site is broken.
 *
 * The UUID the reviews endpoint needs (`?product=<uuid>`, required) comes off the
 * `id` of this response — there is no way to get from a slug to a UUID otherwise.
 */
export async function fetchProductDetail(
  slug: string,
): Promise<ProductDetailPublic> {
  if (FIXTURES_ENABLED) return fixtures.fetchProductDetail(slug);
  return get<ProductDetailPublic>(
    `/inventory/public/products/${encodeURIComponent(slug)}/`,
  );
}

/**
 * `GET /inventory/public/search/autocomplete/?q=` — up to 10 products, 5
 * categories and 5 brands whose name contains the term.
 *
 * **Under 2 characters returns three empty lists with a 200**, not an error. The
 * guard below saves a pointless request against the 60/min/IP
 * `storefront_search` budget rather than avoiding a failure.
 */
export const AUTOCOMPLETE_MIN_CHARS = 2;

export const EMPTY_AUTOCOMPLETE: Autocomplete = {
  products: [],
  categories: [],
  brands: [],
};

export async function fetchAutocomplete(term: string): Promise<Autocomplete> {
  const trimmed = term.trim();
  if (trimmed.length < AUTOCOMPLETE_MIN_CHARS) return EMPTY_AUTOCOMPLETE;

  if (FIXTURES_ENABLED) return fixtures.fetchAutocomplete(trimmed);
  const params = buildParams({ q: trimmed });
  return get<Autocomplete>(
    `/inventory/public/search/autocomplete/?${params.toString()}`,
  );
}

/**
 * `GET /orders/public/bestsellers/?days=&limit=` — storefront products ranked by
 * units sold, as `ProductCard`s. Unpaginated; `[]` until something has sold in
 * the window. Shares the `storefront_read` budget with the catalogue reads.
 */
export async function fetchBestsellers(
  query: BestsellerQuery = {},
): Promise<ProductCard[]> {
  if (FIXTURES_ENABLED) return fixtures.fetchBestsellers(query);
  const params = buildParams({ days: query.days, limit: query.limit });
  return listAll<ProductCard>(
    `/orders/public/bestsellers/?${params.toString()}`,
  );
}

/**
 * `POST /inventory/public/products/<slug>/view/` — counts one product page open
 * for the admin trading report. No body, no auth, nothing about the caller is
 * stored. Fire and forget: never block on it, never retry it, ignore failures.
 */
export async function recordProductView(slug: string): Promise<void> {
  if (FIXTURES_ENABLED) return;
  await post<Record<string, never>>(
    `/inventory/public/products/${encodeURIComponent(slug)}/view/`,
  );
}
