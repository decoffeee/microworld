/**
 * Presentational maps for the cases surface, keyed to the **real** backend
 * enums (`WorkStatus`, `WorkPriority` from `@/lib/work`). Colors come from the
 * fixed design tokens; text labels come from the frozen enum label maps. This is
 * the faithful-reshape replacement for the mock `STATUS_STYLE`/`PRIORITY_STYLE`
 * (which were keyed to invented 6-state/4-level enums).
 */

import { tokens } from "@/config/design";
import type { WorkPriority, WorkStatus } from "@/lib/work";

// The token set has no amber; the mock defined it inline for attention states.
const AMBER = "rgb(176,116,20)";
const AMBER_SOFT = "rgba(176,116,20,0.12)";
const RED = "rgb(201,42,42)";
const RED_SOFT = "rgba(201,42,42,0.1)";

interface StatusStyle {
  /** Foreground for the status pill. */
  fg: string;
  /** Soft pill background. */
  bg: string;
}

/**
 * Case card surface — always plain white, never status-tinted, with a slight
 * `brand` (brand.6 = `tokens.brand`) wash bleeding in from the top-right
 * corner. Kept here so every card surface in the module stays identical.
 */
export const CARD_SURFACE = "#ffffff";
export const CARD_BRAND_WASH =
  "radial-gradient(125% 95% at 100% 0%, rgba(29,126,89,0.15) 0%, rgba(29,126,89,0.05) 34%, rgba(29,126,89,0) 66%)";

/**
 * The one corner radius for every container surface in the cases module —
 * cards, panels, tiles, rails, tables, modals. Taken from the block-view case
 * card (Mantine `md`), so nothing in the module rounds differently. Circular
 * elements (avatars, dot indicators, round icon buttons) are exempt.
 *
 * Use `SURFACE_RADIUS` on Mantine `radius` props and `SURFACE_RADIUS_PX` on raw
 * `style` / CSS `border-radius` surfaces.
 */
export const SURFACE_RADIUS = "md" as const;
export const SURFACE_RADIUS_PX = 8;

/** One entry per `WorkStatus` (9). Intent groups per work.reshape.md. */
export const STATUS_STYLE: Record<WorkStatus, StatusStyle> = {
  assignment_pending: {
    fg: tokens.blueInk,
    bg: tokens.blueSoft,
  },
  accepted: {
    fg: tokens.blueInk,
    bg: tokens.blueSoft,
  },
  in_progress: {
    fg: tokens.accentDark,
    bg: tokens.accentSoft,
  },
  blocked: {
    fg: AMBER,
    bg: AMBER_SOFT,
  },
  review_pending: {
    fg: tokens.purpleInk,
    bg: tokens.purpleSoft,
  },
  changes_requested: {
    fg: AMBER,
    bg: AMBER_SOFT,
  },
  closure_pending: {
    fg: tokens.purpleInk,
    bg: tokens.purpleSoft,
  },
  closed: {
    fg: tokens.green,
    bg: tokens.greenTint,
  },
  archived: {
    fg: tokens.muted2,
    bg: "rgba(0,0,0,0.06)",
  },
};

interface PriorityStyle {
  /** Mantine `Badge` color name (list/modal). */
  color: string;
  /** Foreground for the soft flag pill on a card. */
  fg: string;
  /** Soft flag-pill background. */
  bg: string;
}

/** One entry per `WorkPriority` (5). */
export const PRIORITY_STYLE: Record<WorkPriority, PriorityStyle> = {
  low: { color: "gray", fg: tokens.muted2, bg: "rgba(0,0,0,0.06)" },
  normal: { color: "blue", fg: tokens.blueInk, bg: tokens.blueSoft },
  high: { color: "orange", fg: tokens.accentDark, bg: tokens.accentSoft },
  urgent: { color: "red", fg: RED, bg: RED_SOFT },
  critical: { color: "red", fg: RED, bg: RED_SOFT },
};

/** Priority ordering (most urgent first) for client-side sorting. */
export const PRIORITY_RANK: Record<WorkPriority, number> = {
  critical: 0,
  urgent: 1,
  high: 2,
  normal: 3,
  low: 4,
};
