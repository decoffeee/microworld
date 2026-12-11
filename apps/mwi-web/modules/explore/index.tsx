import type { Metadata } from "next";

import { Hydrate } from "@/components/Hydrate";
import {
  EXPLORE_BRANDS_PARAM,
  EXPLORE_CATEGORY_PARAM,
  EXPLORE_DEPARTMENT_PARAM,
} from "@/config/navigation";
import { getRequestQueryClient } from "@/lib/serverQueryClient";
import { prefetchProducts } from "@/modules/catalogue/catalogue.prefetch";

import { ExploreView } from "./ExploreView";
import { emptyLookup, stateFromParams, toProductQuery } from "./explore.utils";
import type { ModuleExploreProps } from "./types";

const DESCRIPTION =
  "Browse every laptop, phone, tablet, audio and gaming product in stock at " +
  "microworld — filter by brand, price and specs.";

function toUrlParams(raw: Awaited<ModuleExploreProps["searchParams"]>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    for (const entry of Array.isArray(value) ? value : [value]) {
      if (entry !== undefined) params.append(key, entry);
    }
  }
  return params;
}

/**
 * A category, department or brand view is a landing page worth its own
 * canonical URL. A free-text search is not: it is `noindex` (links still
 * followed), so result pages for arbitrary terms never compete in search.
 */
export async function generateMetadata({
  searchParams,
}: ModuleExploreProps): Promise<Metadata> {
  const params = toUrlParams(await searchParams);
  const { search } = stateFromParams(params);

  const canonical = new URLSearchParams();
  for (const key of [
    EXPLORE_CATEGORY_PARAM,
    EXPLORE_DEPARTMENT_PARAM,
    EXPLORE_BRANDS_PARAM,
  ]) {
    const value = params.get(key);
    if (value) canonical.set(key, value);
  }
  const path = canonical.size > 0 ? `/explore?${canonical}` : "/explore";

  return {
    title: search ? `Search: ${search}` : "Explore",
    description: DESCRIPTION,
    alternates: { canonical: path },
    openGraph: { title: "Explore", description: DESCRIPTION, url: path },
    robots: search ? { index: false, follow: true } : undefined,
  };
}

/**
 * The listing, server-rendered with the first page the URL asks for: the same
 * query `ExploreView` builds on its first render (default sort, page 1, no
 * labels resolved yet), with its facets.
 */
export async function ModuleExplore({ searchParams }: ModuleExploreProps) {
  const initial = stateFromParams(toUrlParams(await searchParams));
  const query = toProductQuery(
    { ...initial, sort: "release_date", page: 1 },
    emptyLookup(),
  );
  await prefetchProducts(await getRequestQueryClient(), {
    ...query,
    include_facets: true,
  });

  return (
    <Hydrate>
      <ExploreView />
    </Hydrate>
  );
}
