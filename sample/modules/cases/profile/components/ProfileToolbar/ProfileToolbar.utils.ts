import type { WorkActionKind } from "../../caseView";

/**
 * Lifecycle commands in the order they can lead the toolbar. The first one a
 * status offers becomes the filled button — there is only ever one primary.
 * Note the backend has no "pause work" command: `blocked` is a status a work
 * item is put into by its tasks, not a lever on the item itself.
 */
const PRIMARY_ORDER: WorkActionKind[] = [
  "start",
  "submit_review",
  "submit_closure",
  "close",
  "reopen",
  "restore",
];

/** Commands that get their own labelled control rather than a plain button. */
const DEDICATED: ReadonlySet<WorkActionKind> = new Set([
  "assign",
  "deadline",
  "archive",
]);

export interface ToolbarActions {
  /** The one filled button, or null when the status offers no lifecycle step. */
  primary: WorkActionKind | null;
  /** Remaining lifecycle commands, rendered as quiet buttons. */
  secondary: WorkActionKind[];
  canAssign: boolean;
  canExtendDeadline: boolean;
  canArchive: boolean;
}

/** Split a status's available commands into the toolbar's control slots. */
export function splitToolbarActions(actions: WorkActionKind[]): ToolbarActions {
  const lifecycle = actions.filter((a) => !DEDICATED.has(a));
  const primary = PRIMARY_ORDER.find((a) => lifecycle.includes(a)) ?? null;

  return {
    primary,
    secondary: lifecycle.filter((a) => a !== primary),
    canAssign: actions.includes("assign"),
    canExtendDeadline: actions.includes("deadline"),
    canArchive: actions.includes("archive"),
  };
}
