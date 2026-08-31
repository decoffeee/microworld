"use client";

import type { ReactNode } from "react";
import { Box, Button, Card, Group, Stack, Text } from "@peppermint/ui";
import {
  ArrowBendUpRightIcon,
  ArrowClockwiseIcon,
  BellIcon,
  ChatCircleTextIcon,
  CopySimpleIcon,
  ShieldCheckIcon,
  TagIcon,
  TrayIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import type { QueueDepths, Tone } from "../../dashboard.types";
import { formatCount, toneColor } from "../../dashboard.utils";

// The page owns the loading choreography — see `dashboard.module.css`, Motion.
import motion from "../../dashboard.module.css";

import type { WaitingCardProps } from "./WaitingCard.types";

const ICON_SIZE = 14;

interface QueueRow {
  key: keyof QueueDepths;
  label: string;
  icon: ReactNode;
  tone: Tone;
  /** An administrator clears this one; staff can only read it. */
  readOnly?: boolean;
}

/**
 * Six queues, same six glyphs, same order as the quick-actions menu.
 *
 * The last two carry `readOnly`: an administrator decides both, and staff can
 * only read them. They are still here because they are the two queues with no
 * nav row — this card is the only place a held file or a waiting supplement
 * surfaces at all, and "the evidence will not open" has to be visible as a
 * waiting state rather than as a broken feature.
 */
const ROWS: QueueRow[] = [
  {
    key: "unclassified",
    label: "Unclassified",
    icon: <TagIcon size={ICON_SIZE} />,
    tone: "warning",
  },
  {
    key: "duplicateCandidates",
    label: "Duplicate candidates",
    icon: <CopySimpleIcon size={ICON_SIZE} />,
    tone: "neutral",
  },
  {
    key: "forwardingFailed",
    label: "Handoffs that failed",
    icon: <ArrowBendUpRightIcon size={ICON_SIZE} />,
    tone: "critical",
  },
  {
    key: "notificationsQueued",
    label: "Notifications queued",
    icon: <BellIcon size={ICON_SIZE} />,
    tone: "neutral",
  },
  {
    key: "supplements",
    label: "Supplements to review",
    icon: <ChatCircleTextIcon size={ICON_SIZE} />,
    tone: "neutral",
    readOnly: true,
  },
  {
    key: "filesAwaitingInspection",
    label: "Files awaiting inspection",
    icon: <ShieldCheckIcon size={ICON_SIZE} />,
    tone: "neutral",
    readOnly: true,
  },
];

/**
 * How deep each queue is right now.
 *
 * Deliberately **not** clickable, even though every row has an obvious
 * destination. These are facts; the levers that act on them live in the header's
 * quick-actions menu. Keeping the two apart is the state/action line DESIGN.md
 * §1.9 draws — a row that reads as a figure and behaves as a button is how an
 * operator navigates when they meant to read.
 *
 * Unlike the Today card above it, these depths are current rather than
 * today-scoped: they do not reset at midnight, which is exactly why a deep one
 * is worth seeing.
 */
export function WaitingCard({
  queues,
  loading = false,
  error = null,
  onRetry,
}: WaitingCardProps) {
  // Names the branch below so the reveal can key on it — see `BentoTile`.
  const state = loading ? "loading" : queues && !error ? "ready" : "failed";

  return (
    <Card
      className={motion.reveal}
      component="section"
      padding="md"
      radius="md"
      withBorder
    >
      <Group gap={6} mb="sm">
        <TrayIcon aria-label="Waiting" size={ICON_SIZE} />
        <Text fw={600} size="xs">
          Waiting on you
        </Text>
      </Group>

      <Box className={motion.reveal} key={state}>
        <WaitingCardBody
          error={error}
          loading={loading}
          onRetry={onRetry}
          queues={queues}
        />
      </Box>
    </Card>
  );
}

function WaitingCardBody({
  queues,
  loading,
  error,
  onRetry,
}: WaitingCardProps) {
  if (loading) {
    return (
      // One placeholder per queue, in the order the queues themselves are in,
      // so the card fills top to bottom instead of throbbing as a block.
      <Stack className={motion.stack} gap={8}>
        {ROWS.map((row) => (
          <Box className={motion.shimmer} h={18} key={row.key} />
        ))}
      </Stack>
    );
  }

  if (error || !queues) {
    return (
      <Stack align="flex-start" gap={6}>
        <Group c="red" gap={6} wrap="nowrap">
          <WarningIcon aria-label="Failed" size={ICON_SIZE} />
          <Text size="xs">Couldn&apos;t load the queue depths.</Text>
        </Group>
        {onRetry ? (
          <Button
            leftSection={<ArrowClockwiseIcon size={12} />}
            onClick={onRetry}
            size="compact-xs"
            variant="subtle"
          >
            Try again
          </Button>
        ) : null}
      </Stack>
    );
  }

  const total = ROWS.reduce((sum, row) => sum + queues[row.key], 0);

  if (total === 0) {
    return (
      <Text c="dimmed" size="xs">
        Every queue is clear. Nothing is waiting on you.
      </Text>
    );
  }

  return (
    <Stack gap={8}>
      {ROWS.map((row) => {
        const count = queues[row.key];
        // Grey the tone back out once a queue is empty — an orange zero is a
        // warning about nothing.
        const tone = count > 0 ? row.tone : "neutral";

        return (
          <Group gap={8} key={row.key} wrap="nowrap">
            <Group c={toneColor(tone)} display="flex" gap={0}>
              {row.icon}
            </Group>
            <Text c="dimmed" size="xs" style={{ flex: 1 }} truncate>
              {row.label}
              {row.readOnly ? (
                // Said in words, not encoded in a colour or an icon. An
                // operator who does not know these two are somebody else's
                // decision reads a rising number as their own backlog.
                <Text c="dimmed" component="span" fz={10}>
                  {" "}
                  · an administrator decides
                </Text>
              ) : null}
            </Text>
            <Text
              c={tone === "neutral" ? undefined : toneColor(tone)}
              fw={700}
              size="sm"
            >
              {formatCount(count)}
            </Text>
          </Group>
        );
      })}
    </Stack>
  );
}
