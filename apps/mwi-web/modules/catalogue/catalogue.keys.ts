/**
 * Catalogue query keys.
 *
 * Array form throughout, so a prefix invalidates a subtree. The listing key
 * embeds the whole normalised query, which is what makes every surface — home
 * rails, explore, a featured collection, search results — share one cache: two
 * surfaces asking the same question get one request, and the throttle budget
 * (120/min/IP, shared across every visitor behind one NAT) is not spent twice.
 *
 * Normalisation matters for that to hold. `{ q: "x", category: "y" }` and
 * `{ category: "y", q: "x" }` are the same query, and would be different cache
 * keys if the object were embedded raw.
 */

import type { BestsellerQuery, ProductQuery } from "./catalogue.types";

/**
 * A stable, order-independent representation of a query.
 *
 * Also drops empty values, so a cleared filter returns to the same key the page
 * first loaded with rather than accumulating `{ q: "" }` variants that each miss
 * the cache.
 */
export function normaliseQuery(query: ProductQuery): string {
  const entries: Array<[string, string]> = [];

  const put = (key: string, value: unknown) => {
    if (value === undefined || value === null || value === "") return;
    if (typeof value === "boolean") {
      // Only `true` is ever sent, so only `true` belongs in the key — otherwise
      // `in_stock: false` and `in_stock: undefined` would key differently while
      // producing an identical request.
      if (value) entries.push([key, "true"]);
      return;
    }
    if (Array.isArray(value)) {
      const present = [...value].filter((v) => v !== "").sort();
      if (present.length > 0) entries.push([key, present.join(",")]);
      return;
    }
    entries.push([key, String(value)]);
  };

  put("category", query.category);
  put("department", query.department);
  put("collection", query.collection);
  put("brands", query.brands);
  put("price_min", query.price_min);
  put("price_max", query.price_max);
  put("in_stock", query.in_stock);
  put("featured", query.featured);
  put("on_sale", query.on_sale);
  put("release_years", query.release_years?.map(String));
  put("values", query.values);
  put("q", query.q);
  put("ordering", query.ordering);
  put("page", query.page);
  put("page_size", query.page_size);
  put("include_facets", query.include_facets);

  entries.sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([key, value]) => `${key}=${value}`).join("&");
}

export const catalogueKeys = {
  all: ["catalogue"] as const,

  navigation: () => [...catalogueKeys.all, "navigation"] as const,
  brands: () => [...catalogueKeys.all, "brands"] as const,

  products: () => [...catalogueKeys.all, "products"] as const,
  productList: (query: ProductQuery) =>
    [...catalogueKeys.products(), "list", normaliseQuery(query)] as const,

  productDetail: (slug: string) =>
    [...catalogueKeys.products(), "detail", slug] as const,

  bestsellers: (query: BestsellerQuery) =>
    [
      ...catalogueKeys.products(),
      "bestsellers",
      query.days ?? null,
      query.limit ?? null,
    ] as const,

  autocomplete: (term: string) =>
    [...catalogueKeys.all, "autocomplete", term.trim().toLowerCase()] as const,
};
