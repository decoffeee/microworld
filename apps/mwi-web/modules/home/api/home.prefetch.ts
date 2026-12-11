/**
 * Server-render prefetch for the home page: every section's first read, with the
 * keys its hooks use, run in parallel. Two follow the hooks' own branching:
 *
 * - the deals strip: the live campaign's products, else the discount rail
 *   (`HomeSale`);
 * - the popular rail: bestsellers, else the most-viewed listing once there are
 *   none (`usePopularProducts`).
 */

import type { QueryClient } from "@tanstack/react-query";

import {
  prefetchBestsellers,
  prefetchProducts,
} from "@/modules/catalogue/catalogue.prefetch";
import {
  prefetchCollections,
  prefetchHeroSlides,
  prefetchHomeSections,
} from "@/modules/content/content.prefetch";

import {
  campaignKeys,
  fetchCampaignProducts,
  fetchLiveCampaigns,
} from "./campaign.api";
import { BESTSELLER_QUERY, MOST_VIEWED_QUERY, SALE_QUERY } from "./rails";

async function prefetchDeals(client: QueryClient) {
  let campaigns;
  try {
    campaigns = await client.fetchQuery({
      queryKey: campaignKeys.live(),
      queryFn: fetchLiveCampaigns,
    });
  } catch {
    return; // The browser decides between the strip and the rail.
  }

  const live = campaigns[0];
  if (live) {
    const products = await client
      .fetchQuery({
        queryKey: campaignKeys.products(live.code),
        queryFn: () => fetchCampaignProducts(live.code),
      })
      .catch(() => null);
    if (products === null || products.length > 0) return;
  }

  await prefetchProducts(client, SALE_QUERY);
}

async function prefetchPopular(client: QueryClient) {
  const bestsellers = await prefetchBestsellers(client, BESTSELLER_QUERY);
  if (bestsellers?.length === 0) {
    await prefetchProducts(client, MOST_VIEWED_QUERY);
  }
}

export async function prefetchHome(client: QueryClient) {
  await Promise.all([
    prefetchHeroSlides(client),
    prefetchCollections(client),
    prefetchHomeSections(client),
    prefetchDeals(client),
    prefetchPopular(client),
  ]);
}
