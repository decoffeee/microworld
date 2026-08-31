"use client";

import type { ReactNode } from "react";

import {
  Badge,
  Card,
  Group,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@peppermint/ui";

import { CERTIFIED_CLEAN_LABEL } from "../../attachment-detail.constants";
import type { SafetyPanelProps } from "./safety-panel.types";
import { formatChecksum } from "../../attachment-detail.utils";

/**
 * The safety facts, laid out as key/value — never as one badge.
 *
 * **The question:** what, specifically, does this deployment know about this
 * file's safety, and what is only ever the uploader's word?
 *
 * "Certified clean" and "usable" are answered from two different fields on
 * purpose (`attachment.isCertifiedClean` vs `attachment.isSafe`) — a file
 * released over an infected verdict must show "no" on the first row and "no
 * — held" flips to something else entirely on the second, without the two
 * ever being read from the same source. Getting this panel to read from one
 * flag is the exact mistake this whole page exists to prevent.
 */
export function SafetyPanel({
  attachment,
  integrity,
  integrityFailed,
}: SafetyPanelProps) {
  return (
    <Card padding="md" radius="md" withBorder>
      <Title mb="sm" order={3} size="xs" tt="uppercase" c="dimmed">
        Safety
      </Title>

      <Stack gap="xs">
        <Row label="Certified clean">
          {integrity ? (
            <Badge color="gray" size="sm" variant="outline">
              {CERTIFIED_CLEAN_LABEL[integrity.scanVerdict]}
            </Badge>
          ) : (
            <SafetyValueSkeleton failed={integrityFailed} />
          )}
        </Row>

        <Row label="Usable">
          <Badge
            color={attachment.isSafe ? "gray" : "orange"}
            size="sm"
            variant={attachment.isSafe ? "outline" : "light"}
          >
            {attachment.isSafe
              ? "yes"
              : attachment.isArchived
                ? "no — archived"
                : "no — held"}
          </Badge>
        </Row>

        <Row label="Scan state">
          {integrity ? (
            <Text size="xs">{integrity.scanVerdict.replace(/_/g, " ")}</Text>
          ) : (
            <SafetyValueSkeleton failed={integrityFailed} />
          )}
        </Row>

        <Row label="Detected type">
          {integrity ? (
            <Group gap={4} wrap="nowrap">
              <Text size="xs">{integrity.detectedType}</Text>
              <Text c="dimmed" size="xs">
                (from the bytes)
              </Text>
            </Group>
          ) : (
            <SafetyValueSkeleton failed={integrityFailed} />
          )}
        </Row>

        <Row label="Declared type">
          {integrity ? (
            <Text c="dimmed" size="xs">
              {integrity.declaredType} — the uploader’s claim, kept as evidence
              only
            </Text>
          ) : (
            <SafetyValueSkeleton failed={integrityFailed} />
          )}
        </Row>

        <Row label="Checksum">
          {integrity ? (
            <Text ff="monospace" size="xs">
              {formatChecksum(integrity.checksum)}
            </Text>
          ) : (
            <SafetyValueSkeleton failed={integrityFailed} />
          )}
        </Row>
      </Stack>

      {integrity?.verdictNote ? (
        <Text c="dimmed" mt="sm" size="xs">
          {integrity.verdictNote}
        </Text>
      ) : null}
    </Card>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Group align="flex-start" gap="sm" justify="space-between" wrap="nowrap">
      <Text c="dimmed" size="xs" w={110} style={{ flexShrink: 0 }}>
        {label}
      </Text>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </Group>
  );
}

/** The integrity read's own loading/failure state — never blocks the rest of the panel. */
function SafetyValueSkeleton({ failed }: { failed: boolean }) {
  if (failed) {
    return (
      <Text c="red" size="xs">
        Could not load
      </Text>
    );
  }
  return <Skeleton height={14} width="70%" />;
}
