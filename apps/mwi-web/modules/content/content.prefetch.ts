/**
 * Server-render prefetches for content — each with the same key and fetcher as
 * its hook in `content.hooks.ts`. The `fetch…OnServer` variants also return the
 * data, for `generateMetadata` and for a page that branches on it.
 */

import type { QueryClient } from "@tanstack/react-query";

import * as contentApi from "./content.api";
import { contentKeys } from "./content.keys";
import type { BlogPost, CollectionPublic } from "./content.types";

export function prefetchHeroSlides(client: QueryClient) {
  return client.prefetchQuery({
    queryKey: contentKeys.hero(),
    queryFn: contentApi.fetchHeroSlides,
  });
}

export function prefetchHomeSections(client: QueryClient) {
  return client.prefetchQuery({
    queryKey: contentKeys.homeSections(),
    queryFn: contentApi.fetchHomeSections,
  });
}

export function prefetchCollections(client: QueryClient) {
  return client.prefetchQuery({
    queryKey: contentKeys.collections(),
    queryFn: contentApi.fetchCollections,
  });
}

/**
 * `useCollection`. `null` is a real answer (no live collection by that slug);
 * `undefined` means the read failed and the browser will retry it.
 */
export async function fetchCollectionOnServer(
  client: QueryClient,
  slug: string,
): Promise<CollectionPublic | null | undefined> {
  try {
    return await client.fetchQuery({
      queryKey: contentKeys.collection(slug),
      queryFn: () => contentApi.fetchCollection(slug),
    });
  } catch {
    return undefined;
  }
}

export function prefetchFaq(client: QueryClient) {
  return client.prefetchQuery({
    queryKey: contentKeys.faq(),
    queryFn: contentApi.fetchFaq,
  });
}

export function prefetchBlogPosts(client: QueryClient, page: number) {
  return client.prefetchQuery({
    queryKey: contentKeys.blogList(page),
    queryFn: () => contentApi.fetchBlogPosts(page),
  });
}

/** `useBlogPost`. **Throws** the API error, so the page can tell a 404. */
export function fetchBlogPostOnServer(
  client: QueryClient,
  slug: string,
): Promise<BlogPost> {
  return client.fetchQuery({
    queryKey: contentKeys.blogPost(slug),
    queryFn: () => contentApi.fetchBlogPost(slug),
  });
}
