import type { StatusToneMap } from "@peppermint/admin";

import { fieldMessages, type ApiErrorDetails } from "@/lib/types";

import type { Availability, ProductStatus } from "./products.types";

/**
 * The product module's words and its error codes.
 *
 * Same shape as `taxonomy.constants.ts`: most strings exist to say something
 * the contract enforces but the screen would not otherwise reveal.
 */

export const PRODUCTS_HEADING = "Products";
export const PRODUCTS_LEAD =
  "Which products are ready to sell, and which are stuck.";

// ─── Status tones — decisions.md §1: two jobs, ink and red ───────────────────

export const PRODUCT_STATUS_TONES: StatusToneMap<ProductStatus> = {
  draft: { label: "Draft", color: "ink" },
  published: { label: "Published", color: "gray" },
  archived: { label: "Archived", color: "gray" },
};

export const AVAILABILITY_TONES: StatusToneMap<Availability> = {
  out_of_stock: { label: "Out of stock", color: "red" },
  low_stock: { label: "Low stock", color: "ink" },
  in_stock: { label: "In stock", color: "gray" },
};

// ─── New / Basics ─────────────────────────────────────────────────────────

/** `video_url`: empty, or an `https://` link of at most 500 characters. */
export const VIDEO_URL_MAX = 500;
export const VIDEO_URL_PATTERN = /^(https:\/\/\S+)?$/;
export const VIDEO_URL_DESCRIPTION =
  "Optional. An https:// link — the storefront decides how to embed it.";

/**
 * `inventory` §7: *"The category picker must offer leaves only."* A structural
 * category cannot hold products and nothing else in the response says so — see
 * `taxonomy.constants.ts`'s `STRUCTURAL_EXPLAINER` for the sibling copy.
 */
export const CATEGORY_LEAF_DESCRIPTION =
  "Only categories bound to a product type can hold products.";

/** `product_type` is auto-copied from the category — a fact, never a field. */
export function productTypeCopiedLine(typeName: string): string {
  return `Product type: ${typeName} — copied from the category.`;
}

/**
 * `inventory` §7: a category move "is refused while variants carry
 * coordinates of the old type." Shown above Save whenever `category` is dirty
 * and the product has variants with coordinates.
 */
export const CATEGORY_CHANGE_WARNING =
  "Changing the category re-copies the product type. The save will be refused while variants still carry coordinates from the old type — clear them on the Variants tab first.";

/**
 * 1.13.0: a move that changes the type **deletes the product's attribute links
 * of the old type**. Shown when the category is dirty and links exist.
 */
export const CATEGORY_CHANGE_LINKS_NOTE =
  "If this changes the product type, the attribute values set on the Attributes tab are removed and have to be set again.";

export const SLUG_CHANGE_CONFIRM_TITLE = "Change the live slug?";

// ─── Variants — the axis guard ───────────────────────────────────────────────

/**
 * `inventory` §9, verbatim: *"a variant may omit an axis … complete
 * coordinates are a client-side authoring concern for now."* Nothing on the
 * admin side will ever report a variant that is short one axis, and a
 * storefront variant picker breaks silently when it happens. Rendering one
 * required `Select` per axis (in the variant modal) is what makes this
 * structural rather than a rule someone can relax later.
 */
export const AXIS_GUARD_NOTE =
  "Every variant needs a value for each of these — the storefront's variant picker depends on it, and nothing else will ever check.";

export function axesSetCount(set: number, total: number): string {
  return `${set} of ${total} set`;
}

export const NO_AXES_NOTE =
  "This product type has no variant axes, so this product can have one variant only.";

/** `INVENTORY_VARIANT_COORDINATES_TAKEN` — including a second variant with none. */
export const VARIANT_COORDINATES_TAKEN =
  "Another variant already has that combination. A product can hold only one variant with no axis values.";

export const VARIANT_COORDINATES_INVALID =
  "One of those values is not a variant axis of this product's type, or an axis is set twice.";

export const STOCK_ON_HAND_NOTE =
  "Stock on hand changes only through the ledger.";

export const FIRST_VARIANT_DEFAULT_NOTE =
  "The first variant is always the default.";

/** `inventory` 1.13.0: a variant's bound images are deleted with it. */
export function variantDeleteConsequence(imageCount: number): string {
  const images =
    imageCount === 0
      ? "No images are attached to it."
      : `Its ${imageCount} attached ${imageCount === 1 ? "image is" : "images are"} deleted with it, files included.`;
  return `There is no restore. This removes the variant and its coordinates for good. ${images}`;
}

