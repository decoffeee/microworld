import type { BsDate } from "@/lib/types";

/**
 * `content.md` → Models → Pages. Plain interfaces — shells constrain
 * `T extends object`, so the row type never extends `Record<string, unknown>`.
 */
export interface PageAdmin {
  id: string;
  slug: string;
  title: string;
  /** CommonMark/GFM, no HTML. Absent from list rows. */
  body: string;
  /** `""` when unset. */
  seo_title: string;
  /** `""` when unset. */
  seo_description: string;
  is_published: boolean;
  /** The shopper-facing "Last updated": moves ONLY on a title/body change. */
  last_updated_at: string;
  last_updated_at_bs: BsDate;
  created_at: string;
  /** Moves on every save. */
  updated_at: string;
}

/** Staff list rows — read one page for its body. */
export type PageAdminRow = Omit<PageAdmin, "body">;

export interface PageCreate {
  slug: string;
  title: string;
  body: string;
  seo_title?: string;
  seo_description?: string;
  /** Default false. The editor never sends it on create. */
  is_published?: boolean;
}

/** `null` is refused on EVERY page field — clear a text with `""`. */
export type PageUpdate = Partial<PageCreate>;

/** The two states a page can be in. Raw vocabulary for `StatusBadge`. */
export type PageState = "draft" | "published";

/** The editor's fields. `is_published` is its own PATCH, never a form value. */
export interface PolicyPageFormValues extends Record<string, unknown> {
  title: string;
  slug: string;
  body: string;
  seo_title: string;
  seo_description: string;
}

export type PolicyPageFieldName = keyof PolicyPageFormValues & string;

/** Hands a server-side field error back to the form. */
export type SetFieldError = (
  field: PolicyPageFieldName,
  message: string,
) => void;
