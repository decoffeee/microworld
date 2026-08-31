"use client";

import { Box, Group, Stack, Text } from "@peppermint/ui";
import {
  CheckCircleIcon,
  CircleDashedIcon,
  DotOutlineIcon,
  WarningCircleIcon,
} from "@peppermint/ui/icons";

import type {
  ComplaintStagesProps,
  PipelineStageChipProps,
  PipelineStageIconProps,
  PipelineStageState,
} from "./complaint-pipeline.types";

/**
 * The five stages, read top to bottom. **A picture, never a control.**
 *
 * The vertical half of the pipeline vocabulary — the horizontal `StepStrip`
 * shape is for tabs that need a reminder in one line, this is for a rail where
 * the operator is deciding something. Both are drawn from the same
 * `useComplaintStages`, so they cannot disagree about where a complaint is.
 *
 * Whether the stages can be *changed* is not this component's business. The
 * Overview panel wraps it in buttons; the Classification rail does not, because
 * classifying is what moves that stage and the form is right there. Keeping the
 * levers out of here is what lets the same list appear in both places without
 * the second one growing a control that does nothing.
 *
 * Output contract: pure presentation. Loading arrives as `unknown` stages and
 * an absent caption from the hook; everything else belongs to the page. N/A.
 */
export function ComplaintStages({ stages, caption }: ComplaintStagesProps) {
  return (
    <Stack gap={0}>
      <Stack component="ol" gap={0} style={LIST_RESET}>
        {stages.map((stage, index) => (
          <StageRow
            key={stage.key}
            position={index + 1}
            stage={stage}
            total={stages.length}
          />
        ))}
      </Stack>

      {caption && (
        <Stack gap={2} mt="sm">
          <Text c="dimmed" fz="xs" tt="uppercase">
            Next
          </Text>
          <Text size="sm">{caption}</Text>
        </Stack>
      )}
    </Stack>
  );
}

const LIST_RESET = { listStyle: "none", margin: 0, padding: 0 } as const;

const STATE_WORD: Record<PipelineStageState, string> = {
  done: "done",
  current: "current stage",
  pending: "not yet",
  failed: "failed",
  unknown: "still loading",
};

function StageRow({ stage, position, total }: PipelineStageChipProps) {
  const isMuted = stage.state === "pending" || stage.state === "unknown";

  return (
    <Box component="li" py={5}>
      <Group gap={8} wrap="nowrap">
        <Box aria-hidden c={isMuted ? "dimmed" : stage.color} h={16}>
          <StageIcon state={stage.state} />
        </Box>
        <Text
          aria-label={`Step ${position} of ${total}: ${stage.label}, ${STATE_WORD[stage.state]}`}
          c={isMuted ? "dimmed" : undefined}
          fw={stage.state === "current" ? 700 : 500}
          fz="sm"
        >
          {stage.label}
        </Text>
      </Group>
    </Box>
  );
}

function StageIcon({ state }: PipelineStageIconProps) {
  switch (state) {
    case "done":
      return <CheckCircleIcon size={16} weight="fill" />;
    case "current":
      return <DotOutlineIcon size={18} weight="fill" />;
    case "failed":
      return <WarningCircleIcon size={16} weight="fill" />;
    default:
      return <CircleDashedIcon size={16} />;
  }
}
