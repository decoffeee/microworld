"use client";

import { Group, Stack, Text } from "@peppermint/ui";

import { Mono } from "@/components";

import { METADATA_EMPTY_NOTE } from "../../audit.constants";
import { formatJsonValue } from "../../audit.utils";
import type { MetadataBagProps } from "./metadata-bag.types";

/**
 * `metadata` as an open key/value bag (`audit` view page's "Metadata"
 * section) — `Object.entries`, generic and `unknown`-valued, same posture as
 * `ChangesDiff`. There is no fixed schema: `audit` §Models calls it an "open,
 * non-secret bag", and an `ai` actor's provenance (`model`, `prompt_version`)
 * is the one documented example of what can show up here.
 */
export function MetadataBag({ metadata }: MetadataBagProps) {
  const entries = Object.entries(metadata);

  if (entries.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        {METADATA_EMPTY_NOTE}
      </Text>
    );
  }

  return (
    <Stack gap={6}>
      {entries.map(([key, value]) => (
        <Group align="flex-start" gap={8} key={key} wrap="nowrap">
          <Mono>{key}</Mono>
          <Text fz="xs" style={{ wordBreak: "break-word" }}>
            {formatJsonValue(value)}
          </Text>
        </Group>
      ))}
    </Stack>
  );
}
