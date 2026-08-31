import type { DashboardRange, GrievanceStatus } from "./dashboard.types";

/**
 * The vocabulary the page is written in — window labels and the status palette.
 *
 * Kept out of the components so a status never wears two colours or two names in
 * two tiles (DESIGN.md §1.8 — consistency is what lets an expert stop reading
 * the legend).
 */

export const RANGE_LABELS: Record<DashboardRange, string> = {
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
};

/** What a delta is measured against, per window. Shown beside every delta. */
export const RANGE_COMPARISONS: Record<DashboardRange, string> = {
  "30d": "vs previous 30 days",
  "90d": "vs previous 90 days",
  "12m": "vs previous 12 months",
};

export const RANGE_OPTIONS: { value: DashboardRange; label: string }[] = [
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" },
];

/**
 * Status colours for the mix chart.
 *
 * Categorical encoding, with two loaded exceptions: unclassified is orange
 * because it is the one slice that is also a queue someone has to empty, and
 * resolved is the only teal on the board so the settled share reads at a glance.
 */
export const STATUS_COLORS: Record<GrievanceStatus, string> = {
  unclassified: "orange.6",
  registered: "brand.6",
  "in-review": "indigo.5",
  forwarded: "violet.5",
  resolved: "teal.6",
  rejected: "gray.5",
};

/**
 * The chart entry choreography — the second beat of the page's motion.
 *
 * The cards rise into place on the wave described in `dashboard.module.css`;
 * this is what the data does once its card has arrived. A chart that only fades
 * in shows the operator a finished picture and asks them to trust it. A chart
 * that draws itself — the area sweeping left to right, the ring filling, the
 * bars extending — shows the shape being built, and the eye follows the
 * construction to the endpoint instead of hunting for it. That is the whole
 * reason charts animate on entry and figures do not.
 *
 * `begin` is a single number rather than a per-tile one because the recharts
 * animations cannot read `--stagger`: they run from JS, on mount, while the
 * wave is a CSS delay. 300ms is roughly where the earliest cards have finished
 * rising and the latest are starting to, so the draw lands inside the wave
 * everywhere on the board rather than racing it in one corner and trailing it
 * in another. The CSS-driven entries below *can* read `--stagger`, and do.
 *
 * `duration` stays inside the 520ms the rest of the page holds to (DESIGN.md
 * Layer 6 — motion is feedback, kept short). A draw-in long enough to watch is
 * a draw-in long enough to resent on the fiftieth load of the shift.
 */
export const CHART_ENTRY = {
  begin: 300,
  duration: 520,
  /** Fast out of the gate, settling at the end — a value arriving, not a slide. */
  easing: "ease-out",
} as const;
