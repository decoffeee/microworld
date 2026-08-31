import {
  ArrowUUpLeftIcon,
  CheckCircleIcon,
  HourglassMediumIcon,
  LockSimpleIcon,
} from "@peppermint/ui/icons";
import type { MantineColor } from "@peppermint/ui";
import type { Icon } from "@peppermint/ui/icons";

import type { ComplaintStatus } from "@/modules/core/registry";

import type {
  MoveNature,
  StatusMove,
  StatusMoveDirection,
  WorkspaceTab,
} from "./workspace.types";

/** The tab bar, in reading order. Labels are the wireframe's. */
export const WORKSPACE_TABS: Array<{ value: WorkspaceTab; label: string }> = [
  { value: "overview", label: "Overview" },
  { value: "classification", label: "Classification" },
  { value: "duplicates", label: "Duplicates" },
  { value: "communications", label: "Communications" },
  { value: "attachments", label: "Attachments" },
  { value: "forwarding", label: "Forwarding" },
  { value: "history", label: "History" },
];

/** `overview` is the segment-less route; the rest are path segments. */
export function tabHref(complaintId: string, tab: WorkspaceTab): string {
  return tab === "overview"
    ? `/complaints/${complaintId}`
    : `/complaints/${complaintId}/${tab}`;
}

/**
 * Statuses that are **never** offered as a manual move.
 *
 * Each is a consequence of a real SMTP conversation. Offering "mark as
 * forwarded" would let an operator claim a referral was sent when no message
 * ever left the ministry — the single worst lie this system could tell a
 * complainant.
 */
export const FORWARDING_OWNED_STATUSES: ComplaintStatus[] = [
  "ready_to_forward",
  "forwarded",
  "forwarding_failed",
];

/**
 * Statuses from which **any** move needs a recorded reason.
 *
 * Read this carefully: it is the *source* status, not the target. Moving from
 * `resolved` back into work reverses a statement already made to the
 * complainant, and moving out of `closed` reopens a matter the office said was
 * finished. Both need an explanation on the record. Moving *into* resolved does
 * not — that is the ordinary end of the work.
 */
export const REASON_REQUIRED_SOURCE_STATUSES: ComplaintStatus[] = [
  "resolved",
  "closed",
];

/**
 * The lifecycle transition map, from the UC-013 state diagram.
 *
 * Only moves an operator may make by hand. `draft` has no entry: a draft leaves
 * that state by being registered, which is its own endpoint and its own
 * irreversible dialogue, not a status change.
 */
const TRANSITIONS: Partial<Record<ComplaintStatus, ComplaintStatus[]>> = {
  registered: ["under_classification", "awaiting_manual_update", "resolved"],
  under_classification: ["awaiting_manual_update", "resolved"],
  forwarded: ["awaiting_manual_update", "resolved"],
  forwarding_failed: ["awaiting_manual_update"],
  awaiting_manual_update: ["under_classification", "resolved"],
  resolved: ["awaiting_manual_update", "reopened"],
  reopened: ["under_classification", "awaiting_manual_update", "resolved"],
  // `closed` moves only through the dedicated reopen endpoint, which is why it
  // is absent here rather than mapped to `reopened`.
};

/**
 * Which way each move goes along the lifecycle.
 *
 * A fixed table rather than a comparison of two ranks, because two of these
 * genuinely have no rank. `awaiting_manual_update` means the office is waiting
 * on someone outside it — a complaint reaches it from almost anywhere and
 * leaves it to almost anywhere, so it is neither forward nor back. `reopened`
 * is late in the enum and is unambiguously a return to work.
 *
 * The five statuses with no manual move keep an entry so the record stays
 * total; they are never read.
 */
const MOVE_DIRECTION: Record<ComplaintStatus, StatusMoveDirection> = {
  draft: "back",
  registered: "back",
  under_classification: "back",
  ready_to_forward: "advance",
  forwarded: "advance",
  forwarding_failed: "back",
  awaiting_manual_update: "hold",
  resolved: "advance",
  closed: "advance",
  reopened: "back",
};

/**
 * What each move is called, and what it does.
 *
 * **The label names the act on the complaint in front of you** — "Mark this as
 * resolved", not "Resolved". These labels are read in four places (the stage
 * panel's buttons, the registry's status menu, the header's status menu, and as
 * the confirm button of the dialog each of those opens) and in every one of
 * them the reader is choosing an action, never reading a state. A bare status
 * word blurs that line, and DESIGN.md §1.9 is exactly about not blurring it.
 *
 * The `consequence` is a plain sentence about what changes, shown **on** the
 * button and again in the confirmation — the same string, so what someone reads
 * before pressing and what they read after cannot drift.
 *
 * The six entries with an empty `consequence` are statuses that no button ever
 * offers: they are reached by doing the work (registering, classifying,
 * forwarding), not by setting them. They exist here only so the record is total.
 */
