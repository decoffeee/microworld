"use client";

import { ActionIcon, CopyButton, Group, Text, Tooltip } from "@peppermint/ui";
import { CheckIcon, CopySimpleIcon } from "@peppermint/ui/icons";

import { Mono } from "@/components";

import { shortHash } from "../../backups.utils";

import type { ChecksumCellProps } from "./ChecksumCell.types";

/**
 * The first 12 characters of a SHA-256 and a button that copies all 64.
 *
 * The operator matches a copied dump to its run by name, size and hash
 * (`backups.md` → Displaying the outcome), so the copy has to be the whole
 * value — the shortened text is only for scanning.
 *
 * ### Output contract
 *
 * Empty (no checksum — queued, running, failed) renders a dash. Copied state
 * swaps the icon and the accessible name. Loading, error and permission-denied
 * are N/A: it reads a string it is handed.
 */
export function ChecksumCell({ sha256 }: ChecksumCellProps) {
  if (!sha256) return <Text fz="xs">—</Text>;

  return (
    <Group gap={4} wrap="nowrap">
      <Mono>{shortHash(sha256)}</Mono>
      <CopyButton timeout={1500} value={sha256}>
        {({ copied, copy }) => (
          <Tooltip label={copied ? "Copied" : "Copy full checksum"}>
            <ActionIcon
              aria-label={
                copied ? "Checksum copied" : "Copy the full SHA-256 checksum"
              }
              color={copied ? "gray" : undefined}
              onClick={copy}
              size="sm"
              variant="subtle"
            >
              {copied ? (
                <CheckIcon aria-hidden size={12} />
              ) : (
                <CopySimpleIcon aria-hidden size={12} />
              )}
            </ActionIcon>
          </Tooltip>
        )}
      </CopyButton>
    </Group>
  );
}
