"use client";

import { Box, Group, Paper, Stack, Text } from "@peppermint/ui";
import {
  CheckCircleIcon,
  CircleDashedIcon,
  DotOutlineIcon,
  WarningCircleIcon,
} from "@peppermint/ui/icons";

import { useComplaintStages } from "./complaint-pipeline.hooks";
import type {
  ComplaintPipelineProps,
  PipelineStageChipProps,
  PipelineStageIconProps,
  PipelineStageState,
  PipelineStripProps,
} from "./complaint-pipeline.types";

/**
 * Where this complaint stands in the office's process, and what moves it on.
 *
 * **The question:** how far has this got, and what has to happen next?
 *
 * Classification and forwarding are separate tabs, and nothing on the workspace
 * ever said how they relate or which comes first. This strip is that sentence,
 * drawn: five stages in order, each done, current, waiting or failed, with the
 * one outstanding step named underneath — including the tab it lives on,
 * because "classify it" without "on the Classification tab" sends someone
 * hunting through seven of them.
 *
 * It reports; it is never a control.
 *
 * **Every stage is read off the evidence for that stage** — see
 * `complaint-pipeline.utils.ts`. A draft asks no questions of the server; every
 * other complaint's two forwarding stages come from the handoff list, because
 * the complaint's own status cannot tell them apart (`awaiting_manual_update`
 * is reachable both before and after a handoff). React Query dedupes that read
 * against the one the Forwarding tab and the Overview handoff card already make.
 *
 * ## Output contract
 *
 * - **Empty** — a draft renders every stage waiting and asks for registration,
 *   making no request at all.
 * - **Loading** — the two forwarding stages render as *unknown* rather than as
 *   "not yet", and the "Next" line stays quiet until the read lands. Guessing
 *   here would state something the app does not know.
 * - **Request-failed** — the handoff list failing leaves those two stages
 *   unknown; the page's own failure state belongs to `WorkspaceShell`.
 * - **Read-only** — the whole component. Nothing here is pressable.
 * - **Permission-denied · archived · conflicting edits** — **N/A**; no
 *   mutation, and a soft-deleted complaint 404s before this renders.
 */
export function ComplaintPipeline({ complaint }: ComplaintPipelineProps) {
  const { stages, nextStep } = useComplaintStages(complaint);

  return <PipelineStrip nextStep={nextStep} stages={stages} />;
}

function PipelineStrip({ stages, nextStep }: PipelineStripProps) {
  return (
    <Paper p="md" radius="sm" withBorder>
      {/* A real ordered list: the five stages are a sequence, and the arrows
          that say so visually are decorative. Without this a screen reader
          hears five unrelated labelled boxes. */}
      <Group
        aria-label="Complaint progress"
        component="ol"
        gap={6}
        style={{ listStyle: "none", margin: 0, padding: 0 }}
        wrap="wrap"
      >
        {stages.map((stage, index) => (
          <Group component="li" gap={6} key={stage.key} wrap="nowrap">
            {index > 0 && (
              <Text aria-hidden c="dimmed" fz="xs">
                →
              </Text>
            )}
            <StageChip
              position={index + 1}
              stage={stage}
              total={stages.length}
            />
          </Group>
        ))}
      </Group>

      {nextStep && (
        <Stack gap={2} mt="sm">
          <Text c="dimmed" fz="xs" tt="uppercase">
            Next
          </Text>
          <Text size="sm">{nextStep}</Text>
        </Stack>
      )}
    </Paper>
  );
}

const STATE_WORD: Record<PipelineStageState, string> = {
  done: "done",
  current: "current stage",
  pending: "not yet",
  failed: "failed",
  unknown: "still loading",
};

/** One stage. Colour is paired with an icon and the state in its label. */
function StageChip({ stage, position, total }: PipelineStageChipProps) {
  const isMuted = stage.state === "pending" || stage.state === "unknown";

  return (
    <Box
      aria-label={`Step ${position} of ${total}: ${stage.label}, ${STATE_WORD[stage.state]}`}
      px={8}
      py={4}
      style={{
        border: "1px solid var(--mantine-color-default-border)",
        borderRadius: "var(--mantine-radius-sm)",
        backgroundColor: isMuted
          ? "var(--mantine-color-body)"
          : `var(--mantine-color-${stage.color}-light)`,
      }}
    >
      <Group c={stage.color} gap={5} wrap="nowrap">
        <Box aria-hidden c={isMuted ? "dimmed" : undefined}>
          <StageIcon state={stage.state} />
        </Box>
        <Text
          c={isMuted ? "dimmed" : undefined}
          fw={stage.state === "current" ? 700 : 500}
          fz="xs"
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
      return <CheckCircleIcon size={14} weight="fill" />;
    case "current":
      return <DotOutlineIcon size={16} weight="fill" />;
    case "failed":
      return <WarningCircleIcon size={14} weight="fill" />;
    default:
      return <CircleDashedIcon size={14} />;
  }
}
