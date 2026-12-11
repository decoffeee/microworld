import type { BsDate } from "@/lib/types";

/**
 * Typed from `docs/api-contracts/promotions.md` (campaigns + items only).
 */

/** Derived by the server from the clock. Never derive it client-side. */
export type CampaignState = "draft" | "scheduled" | "live" | "ended";

/**
 * What the screen says. `draft` + `first_published_at` is **Paused** — the API
 * has no such state; both read `draft` (contract gap 1).
 */
export type CampaignDisplayState = CampaignState | "paused";

/** One row of `GET /promotions/admin/campaigns/`, and the detail. */
export interface CampaignAdmin {
  id: string;
  name: string;
  /** Upper-case, 3–40, `^[A-Z0-9]+(-[A-Z0-9]+)*$`. */
  code: string;
  /** `""` when unset, never null. */
  headline: string;
  /** ≤ 2000, plain text, line breaks kept. `""` when unset, never null. */
  description: string;
  /**
   * The image stream, `?v=`-versioned on every save, or null. Load it as
   * given; a non-live campaign's needs the staff token (`AuthedImage`).
   */
  image_url: string | null;
  /** UTC, inclusive. */
  starts_at: string;
  starts_at_bs: BsDate;
  /** UTC, exclusive. */
  ends_at: string;
  ends_at_bs: BsDate;
  is_published: boolean;
  /** Set on the first publish, never cleared. Freezes the code, blocks delete. */
  first_published_at: string | null;
  state: CampaignState;
  item_count: number;
  created_at: string;
  updated_at: string;
}

export interface CampaignItem {
  id: string;
  variant: string;
  sku: string;
  variant_suffix: string;
  product: string;
  product_name: string;
  product_slug: string;
  /** The variant's price NOW, read live. Decimal string. */
  regular_price: string;
  /** Decimal string. Applies only while below `regular_price`. */
  deal_price: string;
  is_variant_active: boolean;
  created_at: string;
}

/** `?state=` and `?q=` — the only two list filters the server accepts. */
export interface CampaignListFilters {
  state?: CampaignState;
  q?: string;
}

/** `POST /promotions/admin/campaigns/`. Never sends `is_published` (decision). */
export interface CampaignCreatePayload {
  name: string;
  code: string;
  starts_at: string;
  ends_at: string;
  headline?: string;
  description?: string;
}

/** `PATCH …/<id>/`. Any subset; `code` is omitted once first published. */
export interface CampaignUpdatePayload extends Partial<CampaignCreatePayload> {
  is_published?: boolean;
}

export interface CampaignItemCreatePayload {
  variant: string;
  deal_price: string;
}

export interface CampaignItemUpdatePayload {
  deal_price: string;
}

/**
 * The create modal and the detail's Details section share one shape. The two
 * dates are Nepal wall times (`YYYY-MM-DD HH:mm:ss`), the format
 * `DateTimePicker` speaks; `fromNepalWallTime` puts `+05:45` on them.
 */
export interface CampaignFormValues extends Record<string, unknown> {
  name: string;
  code: string;
  headline: string;
  description: string;
  starts_at: string | null;
  ends_at: string | null;
}

/** The add-deal and edit-price modals. `NumberInput` holds a number or `""`. */
export interface CampaignItemFormValues extends Record<string, unknown> {
  variant: string | null;
  deal_price: number | "";
}

/** Inline messages a refused deal write maps onto, by field. */
export interface CampaignItemServerErrors {
  variant?: string;
  deal_price?: string;
}

/** Inline messages a refused write maps onto, by field. */
export interface CampaignServerErrors {
  name?: string;
  code?: string;
  headline?: string;
  description?: string;
  /** The date pair as a whole. */
  window?: string;
}
