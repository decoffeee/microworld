"use client";

import { Group, Stack, Text, Timeline } from "@peppermint/ui";
import { CheckIcon, DotOutlineIcon } from "@peppermint/ui/icons";

import { FORWARDING_STEPS } from "../../forwarding.constants";
import type { StepStripProps } from "./step-strip.types";

/**
 * The five steps of a handoff, wherever a forwarding screen shows them.
 *
 * Exported from the module barrel because `/forwarding/{eventId}/preview`,
 * `/confirm`, and `/delivery` (built separately) render the exact same steps
 * with a different `current` — one component, so the five can never drift into
 * five different orderings across routes.
 *
 * **Each step says what it is for.** The five labels alone read as an arbitrary
 * ceremony — "why is preview separate from confirm?" — and an operator who
 * cannot see the reason for a step will look for a way around it. The captions
 * are the answer, and the last one names the step that is not a step at all:
 * delivery is what a mail server did, and no button on any of these screens can
 * claim it.
 *
 * Two shapes, one order. `orientation="timeline"` is the vertical form the
 * workspace rail uses — a real `Timeline`, because these five are a sequence
 * where each step exists only because the one before it happened, and a
 * connected line says that where five separate boxes do not. `row` is the
 * horizontal strip a wide screen can carry.
 *
 * Deliberately dumb: it draws whichever step is marked `current`, and never
 * decides that for itself from a status enum. The caller (this page, or a
 * sibling route) is the one place that knows which step it is.
 *
 * Output contract: pure presentation, no data of its own — every state
 * (loading, error, empty, permission, read-only …) belongs to the page that
 * mounts this, not to this. N/A here by design.
 */
export function StepStrip({
  current,
  completed = [],
  orientation = "row",
}: StepStripProps) {
  const currentStep = FORWARDING_STEPS.find((step) => step.key === current);

  if (orientation === "timeline") {
    // Mantine highlights every item up to and including `active`. The steps
    // before the current one are genuinely behind it, so that is the right
    // shape — but the `completed` prop still drives the tick, because a
    // sibling route may arrive at step four without this tab having run.
    const activeIndex = FORWARDING_STEPS.findIndex(
      (step) => step.key === current,
    );

    return (
      <Timeline active={activeIndex} bulletSize={20} color="blue" lineWidth={2}>
        {FORWARDING_STEPS.map((step, index) => {
          const isCurrent = step.key === current;
          const isDone = completed.includes(step.key) || index < activeIndex;

          return (
            <Timeline.Item
              bullet={
                isCurrent ? (
                  <DotOutlineIcon size={14} weight="fill" />
                ) : isDone ? (
                  <CheckIcon size={11} weight="bold" />
                ) : null
              }
              key={step.key}
              title={
                <Text
                  c={isCurrent ? undefined : "dimmed"}
                  fw={isCurrent ? 700 : 500}
                  fz="sm"
                >
                  {step.label}
                </Text>
              }
            >
              {isCurrent && (
                <Text c="dimmed" fz="xs">
                  {step.caption}
                </Text>
              )}
            </Timeline.Item>
          );
        })}
      </Timeline>
    );
  }

  return (
    <Stack gap={6}>
      <Group gap={2} wrap="wrap">
        {FORWARDING_STEPS.map((step) => {
          const isCurrent = step.key === current;
          const isDone = completed.includes(step.key);

          return (
            <Text
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              fw={isCurrent ? 700 : 400}
              px="sm"
              py={6}
              size="xs"
              style={{
                border: `1px solid ${
                  isCurrent
                    ? "var(--mantine-color-blue-filled)"
                    : "var(--mantine-color-default-border)"
                }`,
                borderRadius: 4,
                backgroundColor: isCurrent
                  ? "var(--mantine-color-blue-light)"
                  : isDone
                    ? "var(--mantine-color-gray-1)"
                    : "var(--mantine-color-body)",
              }}
              c={isCurrent ? "blue" : "dimmed"}
              title={step.caption}
            >
              {step.label}
            </Text>
          );
        })}
      </Group>

      {currentStep && (
        <Text c="dimmed" size="xs">
          <strong>{currentStep.label}</strong> — {currentStep.caption}
        </Text>
      )}
    </Stack>
  );
}
