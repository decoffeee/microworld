"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createQueryKeys, useAppMutation } from "@peppermint/admin";
import type { QueryParams } from "@peppermint/admin";

import type {
  Polarity,
  SentimentTone,
} from "@/modules/core/_shared/media.types";

import {
  fetchStories,
  fetchStory,
  fetchStoryItems,
  hideItem,
  overrideItem,
  renameStory,
  unhideItem,
} from "./stories.api";
import { DEFAULT_ORDERING } from "./stories.constants";
import type {
  StoryDetail,
  StoryItemsParams,
  StoryListParams,
  StoryStatus,
} from "./stories.types";

/**
 * Query keys, the endpoint's parameter names, and every read and write.
 *
 * Two key spaces, not one. A story and its items are fetched separately and
 * invalidated for different reasons — hiding an item changes the item list and
 * the story's own counts, while renaming a story changes neither of the items.
 */
export const storyKeys = createQueryKeys("stories");
export const storyItemKeys = createQueryKeys("story-items");

/**
 * The sort fields the endpoint accepts, keyed by the column that offers them.
 *
 * An unlisted field falls back to the default ordering rather than being sent
 * verbatim and silently ignored.
 */
const ORDERING_FIELDS: Record<string, string> = {
  mentions24h: "mentions_24h",
  velocityPct: "velocity",
  independentItems: "independent_items",
  lastSeenAt: "last_seen",
};

/**
 * Translates `DataTableWrapper`'s generic query params into the endpoint's own.
 *
 * The one place that knows which keys the stories endpoint accepts, so a typo in
 * a column `key` fails here rather than reaching the server.
 */
export function toStoryListParams(params?: QueryParams): StoryListParams {
  const filters = params?.filters ?? {};
  const read = <T extends string>(key: string): T | undefined => {
    const value = filters[key];
    return typeof value === "string" && value.length > 0
      ? (value as T)
      : undefined;
  };

  const primary = params?.sort?.[0];
  const field = primary ? ORDERING_FIELDS[primary.field] : undefined;
  const ordering = field
    ? `${primary?.direction === "desc" ? "-" : ""}${field}`
    : DEFAULT_ORDERING;

  return {
    page: params?.page ?? 1,
    pageSize: params?.pageSize ?? 20,
    search: params?.search ?? "",
    ordering,
    status: read<StoryStatus>("status"),
    tone: read<SentimentTone>("tone"),
    watch: read("watchId"),
  };
}

/** The list. Handed to `DataTableShell` as its `queryGetFn`. */
export async function fetchStoriesPage(params?: QueryParams) {
  return fetchStories(toStoryListParams(params));
}

/** One story, everything the page reads except its items. */
export function useStory(id: string) {
  return useQuery<StoryDetail>({
    queryKey: storyKeys.detail(id),
    queryFn: () => fetchStory(id),
    // Hiding an item or overriding one changes the counts this carries, so it
    // is re-read rather than served from cache.
    staleTime: 0,
    retry: false,
  });
}

/**
 * One page of a story's items.
 *
 * `keepPreviousData` so paging and filtering do not blank the list. A list that
 * empties and refills on every page turn makes the reader lose their place, and
 * the rows are the thing they came to read.
 */
export function useStoryItems(params: StoryItemsParams) {
  return useQuery({
    // Spread into a plain object: `createQueryKeys` takes a record, and the
    // params interface is a domain type without an index signature — which is
    // the rule for every row type here and must not be relaxed to satisfy a key.
    queryKey: storyItemKeys.list({ ...params }),
    queryFn: () => fetchStoryItems(params),
    placeholderData: keepPreviousData,
  });
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------

/**
 * Rename a story.
 *
 * The only field a person may set. Announced, because the change is the
 * operator's own and it is what everyone else will read the story by.
 */
export function useRenameStory(id: string) {
  return useAppMutation({
    mutationFn: (name: string) => renameStory(id, name),
    successMessage: "Renamed.",
    invalidateKeys: [storyKeys.all],
  });
}

/**
 * Override an item's polarity, or restore the machine's own score.
 *
 * **No success message.** The row shows the result — the word changes, and the
 * audit line appears under it — so a toast would be announcing something already
 * on screen at the point the operator is looking. Failure still notifies;
 * `useAppMutation` has no silent-error mode, which is right here.
 *
 * Not optimistic in this version. The fixture has no latency and the real
 * latency is unknown, so the control shows its pending state and the row waits
 * for the truth rather than showing a guess that may have to be taken back.
 */
export function useOverrideItem(storyId: string) {
  return useAppMutation({
    mutationFn: ({ id, polarity }: { id: string; polarity: Polarity | null }) =>
      overrideItem(id, polarity),
    invalidateKeys: [storyItemKeys.all, storyKeys.detail(storyId)],
  });
}

/** Hide an item from the story's figures, or bring it back. */
export function useHideItem(storyId: string) {
  return useAppMutation({
    mutationFn: ({ id, hidden }: { id: string; hidden: boolean }) =>
      hidden ? hideItem(id) : unhideItem(id),
    invalidateKeys: [storyItemKeys.all, storyKeys.detail(storyId)],
  });
}
