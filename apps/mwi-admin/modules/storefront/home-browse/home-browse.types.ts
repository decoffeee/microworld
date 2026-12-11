import type { ApiErrorDetails } from "@/lib/types";

/** The thin category reference a section carries. */
export interface HomeSectionCategoryRef {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
}

/**
 * One pinned category, as `GET /content/admin/home-sections/` returns it
 * (`api-contracts/content.md` → `HomeSectionAdmin`).
 */
export interface HomeSectionAdmin {
  id: string;
  category: HomeSectionCategoryRef;
  /** The category is active and so is its department. Does not count products. */
  is_visible: boolean;
  /** `""` when blank — the storefront then shows the category's name. */
  heading: string;
  position: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

/** What the list query resolves to — the shell's `{ rows, total }` shape. */
export interface HomeSectionListResult {
  rows: HomeSectionAdmin[];
  /** `meta.count`. */
  total: number;
}

/**
 * The part of a public Browse row this module reads: whether a section is on the
 * storefront at all. The rest (heading, category header, product cards) is the
 * storefront's.
 */
export interface HomeSectionPublicRef {
  id: string;
}

/**
 * The create and update body. JSON only; `null` is refused on every field.
 *
 * `position` is never sent: a create appends, and a reorder is its own PATCH.
 */
export interface HomeSectionWrite {
  category: string;
  /** Trimmed; `""` clears it. */
  heading: string;
  is_published: boolean;
}

/** The form's values. */
export interface HomeSectionFormValues extends Record<string, unknown> {
  /** Category id, `""` until one is chosen. */
  category: string;
  heading: string;
  is_published: boolean;
}

/** A failed save, kept so the form can put each message on its field. */
export interface HomeSectionServerErrors {
  code: string | undefined;
  details: ApiErrorDetails;
  /** The values that were sent — an error only shows while the field still holds them. */
  submitted: HomeSectionFormValues;
}

export type HomeSectionMoveDirection = "up" | "down";

/** One category as the picker and the Category column show it. */
export interface CategoryOption {
  id: string;
  name: string;
  /** Department, then the ancestors: "Audio › Headphones". */
  parentPath: string;
  /** `parentPath` and the name: "Audio › Headphones › Wireless Earbuds". */
  path: string;
  departmentId: string;
  departmentName: string;
  /** The category and its department are both active. */
  active: boolean;
}
