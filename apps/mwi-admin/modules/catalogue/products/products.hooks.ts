"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import * as api from "./products.api";
import { productsRefusalFor } from "./products.constants";
import { productKeys } from "./products.keys";

/**
 * The workbench's data layer — **click-triggered mutations only.**
 *
 * ## Why the tab *forms* (Basics, Specifications, Attributes, and the
 * Variant/Image/Related modals) have no hook here
 *
 * `mint-module-builder/reference/contained-multi-page.md` Step 7, verbatim:
 * *"`finalSubmitFn` already owns the failure notification — do not wrap it in
 * a second always-notifying `useAppMutation`."* Every `useAppMutation` call
 * notifies unconditionally on failure (`primitives.md`); a `FormWrapper`
 * whose `finalSubmitFn` awaits one **and** returns `{ ok: false, message }`
 * would show the error twice. So every `FormWrapper`-submitted write in this
 * module calls its `products.api.ts` function directly inside
 * `finalSubmitFn`, notifies once by hand, and invalidates by hand — see
 * `basics-tab/BasicsTab.tsx` for the pattern.
 *
 * What is left is what never goes through `FormWrapper`: the list route's
 * row actions, the workbench header's Publish/Archive/Delete, and each
 * collection tab's own Delete — see `taxonomy.hooks.ts`'s identical
 * "hooks for what no form/shell already owns" rule.
 *
 * Every mutation invalidates `productKeys.detail(id)` **and**
 * `productKeys.lists()` — a status, featured flag, or variant count change on
 * this record is also a change to what the list row shows.
 */

export function useProduct(id: string) {
  return useQuery({
    queryKey: productKeys.detail(id),
    queryFn: () => api.getProduct(id),
  });
}

function invalidatesFor(id: string) {
  return [productKeys.detail(id), productKeys.lists()];
}

export function useDeleteProduct() {
  return useAppMutation({
    mutationFn: (id: string) => api.removeProduct(id),
    successMessage: "Product deleted.",
    errorMessage: productsRefusalFor,
    invalidateKeys: [productKeys.lists()],
  });
}

/**
 * The list row's Publish/Archive — id-per-call rather than id-bound, since
 * one row menu instance serves every row.
 */
export function usePublishProductRow() {
  return useAppMutation({
    mutationFn: (id: string) => api.publishProduct(id),
    successMessage: "Product published.",
    errorMessage: productsRefusalFor,
    invalidateKeys: [productKeys.lists()],
  });
}

export function useArchiveProductRow() {
  return useAppMutation({
    mutationFn: (id: string) => api.archiveProduct(id),
    successMessage: "Product archived.",
    errorMessage: productsRefusalFor,
    invalidateKeys: [productKeys.lists()],
  });
}

/** The workbench header's Publish button. */
export function usePublishProduct(id: string) {
  return useAppMutation({
    mutationFn: () => api.publishProduct(id),
    successMessage: "Product published.",
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(id),
  });
}

/** The workbench header's Archive button. */
export function useArchiveProduct(id: string) {
  return useAppMutation({
    mutationFn: () => api.archiveProduct(id),
    successMessage: "Product archived.",
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(id),
  });
}

/**
 * The caller (`VariantsTab`) uses `mutateAsync` and branches on the raw code:
 * `INVENTORY_VARIANT_DELETE_BLOCKED` becomes a "Deactivate instead" dialog,
 * `INVENTORY_PRODUCT_PUBLISH_BLOCKED` an "Archive the product first" one.
 * `useAppMutation` still toasts the one-line `productsRefusalFor` sentence.
 *
 * A variant's bound images are deleted with it, and images ride on the
 * product detail — so invalidating the detail refetches the Images tab too.
 */
export function useDeleteVariant(productId: string) {
  return useAppMutation({
    mutationFn: (id: string) => api.removeVariant(id),
    successMessage: "Variant deleted.",
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(productId),
  });
}

/** The variant table's own "Deactivate instead" offer, and the Active switch. */
export function useSetVariantActive(productId: string) {
  return useAppMutation({
    mutationFn: (input: { id: string; is_active: boolean }) =>
      api.setVariantActive(input.id, input.is_active),
    successMessage: "Variant updated.",
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(productId),
  });
}

/** Alt-text edits and the primary radio — inline, silent on success (taxonomy's reorder pattern). */
export function useUpdateImage(productId: string) {
  return useAppMutation({
    mutationFn: (input: {
      id: string;
      values: {
        alt_text?: string;
        display_order?: number;
        is_primary?: boolean;
      };
    }) => api.updateImage(input.id, input.values),
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(productId),
  });
}

/**
 * `INVENTORY_PRODUCT_PUBLISH_BLOCKED` on this endpoint means "a published
 * product needs at least one image" — a different sentence from the publish
 * dialog's. The calling component branches on the code itself rather than
 * trusting `errorMessage`'s generic text.
 */
export function useDeleteImage(productId: string) {
  return useAppMutation({
    mutationFn: (id: string) => api.removeImage(id),
    successMessage: "Image removed.",
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(productId),
  });
}

export function useDeleteRelated(productId: string) {
  return useAppMutation({
    mutationFn: (linkId: string) => api.removeRelated(linkId),
    successMessage: "Unlinked.",
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(productId),
  });
}
