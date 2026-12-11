"use client";

import { useCallback, useMemo } from "react";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useMovePosition } from "@/lib/positions";
import {
  categoryKeys,
  useCategoryTree,
  useDepartments,
} from "@/modules/catalogue/taxonomy";

import {
  listHomeSections,
  listShownHomeSectionIds,
  removeHomeSection,
  setHomeSectionPosition,
  setHomeSectionPublished,
} from "./home-browse.api";
import { homeSectionKeys, publicHomeSectionKeys } from "./home-browse.keys";
import type {
  HomeSectionAdmin,
  HomeSectionMoveDirection,
} from "./home-browse.types";
import {
  buildCategoryOptions,
  homeSectionRefusalFor,
} from "./home-browse.utils";

/**
 * The home Browse sections' data layer.
 *
 * The shell owns create, edit and its own list query; what is here is what it
 * does not: the list for the order cells and the header count (same key, same
 * shape, one cache entry), the storefront's public read, the category options,
 * the row menu's two acts, and the move.
 */

/** The sections, in server order. Shares its cache entry with the shell's own fetch. */
export function useHomeSections() {
  return useQuery({
    queryKey: homeSectionKeys.lists(),
    queryFn: listHomeSections,
  });
}

/**
 * The ids the storefront shows now. `data` stays `undefined` while it loads or
 * after it fails — the Storefront column then claims no "no products" cause.
 */
export function useShownHomeSectionIds() {
  return useQuery({
    queryKey: publicHomeSectionKeys.lists(),
    queryFn: listShownHomeSectionIds,
    retry: 1,
  });
}

/** Every category with its path, from the taxonomy's own cache entries. */
export function useCategoryOptions() {
  const { tree, flat } = useCategoryTree();
  const departments = useDepartments();
  const options = useMemo(
    () => buildCategoryOptions(tree, departments.data ?? []),
    [tree, departments.data],
  );
  const isLoading = flat.isLoading || departments.isLoading;
  return useMemo(() => ({ options, isLoading }), [options, isLoading]);
}

/**
 * Reloads the list and the public read — after a write, whose outcome either
 * may reflect, or after a failure whose cause may be a stale list. A refusal
 * naming the category reloads the categories too.
 */
export function useReloadHomeSections() {
  const queryClient = useQueryClient();
  return useCallback(
    (options?: { categories?: boolean }) => {
      void queryClient.invalidateQueries({ queryKey: homeSectionKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: publicHomeSectionKeys.lists(),
      });
      if (options?.categories) {
        void queryClient.invalidateQueries({ queryKey: categoryKeys.lists() });
      }
    },
    [queryClient],
  );
}

const WRITE_KEYS = [homeSectionKeys.lists(), publicHomeSectionKeys.lists()];

export function useSetHomeSectionPublished() {
  const reload = useReloadHomeSections();
  return useAppMutation({
    mutationFn: (input: { id: string; isPublished: boolean }) =>
      setHomeSectionPublished(input.id, input.isPublished),
    successMessage: (_section, input) =>
      input.isPublished
        ? "Tab published. The storefront shows it within a minute."
        : "Tab unpublished. The storefront drops it within a minute.",
    errorMessage: homeSectionRefusalFor,
    invalidateKeys: WRITE_KEYS,
    onError: () => reload(),
  });
}

export function useRemoveHomeSection() {
  const reload = useReloadHomeSections();
  return useAppMutation({
    mutationFn: (id: string) => removeHomeSection(id),
    successMessage:
      "Category unpinned. The storefront drops it within a minute.",
    errorMessage: homeSectionRefusalFor,
    invalidateKeys: WRITE_KEYS,
    onError: () => reload(),
  });
}

/**
 * Moves one section a place up or down. `rows` is the **full list in server
 * order** — `useMovePosition` plans the swap (or the renumbering of a tied
 * list) against it, and the list reloads on failure.
 */
export function useMoveHomeSection(rows: HomeSectionAdmin[]) {
  const reload = useReloadHomeSections();
  const mutation = useMovePosition({
    rows,
    patchPosition: setHomeSectionPosition,
    invalidateKeys: WRITE_KEYS,
  });

  const move = useCallback(
    (id: string, direction: HomeSectionMoveDirection) =>
      mutation.mutate({ id, direction }, { onError: () => reload() }),
    [mutation, reload],
  );

  return { move, pending: mutation.isPending };
}
