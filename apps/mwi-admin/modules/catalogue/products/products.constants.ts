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

// ─── Status tones ────────────────────────────────────────────────────────────
//
// A product's status is read at a glance down a long list, so each one has its
// own colour: live is green, unfinished is orange, retired is grey. The word
// is always in the badge too — colour is never the only signal.

export const PRODUCT_STATUS_TONES: StatusToneMap<ProductStatus> = {
  draft: { label: "Draft", color: "orange" },
  published: { label: "Published", color: "green" },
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

export const SLUG_CHANGE_CONFIRM_TITLE = "Change the live slug?";

// ─── Variants ────────────────────────────────────────────────────────────────

/** `INVENTORY_VARIANT_COORDINATES_TAKEN` — including a second variant with none. */
export const VARIANT_COORDINATES_TAKEN =
  "Another variant already has that combination. A product can hold only one variant with no axis values.";

export const VARIANT_COORDINATES_INVALID =
  "One of those values is not a variant axis of this product's type, or an axis is set twice.";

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

// ─── Images ───────────────────────────────────────────────────────────────

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_DROPZONE_NOTE =
  "JPEG, PNG or WEBP up to 5 MB go up as they are; other images, and larger ones, are converted to WEBP. Camera metadata is stripped on upload.";

export const IMAGE_NO_REPLACE_NOTE =
  "The file itself is immutable — remove an image and upload a new one to replace it.";

export const IMAGE_LAST_ON_PUBLISHED_NOTE =
  "A published product needs at least one image. Removing this one would leave none — archive the product first.";

// ─── Related ───────────────────────────────────────────────────────────────

export const RELATED_RELATION_LABELS: Record<"similar" | "accessory", string> =
  {
    similar: "Similar",
    accessory: "Accessory",
  };

// ─── Publish ───────────────────────────────────────────────────────────────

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
 * A variant row's save failure, or `undefined` to fall back to the server's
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
