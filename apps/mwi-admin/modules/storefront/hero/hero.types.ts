import type { ApiErrorDetails, BsDate } from "@/lib/types";

/** inventory's product status — mirrored here so the module owns its read. */
export type HeroProductStatus = "draft" | "published" | "archived";

/** The thin product reference a slide carries. */
export interface HeroProductRef {
  id: string;
  name: string;
  slug: string;
  status: HeroProductStatus;
}

/**
 * One home-hero slide, as `GET /content/admin/hero/` returns it
 * (`api-contracts/content.md` → `HeroSlideAdmin`).
 */
export interface HeroSlideAdmin {
  id: string;
  product: HeroProductRef;
  /** The storefront shows the product (published, and brand/category/department active). */
  is_visible: boolean;
  /** As entered; may carry `&t=`. */
  youtube_url: string;
  /** 11 characters; `null` only for an unreadable legacy link. */
  youtube_video_id: string | null;
  quote: string;
  /** Money string, 2 dp, NPR — **display only**, never charged. */
  display_price: string | null;
  is_published: boolean;
  shows_from: string | null;
  shows_from_bs: BsDate | null;
  shows_until: string | null;
  shows_until_bs: BsDate | null;
  /** Server-computed: published and inside the window. */
  is_live: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}

/** What the list query resolves to — the shell's `{ rows, total }` shape. */
export interface HeroListResult {
  rows: HeroSlideAdmin[];
  /** `meta.count`. */
  total: number;
}

/**
 * The create and update body. JSON only — the hero takes no files.
 *
 * `position` is never sent: a create appends, and a reorder is its own PATCH.
 */
export interface HeroSlideWrite {
  product: string;
  youtube_url: string;
  quote: string;
  /** A string, never a float. `null` clears it. */
  display_price: string | null;
  is_published: boolean;
  /** ISO with an explicit `+05:45`, or `null` to clear. */
  shows_from: string | null;
  shows_until: string | null;
}

/**
 * The form's values.
 *
 * Money is a `number | ""` because a `NumberInput` cannot hold a decimal string;
 * `toHeroPayload` turns it back into one. The window ends are Nepal wall-time
 * strings (`YYYY-MM-DD HH:mm:ss`), the shape `WindowFields` edits.
 */
export interface HeroFormValues extends Record<string, unknown> {
  /** Product id, `""` until one is chosen. */
  product: string;
  youtube_url: string;
  quote: string;
  display_price: number | string;
  shows_from: string | null;
  shows_until: string | null;
  is_published: boolean;
}

/** A failed save, kept so the form can put each message on its field. */
export interface HeroServerErrors {
  code: string | undefined;
  details: ApiErrorDetails;
  /** The values that were sent — an error only shows while the field still holds them. */
  submitted: HeroFormValues;
}

export type HeroMoveDirection = "up" | "down";
