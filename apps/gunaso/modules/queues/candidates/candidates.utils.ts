import { CHANNEL_LABELS } from "@/modules/core/registry";

import type { CandidateComplaintRef, ComparisonRow } from "./candidates.types";

/**
 * The two records reduced to the fields a person actually weighs, in the order
 * they weigh them: where each already sits, when it arrived, then what it says.
 *
 * This lives at the module root rather than inside the modal because the card
 * shows a two-fact preview of the same comparison. One derivation, so the
 * glance on the card can never disagree with the table it opens.
 */
export function buildComparisonRows(
  a: CandidateComplaintRef,
  b: CandidateComplaintRef,
): ComparisonRow[] {
  return [
    {
      label: "Duplicate group",
      a: a.groupCode ?? "Not in a group",
      b: b.groupCode ?? "Not in a group",
      // Both being ungrouped is not agreement about anything — only a shared
      // group is, and it means this pair is very likely already settled.
      same: sharesGroup(a, b),
    },
    {
      label: "Registered",
      a: a.registeredAtLabel ?? "Not registered",
      b: b.registeredAtLabel ?? "Not registered",
      same: null,
      note: registrationGap(a, b),
    },
    {
      label: "Days open",
      a: `${a.ageDays} days`,
      b: `${b.ageDays} days`,
      same: null,
    },
    {
      label: "Channel",
      a: CHANNEL_LABELS[a.sourceChannel],
      b: CHANNEL_LABELS[b.sourceChannel],
      same: null,
    },
    { label: "Summary", a: a.summary, b: b.summary, same: null },
  ];
}

/** Whether both records already sit in the same duplicate group. */
export function sharesGroup(
  a: CandidateComplaintRef,
  b: CandidateComplaintRef,
): boolean {
  return a.groupCode !== null && a.groupCode === b.groupCode;
}

/**
 * How far apart the two arrived, derived from `ageDays` rather than the dates.
 *
 * Both ages are counted from today, so their difference is the exact gap — and
 * it survives a BS calendar the frontend cannot do arithmetic on.
 */
export function registrationGap(
  a: CandidateComplaintRef,
  b: CandidateComplaintRef,
): string {
  const gap = Math.abs(a.ageDays - b.ageDays);
  if (gap === 0) return "same day";
  return `${gap} day${gap === 1 ? "" : "s"} apart`;
}

/**
 * The card's preview of the comparison — the two or three facts that most often
 * settle the question, so an obvious pair never needs the modal opened at all.
 *
 * Deliberately short. A preview that lists everything is the modal, rendered on
 * every row of the queue.
 */
export function buildComparisonGlance(
  a: CandidateComplaintRef,
  b: CandidateComplaintRef,
): string[] {
  const glance = [
    sharesGroup(a, b) ? `already in ${a.groupCode}` : "not yet grouped",
    registrationGap(a, b),
  ];

  // Only worth a slot when the channels differ: one incident reported through
  // two routes is the ordinary way a duplicate happens, and seeing it here
  // saves opening the modal to confirm the obvious.
  if (a.sourceChannel !== b.sourceChannel) {
    glance.push(
      `${CHANNEL_LABELS[a.sourceChannel]} / ${CHANNEL_LABELS[b.sourceChannel]}`,
    );
  }

  return glance;
}
