"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import * as contentApi from "./content.api";
import { contentKeys } from "./content.keys";
import { groupFaqByTopic } from "./content.utils";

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

/**
 * The home Browse rows. Unlike the hero, each row carries product cards whose
 * price, deal and stock move during the day — so it is fresh for a minute, as
 * the home product rails are (and as the server's own cache is).
 */
const HOME_SECTIONS_STALE_MS = 60 * 1000;

export function useHomeSections() {
  return useQuery({
    queryKey: contentKeys.homeSections(),
    queryFn: contentApi.fetchHomeSections,
    staleTime: HOME_SECTIONS_STALE_MS,
    // A failed read hides the section; one retry, not three, so the skeleton
    // does not hang on through a long backoff first.
    retry: 1,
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

/** The FAQ, grouped by topic. Staff edit it rarely: cached for an hour. */
export function useFaq() {
  return useQuery({
    queryKey: contentKeys.faq(),
    queryFn: contentApi.fetchFaq,
    select: groupFaqByTopic,
    staleTime: CONTENT_STALE_MS,
    gcTime: CONTENT_STALE_MS,
  });
}

/** One page of the blog; the previous page stays on screen while the next loads. */
export function useBlogPosts(page: number) {
  return useQuery({
    queryKey: contentKeys.blogList(page),
    queryFn: () => contentApi.fetchBlogPosts(page),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

/** One post. `retry: false`, so an unknown slug reaches "not found" at once. */
export function useBlogPost(slug: string) {
  return useQuery({
    queryKey: contentKeys.blogPost(slug),
    queryFn: () => contentApi.fetchBlogPost(slug),
    enabled: Boolean(slug),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
