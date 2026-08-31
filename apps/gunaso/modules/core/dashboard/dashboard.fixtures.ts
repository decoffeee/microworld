import { SEED_COMPLAINTS } from "@/lib/fixtures";

import type {
  BacklogBucket,
  CategoryCount,
  DashboardOverview,
  DashboardRange,
  MetricSummary,
  StatusSlice,
  TodaySnapshot,
  TrendPoint,
} from "./dashboard.types";

/**
 * Stand-in data for the dashboard, until the grievance endpoints exist.
 *
 * This file is the **only** thing that gets deleted when the backend lands —
 * `dashboard.api.ts` swaps two lines and everything above it is untouched.
 *
 * Two rules it holds itself to, because placeholder-driven layout is how a
 * dashboard ships pretty and breaks on contact with production:
 *
 * 1. **Deterministic.** A seeded generator, never `Math.random()`. The same
 *    range renders the same numbers on every fetch, so a re-render is not
 *    mistaken for live movement and nothing depends on a value that moves.
 * 2. **Unflattering.** Real proportions, awkward category names, a backlog with
 *    a tail, and counts large enough that four digits and a `+12.4%` have to fit
 *    in the tile at the same time.
 */

/** Mulberry32 — small, fast, and stable across engines. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface RangeShape {
  /** Number of buckets on the trend line. */
  buckets: number;
  /** Labels the API would have formatted for the axis. */
  label: (index: number) => string;
  /** Grievances received per bucket, before noise. */
  baseVolume: number;
  seed: number;
}

const MONTHS = [
  "Sep",
  "Oct",
  "Nov",
  "Dec",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
];

const RANGE_SHAPES: Record<DashboardRange, RangeShape> = {
  "30d": {
    buckets: 30,
    label: (index) => `${index + 1}`,
    baseVolume: 46,
    seed: 30,
  },
  "90d": {
    buckets: 13,
    label: (index) => `W${index + 1}`,
    baseVolume: 305,
    seed: 90,
  },
  "12m": {
    buckets: 12,
    label: (index) => MONTHS[index] ?? `${index + 1}`,
    baseVolume: 1180,
    seed: 12,
  },
};

/**
 * A trend that rises through the window and resolves slightly behind intake —
 * the shape that makes the backlog tile true rather than decorative.
 */
function buildTrend(shape: RangeShape): TrendPoint[] {
  const random = seededRandom(shape.seed);

  return Array.from({ length: shape.buckets }, (_, index) => {
    const growth = 1 + (index / shape.buckets) * 0.38;
    const noise = 0.86 + random() * 0.3;
    const received = Math.round(shape.baseVolume * growth * noise);
    const resolved = Math.round(received * (0.74 + random() * 0.16));

    return { period: shape.label(index), received, resolved };
  });
}

function buildMetric(
  value: number,
  deltaPct: number | null,
  seed: number,
  drift: number,
): MetricSummary {
  const random = seededRandom(seed);
  const spark = Array.from({ length: 12 }, (_, index) => {
    const trend = 1 + (index / 11) * drift;
    return Math.round(value * trend * (0.9 + random() * 0.2));
  });

  return { value, deltaPct, spark };
}

const STATUS_MIX: StatusSlice[] = [
  { status: "registered", label: "Registered", count: 486 },
  { status: "in-review", label: "In review", count: 312 },
  { status: "forwarded", label: "Forwarded", count: 274 },
  { status: "unclassified", label: "Unclassified", count: 168 },
  { status: "resolved", label: "Resolved", count: 3894 },
  { status: "rejected", label: "Rejected", count: 421 },
];

const TOP_CATEGORIES: CategoryCount[] = [
  { category: "Water supply & drainage", count: 1342 },
  { category: "Roads & footpaths", count: 1108 },
  { category: "Solid waste collection", count: 764 },
  { category: "Street lighting & electricity", count: 512 },
  { category: "Land revenue & records", count: 337 },
];

const BACKLOG_AGE: BacklogBucket[] = [
  { key: "0-2d", label: "Under 2 days", count: 402, tone: "positive" },
  { key: "3-7d", label: "3–7 days", count: 361, tone: "neutral" },
  { key: "8-30d", label: "8–30 days", count: 289, tone: "warning" },
  { key: "30d+", label: "Over 30 days", count: 188, tone: "critical" },
];

/** Overall stats for one window. Only the trend and the deltas move with it. */
export function buildOverviewFixture(range: DashboardRange): DashboardOverview {
  const shape = RANGE_SHAPES[range];
  const trend = buildTrend(shape);

  return {
    range,
    generatedAt: new Date().toISOString(),
    totalGrievances: 5555,
    open: buildMetric(1240, 6.2, 101, 0.18),
    breachingSla: buildMetric(87, 14.7, 202, 0.42),
    resolutionRatePct: 78.4,
    avgDaysToResolve: buildMetric(6, -8.1, 303, -0.2),
    trend,
    statusMix: STATUS_MIX,
    topCategories: TOP_CATEGORIES,
    backlogAge: BACKLOG_AGE,
  };
}

/** Today's counters and the queue depths the quick actions are badged with. */
/**
 * The unclassified queue's depth, from the queue's own predicate.
 *
 * A registered complaint nobody has classified yet. Drafts are excluded because
 * a draft was never registered, so it cannot be waiting for classification.
 */
function countUnclassified(): number {
  return SEED_COMPLAINTS.filter(
    (complaint) =>
      complaint.classificationId === null && complaint.status !== "draft",
  ).length;
}

export function buildTodayFixture(): TodaySnapshot {
  const now = new Date();

  return {
    date: now.toISOString(),
    generatedAt: now.toISOString(),
    received: 63,
    resolved: 41,
    forwarded: 17,
    breaching: 9,
    // Nine to seventeen hundred, with the post-lunch spike an intake desk has.
    hourly: [2, 6, 11, 9, 7, 4, 12, 8, 4],
    // Each figure is the count behind the list this page links to, so a tile
    // and the screen it opens can never disagree — the one rule these numbers
    // have to keep.
    //
    // `unclassified` is derived from the same seed predicate the queue itself
    // filters on, so the two cannot drift. The other five are counted off
    // their own module's fixtures by hand, because a queue's contents are not
    // derivable from a complaint's fields: a duplicate candidate is a
    // colleague's proposal, a supplement is a transcribed phone call, and a
    // held file is a decision an administrator has not made yet. **When one of
    // those fixture sets changes, this number changes with it.** The real
    // endpoint removes the hazard entirely by counting server-side.
    queues: {
      unclassified: countUnclassified(),
      // modules/queues/candidates — four pending, one already decided.
      duplicateCandidates: 4,
      // modules/queues/supplements
      supplements: 4,
      // modules/queues/forwarding — the "needs attention" tab: gave up + retrying.
      forwardingFailed: 2,
      // modules/queues/scanning
      filesAwaitingInspection: 9,
      // modules/queues/notifications — the queued state only.
      notificationsQueued: 4,
    },
    worker: {
      oldestQueuedMinutes: 46,
      // Deliberately tripped in the fixture: the inferred-health notice is
      // otherwise unreachable without editing code, and an unexercised
      // warning is an unbuilt one.
      suspect: true,
    },
    totals: {
      duplicateGroups: 17,
      duplicateLinkedComplaints: 41,
      responsesPublished: 52,
      meanSatisfaction: 3.8,
      evidenceFiles: 312,
      evidenceReleasedOverVerdict: 2,
    },
  };
}
