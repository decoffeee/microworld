"use client";

import { Group, Stack, Text, Title } from "@peppermint/ui";
import { DatabaseIcon } from "@peppermint/ui/icons";

import {
  BACKUPS_REFUSAL_BODY,
  BACKUPS_REFUSAL_TITLE,
} from "../../backups.constants";

/**
 * What an `admin` sees on `/backups`.
 *
 * All three `backups` endpoints answer an admin with 403 `PERMISSION_DENIED`,
 * and the contract says to hide the screen. The rail row is hidden by the
 * orchestrator; a bookmark or a typed URL still has to land somewhere, and it
 * is not a blank table and not a 403 toast. The screen names who *can* act.
 *
 * ### Output contract
 *
 * This is the permission-denied state for the whole module. It reads nothing
 * and fetches nothing.
 */
export function BackupsRefusal() {
  return (
    <Stack align="flex-start" gap="sm" maw={480} p="xl">
      <Group gap="xs">
        <DatabaseIcon aria-hidden size={20} />
        <Title order={2} size="h4">
          {BACKUPS_REFUSAL_TITLE}
        </Title>
      </Group>
      <Text c="dimmed" size="sm">
        {BACKUPS_REFUSAL_BODY}
      </Text>
    </Stack>
  );
}
