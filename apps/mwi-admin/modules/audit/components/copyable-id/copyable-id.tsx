"use client";

import { ActionIcon, CopyButton, Group, Tooltip } from "@peppermint/ui";
import { CheckIcon, CopySimpleIcon } from "@peppermint/ui/icons";

import { Mono } from "@/components";

import type { CopyableIdProps } from "./copyable-id.types";

/**
 * A UUID as the log actually needs it read: `entity_id` and `actor_id` are
 * opaque identifiers nobody reads character by character, but somebody does
 * paste them into a search box or a support ticket (`audit` §"Entity" column:
 * *"Mono, truncated, copyable"*). Truncated for the row, full value on the
 * copy and the tooltip — never the other way round.
 *
 * Shared between `audit.columns.tsx`'s Entity cell and the view page's
 * Context section, which is why it lives in `components/` rather than
 * inline in either.
 */
export function CopyableId({ value, truncate = 8 }: CopyableIdProps) {
  const short =
    value.length > truncate ? `${value.slice(0, truncate)}…` : value;

  return (
    <Group gap={4} wrap="nowrap">
      <Tooltip label={value} openDelay={300}>
        {/* A native element, not `Mono` directly — `Tooltip` clones its
            child and needs a ref-forwarding target, and `Mono` is a plain
            function component. */}
        <span>
          <Mono>{short}</Mono>
        </span>
      </Tooltip>
      <CopyButton timeout={1200} value={value}>
        {({ copied, copy }) => (
          <Tooltip label={copied ? "Copied" : "Copy"} withArrow>
            <ActionIcon
              aria-label={copied ? "Copied" : "Copy the full value"}
              onClick={copy}
              size="xs"
              variant="subtle"
            >
              {copied ? <CheckIcon size={12} /> : <CopySimpleIcon size={12} />}
            </ActionIcon>
          </Tooltip>
        )}
      </CopyButton>
    </Group>
  );
}
