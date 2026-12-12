import { getApiErrorMessage } from "@/lib/api";
import {
  fromNepalWallTimeOrNull,
  toNepalWallTime,
  toNepalWallTimeOrNull,
} from "@/lib/nepal-time";
import { fieldMessages, type ApiErrorDetails } from "@/lib/types";

import {
  ITEMS_CAP,
  ORDER_CHANGED_MESSAGE,
  collectionsErrorCode,
  collectionsErrorDetails,
} from "./collections.constants";
import type {
  CollectionCreatePayload,
  CollectionDetailsFormValues,
  CollectionRow,
  CollectionScheduleFormValues,
  CollectionUpdatePayload,
  MoveDirection,
} from "./collections.types";

/** The empty `/new` form. Colours start as "" — the storefront default. */
export const EMPTY_DETAILS: CollectionDetailsFormValues = {
  card_title: "",
  label: "",
  page_title: "",
  slug: "",
  tagline: "",
  description: "",
  text_color: "",
  action_color: "",
};

/** Server record → form values. Dirty state compares against these. */
export function toDetailsValues(
  collection: CollectionRow,
): CollectionDetailsFormValues {
  return {
    card_title: collection.card_title,
    label: collection.label,
    page_title: collection.page_title,
    slug: collection.slug,
    tagline: collection.tagline,
    description: collection.description,
    text_color: collection.text_color,
    action_color: collection.action_color,
  };
}

export function toScheduleValues(
  collection: CollectionRow,
): CollectionScheduleFormValues {
  return {
    shows_from: toNepalWallTimeOrNull(collection.shows_from),
    shows_until: toNepalWallTimeOrNull(collection.shows_until),
  };
}

/** Form values → the JSON body. The server trims too; we send it clean. */
export function toDetailsPayload(
  values: CollectionDetailsFormValues,
): CollectionCreatePayload {
  return {
    slug: values.slug.trim().toLowerCase(),
    label: values.label.trim(),
    card_title: values.card_title.trim(),
    page_title: values.page_title.trim(),
    tagline: values.tagline.trim(),
    description: values.description.trim(),
    text_color: values.text_color.trim(),
    action_color: values.action_color.trim(),
  };
}

/** Nepal wall times → the wire, with an explicit `+05:45`; `null` clears. */
export function toSchedulePayload(
  values: CollectionScheduleFormValues,
): CollectionUpdatePayload {
  return {
    shows_from: fromNepalWallTimeOrNull(values.shows_from),
    shows_until: fromNepalWallTimeOrNull(values.shows_until),
  };
}

/** A saved slug the operator is about to change on a live record. */
export function isSlugChangedWhilePublished(
  collection: CollectionRow,
  values: CollectionDetailsFormValues,
): boolean {
  return (
    collection.is_published &&
    values.slug.trim().toLowerCase() !== collection.slug
  );
}

// ─── Order ───────────────────────────────────────────────────────────────────

/** `ids` with the one at `index` swapped with its neighbour; same list if at an end. */
export function moveId(
  ids: string[],
  index: number,
  direction: MoveDirection,
): string[] {
  const target = direction === "up" ? index - 1 : index + 1;
  const moving = ids[index];
  const neighbour = ids[target];
  if (moving === undefined || neighbour === undefined) return ids;
  const next = [...ids];
  next[index] = neighbour;
  next[target] = moving;
  return next;
}

export function isItemsFull(count: number): boolean {
  return count >= ITEMS_CAP;
}

// ─── Display ─────────────────────────────────────────────────────────────────

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** `10 Dec 2026, 18:00` — an instant on the Nepal clock. */
export function formatNepalMoment(iso: string): string {
  const wall = toNepalWallTime(iso);
  const month = MONTHS[Number(wall.slice(5, 7)) - 1] ?? "";
  return `${Number(wall.slice(8, 10))} ${month} ${wall.slice(0, 4)}, ${wall.slice(11, 16)}`;
}

/** The window as a sentence fragment; "Always" when both ends are open. */
export function windowLabel(collection: CollectionRow): string {
  const { shows_from: from, shows_until: until } = collection;
  if (from && until) {
    return `${formatNepalMoment(from)} – ${formatNepalMoment(until)}`;
  }
  if (from) return `From ${formatNepalMoment(from)}`;
  if (until) return `Until ${formatNepalMoment(until)}`;
  return "Always";
}

/** The shape `LiveState` reads — a live collection with no visible product is "Not shown". */
export function liveStateInput(collection: CollectionRow) {
  return {
    is_published: collection.is_published,
    is_live: collection.is_live,
    shows_from: collection.shows_from,
    shows_until: collection.shows_until,
    visible: collection.visible_item_count > 0,
  };
}

// ─── Tabs (client-side: no status filter exists on the API) ──────────────────

export function liveOnly(rows: CollectionRow[]): CollectionRow[] {
  return rows.filter((row) => row.is_live);
}

export function draftsOnly(rows: CollectionRow[]): CollectionRow[] {
  return rows.filter((row) => !row.is_published);
}

// ─── Errors ──────────────────────────────────────────────────────────────────

/** `[field, first message]` for every field the server named in `details`. */
export function fieldErrorEntries(
  details: ApiErrorDetails | undefined,
): Array<[string, string]> {
  if (!details) return [];
  const entries: Array<[string, string]> = [];
  for (const field of Object.keys(details)) {
    const message = fieldMessages(details, field)?.[0];
    if (message) entries.push([field, message]);
  }
  return entries;
}

/** The sentence for a failed collection write, where a toast is enough. */
export function collectionsRefusalFor(error: unknown): string {
  switch (collectionsErrorCode(error)) {
    case "CONTENT_COLLECTION_ORDER_INVALID":
      return ORDER_CHANGED_MESSAGE;
    case "CONTENT_COLLECTION_ITEMS_FULL":
      return `A collection holds up to ${ITEMS_CAP} products.`;
    case "CONTENT_COLLECTION_ITEM_PRODUCT_INVALID":
      return "That product no longer exists. Search again.";
    case "CONTENT_COLLECTION_WINDOW_INVALID":
      return "The end must be after the start.";
    case "NOT_FOUND":
      return "This collection was deleted meanwhile.";
    default:
      // A rejected image or field names itself in `details` — say that.
      return (
        fieldErrorEntries(collectionsErrorDetails(error))[0]?.[1] ??
        getApiErrorMessage(error)
      );
  }
}

/** `2026-12-19 18:00` (Nepal time) — the wall time without seconds. */
function nepalMinute(iso: string): string {
  return `${toNepalWallTime(iso).slice(0, 16)} (Nepal time)`;
}

/**
 * What pressing Publish will do with the **saved** window, in one sentence —
 * the confirm says it because a window typed but not saved is not the one that
 * goes live.
 */
export function publishWindowSentence(
  collection: Pick<CollectionRow, "shows_from" | "shows_until">,
  now: Date = new Date(),
): string {
  const from = collection.shows_from ? new Date(collection.shows_from) : null;
  const until = collection.shows_until
    ? new Date(collection.shows_until)
    : null;

  if (until && until <= now) {
    return `Its window ended ${nepalMinute(collection.shows_until as string)}, so it will not show until the schedule is changed.`;
  }
  const start =
    from && from > now
      ? `It will show from ${nepalMinute(collection.shows_from as string)}`
      : "It will show as soon as it is published";
  const end = until
    ? ` until ${nepalMinute(collection.shows_until as string)}.`
    : ", with no end date — until you unpublish it.";
  return start + end;
}
