"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api";

import type { ProductOption } from "./ProductPicker.types";

const MIN_TERM = 2;
const HITS = 10;

/**
 * `GET /inventory/products/?q=` — name **or variant SKU** (`inventory.md`).
 * Any status: a collection may hold a draft (it shows as hidden), and a hero
 * slide may be prepared before its product is published.
 */
export async function searchProductOptions(
  q: string,
): Promise<ProductOption[]> {
  const { data } = await api.get<ProductOption[]>("/inventory/products/", {
    params: { q, page_size: HITS },
  });
  return (data ?? []).map(
    ({ id, name, status, brand_name, price_min, price_max }) => ({
      id,
      name,
      status,
      brand_name,
      price_min,
      price_max,
    }),
  );
}

export function useProductOptions(term: string) {
  return useQuery({
    queryKey: ["product-picker", term],
    queryFn: () => searchProductOptions(term),
    enabled: term.length >= MIN_TERM,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
