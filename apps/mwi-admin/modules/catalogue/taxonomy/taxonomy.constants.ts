import type { ApiErrorDetails } from "@/lib/types";

import type { AttributeValueType } from "./taxonomy.types";

/**
 * The taxonomy's words and its error codes.
 *
 * Most of the strings here exist to say something the contract enforces but the
 * screen would otherwise not reveal — a lock, a ceiling, a silent failure mode.
 */

export const TAXONOMY_HEADING = "Catalogue structure";

export const TAXONOMY_LEAD =
  "How the shop is browsed, and what a thing is. Products hang off both.";

/** The four tab labels — and "Structure", never "Taxonomy". */
export const TAB_DEPARTMENTS = "Departments";
export const TAB_CATEGORIES = "Categories";
export const TAB_BRANDS = "Brands";
export const TAB_TYPES = "Product types";

// ─── The one thing a tree screen must make obvious ───────────────────────────

/**
 * Why a category with no product type is a problem waiting to happen.
 *
 * `inventory` §4: *"`product_type` null on structural parents — **only
 * categories with a `product_type` ("leaves") can hold products**."*
 *
 * There is no error for putting a product in the wrong place *later* — the
 * product form simply will not offer the category, and
 * `INVENTORY_PRODUCT_CATEGORY_INVALID` is the only thing that would ever say
 * so. So the tree has to say it here, where the category is created.
 */
export const STRUCTURAL_EXPLAINER =
  "A category with no product type is a folder: it groups other categories but cannot hold products itself.";

export const LEAF_EXPLAINER =
  "Bind a product type and this category can hold products of that type.";

/** The three rules the API enforces on the tree, stated on the form. */
export const TREE_RULES =
  "Three levels deep at most. A category sits in the same department as its parent.";

/** `INVENTORY_CATEGORY_TYPE_LOCKED`. */
export const TYPE_LOCKED_NOTE =
  "The product type cannot be changed once products exist in this category.";

// ─── The decision that shapes the storefront ─────────────────────────────────

/**
 * `is_variant_axis` versus `is_filterable`, in one line each.
 *
 * This is the pair a new operator gets wrong, and **getting it wrong is only
 * discoverable on the storefront** — an axis marked as a facet means the variant
 * picker has nothing to pick with, and nothing in the admin will ever complain.
 *
 * So the form explains both, next to each other, rather than leaving two
 * switches with field names on them.
 */
export const AXIS_EXPLAINER =
  "Picks a variant. RAM, storage and colour are axes — each variant sets one value for each.";

export const FILTERABLE_EXPLAINER =
  "Becomes a filter on the storefront's listing page.";

/** Why `value_type` goes grey. */
export const VALUE_TYPE_LOCKED_NOTE =
  "The type cannot be changed once this attribute has values.";

/** What `value_number` is, for the one person who wonders where it went. */
export const VALUE_NUMBER_NOTE =
  "Numeric values are read from the text automatically — there is nothing to enter.";

export const VALUE_TYPE_LABELS: Record<AttributeValueType, string> = {
  text: "Text",
  integer: "Whole number",
  decimal: "Decimal",
  boolean: "Yes or no",
};

/** What a boolean value must literally be. */
export const BOOLEAN_VALUE_NOTE = 'A yes/no attribute takes "true" or "false".';

// ─── Deletes ─────────────────────────────────────────────────────────────────

/**
 * Why a delete is missing for most people.
 *
 * All six taxonomy deletes are superadmin-only, and `inventory` §3 asks that an
 * admin *"should not be shown the control at all"* — so `useCanUse` hides it and
 * this sentence is never shown to an admin either. It is here for the owner, in
 * the confirm dialog, because a structural delete is the one act on this screen
 * that cannot be undone.
 */
export const DELETE_CONSEQUENCE =
  "There is no restore. The record is gone from the catalogue for good.";

/** The six `*_IN_USE` codes, and what still references the row. */
export const IN_USE_BLOCKERS: Record<string, string> = {
  INVENTORY_DEPARTMENT_IN_USE: "categories still sit in this department",
  INVENTORY_CATEGORY_IN_USE: "child categories or products still reference it",
  INVENTORY_BRAND_IN_USE: "products still carry this brand",
  INVENTORY_PRODUCT_TYPE_IN_USE:
    "categories, attributes or products still reference this type",
  INVENTORY_ATTRIBUTE_IN_USE: "values still belong to this attribute",
  INVENTORY_ATTRIBUTE_VALUE_INVALID: "",
  INVENTORY_ATTRIBUTE_VALUE_IN_USE: "products or variants still use this value",
};

