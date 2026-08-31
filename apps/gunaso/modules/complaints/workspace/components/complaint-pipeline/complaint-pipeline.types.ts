import type { MantineColor } from "@peppermint/ui";

import type { ComplaintRecord } from "../../workspace.types";

/** The five stages a complaint passes through, in order. */
export type PipelineStageKey =
  "registered" | "classified" | "ready" | "forwarded" | "settled";

/**
 * Where one stage stands, once the record has been read.
 *
 * `unknown` is not a nicety: the two forwarding stages are read from a separate
 * request, and drawing them as "not yet" while that request is in flight would
 * state something the app does not know.
 */
export type PipelineStageState =
  "done" | "current" | "pending" | "failed" | "unknown";

export interface PipelineStage {
  key: PipelineStageKey;
  label: string;
  state: PipelineStageState;
  color: MantineColor;
}

export interface ComplaintPipelineProps {
  complaint: ComplaintRecord;
}

export interface PipelineStripProps {
  stages: PipelineStage[];
  /** `null` while the forwarding read is in flight, and once settled. */
  nextStep: string | null;
}

export interface ComplaintStagesProps {
  stages: PipelineStage[];
  /**
   * What has to happen for the next stage. Absent while the forwarding read is
   * in flight and once the complaint is settled — there is nothing true to say
   * in either case.
   */
  caption?: string;
}

export interface PipelineStageChipProps {
  stage: PipelineStage;
  /** 1-based, so a screen reader can hear "step 3 of 5". */
  position: number;
  total: number;
}

export interface PipelineStageIconProps {
  state: PipelineStageState;
}
