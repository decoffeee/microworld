"use client";

import Link from "next/link";

import { Anchor, Card, Stack, Text } from "@peppermint/ui";
import { ArrowSquareOutIcon } from "@peppermint/ui/icons";

import { CHANNEL_LABELS } from "../../supplements-queue.constants";

import type { SupplementCardProps } from "./SupplementCard.types";

const ICON_SIZE = 12;

/**
 * One transcribed message, in full.
 *
 * **The message is the content.** A table would clamp this into a cell and
 * defeat the reason the screen exists — an administrator (and, while it
 * waits, any staff member) has to be able to read exactly what was said,
 * including the part that is unflattering to the office. So the quoted text
 * is never `lineClamp`-ed, never truncated with an ellipsis, and never run
 * through any client-side filtering — see `supplements-queue.fixtures.ts` for
 * the case this is built to carry unedited.
 *
 * The provenance line is deliberately two dates, not one: `receivedAt` is
 * when the complainant actually said this, `typedAt` is when a staff member
 * finished writing it up, and the two can be days apart (UC-008). Collapsing
 * them into one date would let a Friday transcription session make five
 * messages all look like they arrived on Friday.
 *
 * No action lives on this card besides the link out. There is no approve,
 * hide, or reject control here — not disabled, **absent** — because the
 * decision belongs to an administrator in the moderation console, not to
 * whoever happens to be reading this queue.
 */
export function SupplementCard({ item }: SupplementCardProps) {
  return (
    <Card component="article" padding="md" radius="md" withBorder>
      <Stack gap="sm">
        <Text fz="sm" style={{ whiteSpace: "pre-wrap" }}>
          &ldquo;{item.text}&rdquo;
        </Text>

        <Text c="dimmed" fz="xs">
          On{" "}
          <Text component="span" ff="monospace" fz="xs" inherit>
            {item.complaintPublicId}
          </Text>{" "}
          · received {item.receivedAt.bs} by {CHANNEL_LABELS[item.channel]} ·
          typed {item.typedAt.bs} by {item.typedBy}
        </Text>

        <Anchor
          component={Link}
          fz="xs"
          href={`/complaints/${item.complaintId}/communications`}
          style={{ alignSelf: "flex-start" }}
        >
          Open the complaint <ArrowSquareOutIcon aria-hidden size={ICON_SIZE} />
        </Anchor>
      </Stack>
    </Card>
  );
}
