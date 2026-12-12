"use client";

import { useQuery } from "@tanstack/react-query";

import type { Product } from "@/components/ProductCard";
import { toCardProducts } from "@/modules/catalogue";

import {
  campaignKeys,
  fetchCampaignProducts,
  fetchLiveCampaigns,
  type CampaignPublic,
} from "./campaign.api";

export type { CampaignPublic } from "./campaign.api";

/** Public responses may be up to 60 s old; matching it keeps one request a minute. */
const CAMPAIGN_STALE_MS = 60 * 1000;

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