// ─── Reading an error ────────────────────────────────────────────────────────

/** Every code these six resources emit. From the digest's Error codes table. */
export type TaxonomyErrorCode =
  | "INVENTORY_DEPARTMENT_IN_USE"
  | "INVENTORY_CATEGORY_IN_USE"
  | "INVENTORY_CATEGORY_TREE_INVALID"
  | "INVENTORY_CATEGORY_TYPE_LOCKED"
  | "INVENTORY_BRAND_IN_USE"
  | "INVENTORY_PRODUCT_TYPE_IN_USE"
  | "INVENTORY_ATTRIBUTE_IN_USE"
  | "INVENTORY_ATTRIBUTE_TYPE_LOCKED"
  | "INVENTORY_ATTRIBUTE_VALUE_IN_USE"
  | "INVENTORY_ATTRIBUTE_VALUE_INVALID"
  | "PERMISSION_DENIED"
  | "VALIDATION_ERROR"
  | "NOT_FOUND";

interface ApiErrorShape {
  response?: {
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
  error?: { code?: string; details?: ApiErrorDetails };
}

/**
 * The `error.code` from a rejection.
 *
 * Reads the Axios shape and the fixture shape, so every error branch is
 * exercised under fixtures rather than first meeting real data at the cutover.
 */
export function taxonomyErrorCode(
  error: unknown,
): TaxonomyErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  const code = shape?.response?.data?.error?.code ?? shape?.error?.code;
  return code as TaxonomyErrorCode | undefined;
}

export function taxonomyErrorDetails(
  error: unknown,
): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details ?? shape?.error?.details;
}

/** Builds a rejection in the envelope's shape — used by the fixture server. */
export function TAXONOMY_ERROR(
  code: TaxonomyErrorCode,
  details: ApiErrorDetails = {},
): Error & ApiErrorShape {
  const error = new Error(code) as Error & ApiErrorShape;
  error.error = { code, details };
  return error;
}

/**
 * The sentence for a failed write.
 *
 * `*_IN_USE` is deliberately **not** in here: a 409 is a blocking dialog naming
 * what still references the row, not a one-line message. `IN_USE_BLOCKERS`
 * feeds that dialog.
 */
export function taxonomyRefusalFor(error: unknown): string {
  switch (taxonomyErrorCode(error)) {
    case "INVENTORY_CATEGORY_TREE_INVALID":
      // Four causes share this code — department mismatch, depth > 3, a cycle,
      // self-parent — so the sentence names the rule rather than guessing which.
      return "That placement is not allowed. A category goes at most three levels deep counting everything inside it, stays in its parent's department, and cannot contain itself. One with sub-categories cannot change department — move them first.";
    case "INVENTORY_CATEGORY_TYPE_LOCKED":
      return TYPE_LOCKED_NOTE;
    case "INVENTORY_ATTRIBUTE_TYPE_LOCKED":
      return VALUE_TYPE_LOCKED_NOTE;
    case "INVENTORY_ATTRIBUTE_VALUE_INVALID":
      return "That value does not match the attribute's type.";
    case "PERMISSION_DENIED":
      // Should be unreachable: the control is hidden, not disabled.
      return "Only the store owner can do that.";
    default:
      return "That could not be saved.";
  }
}

/**
 * A refused **edit** of an attribute or a value — where a 409 `*_IN_USE` means
 * a locked field, not a blocked delete (`inventory` 1.16: `product_type` and
 * `is_variant_axis` are fixed while any value is in use; a value cannot move to
 * another attribute while in use).
 */
export function attributeEditRefusalFor(error: unknown): string {
  switch (taxonomyErrorCode(error)) {
    case "INVENTORY_ATTRIBUTE_IN_USE":
      return ATTRIBUTE_IN_USE_NOTE;
    case "INVENTORY_ATTRIBUTE_VALUE_IN_USE":
      return "Products use this value, so it cannot move to another attribute.";
    default:
      return taxonomyRefusalFor(error);
  }
}

export const ATTRIBUTE_IN_USE_NOTE =
  "Products already use this attribute's values, so its product type and whether it picks a variant are fixed.";

export const DISPLAY_AS_LABELS = {
  text: "Text",
  swatch: "Colour swatch",
} as const;

export const SWATCH_HINT =
  "Swatches show on product cards and the variant picker only when the attribute picks a variant; filters show dots for any filterable attribute.";

/** `#` and six hex digits — the server refuses `#FFF`, `rgb()` and `null`. */
export const SWATCH_HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/;