/** Contract SKU format — upper-case letters, digits, `.`, `_`, `-`. */
export const SKU_PATTERN = /^[A-Z0-9._-]+$/;
export const SKU_DESCRIPTION =
  "Upper-case letters, numbers, dots, hyphens and underscores. Unique across the shop, whatever the case.";

/** `INVENTORY_PRODUCT_PUBLISH_BLOCKED` on a variant PATCH / DELETE. */
export const VARIANT_LAST_ACTIVE_NOTE =
  "A published product must keep at least one active variant. Archive the product first.";

/** A delete refused for either reason: last active variant, or last images. */
export const VARIANT_DELETE_PUBLISHED_NOTE =
  "Deleting this variant would leave the published product without an active variant, or without its last images. Archive the product first.";

// ─── Specifications ───────────────────────────────────────────────────────

export const SPEC_EMPTY_STATE = "No specifications yet — add a group to start.";

export const SPEC_REPLACE_LABEL = "Replace specifications";

// ─── Attributes ───────────────────────────────────────────────────────────

export const ATTRIBUTES_REPLACE_LABEL = "Replace attributes";

export function axisAttributesNote(names: string[]): string {
  const joined = names.join(", ");
  return `${joined} ${names.length === 1 ? "is a variant axis" : "are variant axes"} — set ${names.length === 1 ? "it" : "those"} on the Variants tab.`;
}

// ─── Images ───────────────────────────────────────────────────────────────

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const IMAGE_DROPZONE_NOTE =
  "JPEG, PNG or WEBP, up to 5 MB and 40 megapixels. Camera metadata is stripped on upload.";

export const IMAGE_NO_REPLACE_NOTE =
  "The file itself is immutable — remove an image and upload a new one to replace it.";

export const IMAGE_DESCRIBE_TITLE = "Describe these images";
export const IMAGE_DESCRIBE_NOTE =
  "Alt text is required before an image can be uploaded.";

export const IMAGE_LAST_ON_PUBLISHED_NOTE =
  "A published product needs at least one image. Removing this one would leave none — archive the product first.";

// ─── Related ───────────────────────────────────────────────────────────────

export const RELATED_RELATION_LABELS: Record<"similar" | "accessory", string> =
  {
    similar: "Similar",
    accessory: "Accessory",
  };

// ─── Publish ───────────────────────────────────────────────────────────────

export const PUBLISH_REQUIREMENT_VARIANT = "1 active variant";
export const PUBLISH_REQUIREMENT_IMAGE = "1 image";

export const PUBLISH_CONSEQUENCE =
  "Publishing makes the product appear on every storefront surface at once.";

// ─── Deletes ─────────────────────────────────────────────────────────────

export const PRODUCT_DELETE_CONSEQUENCE =
  "There is no restore. A draft's image files are removed from storage too.";

// ─── Reading an error ────────────────────────────────────────────────────

/** Every code this module's endpoints emit. From the digest's Error codes table. */
export type ProductsErrorCode =
  | "INVENTORY_PRODUCT_CATEGORY_INVALID"
  | "INVENTORY_PRODUCT_DELETE_BLOCKED"
  | "INVENTORY_PRODUCT_PUBLISH_BLOCKED"
  | "INVENTORY_PRODUCT_STATUS_INVALID"
  | "INVENTORY_PRODUCT_SPEC_DUPLICATE"
  | "INVENTORY_RELATED_SELF_LINK"
  | "INVENTORY_RELATED_DUPLICATE"
  | "INVENTORY_IMAGE_VARIANT_MISMATCH"
  | "INVENTORY_VARIANT_COORDINATES_INVALID"
  | "INVENTORY_VARIANT_COORDINATES_TAKEN"
  | "INVENTORY_VARIANT_DELETE_BLOCKED"
  | "INVENTORY_CATEGORY_TYPE_LOCKED"
  | "PERMISSION_DENIED"
  | "VALIDATION_ERROR"
  | "NOT_FOUND";

interface ApiErrorShape {
  response?: {
    status?: number;
    data?: { error?: { code?: string; details?: ApiErrorDetails } };
  };
}

/** The Axios rejection's `error.code` from the `{ success: false, error }` envelope. */
export function productsErrorCode(
  error: unknown,
): ProductsErrorCode | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.code as ProductsErrorCode | undefined;
}

