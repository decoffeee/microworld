"use client";

import { useForwardingEvents } from "../../pages/forwarding/forwarding.hooks";
import type { ComplaintRecord } from "../../workspace.types";
import type { PipelineStage } from "./complaint-pipeline.types";
import {
  nextStepFor,
  outstandingStage,
  pipelineStages,
} from "./complaint-pipeline.utils";

export interface ComplaintStagesResult {
  stages: PipelineStage[];
  /** The stage the work is sitting on, or `null` when settled or unknown. */
  outstanding: PipelineStage | null;
  /** What has to happen for the next stage, or `null` when there is nothing true to say. */
  nextStep: string | null;
}

/**
 * The five stages of one complaint, resolved against the evidence.
 *
 * The one place the forwarding read is wired to the stage calculation, so the
 * horizontal strip, the Overview stage panel and the Classification rail cannot
 * end up drawing three different journeys.
 *
 * A draft turns the read **off** rather than asking a question whose answer is
 * already known — that is what `useForwardingEvents`' `enabled` is for, and it
 * is why the three consumers no longer split themselves into a branch component
 * apiece just to avoid calling a hook.
 *
 * A read that is in flight, failed, or disabled-because-draft passes `null`
 * down, which renders the two forwarding stages as *unknown* rather than as
 * "not yet". Guessing there would state something the app does not know.
 */
export function useComplaintStages(
  complaint: ComplaintRecord | undefined,
): ComplaintStagesResult {
  const isDraft = !complaint?.publicId;
  // Takes `undefined` because a caller that guards on the complaint having
  // loaded still has to call this before its early return. The query is off
  // until there is an id, and the result is empty rather than invented.
  const { data, isPending, isError } = useForwardingEvents(
    complaint?.id ?? "",
    Boolean(complaint) && !isDraft,
  );

  if (!complaint) return { stages: [], outstanding: null, nextStep: null };

  // A draft genuinely has no handoffs, so `[]` is knowledge, not absence.
  const events = isDraft ? [] : isPending || isError ? null : (data ?? []);

  const stages = pipelineStages(
    complaint.status,
    complaint.classificationId,
    isDraft,
    events,
  );

  return {
    stages,
    outstanding: outstandingStage(stages),
    nextStep: nextStepFor(stages),
  };
}
