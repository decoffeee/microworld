"use client";

import { useQueryClient, type QueryKey } from "@tanstack/react-query";

import { useAppMutation } from "@peppermint/admin";

/**
 * Moving one row of a positioned list up or down — hero slides, FAQ items,
 * collections (owner decision, 2026-12-10: ↑/↓ buttons).
 *
 * ## Why this is not one request
 *
 * The content API has **no bulk reorder**: `position` is set by one PATCH per
 * record. So a move is a swap of two positions — two sequential requests.
 *
 * ## Ties
 *
 * Positions need not be unique (ties go by creation time), and a new collection
 * starts at 0, so a list can be all ties. Swapping two equal numbers changes
 * nothing. When the list is not strictly increasing, the first move therefore
 * **renumbers it** — every row whose position differs from its index gets one
 * PATCH — and the list is strictly increasing from then on. That costs up to one
 * request per row, once, which is the honest price of the missing endpoint.
 *
 * `rows` must be the **full list in server order**; a filtered or searched view
 * has gaps, so callers disable the buttons while one is active.
 *
 * ## One move at a time
 *
 * A move plans from `rows` as they were when it started. A second move begun
 * while the first's PATCHes are in flight would plan from the old order and
 * write over it — so **every row's buttons disable while `isPending`**, not
 * just the moving row's. Pass `pending={move.isPending}` to each `MoveButtons`.
 *
 * ## A failed move reloads the list
 *
 * A move is several PATCHes and can fail half-way, leaving the server with an
 * order the cache does not show. The list is invalidated on failure as well as
 * success, so the next move plans from what the server really holds.
 */

export interface Positioned {
  id: string;
  position: number;
}

export type MoveDirection = "up" | "down";

interface MoveVars {
  id: string;
  direction: MoveDirection;
}

export function useMovePosition<T extends Positioned>(options: {
  rows: T[];
  patchPosition: (id: string, position: number) => Promise<unknown>;
  invalidateKeys: QueryKey[];
}) {
  const { rows, patchPosition, invalidateKeys } = options;
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: async ({ id, direction }: MoveVars) => {
      try {
        for (const step of planMove(rows, id, direction)) {
          await patchPosition(step.id, step.position);
        }
      } catch (error) {
        // `useAppMutation` invalidates on success only; a half-applied move
        // must reload too, or the next one plans from a stale order.
        await Promise.all(
          invalidateKeys.map((queryKey) =>
            queryClient.invalidateQueries({ queryKey }),
          ),
        );
        throw error;
      }
    },
    invalidateKeys,
    errorMessage:
      "The order could not be saved. The list was reloaded — try the move again.",
  });
}

/** The PATCHes one move needs, in order. Exported for tests. */
export function planMove(
  rows: Positioned[],
  id: string,
  direction: MoveDirection,
): Positioned[] {
  const from = rows.findIndex((row) => row.id === id);
  const to = direction === "up" ? from - 1 : from + 1;
  const moving = rows[from];
  const neighbour = rows[to];
  if (!moving || !neighbour) return [];

  const strictlyIncreasing = rows.every((row, index) => {
    const previous = rows[index - 1];
    return !previous || row.position > previous.position;
  });

  if (strictlyIncreasing) {
    return [
      { id: moving.id, position: neighbour.position },
      { id: neighbour.id, position: moving.position },
    ];
  }

  const reordered = [...rows];
  reordered[from] = neighbour;
  reordered[to] = moving;
  const current = new Map(rows.map((row) => [row.id, row.position]));
  return reordered
    .map((row, index) => ({ id: row.id, position: index }))
    .filter((step) => current.get(step.id) !== step.position);
}
