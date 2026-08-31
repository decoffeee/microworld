"use client";

import Link from "next/link";

import { Anchor, Group, Text } from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import type { WorkerHealthNoticeProps } from "./WorkerHealthNotice.types";

/**
 * A quiet note that the delivery worker may not be running.
 *
 * **The question:** is anything actually being sent?
 *
 * ## Why this is a notice and not an alarm
 *
 * No endpoint reports whether the worker is alive. The only signal available is
 * an oldest-queued age that keeps climbing while nothing is delivered — which is
 * evidence, not proof: a quiet afternoon looks identical for the first few
 * minutes. Rendering a red banner off an inference would train operators to
 * ignore the one warning this system has.
 *
 * So: dimmed text, an info glyph, one sentence, and a link to the queue where
 * the claim can be checked. No colour, no badge, no count.
 *
 * ## Shown only when it applies
 *
 * Renders nothing when the worker looks fine. A permanently-present "worker: ok"
 * line is noise on every other day of the year, and it would make its own
 * absence — the thing that matters — invisible.
 */
export function WorkerHealthNotice({ worker }: WorkerHealthNoticeProps) {
  if (!worker?.suspect) return null;

  return (
    <Group gap={6} wrap="nowrap">
      <InfoIcon aria-hidden size={13} />
      <Text c="dimmed" size="xs">
        The forwarding queue&rsquo;s oldest item has been waiting{" "}
        {worker.oldestQueuedMinutes} minutes while nothing has been sent. No
        endpoint reports whether the worker is running, so this is inferred —{" "}
        <Anchor component={Link} href="/queues/forwarding" inherit>
          check the queue
        </Anchor>
        .
      </Text>
    </Group>
  );
}
