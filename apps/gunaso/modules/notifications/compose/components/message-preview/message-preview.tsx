"use client";

import { Alert, Box, Stack, Text } from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import type { MessagePreviewProps } from "./message-preview.types";

/**
 * "Exactly what will be sent" — the rendered Subject and body, live.
 *
 * **The question:** if this goes out right now, what does the complainant
 * actually read?
 *
 * Rendered from the same `renderTemplate` function that produces the frozen
 * copy at queue time (`notification-compose.utils.ts`), so nothing here can
 * drift from what "Queue it" will actually freeze. **Frozen at the moment you
 * send** — editing the template afterwards does not change a message already
 * queued, and a retry re-sends these exact words, not a re-render of the
 * current template.
 */
export function MessagePreview({ subject, body }: MessagePreviewProps) {
  return (
    <Stack gap="sm">
      <Box
        p="sm"
        style={{
          background: "var(--mantine-color-gray-0)",
          border: "1px solid var(--mantine-color-default-border)",
          borderRadius: "var(--mantine-radius-sm)",
        }}
      >
        <Text fw={600} mb={4} size="sm">
          Subject: {subject || "—"}
        </Text>
        <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
          {body || "—"}
        </Text>
      </Box>

      <Alert
        color="blue"
        icon={<InfoIcon aria-hidden size={16} />}
        variant="light"
      >
        Frozen at the moment you send. Editing the template afterwards does not
        change this message, and a retry re-sends these exact words.
      </Alert>
    </Stack>
  );
}
