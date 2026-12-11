"use client";

import { useMemo } from "react";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { planMove, type MoveDirection } from "@/lib/positions";

import * as api from "./taxonomy.api";
import {
  attributeKeys,
  attributeValueKeys,
  brandKeys,
  categoryKeys,
  departmentKeys,
  productTypeKeys,
} from "./taxonomy.keys";
import {
  attributeEditRefusalFor,
  taxonomyRefusalFor,
} from "./taxonomy.constants";
import { buildCategoryTree } from "./taxonomy.utils";
import type {
  AttributeFormValues,
  AttributeValueFormValues,
  Category,
  CategoryFormValues,
  CategoryNode,
} from "./taxonomy.types";

/**
 * The taxonomy's data layer.
 *
 * ## Why only three of the six resources have hooks here
 *
 * **Departments and brands do not.** Their tabs are `ModalTableShell`, and the
 * shell owns the query, all three mutations, the notifications and the cache
 * invalidation. Writing hooks for them would be rebuilding what the shell
 * already does — the exact thing CLAUDE.md's Framework Primitives section is
 * there to prevent.
 *
 * **Product types do not either**, for the same reason: the master list is a
 * `ModalTableShell` too.
 *
 * What is left is what no shell covers: the **category tree** (not a table), and
 * the **attributes and values** that hang off a selected product type.
 *
 * ## Every list is unpaginated, so none of these takes a page
 *
 * Six unpaginated endpoints, so there is no `listParams` here and no
 * `page_size`. `lib/pagination.ts` exists for the four endpoints in the whole
 * backend that *do* paginate, and none of them is in this module.
 */

/**
 * Every category, as a tree.
 *
 * The response is **flat** — `GET /inventory/categories/` returns the full tree
 * in one array, each row carrying a `parent` — so the shape is assembled in a
 * `useMemo` over the query's data rather than in a second query. It is a pure
 * transform of data React Query already owns; caching it separately would give
 * two sources of truth for one list.
 */
export function useCategoryTree(): {
  tree: CategoryNode[];
  flat: ReturnType<typeof useQuery>;
} {
  const query = useQuery({
    queryKey: categoryKeys.lists(),
    queryFn: api.listCategories,
  });

  const tree = useMemo(() => buildCategoryTree(query.data ?? []), [query.data]);

  return { tree, flat: query };
}

/** Every department — for the tree's grouping and the category form's picker. */
export function useDepartments() {
  return useQuery({
    queryKey: departmentKeys.lists(),
    queryFn: api.listDepartments,
  });
}

/** Every product type — for the master list and the category form's picker. */
export function useProductTypes() {
  return useQuery({
    queryKey: productTypeKeys.lists(),
    queryFn: api.listProductTypes,
  });
}

/** Every brand. Used by Phase 4's product form as well as the brands tab. */
export function useBrands() {
  return useQuery({
    queryKey: brandKeys.lists(),
    queryFn: api.listBrands,
  });
}

/**
 * One product type's attributes.
 *
 * The filter is **in the query key**, so switching the selected type on the way
 * back is a cache hit rather than a refetch — which is what makes the
 * master-detail feel like one screen instead of two.
 *
 * `enabled` off the id, because there is no type selected on first paint and
 * `?product_type=` with an empty value would return every attribute in the shop.
 */
export function useAttributes(productTypeId: string | null) {
  return useQuery({
    queryKey: attributeKeys.list({ product_type: productTypeId }),
    queryFn: () => api.listAttributes(productTypeId as string),
    enabled: Boolean(productTypeId),
  });
}

