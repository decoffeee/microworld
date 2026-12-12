/**
 * The home campaign's data — plain (no `"use client"`), so the server render
 * prefetches with exactly the keys and fetchers the hooks in `campaign.ts` use.
 */

import { listAll, listTolerant } from "@/lib/api";
import type { BsDate } from "@/lib/bs";
import { FIXTURES_ENABLED } from "@/lib/mode";
import type { ProductCard } from "@/modules/catalogue/catalogue.types";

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

/** The strip shows one row of cards. */
const CAMPAIGN_RAIL_SIZE = 5;

export const campaignKeys = {
  all: ["promotions", "campaigns"] as const,
  live: () => [...campaignKeys.all, "live"] as const,
  products: (code: string) =>
    [...campaignKeys.all, "products", code, CAMPAIGN_RAIL_SIZE] as const,
};

/** Every live campaign, soonest-ending first; `[]` when none is. Unpaginated. */
export async function fetchLiveCampaigns(): Promise<CampaignPublic[]> {
  if (FIXTURES_ENABLED) return [];
  return listAll<CampaignPublic>("/promotions/public/campaigns/");
}

/**
 * `GET /promotions/public/campaigns/<code>/products/` — ProductCards, each with
 * its `deal`. A 404 means the campaign ended between the two calls;
 * `listTolerant` reads it as an empty page, and the strip falls back.
 */
export async function fetchCampaignProducts(
  code: string,
): Promise<ProductCard[]> {
  const page = await listTolerant<ProductCard>(
    `/promotions/public/campaigns/${encodeURIComponent(code)}/products/?page_size=${CAMPAIGN_RAIL_SIZE}`,
  );
  return page.rows;
}
