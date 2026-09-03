import type { Polarity } from "@/modules/core/_shared/media.types";

import {
  getStoryFixture,
  hideItemFixture,
  listStoriesFixture,
  listStoryItemsFixture,
  overrideItemFixture,
  renameStoryFixture,
  unhideItemFixture,
} from "./stories.fixtures";
import type {
  StoryDetail,
  StoryItem,
  StoryItemsParams,
  StoryItemsResult,
  StoryListParams,
  StoryListResult,
} from "./stories.types";

/**
 * The Stories API layer — and the whole integration seam.
 *
 * These are the real functions the hooks call; only their bodies are stubbed.
 * Nothing above this file knows the data is fabricated: the hooks, the columns,
 * the item list and every loading / error / empty / not-found state are wired
 * for a live endpoint.
 *
 * There is deliberately **no mock server and no artificial latency** — the same
 * choice `brief.api.ts` and `watches.api.ts` make. A fake delay would make the
 * loading states look better than they will behave.
 *
 * ## Going live
 *
 * Stories is a REST collection with a nested one under it, so
 * `createResourceApi` covers `list` and `get`:
 *
 * ```ts
 * import { createResourceApi } from "@peppermint/admin";
 * import { api } from "@/lib/api";
 *
 * export const storiesApi = createResourceApi<Story>({
 *   client: api,
 *   basePath: STORIES_ENDPOINT,
 * });
 * ```
 *
 * `fetchStoryItems`, `overrideItem`, `hideItem` and `unhideItem` stay
 * hand-written: the first is a nested collection, and the other three act on an
 * item rather than on a story. The `{ success, data, meta }` envelope is already
 * unwrapped by `lib/api.ts` — do not unwrap it again. Then delete
 * `stories.fixtures.ts` and this comment.
 *
 * **A story is made by the machine, not by a person.** There is no create and no
 * delete; the one thing a person may change is the name. Do not add either.
 */

/** `GET /stories/?page=1&ordering=-mentions_24h&watch=northwind` */
export const STORIES_ENDPOINT = "/stories/";

/** `GET /stories/{id}/items/` */
export const ITEMS_ENDPOINT = "/items/";

/** One page of stories, loudest first by default. */
export async function fetchStories(
  params: StoryListParams,
): Promise<StoryListResult> {
  return listStoriesFixture(params);
}

/** `GET /stories/{id}/` — 404 is a real answer; the page renders not-found. */
export async function fetchStory(id: string): Promise<StoryDetail> {
  return getStoryFixture(id);
}

/**
 * `PATCH /stories/{id}/` with `{ name }`.
 *
 * The only field a person may set. The machine names a story from its first
 * headline, which is usually adequate and sometimes wrong; renaming it is how an
 * analyst makes the list readable to everyone else.
 */
export async function renameStory(
  id: string,
  name: string,
): Promise<StoryDetail> {
  return renameStoryFixture(id, name);
}

/**
 * `GET /stories/{id}/items/?page&page_size&channel&polarity&include_hidden`
 *
 * Newest first. `hiddenTotal` comes back whether or not this page includes the
 * hidden ones — the heading has to be able to say how many are out of sight.
 */
export async function fetchStoryItems(
  params: StoryItemsParams,
): Promise<StoryItemsResult> {
  return listStoryItemsFixture(params);
}

/**
 * `PATCH /items/{id}/` with `{ override }`.
 *
 * `null` restores the machine's own score. The machine's `polarity` is never
 * overwritten — the override sits beside it, with who set it and when, so the
 * row can say a person disagreed rather than quietly reading as agreement.
 */
export async function overrideItem(
  id: string,
  polarity: Polarity | null,
): Promise<StoryItem> {
  return overrideItemFixture(id, polarity);
}

/**
 * `POST /items/{id}/hide/` — takes the item out of the story's figures.
 *
 * Reversible, and visible while hidden: "Show hidden" brings it back dimmed with
 * a way to restore it. An item that vanished with no way to find it again would
 * make the counts unauditable.
 */
export async function hideItem(id: string): Promise<StoryItem> {
  return hideItemFixture(id);
}

/** `POST /items/{id}/unhide/` */
export async function unhideItem(id: string): Promise<StoryItem> {
  return unhideItemFixture(id);
}