/** One attribute's values. Same filter-in-the-key and `enabled` reasoning. */
export function useAttributeValues(attributeId: string | null) {
  return useQuery({
    queryKey: attributeValueKeys.list({ attribute: attributeId }),
    queryFn: () => api.listAttributeValues(attributeId as string),
    enabled: Boolean(attributeId),
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────
//
// Each passes `errorMessage: taxonomyRefusalFor` so the notification carries the
// domain's own sentence rather than the app-wide fallback — `core` §3's warning
// that an app may replace a global code, applied.
//
// `*_IN_USE` is deliberately not in that table: a 409 is a blocking dialog
// naming what still references the row, which the calling screen raises.

export function useCreateCategory() {
  return useAppMutation({
    mutationFn: (values: CategoryFormValues) => api.createCategory(values),
    successMessage: "Category created.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [categoryKeys.lists()],
  });
}

/** The category header image — its own PATCH (one file per request). */
export function useSetCategoryImage() {
  return useAppMutation({
    mutationFn: (input: { id: string; file: File | null }) =>
      api.setCategoryImage(input.id, input.file),
    successMessage: (_category: Category, input: { file: File | null }) =>
      input.file ? "Image saved." : "Image removed.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [categoryKeys.lists()],
  });
}

export function useUpdateCategory() {
  return useAppMutation({
    mutationFn: (input: { id: string; values: CategoryFormValues }) =>
      api.updateCategory(input.id, input.values),
    successMessage: "Category saved.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [categoryKeys.lists()],
  });
}

/**
 * Moves a category one place earlier or later among its siblings.
 *
 * ## Buttons, not drag
 *
 * The owner's decision of 2026-12-10 (`lib/positions.ts`): positioned lists
 * move with explicit controls. It matters more here than elsewhere. The root
 * categories now sit in a carousel, and a carousel swipe and an HTML5 drag
 * would be fighting over the same pointer gesture.
 *
 * ## Two fields per request, never the form shape
 *
 * `planMove` picks the swaps, and it renumbers the siblings once if their
 * `display_order` ties (a fresh import is all zeros). Each step goes out
 * through `reorderCategory`, with **`parent` and `display_order` only**.
 * Sending the whole form shape would carry a stale `product_type` from a row
 * nobody opened, and silently change that category's type.
 *
 * `siblings` must be the full sibling list in the order on screen. The tree
 * already orders it that way: `display_order`, then `name`.
 *
 * ## Silent on success, loud on failure
 *
 * There is no notification on success, because the card has already moved.
 * A failure does notify, and it reloads the tree as well as reporting. A move
 * can be several PATCHes, and one that fails half-way leaves the server with
 * an order the cache does not show.
 */
export function useMoveCategory() {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: async (input: {
      siblings: CategoryNode[];
      id: string;
      direction: MoveDirection;
    }) => {
      const parentOf = new Map(
        input.siblings.map((node) => [node.id, node.parent]),
      );
      const rows = input.siblings.map((node) => ({
        id: node.id,
        position: node.display_order,
      }));
      try {
        for (const step of planMove(rows, input.id, input.direction)) {
          await api.reorderCategory(step.id, {
            parent: parentOf.get(step.id) ?? null,
            display_order: step.position,
          });
        }
      } catch (error) {
        await queryClient.invalidateQueries({
          queryKey: categoryKeys.lists(),
        });
        throw error;
      }
    },
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [categoryKeys.lists()],
  });
}

export function useDeleteCategory() {
  return useAppMutation({
    mutationFn: (id: string) => api.removeCategory(id),
    successMessage: "Category deleted.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [categoryKeys.lists()],
  });
}

export function useCreateAttribute() {
  return useAppMutation({
    mutationFn: (values: AttributeFormValues) => api.createAttribute(values),
    successMessage: "Attribute created.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [attributeKeys.lists()],
  });
}

export function useUpdateAttribute() {
  return useAppMutation({
    mutationFn: (input: { id: string; values: AttributeFormValues }) =>
      api.updateAttribute(input.id, input.values),
    successMessage: "Attribute saved.",
    errorMessage: attributeEditRefusalFor,
    invalidateKeys: [attributeKeys.lists()],
  });
}

export function useDeleteAttribute() {
  return useAppMutation({
    mutationFn: (id: string) => api.removeAttribute(id),
    successMessage: "Attribute deleted.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [attributeKeys.lists()],
  });
}

export function useCreateAttributeValue() {
  return useAppMutation({
    mutationFn: (values: AttributeValueFormValues) =>
      api.createAttributeValue(values),
    successMessage: "Value added.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [attributeValueKeys.lists()],
  });
}

export function useUpdateAttributeValue() {
  return useAppMutation({
    mutationFn: (input: { id: string; values: AttributeValueFormValues }) =>
      api.updateAttributeValue(input.id, input.values),
    successMessage: "Value saved.",
    errorMessage: attributeEditRefusalFor,
    invalidateKeys: [attributeValueKeys.lists()],
  });
}

export function useDeleteAttributeValue() {
  return useAppMutation({
    mutationFn: (id: string) => api.removeAttributeValue(id),
    successMessage: "Value deleted.",
    errorMessage: taxonomyRefusalFor,
    invalidateKeys: [attributeValueKeys.lists()],
  });
}
