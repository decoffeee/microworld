import type { ComplaintStatus } from "@/modules/core/registry";

import type { ForwardingEvent } from "../../pages/forwarding/forwarding.types";
import type {
  PipelineStage,
  PipelineStageKey,
  PipelineStageState,
} from "./complaint-pipeline.types";

const STAGE_ORDER: Array<{ key: PipelineStageKey; label: string }> = [
  { key: "registered", label: "Registered" },
  { key: "classified", label: "Classified" },
  { key: "ready", label: "Ready to forward" },
  { key: "forwarded", label: "Forwarded" },
  { key: "settled", label: "Resolved" },
];

/**
 * What each stage is waiting on, read as "next: …".
 *
 * These are the sentences that turn a row of chips into an explanation. Each
 * names the screen the work lives on, because "classify it" without "on the
 * Classification tab" sends someone hunting through seven of them.
 */
const NEXT_STEP: Record<PipelineStageKey, string> = {
  registered: "Register the complaint on the registry edit screen.",
  classified: "Assign a category and a location on the Classification tab.",
  ready: "Draft a handoff and mark it ready on the Forwarding tab.",
  forwarded:
    "Preview and confirm the handoff. Delivery is what sets this stage — no button anywhere can claim it.",
  settled: "Mark the complaint resolved from the status control in the header.",
};

/** A handoff that got at least as far as being locked for preview. */
const LOCKED_EVENT_STATUSES = ["ready", "confirmed", "sent", "delivery_failed"];

/**
 * The strip's stages, resolved against one record.
 *
 * **Every stage is read off the evidence for that stage, never off the
 * status's position in an enum.** An earlier version ranked each status on the
 * happy path and marked every stage below that rank done — which drew
 * "Classified ✓ Ready to forward ✓ Forwarded ✓" over a complaint an operator
 * had moved straight from `registered` to `resolved` without ever classifying
 * or forwarding it. Several transitions legally skip stages
 * (`registered → resolved`, `registered → awaiting_manual_update`,
 * `forwarded → awaiting_manual_update`), so a rank carries no information about
 * what actually happened. The four facts below do:
 *
 * - **registered** — the complaint has a public ID.
 * - **classified** — a classification record exists (`classificationId`).
 * - **ready / forwarded** — a real forwarding event reached that state. Not the
 *   complaint's status: `awaiting_manual_update` is reachable both before and
 *   after a handoff and says nothing about whether one happened.
 * - **settled** — the status is `resolved` or `closed`.
 *
 * The consequence is a strip that can read "done, not yet, not yet, not yet,
 * done" — a complaint registered and resolved with nothing in between. That is
 * an honest picture of a real record, and it is the picture the operator needs.
 *
 * `forwardingEvents` is `null` while that read is in flight; the two forwarding
 * stages render as unknown rather than guessing, and `nextStepFor` stays quiet.
 */
export function pipelineStages(
  status: ComplaintStatus,
  classificationId: string | null,
  isDraft: boolean,
  forwardingEvents: ForwardingEvent[] | null,
): PipelineStage[] {
  const eventsKnown = forwardingEvents !== null;
  const events = forwardingEvents ?? [];

  const wasLocked = events.some((event) =>
    LOCKED_EVENT_STATUSES.includes(event.status),
  );
  const wasSent = events.some((event) => event.status === "sent");
  const deliveryFailed =
    !wasSent && events.some((event) => event.status === "delivery_failed");

  const done: Record<PipelineStageKey, boolean> = {
    registered: !isDraft,
    classified: !isDraft && classificationId !== null,
    ready: !isDraft && eventsKnown && wasLocked,
    forwarded: !isDraft && eventsKnown && wasSent,
    settled: !isDraft && (status === "resolved" || status === "closed"),
  };

  // The one stage that is neither done nor failed and comes first: the work
  // outstanding right now. A settled complaint has no current stage.
  const outstanding = STAGE_ORDER.find(
    (stage) =>
      !done[stage.key] && !(stage.key === "forwarded" && deliveryFailed),
  );

  return STAGE_ORDER.map((stage) => {
    if (stage.key === "forwarded" && deliveryFailed) {
      return { ...stage, state: "failed" as PipelineStageState, color: "red" };
    }
    if (done[stage.key]) {
      return { ...stage, state: "done" as PipelineStageState, color: "teal" };
    }
    if (!eventsKnown && (stage.key === "ready" || stage.key === "forwarded")) {
      return {
        ...stage,
        state: "unknown" as PipelineStageState,
        color: "gray",
      };
    }
    if (stage.key === outstanding?.key) {
      return {
        ...stage,
        state: "current" as PipelineStageState,
        color: "blue",
      };
    }
    return { ...stage, state: "pending" as PipelineStageState, color: "gray" };
  });
}

/**
 * The sentence under the strip: what has to happen for the next stage.
 *
 * The **first stage that is not done** — not the first `pending` one. A
 * `current` stage is precisely the work outstanding, and skipping it is how an
 * earlier version told an operator to draft a handoff for a complaint that had
 * no category on record.
 */
/**
 * The stage the work is actually sitting on — the first one not done.
 *
 * `null` once the complaint is settled, while the forwarding read is in flight,
 * or when a delivery failed (that is a stage to repair, not a stage to reach).
 * The same rule `nextStepFor` uses, exposed because the Overview stage panel
 * needs to know *which* stage to hang its gateway button on, not just what the
 * sentence says.
 */
export function outstandingStage(
  stages: PipelineStage[],
): PipelineStage | null {
  if (stages.some((stage) => stage.state === "failed")) return null;
  if (stages.some((stage) => stage.state === "unknown")) return null;

  const settled = stages.find((stage) => stage.key === "settled");
  if (settled?.state === "done") return null;

  return stages.find((stage) => stage.state !== "done") ?? null;
}

export function nextStepFor(stages: PipelineStage[]): string | null {
  if (stages.some((stage) => stage.state === "failed")) {
    return "Delivery did not succeed. Open the Forwarding tab to retry or record what happened.";
  }

  // Nothing truthful to say while the forwarding read is still in flight.
  if (stages.some((stage) => stage.state === "unknown")) return null;

  // A settled complaint is finished, whatever it skipped on the way. Asking an
  // operator to classify something already resolved would be an instruction to
  // reopen work the office has closed — the strip still shows the gap, but the
  // gap is history now, not a task.
  const settled = stages.find((stage) => stage.key === "settled");
  if (settled?.state === "done") return null;

  const next = stages.find((stage) => stage.state !== "done");
  return next ? NEXT_STEP[next.key] : null;
}
