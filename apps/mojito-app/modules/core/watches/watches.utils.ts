import { formatCount } from "@/lib/format";

import { EMPTY_WATCH_FORM, QUIET_AFTER_HOURS } from "./watches.constants";
import type {
  Watch,
  WatchDetail,
  WatchFormValues,
  WatchHealth,
  WatchUsage,
} from "./watches.types";

/**
 * The readings the list and the view page take off a watch.
 *
 * All of them turn a shape into a sentence a person would say. None of them
 * decides anything — the decision is the caller's, and the reason it is split
 * out here is that the list row and the view page must not word the same fact
 * two different ways.
 */

/**
 * "Brief · 6 stories · 2 signals", with the parts that are zero left out.
 *
 * Zero-parts are dropped rather than shown as "0 signals": a list of zeroes
 * reads as a status report on things that do not exist. When everything is zero
 * the answer is "nothing yet", which is a fact worth stating — it is what makes
 * a watch safe to archive.
 */
export function usageSummary(usage: WatchUsage): string {
  const parts: string[] = [];
  if (usage.brief) parts.push("Brief");
  if (usage.stories > 0) {
    parts.push(
      `${formatCount(usage.stories)} ${plural(usage.stories, "story", "stories")}`,
    );
  }
  if (usage.signals > 0) {
    parts.push(
      `${formatCount(usage.signals)} ${plural(usage.signals, "signal", "signals")}`,
    );
  }
  return parts.length > 0 ? parts.join(" · ") : "nothing yet";
}

/**
 * What archiving this watch will do, in one sentence, naming what depends on it.
 *
 * This is the impact analysis the incumbent has no answer for: it lets a saved
 * search be deleted and leaves whoever built a report on it to find out later.
 * Reversibility is said out loud, because a confirmation that only threatens is
 * a confirmation people learn to click through.
 */
export function archiveConsequence(usage: WatchUsage): string {
  const dependents = usageSummary(usage);
  if (dependents === "nothing yet") {
    return "Collection stops. Nothing else depends on this watch yet. You can restore it from the Archived tab.";
  }
  return `Collection stops. ${dependents} keep their history and stop updating. You can restore it from the Archived tab.`;
}

/**
 * What editing this watch will affect, for the edit page's header hint.
 *
 * The same fact as `archiveConsequence`, said about a smaller act: an edit
 * changes what everything downstream counts from the next collection, and
 * nobody is told that anywhere else.
 */
export function editImpact(usage: WatchUsage): string {
  const dependents = usageSummary(usage);
  if (dependents === "nothing yet") {
    return "Nothing depends on this watch yet. Changes apply from the next collection.";
  }
  return `Feeds ${dependents}. Changing the query changes what they count from the next collection; history is kept.`;
}

/** "9 / 11" — delivering over expected. */
export function sourcesRatio(health: WatchHealth): string {
  return `${formatCount(health.sourcesDelivering)} / ${formatCount(health.sourcesExpected)}`;
}

/** How many expected sources are not delivering. Zero when all of them are. */
export function sourcesMissing(health: WatchHealth): number {
  return Math.max(0, health.sourcesExpected - health.sourcesDelivering);
}

/**
 * Hours of silence worth flagging, or `null`.
 *
 * Only an **active** watch can be quiet: a paused or archived one is silent
 * because someone decided it should be, and flagging that would be the system
 * reporting its own instruction back as a fault. A watch that has never
 * collected is not quiet either — "never" is a different fact, and the
 * Collected cell says it in that word.
 */
export function quietHours(
  watch: Watch,
  now: Date = new Date(),
): number | null {
  if (watch.status !== "active") return null;
  const last = watch.health.lastCollectedAt;
  if (!last) return null;

  const hours = Math.floor(
    (now.getTime() - new Date(last).getTime()) / 3_600_000,
  );
  return hours >= QUIET_AFTER_HOURS ? hours : null;
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/** The form values behind an existing watch, for the edit page's `initial`. */
export function toWatchFormValues(watch: WatchDetail): WatchFormValues {
  return {
    ...EMPTY_WATCH_FORM,
    name: watch.name,
    kind: watch.kind,
    windowFrom: watch.window?.from ?? null,
    windowTo: watch.window?.to ?? null,
    entityIds: watch.entities.map((entity) => entity.id),
    queryMode: watch.query.mode,
    all: watch.query.all,
    any: watch.query.any,
    none: watch.query.none,
    boolean: watch.query.boolean,
    caseMode: watch.query.caseMode,
    channels: watch.scope.channels,
    languages: watch.scope.languages,
    countries: watch.scope.countries,
  };
}

/**
 * A 404 from the detail endpoint, told apart from a request that failed.
 *
 * They need different pages: a watch that does not exist is answered with a way
 * back to the list, while a request that failed is answered with a retry. An
 * error that is neither is treated as the failure, because offering "try again"
 * on something that will never exist is the worse mistake.
 */
export function isNotFound(error: unknown): boolean {
  if (typeof error === "object" && error !== null && "status" in error) {
    if ((error as { status?: number }).status === 404) return true;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { status?: number } }).response?.status ===
      "number"
  ) {
    return (error as { response: { status: number } }).response.status === 404;
  }
  return error instanceof Error && error.message.startsWith("NOT_FOUND");
}
