"use client";

import { useQuery } from "@tanstack/react-query";

import type { Product } from "@/components/ProductCard";
import { listAll, listTolerant } from "@/lib/api";
import type { BsDate } from "@/lib/bs";
import { FIXTURES_ENABLED } from "@/lib/mode";
import { toCardProducts, type ProductCard } from "@/modules/catalogue";

/*
 * The live campaign behind the home deals strip — `promotions` 1.2.0, its two
 * public reads. Both are unauthenticated and on the `storefront_read` budget.
 *
 * The fixtures build has no campaigns: the list is `[]`, and the strip falls
 * back to the discount rail exactly as it does when nothing is live.
 */

/** `GET /promotions/public/campaigns/` — one live campaign. */
export interface CampaignPublic {
  /** The sale's name — the strip's title. */
  name: string;
  /** Upper-case offer code; addresses the products read. */
  code: string;
  /** `""` when unset. The strip's subtitle. */
  headline: string;
  /** `""` when unset. Plain text with line breaks kept — never Markdown or HTML. */
  description: string;
  /**
   * Root-relative, `?v=`-versioned image path, or null. Every listed campaign
   * is live, so it loads without a token. No alt text: use the headline or name.
   */
  image_url: string | null;
  starts_at: string;
  /** UTC, exclusive. Drives the countdown. */
  ends_at: string;
  ends_at_bs: BsDate | null;
  product_count: number;
}

/** Public responses may be up to 60 s old; matching it keeps one request a minute. */
const CAMPAIGN_STALE_MS = 60 * 1000;

/** The strip shows one row of cards. */
const CAMPAIGN_RAIL_SIZE = 5;

const campaignKeys = {
  all: ["promotions", "campaigns"] as const,
  live: () => [...campaignKeys.all, "live"] as const,
  products: (code: string) =>
    [...campaignKeys.all, "products", code, CAMPAIGN_RAIL_SIZE] as const,
};

/** Every live campaign, soonest-ending first; `[]` when none is. Unpaginated. */
async function fetchLiveCampaigns(): Promise<CampaignPublic[]> {
  if (FIXTURES_ENABLED) return [];
  return listAll<CampaignPublic>("/promotions/public/campaigns/");
}

/**
 * `GET /promotions/public/campaigns/<code>/products/` — ProductCards, each with
 * its `deal`. A 404 means the campaign ended between the two calls;
 * `listTolerant` reads it as an empty page, and the strip falls back.
 */
async function fetchCampaignProducts(code: string): Promise<ProductCard[]> {
  const page = await listTolerant<ProductCard>(
    `/promotions/public/campaigns/${encodeURIComponent(code)}/products/?page_size=${CAMPAIGN_RAIL_SIZE}`,
  );
  return page.rows;
}

/** The campaign the strip is about: the one ending soonest, or null. */
export function useLiveCampaign() {
  return useQuery({
    queryKey: campaignKeys.live(),
    queryFn: fetchLiveCampaigns,
    select: (campaigns): CampaignPublic | null => campaigns[0] ?? null,
    staleTime: CAMPAIGN_STALE_MS,
  });
}

export function useCampaignProducts(code: string | null) {
  return useQuery({
    queryKey: campaignKeys.products(code ?? ""),
    queryFn: () => fetchCampaignProducts(code as string),
    select: (rows): Product[] => toCardProducts(rows),
    staleTime: CAMPAIGN_STALE_MS,
    enabled: code !== null,
  });
}