export function productsErrorDetails(
  error: unknown,
): ApiErrorDetails | undefined {
  const shape = error as ApiErrorShape | null | undefined;
  return shape?.response?.data?.error?.details;
}

/** The HTTP status of a rejection, or undefined for a non-HTTP failure. */
export function productsHttpStatus(error: unknown): number | undefined {
  return (error as ApiErrorShape | null | undefined)?.response?.status;
}

/**
 * The sentence for a failed write, where a one-line message is enough.
 *
 * `useAppMutation` notifies on every failure, so the codes the calling screen
 * *also* turns into a dialog (publish / delete blockers, "deactivate
 * instead") still get an accurate one-line toast here rather than a generic
 * "could not be saved". The dialog carries the deep link and the alternative.
 */
export function productsRefusalFor(error: unknown): string {
  switch (productsErrorCode(error)) {
    case "INVENTORY_PRODUCT_PUBLISH_BLOCKED":
      return "A published product needs an active variant and an image. Archive the product first, or add what is missing.";
    case "INVENTORY_PRODUCT_DELETE_BLOCKED":
      return "Only a never-published draft with no stock history, orders or reviews can be deleted.";
    case "INVENTORY_VARIANT_DELETE_BLOCKED":
      return "This variant has stock history or is referenced elsewhere. Deactivate it instead.";
    case "INVENTORY_VARIANT_COORDINATES_TAKEN":
      return VARIANT_COORDINATES_TAKEN;
    case "INVENTORY_VARIANT_COORDINATES_INVALID":
      return VARIANT_COORDINATES_INVALID;
    case "INVENTORY_PRODUCT_CATEGORY_INVALID":
      return "That category can't hold products, or the move isn't allowed for this product's type.";
    case "INVENTORY_PRODUCT_STATUS_INVALID":
      return "Someone already changed this product's status. Refresh and try again.";
    case "INVENTORY_PRODUCT_SPEC_DUPLICATE":
      return "Two rows repeat the same group and label.";
    case "INVENTORY_RELATED_SELF_LINK":
      return "A product can't be related to itself.";
    case "INVENTORY_RELATED_DUPLICATE":
      return "That product is already linked.";
    case "INVENTORY_IMAGE_VARIANT_MISMATCH":
      return "That variant belongs to a different product.";
    case "INVENTORY_CATEGORY_TYPE_LOCKED":
      return "The product type can't change once products exist in the category.";
    case "PERMISSION_DENIED":
      // Should be unreachable: the control is hidden, not disabled.
      return "Only the store owner can do that.";
    default:
      return "That could not be saved.";
  }
}

/**
 * A variant modal's save failure, or `undefined` to fall back to the server's
 * own message. A taken SKU is `VALIDATION_ERROR` with the text under
 * `details.sku`, so it is read from there rather than guessed from the code.
 */
export function variantWriteMessage(error: unknown): string | undefined {
  switch (productsErrorCode(error)) {
    case "INVENTORY_VARIANT_COORDINATES_TAKEN":
      return VARIANT_COORDINATES_TAKEN;
    case "INVENTORY_VARIANT_COORDINATES_INVALID":
      return VARIANT_COORDINATES_INVALID;
    case "INVENTORY_PRODUCT_PUBLISH_BLOCKED":
      return VARIANT_LAST_ACTIVE_NOTE;
    case "VALIDATION_ERROR": {
      const sku = fieldMessages(productsErrorDetails(error), "sku");
      return sku ? `SKU: ${sku.join(" ")}` : undefined;
    }
    default:
      return undefined;
  }
}

/**
 * `POST …/related/`: a 400 `VALIDATION_ERROR` means the body itself was bad
 * (`to_product` missing / not a UUID, unknown `relation`); a 404 means a
 * well-formed id that does not exist. Different sentences, different fixes.
 */
export function relatedWriteMessage(error: unknown): string | undefined {
  const code = productsErrorCode(error);
  if (code === "VALIDATION_ERROR") {
    return "Choose a product and a relation, then try again.";
  }
  if (code === "NOT_FOUND" || productsHttpStatus(error) === 404) {
    return "That product no longer exists. Pick another.";
  }
  if (
    code === "INVENTORY_RELATED_SELF_LINK" ||
    code === "INVENTORY_RELATED_DUPLICATE"
  ) {
    return productsRefusalFor(error);
  }
  return undefined;
}
