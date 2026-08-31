"use client";

import { Box, Text } from "@peppermint/ui";

/**
 * The one sentence this whole module exists to make true: grouping keeps
 * every complaint's own record intact.
 *
 * **The question:** could an operator, arriving at this screen cold, mistake
 * what a group does for something that touches a complaint's own record?
 * This line is the answer, kept visible on every render rather than in a
 * tooltip or a first-visit dialogue that a returning operator would never
 * see again.
 *
 * Output states: N/A — static copy, no data, no interaction.
 */
export function GroupingNotice() {
  return (
    <Box
      p="sm"
      style={{
        border: "1px solid var(--mantine-color-blue-3)",
        borderRadius: "var(--mantine-radius-sm)",
        background: "var(--mantine-color-blue-0)",
      }}
    >
      <Text c="blue.9" size="xs">
        Grouping records that these complaints describe one incident. Each keeps
        its own Complaint ID, complainant, attachments, timeline and tracking
        credential — and each is still worked on its own.
      </Text>
    </Box>
  );
}
