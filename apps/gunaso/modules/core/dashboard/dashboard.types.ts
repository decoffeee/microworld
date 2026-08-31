/**
 * The dashboard's data contract.
 *
 * No backend contract exists for gunaso yet (`docs/backend/` is empty), so these
 * shapes are the frontend's proposal rather than a digest of `/sync-api`. When
 * the real contract arrives, run `/sync-api gunaso dashboard` and reconcile this
 * file against it — the fetch functions in `dashboard.api.ts` are the only other
 * place that has to move.
 */

/** The grievance lifecycle. Duplicate is a flag on a record, not a status. */
export type GrievanceStatus =
  | "unclassified"
  | "registered"
  | "in-review"
  | "forwarded"
  | "resolved"
  | "rejected";

/** The window the overall stats are computed over. */
export type DashboardRange = "30d" | "90d" | "12m";

/** How a rise in a metric should be read. Presentation, never part of the DTO. */
export type MetricIntent = "higher-is-better" | "lower-is-better";

/** Severity vocabulary shared by tiles, counters, and quick actions. */
export type Tone = "neutral" | "positive" | "warning" | "critical";

/** One point on a trend line. Oldest first. */
export interface TrendPoint {
  /** Already formatted for the axis — "Mar", "12 Apr". The API owns the bucket. */
  period: string;
  received: number;
  resolved: number;
}

/** A headline number with the context needed to read it. */
export interface MetricSummary {
  value: number;
  /**
   * Change against the previous comparable window, in percent. `null` when
   * there is no baseline — a first month has no delta, and inventing one is a
   * lie the operator would act on.
   */
  deltaPct: number | null;
  /** Sparkline series over the same window, oldest first. */
  spark: number[];
}

export interface StatusSlice {
  status: GrievanceStatus;
  label: string;
  count: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

/** How long the still-open grievances have been waiting. */
export interface BacklogBucket {
  key: string;
  label: string;
  count: number;
  tone: Tone;
}

/** Everything the bento grid renders. One request. */
export interface DashboardOverview {
  range: DashboardRange;
  /** ISO timestamp the figures were computed at — rendered as data freshness. */
  generatedAt: string;
  totalGrievances: number;
  open: MetricSummary;
  breachingSla: MetricSummary;
  resolutionRatePct: number;
  avgDaysToResolve: MetricSummary;
  trend: TrendPoint[];
  statusMix: StatusSlice[];
  topCategories: CategoryCount[];
  backlogAge: BacklogBucket[];
}

/**
 * Queue depths behind the rail and the quick-actions menu. Current, not
 * today-only — a queue does not reset at midnight, which is exactly why a deep
 * one is worth seeing.
 *
 * Six, matching the six things that can actually be waiting. Two of them —
 * `supplements` and `filesAwaitingInspection` — are **not staff work**: an
 * administrator decides both, and staff can only read them. They are here
 * anyway because "the evidence will not open" has to be visible as a waiting
 * state rather than a broken feature, and because these two queues have no nav
 * row: this page is the only place they surface.
 */
export interface QueueDepths {
  unclassified: number;
  duplicateCandidates: number;
  /** Awaiting an administrator's moderation decision. Staff may read them. */
  supplements: number;
  /** Handoffs that failed — still retrying, or given up on. */
  forwardingFailed: number;
  /** Files held pending inspection. Unusable until an administrator clears them. */
  filesAwaitingInspection: number;
  notificationsQueued: number;
}

/**
 * Whether the delivery worker looks like it is running.
 *
 * **Inferred, never reported.** No endpoint says whether the worker is alive;
 * a rising oldest-queued age while nothing is sent is the only signal there is.
 * So this is a *notice*, not an alarm, and `suspect` means "worth a look",
 * never "the system is down".
 */
export interface WorkerHealth {
  /** How long the oldest queued handoff has been waiting, in minutes. */
  oldestQueuedMinutes: number;
  /** True once that age passes the threshold with nothing having been sent. */
  suspect: boolean;
}

/**
 * Figures from the modules that are not the complaint lifecycle itself.
 *
 * Each number is the count behind a list the operator can open, computed from
 * the same query as that list — which is why they always agree.
 */
export interface RegistryTotals {
  duplicateGroups: number;
  duplicateLinkedComplaints: number;
  responsesPublished: number;
  /**
   * Mean satisfaction, 1–5. `null` when nothing has been recorded — which
   * renders as an em dash and **never as zero**, because zero is a score and
   * "no feedback yet" is not.
   */
  meanSatisfaction: number | null;
  evidenceFiles: number;
  evidenceReleasedOverVerdict: number;
}

/** Everything the Today rail renders. One request. */
export interface TodaySnapshot {
  /** ISO date the snapshot covers. */
  date: string;
  /** ISO timestamp the figures were computed at. */
  generatedAt: string;
  received: number;
  resolved: number;
  forwarded: number;
  /** Grievances whose SLA expires before midnight. */
  breaching: number;
  /** Received per hour so far today, oldest first. */
  hourly: number[];
  queues: QueueDepths;
  worker: WorkerHealth;
  totals: RegistryTotals;
}
