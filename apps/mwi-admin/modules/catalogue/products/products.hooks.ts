"use client";

import { useAppMutation } from "@peppermint/admin";
import { useQuery } from "@tanstack/react-query";

import * as api from "./products.api";
import { productsRefusalFor } from "./products.constants";
import { productKeys } from "./products.keys";

/**
 * The module's reads, and the writes that are a single click.
 *
 * ## Why the editor's Save has no hook here
 *
 * The page's one Save goes through `FormWrapper`, whose `finalSubmitFn`
 * already owns the failure notification; an always-notifying `useAppMutation`
 * inside it would report every error twice. So the save lives in
 * `products.save.ts` as a plain function over `products.api.ts`.
 *
 * What is left is what acts on the saved record at once, outside the form:
 * the list's row actions and the editor header's Publish, Archive and Delete.
 *
 * Every mutation invalidates `productKeys.detail(id)` **and**
 * `productKeys.lists()` — a status change on this record is also a change to
 * what the list row shows.
 */
/**
 * One product. `null` is `/new` before its first save — the query waits, and
 * turns on by itself once the editor has an id to ask for.
 */
export function useProduct(id: string | null) {
  return useQuery({
    queryKey: productKeys.detail(id ?? "unsaved"),
    queryFn: () => api.getProduct(id as string),
    enabled: id !== null,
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

/** The editor header's Archive button. */
export function useArchiveProduct(id: string) {
  return useAppMutation({
    mutationFn: () => api.archiveProduct(id),
    successMessage: "Product archived.",
    errorMessage: productsRefusalFor,
    invalidateKeys: invalidatesFor(id),
  });
}
