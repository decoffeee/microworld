"use client";

import { Group, Text } from "@peppermint/ui";

import { HANDOFF_STEPS } from "../../handoff.constants";
import type { StepStripProps } from "./step-strip.types";

/**
 * Where this event sits in the five-step handoff journey.
 *
 * Read-only orientation, not navigation — none of the four inactive steps is
 * a link. A step strip that let the operator jump ahead would imply skipping
 * the confirm dialogue is possible, which it is not.
 */
export function StepStrip({ activeStep }: StepStripProps) {
  return (
    <Group gap="xs" wrap="wrap">
      {HANDOFF_STEPS.map((step) => {
        const done = step.value < activeStep;
        const now = step.value === activeStep;

        return (
          <Text
            key={step.value}
            fw={now ? 700 : 400}
            px="sm"
            py={4}
            size="xs"
            style={{
              border: "1px solid var(--mantine-color-default-border)",
              borderRadius: "var(--mantine-radius-sm)",
              background: now
                ? "var(--mantine-color-default-hover)"
                : "transparent",
            }}
            c={done || now ? undefined : "dimmed"}
          >
            {step.value} · {step.label}
          </Text>
        );
      })}
    </Group>
  );
}
