"use client";

import Link from "next/link";

import { SectionHeading } from "@/components";
import { Anchor, Button, Group, Skeleton, Stack, Text } from "@peppermint/ui";

import { STRIP_ROWS } from "../../overview.constants";
import type { ExceptionStripProps } from "./exception-strip.types";

/**
 * A few rows of something that needs attention, and the way through to the rest.
 *
 * ## Why the strips are not tables
 *
 * `DESIGN.md` 5C: a dashboard is **a signal board, not a wall of data.** Five
 * rows exist to tell the operator whether it is worth going, and the link takes
 * them where the real table is. Columns, sorting and paging all belong on the
 * other side of that link — putting them here would build a second, worse copy
 * of a screen that already exists.
 *
 * ## Each state is its own, and each strip fails alone
 *
 * Pending is five skeleton rows, so the page does not resize under the operator
 * as three independent queries land at three different moments. Failure is one
 * line and a retry **inside this strip** — the other two keep their rows.
 *
 * Empty takes its sentence from the caller, because the meaning is not shared:
 * an empty moderation queue is a job finished, an empty audit log a few minutes
 * after a busy morning is something to look into.
 */
export function ExceptionStrip({
  title,
  href,
  linkLabel,
  isPending,
  isError,
  retry,
  emptyNote,
  children,
}: ExceptionStripProps) {
  return (
    <Stack gap="sm">
      <SectionHeading
        aside={
          <Anchor component={Link} href={href} size="xs">
            {linkLabel}
          </Anchor>
        }
        level="h3"
        title={title}
      />

      {isError ? (
        <Group gap="sm">
          <Text c="dimmed" size="xs">
            Could not load these.
          </Text>
          <Button onClick={retry} size="compact-xs" variant="default">
            Try again
          </Button>
        </Group>
      ) : isPending ? (
        <Stack gap={6}>
          {Array.from({ length: STRIP_ROWS }, (_unused, index) => (
            <Skeleton height={14} key={index} />
          ))}
        </Stack>
      ) : children.length === 0 ? (
        <Text c="dimmed" size="xs">
          {emptyNote}
        </Text>
      ) : (
        <Stack gap={6}>{children}</Stack>
      )}
    </Stack>
  );
}
