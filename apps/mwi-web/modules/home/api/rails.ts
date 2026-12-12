/**
 * The home rails' queries — plain (no `"use client"`), so the server render
 * prefetches exactly what the hooks in `products.ts` ask for.
 */

import type {
  BestsellerQuery,
  ProductQuery,
} from "@/modules/catalogue/catalogue.types";

/** How many cards a scrolling rail asks for. */
const RAIL_SIZE = 10;

/** D8: any discounted, in-stock product, biggest cut first; five across. */
export const SALE_QUERY: ProductQuery = {
  on_sale: true,
  ordering: "discount",
  page_size: 5,
};

export const BESTSELLER_QUERY: BestsellerQuery = { limit: RAIL_SIZE };

/** Most viewed over the last 30 days: stands in until anything has sold. */
export const MOST_VIEWED_QUERY: ProductQuery = {
  ordering: "popular",
  page_size: RAIL_SIZE,
};
