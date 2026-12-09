"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";

import type { VariantOption } from "./VariantPicker.types";

const MIN_TERM = 2;
const HITS = 10;

/**
 * `GET /inventory/variants/?q=&active=true` — SKU or product name, **active
 * variants only**, because a campaign item must name an active variant
 * (`promotions.md`). One call: every row already carries `product_name`,
 * `price` and `is_default`.
 */
export async function searchVariantOptions(
  q: string,
): Promise<VariantOption[]> {
  const { data } = await api.get<VariantOption[]>("/inventory/variants/", {
    params: { q, active: true, page_size: HITS },
  });
  return (data ?? []).map((row) => ({
    id: row.id,
    product_id: row.product_id,
    product_name: row.product_name,
    sku: row.sku,
    name_suffix: row.name_suffix,
    price: row.price,
    is_default: row.is_default,
    is_active: row.is_active,
  }));
}

export function useVariantOptions(term: string) {
  return useQuery({
    queryKey: ["variant-picker", term],
    queryFn: () => searchVariantOptions(term),
    enabled: term.length >= MIN_TERM,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
