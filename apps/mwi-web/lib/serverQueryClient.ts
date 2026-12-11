/**
 * The server-render half of React Query: one `QueryClient` per request.
 *
 * Server modules prefetch into it with the **same keys and fetchers** the client
 * hooks use, and `components/Hydrate` dehydrates it into the page, so the first
 * client render already has the data — the HTML a crawler reads carries the
 * products, posts and headings, not skeletons.
 *
 * `cache()` scopes the client to one request: a layout, its page and their
 * `generateMetadata` share it (a product read for the title is not read again for
 * the page), and no two requests ever share one. Server-only — never import this
 * from a client component.
 */

import { cache } from "react";
import { connection } from "next/server";
import { QueryClient } from "@tanstack/react-query";

/** Long enough that a second prefetch of a key within one render reuses it. */
const SERVER_STALE_MS = 60 * 1000;

export const getServerQueryClient = cache(
  () =>
    new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: SERVER_STALE_MS,
          // A failed server read is left to the browser, which retries on its
          // own terms; retrying here would only delay the page.
          retry: false,
        },
      },
    }),
);

/**
 * The request's client, for a page entry, a layout or `generateMetadata` —
 * anything about to prefetch. `connection()` first: Next renders a layout and
 * its page in parallel, so each must opt out of build-time prerendering itself,
 * or a build would start API reads (and wait on them) for a page it then
 * abandons as dynamic.
 */
export async function getRequestQueryClient(): Promise<QueryClient> {
  await connection();
  return getServerQueryClient();
}
