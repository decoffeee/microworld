import { HydrationBoundary, dehydrate } from "@tanstack/react-query";

import { getServerQueryClient } from "@/lib/serverQueryClient";

import type { HydrateProps } from "./Hydrate.types";

/**
 * Hands this request's prefetched queries to the client components below it.
 *
 * A Server Component: render it **after** awaiting the prefetches it should
 * carry. Only successful queries are dehydrated — a failed server read is simply
 * absent, and the client hook fetches it in the browser as it always did.
 */
export function Hydrate({ children }: HydrateProps) {
  return (
    <HydrationBoundary state={dehydrate(getServerQueryClient())}>
      {children}
    </HydrationBoundary>
  );
}
