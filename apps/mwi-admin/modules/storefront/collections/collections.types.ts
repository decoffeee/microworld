import type { PageRequest } from "@/lib/pagination";
import type { BsDate } from "@/lib/types";

/**
 * Collections' wire and form types — from `docs/api-contracts/content.md`
 * (Models, Write payloads). Row types are plain interfaces; only a
 * `FormWrapper` values type extends `Record<string, unknown>`.
 */

/** Inventory's product status, as the content digest repeats it. */
export type ContentProductStatus = "draft" | "published" | "archived";

/** The thin product reference on a collection item. */
export interface ContentProductRef {
  id: string;
  name: string;
  slug: string;
  status: ContentProductStatus;
}

export interface CollectionAdmin {
  id: string;
  slug: string;
  label: string;
  card_title: string;
  page_title: string;
  tagline: string;
  /** Plain text, never Markdown or HTML. */
  description: string;
  /** API-origin-relative path with `?v=`, or null when unset. */
  header_image_url: string | null;
  card_image_url: string | null;
  /** `#RRGGBB` upper-case, or `""` (the storefront default). */
  text_color: string;
  action_color: string;
  is_published: boolean;
  shows_from: string | null;
  shows_from_bs: BsDate | null;
  shows_until: string | null;
  shows_until_bs: BsDate | null;
  /** `is_published` and inside the window. Server truth — never recomputed. */
  is_live: boolean;
  position: number;
  item_count: number;
  /** Items whose product the storefront shows now. */
  visible_item_count: number;
  created_at: string;
  updated_at: string;
}

/** The list returns the same shape as the detail. */
export type CollectionRow = CollectionAdmin;

export interface CollectionItem {
  id: string;
  product: ContentProductRef;
  /** 0-based; gaps after a removal until the next reorder. */
  position: number;
  /** Product published under an active brand, category and department. */
  is_visible: boolean;
  created_at: string;
}

// ─── Write payloads ──────────────────────────────────────────────────────────

export interface CollectionCreatePayload {
  slug: string;
  label: string;
  card_title: string;
  page_title: string;
  tagline: string;
  description: string;
  text_color: string;
  action_color: string;
}

/** `null` clears only `shows_from` and `shows_until` here (images go multipart). */
export interface CollectionUpdatePayload extends Partial<CollectionCreatePayload> {
  is_published?: boolean;
  shows_from?: string | null;
  shows_until?: string | null;
  position?: number;
}

/** The two image fields, named as the API names them. */
export type CollectionImageField = "header_image" | "card_image";

// ─── Form values ─────────────────────────────────────────────────────────────

/** `/new` and the view page's Details section share these fields. */
export interface CollectionDetailsFormValues extends Record<string, unknown> {
  card_title: string;
  label: string;
  page_title: string;
  slug: string;
  tagline: string;
  description: string;
  text_color: string;
  action_color: string;
}

/** Nepal wall-time strings (`YYYY-MM-DD HH:mm:ss`), not ISO instants. */
export interface CollectionScheduleFormValues extends Record<string, unknown> {
  shows_from: string | null;
  shows_until: string | null;
}

// ─── List ────────────────────────────────────────────────────────────────────

export interface CollectionListRequest extends PageRequest {
  /** Card title, label or slug; capped at 100 characters before it is sent. */
  q?: string;
}

export interface CollectionListResult {
  rows: CollectionRow[];
  total: number;
}

export type MoveDirection = "up" | "down";

/** Puts a server message on a form field — set by `FormErrorBridge`. */
export type FieldErrorSetter = (field: string, message: string) => void;
