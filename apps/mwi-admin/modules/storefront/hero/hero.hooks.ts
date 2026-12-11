"use client";

import { useCallback } from "react";

import { useAppMutation } from "@peppermint/admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useMovePosition } from "@/lib/positions";

import {
  listHeroSlides,
  removeHeroSlide,
  setHeroPosition,
  setHeroPublished,
} from "./hero.api";
import { heroKeys } from "./hero.keys";
import type { HeroMoveDirection, HeroSlideAdmin } from "./hero.types";
import { heroRefusalFor } from "./hero.utils";

/**
 * The hero's data layer.
 *
 * The shell owns create, edit and its own list query; what is here is what it
 * does not: reading the list for the order cells and the header count (same key,
 * same shape, so it is one cache entry), the row menu's two acts, and the move.
 */

/** The slides, in server order. Shares its cache entry with the shell's own fetch. */
export function useHeroSlides() {
  return useQuery({ queryKey: heroKeys.lists(), queryFn: listHeroSlides });
}

/** Reloads the list — after a failed write, whose cause may be a stale list. */
export function useReloadHeroSlides() {
  const queryClient = useQueryClient();
  return useCallback(
    () => void queryClient.invalidateQueries({ queryKey: heroKeys.lists() }),
    [queryClient],
  );
}

export function useSetHeroPublished() {
  const reload = useReloadHeroSlides();
  return useAppMutation({
    mutationFn: (input: { id: string; isPublished: boolean }) =>
      setHeroPublished(input.id, input.isPublished),
    successMessage: (_slide, input) =>
      input.isPublished ? "Slide published." : "Slide unpublished.",
    errorMessage: heroRefusalFor,
    invalidateKeys: [heroKeys.lists()],
    onError: reload,
  });
}

export function useDeleteHeroSlide() {
  const reload = useReloadHeroSlides();
  return useAppMutation({
    mutationFn: (id: string) => removeHeroSlide(id),
    successMessage: "Slide deleted.",
    errorMessage: heroRefusalFor,
    invalidateKeys: [heroKeys.lists()],
    onError: reload,
  });
}

/**
 * Moves one slide a place up or down.
 *
 * `rows` is the **full list in server order** — `useMovePosition` plans the
 * swap (or the renumbering, when positions tie) against it. The list is also
 * reloaded on failure, because a half-applied swap leaves the screen out of
 * step with the server.
 */
export function useMoveHeroSlide(rows: HeroSlideAdmin[]) {
  const reload = useReloadHeroSlides();
  const mutation = useMovePosition({
    rows,
    patchPosition: setHeroPosition,
    invalidateKeys: [heroKeys.lists()],
  });

  const move = useCallback(
    (id: string, direction: HeroMoveDirection) =>
      mutation.mutate({ id, direction }, { onError: reload }),
    [mutation, reload],
  );

  return { move, pending: mutation.isPending };
}
