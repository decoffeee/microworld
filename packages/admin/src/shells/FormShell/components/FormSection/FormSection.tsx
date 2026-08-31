"use client";

import { Box, Divider, Group, Stack, Text } from "@peppermint/ui";

import type { FormSectionProps } from "./FormSection.types.js";

/**
 * One titled group of fields, separated by a rule rather than enclosed in a box.
 *
 * `Fieldset` was the obvious reach and is the wrong one for a form of any
 * length. A box around every group spends the attention budget on chrome and
 * stacks its own padding inside the shell's — and proximity plus alignment
 * already group these fields without drawing anything (DESIGN.md §1.2: remove a
 * border before you add one; white space is the primary grouping tool).
 *
 * What remains is the smallest thing that still reads as a group: a label, a
 * rule that runs the width of the form, and air above the next one. The rule is
 * a boundary, not a container — it separates without enclosing.
 *
 * Sections are siblings in a `Stack`; the gap between them is what makes them
 * distinct, so give that `Stack` a larger gap than this one uses internally.
 */
export function FormSection({
  title,
  description,
  action,
  gap = "md",
  children,
}: FormSectionProps) {
  return (
    <Stack gap={gap}>
      <Box>
        <Group align="baseline" gap="sm" justify="space-between" wrap="nowrap">
          <Text fw={600} size="sm">
            {title}
          </Text>
          {action}
        </Group>
        {description && (
          <Text c="dimmed" mt={2} size="xs">
            {description}
          </Text>
        )}
        <Divider mt="xs" />
      </Box>

      <Stack gap={gap}>{children}</Stack>
    </Stack>
  );
}
