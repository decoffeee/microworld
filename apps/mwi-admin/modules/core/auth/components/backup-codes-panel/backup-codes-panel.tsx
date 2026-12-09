"use client";

import { useState } from "react";

import {
  Alert,
  Button,
  Checkbox,
  Code,
  CopyButton,
  Group,
  SimpleGrid,
  Stack,
  Text,
} from "@peppermint/ui";
import {
  CheckIcon,
  CopySimpleIcon,
  DownloadSimpleIcon,
  InfoIcon,
} from "@peppermint/ui/icons";

import { BACKUP_CODES_LEAD } from "../../auth.constants";
import type { BackupCodesPanelProps } from "./backup-codes-panel.types";

/**
 * The ten backup codes, **shown once** (`authenticate` 1.6.0).
 *
 * They are never returned again, so leaving this screen without them is
 * unrecoverable — hence the explicit "I've saved them" before Continue. Copy
 * and a `.txt` download are the two ways out of the browser that work on a
 * shop counter (a password manager, or a file that gets printed).
 *
 * The codes live only in this component's props: nothing writes them to
 * storage, the query cache or the URL.
 */
export function BackupCodesPanel({
  codes,
  username,
  onDone,
  doneLabel = "Continue",
  notice,
  pending,
}: BackupCodesPanelProps) {
  const [saved, setSaved] = useState(false);
  const asText = codes.join("\n");

  const download = () => {
    const body = `Microworld staff console — backup codes for ${username}\nEach code works once, in place of your authenticator.\n\n${asText}\n`;
    const url = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `microworld-backup-codes-${username}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Stack gap="md">
      {notice ? (
        <Alert
          color="ink"
          icon={<InfoIcon size={16} />}
          p="xs"
          radius="sm"
          variant="light"
        >
          <Text inherit>{notice}</Text>
        </Alert>
      ) : null}

      <Stack gap={4}>
        <Text fw={600} size="sm">
          Your backup codes
        </Text>
        <Text c="dimmed" size="xs">
          {BACKUP_CODES_LEAD}
        </Text>
      </Stack>

      <SimpleGrid
        aria-label="Backup codes"
        cols={2}
        component="ol"
        spacing="xs"
        verticalSpacing={6}
        style={{ listStyle: "none", margin: 0, padding: 0 }}
      >
        {codes.map((code) => (
          <li key={code}>
            <Code fz="sm">{code}</Code>
          </li>
        ))}
      </SimpleGrid>

      <Group gap="xs">
        <CopyButton timeout={2000} value={asText}>
          {({ copied, copy }) => (
            <Button
              leftSection={
                copied ? <CheckIcon size={14} /> : <CopySimpleIcon size={14} />
              }
              onClick={copy}
              size="xs"
              variant="default"
            >
              {copied ? "Copied" : "Copy all"}
            </Button>
          )}
        </CopyButton>
        <Button
          leftSection={<DownloadSimpleIcon size={14} />}
          onClick={download}
          size="xs"
          variant="default"
        >
          Download as .txt
        </Button>
      </Group>

      <Checkbox
        checked={saved}
        label="I've saved these codes somewhere safe"
        onChange={(event) => setSaved(event.currentTarget.checked)}
      />

      <Button disabled={!saved} loading={pending} onClick={onDone}>
        {doneLabel}
      </Button>
    </Stack>
  );
}
