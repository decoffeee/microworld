"use client";

import Link from "next/link";

import { Anchor, Button, Group, Skeleton, Stack, Text } from "@peppermint/ui";

import { STRIP_ROWS } from "../../overview.constants";
import { Panel } from "../panel";

import classes from "./ExceptionStrip.module.css";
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
 * The strip is a `Panel` — the same card as every other region of the page —
 * and its rows are a ruled list, so five lines read as five items.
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
    <Panel
      aside={
        <Anchor component={Link} href={href} size="xs">
          {linkLabel}
        </Anchor>
      }
      title={title}
    >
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
        <Stack aria-busy gap="sm" role="status">
          {Array.from({ length: STRIP_ROWS }, (_unused, index) => (
            <Skeleton height={14} key={index} />
          ))}
        </Stack>
      ) : children.length === 0 ? (
        <Text c="dimmed" size="xs">
          {emptyNote}
        </Text>
      ) : (
        <ul className={classes.rows}>
          {children.map((row, index) => (
            <li className={classes.row} key={index}>
              {row}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
