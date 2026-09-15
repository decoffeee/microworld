"use client";

import Link from "next/link";

import { StatTile } from "@/components";
import { Anchor, Button, Group, Skeleton, Text } from "@peppermint/ui";

import type { CountTileProps } from "./count-tile.types";

/**
 * One figure, and what to do when there isn't one.
 *
 * ## Three states, none of which is a zero
 *
 * A dashboard tile has to keep "we haven't asked yet", "we asked and it
 * failed", and "the answer is none" visibly apart. All three would render as
 * `0` if the tile just printed `count.value`, and a confident `0` beside the
 * words "Low-stock variants" is the single most dangerous thing this page could
 * draw: it is indistinguishable from good news.
 *
 * So pending is a skeleton the size of the figure, failure is a short line with
 * its **own** retry — the other three tiles keep their numbers — and only a
 * real count renders as a number.
 *
 * **Failure is checked before pending, deliberately.** A tile whose figure is
 * three summed counts can have one part failed and another still in flight; at
 * that moment the sum can never come out right, so saying "could not count"
 * immediately is more useful than a skeleton that resolves into an error a
 * second later. The retry is what the operator wants in their hand, and
 * delaying it buys nothing.
 *
 * ## The figure is the link, when there is one
 *
 * `DESIGN.md` §1.9 keeps state and action apart, and a tile is state. The
 * number is not a button; the label under it carries the link to the rows
 * behind the figure, so the tile reads as a reading and still gets the operator
 * to the work in one click.
 */
export function CountTile({ label, count, note, href }: CountTileProps) {
  if (count.isError) {
    return (
      <StatTile
        label={label}
        note={
          <Button onClick={count.refetch} size="compact-xs" variant="default">
            Try again
          </Button>
        }
        value={
          <Text c="dimmed" size="sm">
            Could not count
          </Text>
        }
        voice="mono"
      />
    );
  }

  if (count.isPending) {
    return (
      <StatTile
        label={label}
        note={<Skeleton height={10} width={90} />}
        value={<Skeleton height={28} width={56} />}
      />
    );
  }

  return (
    <StatTile
      label={label}
      note={
        <Group gap={6} wrap="wrap">
          {note ? (
            <Text c="dimmed" size="xs">
              {note}
            </Text>
          ) : null}
          {href ? (
            <Anchor component={Link} href={href} size="xs">
              Open
            </Anchor>
          ) : null}
        </Group>
      }
      value={count.value.toLocaleString("ne-NP-u-nu-latn")}
    />
  );
}