const MOVE_COPY: Record<
  ComplaintStatus,
  { label: string; consequence: string }
> = {
  draft: { label: "Draft", consequence: "" },
  registered: { label: "Registered", consequence: "" },
  under_classification: {
    label: "Send this back to classification",
    consequence: "The complaint returns to the classification work.",
  },
  ready_to_forward: { label: "Ready to forward", consequence: "" },
  forwarded: { label: "Forwarded", consequence: "" },
  forwarding_failed: { label: "Forwarding failed", consequence: "" },
  awaiting_manual_update: {
    label: "Move to awaiting update",
    consequence:
      "Records that this office is waiting on someone outside it. Nothing is running and nothing will chase it.",
  },
  resolved: {
    label: "Mark this as resolved",
    consequence:
      "States that the matter was addressed. It does not close the complaint, and it notifies nobody.",
  },
  closed: {
    label: "Close this complaint",
    consequence:
      "The complaint stops accepting work. Reopening it later is a separate, recorded act.",
  },
  reopened: {
    label: "Reopen this complaint",
    consequence:
      "Returns the complaint to work after it was resolved. The earlier resolution stays on the record.",
  },
};

/**
 * The moves legal from here, and only those.
 *
 * Derived from the map above rather than from the enum, so a status the backend
 * would refuse can never appear as a button. This is the rule the whole
 * workspace turns on: **actions are computed from state, never listed from a
 * type.**
 */
export function availableStatusMoves(current: ComplaintStatus): StatusMove[] {
  const requiresReason = REASON_REQUIRED_SOURCE_STATUSES.includes(current);

  return (TRANSITIONS[current] ?? [])
    .filter((to) => !FORWARDING_OWNED_STATUSES.includes(to))
    .map((to) => ({
      to,
      label: MOVE_COPY[to].label,
      consequence: MOVE_COPY[to].consequence,
      requiresReason,
      direction: MOVE_DIRECTION[to],
    }));
}

/** Close is its own endpoint, and always needs a reason. */
export const CLOSE_MOVE: StatusMove = {
  to: "closed",
  label: MOVE_COPY.closed.label,
  consequence: MOVE_COPY.closed.consequence,
  requiresReason: true,
  destructive: true,
  direction: MOVE_DIRECTION.closed,
};

/** Reopen is its own endpoint too, and is only offered from `closed`. */
export const REOPEN_MOVE: StatusMove = {
  to: "reopened",
  label: MOVE_COPY.reopened.label,
  consequence: MOVE_COPY.reopened.consequence,
  requiresReason: true,
  direction: MOVE_DIRECTION.reopened,
};

/**
 * What kind of act a move is, and the glyph that says so.
 *
 * Lives here rather than in either surface that draws it: the stage panel's
 * buttons and the header/registry status menu offer the same moves, and a
 * complaint must not be closed under a red lock in one place and an unmarked
 * item in the other (DESIGN.md §1.8).
 *
 * Derived from `direction` + `destructive` and **never matched off the label**.
 * The copy is `MOVE_COPY`'s to change; rewording a button must not silently
 * repaint it.
 *
 * The glyph is a second cue, never the message: every place this is drawn keeps
 * the label and the consequence sentence beside it at full contrast, so a
 * colourblind operator loses nothing (DESIGN.md Layer 4).
 */
export function moveNature(move: StatusMove): MoveNature {
  if (move.destructive) return "stop";
  if (move.direction === "back") return "return";
  if (move.direction === "hold") return "park";
  return "finish";
}

export const MOVE_NATURES: Record<
  MoveNature,
  { icon: Icon; color: MantineColor }
> = {
  finish: { icon: CheckCircleIcon, color: "teal" },
  stop: { icon: LockSimpleIcon, color: "red" },
  return: { icon: ArrowUUpLeftIcon, color: "orange" },
  park: { icon: HourglassMediumIcon, color: "blue" },
};

export const MINIMUM_REASON_LENGTH = 10;

/**
 * Every move offerable on a record, in the order they should be presented.
 *
 * The one expression the whole app agrees on, so the registry's status menu and
 * the workspace header's cannot drift apart. Already-closed is deliberately
 * excluded from "always": offering "Close" on a closed complaint is a move to
 * nowhere. A draft gets nothing — it leaves that state by being registered,
 * which is its own screen and its own irreversible dialogue.
 */
export function complaintMovesFor(
  status: ComplaintStatus,
  isDraft: boolean,
): StatusMove[] {
  if (isDraft) return [];
  if (status === "closed") return [REOPEN_MOVE];
  return [...availableStatusMoves(status), CLOSE_MOVE];
}
