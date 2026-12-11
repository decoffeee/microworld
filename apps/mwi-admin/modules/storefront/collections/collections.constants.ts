import type { StatusToneMap } from "@peppermint/admin";

import type { ApiErrorDetails } from "@/lib/types";

import type { ContentProductStatus } from "./collections.types";

/**
 * Collections' words, limits and error codes. Limits are the digest's "Field
 * limits" table; the sentences say what the contract enforces but the screen
 * would not otherwise reveal.
 */

export const COLLECTIONS_HEADING = "Collections";
export const COLLECTIONS_LEAD =
  "Hand-picked product collections: the cards on the home page and the /featured pages.";

export const COLLECTIONS_BASE_PATH = "/storefront/collections";
export const SLUG_PREFIX = "/featured/";

// ─── Limits ──────────────────────────────────────────────────────────────────

export const ITEMS_CAP = 200;
export const LIMITS = {
  card_title: 80,
  label: 40,
  page_title: 150,
  slug: 80,
  tagline: 200,
  description: 2000,
} as const;

// ─── Copy ────────────────────────────────────────────────────────────────────

/** Sent as a toast on publish/unpublish — a staff change is cached up to 60 s. */
export const PUBLISH_DELAY_NOTE =
  "It can take up to a minute to show on the storefront.";

export const NOT_SHOWN_REASON =
  "No product in this collection is on the storefront, so the home page leaves its card out.";

/** The hero's sentence, reused for an item whose product is hidden. */
export const ITEM_HIDDEN_REASON =
  "The product isn't on the storefront: unpublished, or its brand, category or department is inactive.";

export const DELETE_CONSEQUENCE =
  "Removes the collection and its images. Products are not touched.";

export const SLUG_TAKEN_MESSAGE =
  "That slug is already used by another collection.";

export const ALREADY_IN_MESSAGE = "Already in this collection.";

export const ORDER_CHANGED_MESSAGE =
  "Someone else changed this list — reloaded; try again.";

export const REORDER_LOCKED_REASON =
  "Clear the search and show All to change the order.";

export const IMAGE_NOTE =
  "JPEG, PNG or WEBP, up to 5 MB. Shown cropped to fit.";
export const HEADER_IMAGE_NOTE = `${IMAGE_NOTE} About 4:1 — at least 2400 × 600.`;
export const CARD_IMAGE_NOTE = `${IMAGE_NOTE} About 16:10 — at least 1600 × 1000.`;

export const SCHEDULE_HELP = "Live when published and inside the window.";

/** The product's own state, shown beside each item. */
export const PRODUCT_STATUS_TONES: StatusToneMap<ContentProductStatus> = {
  draft: { label: "Draft", color: "ink" },
  published: { label: "Published", color: "gray" },
  archived: { label: "Archived", color: "gray" },
};

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code the collection endpoints emit (digest → Error codes). */
export type CollectionsErrorCode =
  | "CONTENT_COLLECTION_SLUG_TAKEN"
  | "CONTENT_COLLECTION_WINDOW_INVALID"
  | "CONTENT_COLLECTION_ITEM_DUPLICATE"
  | "CONTENT_COLLECTION_ITEM_PRODUCT_INVALID"
  | "CONTENT_COLLECTION_ITEMS_FULL"
  | "CONTENT_COLLECTION_ORDER_INVALID"
  | "PERMISSION_DENIED"
  | "VALIDATION_ERROR"
  | "NOT_FOUND";

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
}

export function collectionsErrorCode(
  error: unknown,
): CollectionsErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.code as CollectionsErrorCode | undefined;
}

export function collectionsErrorDetails(
  error: unknown,
): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details;
}

export function collectionsErrorStatus(error: unknown): number | undefined {
  return (error as ApiErrorShape | null | undefined)?.response?.status;
}
