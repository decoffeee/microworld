"use client";

import { useQuery } from "@tanstack/react-query";

import * as contentApi from "./content.api";
import { contentKeys } from "./content.keys";

/**
 * Staff edit the hero and the collections rarely, and every read spends the
 * shared 120/min/IP `storefront_read` budget, so they are cached like the
 * taxonomy: an hour.
 */
const CONTENT_STALE_MS = 60 * 60 * 1000;

export function useHeroSlides() {
  return useQuery({
    queryKey: contentKeys.hero(),
    queryFn: contentApi.fetchHeroSlides,
    staleTime: CONTENT_STALE_MS,
    gcTime: CONTENT_STALE_MS,
  });
}

export function useCollections() {
  return useQuery({
    queryKey: contentKeys.collections(),
    queryFn: contentApi.fetchCollections,
    staleTime: CONTENT_STALE_MS,
    gcTime: CONTENT_STALE_MS,
  });
}

/** `data` is `null` when the collection is not live; that is not an error. */
export function useCollection(slug: string) {
  return useQuery({
    queryKey: contentKeys.collection(slug),
    queryFn: () => contentApi.fetchCollection(slug),
    enabled: Boolean(slug),
    staleTime: CONTENT_STALE_MS,
  });
}
