"use client";

import Link from "next/link";

import { Anchor, Button, Group, Skeleton, Stack, Text } from "@peppermint/ui";

import { Caption, Eyebrow, Figure, Mono } from "@/components";
import { formatCount } from "@/lib/format";

import { CellBar, CellSwatch } from "../cell-bar";
import { Panel } from "../panel";

import classes from "./MixPanel.module.css";
import type { MixPanelProps, MixPart } from "./MixPanel.types";

const SPLIT_CELLS = 48;
const ROW_CELLS = 36;

/**
 * What a whole is made of right now — products by status, campaigns by state.
 *
 * ## A composition, not a trend
 *
 * The overview is a signal board (`DESIGN.md` 5C) and there is no analytics
 * endpoint, so nothing here is a line over time. Each part is one more
 * `meta.count`, and the drawing answers a question the tiles cannot: *out of
 * how many?* Twenty drafts mean one thing in a catalogue of thirty and another
 * in one of three thousand.
 *
 * ## The numbers are in text, always
 *
 * Every count the bar draws is printed beside it with its word, and the total
 * leads — a share never appears without its `n`, and nothing is carried by ink
 * density alone.
 *
 * ## One state for the panel
 *
 * A whole with one part missing cannot be drawn, so the panel fails and waits
 * as one region: any part failed is "could not count" with a retry for the
 * failed parts; otherwise any part pending is the skeleton.
 */
export function MixPanel({
  title,
  href,
  linkLabel,
  unit,
  emptyNote,
  parts,
  layout = "split",
}: MixPanelProps) {
  const isError = parts.some((part) => part.count.isError);
  const isPending = parts.some((part) => part.count.isPending);
  const total = parts.reduce((sum, part) => sum + part.count.value, 0);

  const retry = () =>
    parts
      .filter((part) => part.count.isError)
      .forEach((part) => part.count.refetch());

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
            Could not count these.
          </Text>
          <Button onClick={retry} size="compact-xs" variant="default">
            Try again
          </Button>
        </Group>
      ) : isPending ? (
        <Stack aria-busy gap="sm" role="status">
          <Skeleton height={28} width={96} />
          <Skeleton height={12} />
          <Skeleton height={10} width="60%" />
        </Stack>
      ) : total === 0 ? (
        <Text c="dimmed" size="xs">
          {emptyNote}
        </Text>
      ) : (
        <Stack gap="sm">
          <Group align="baseline" gap="xs">
            <Figure className={classes.total}>{formatCount(total)}</Figure>
            <Caption>{unit}</Caption>
          </Group>
          {layout === "split" ? (
            <Split parts={parts} total={total} unit={unit} />
          ) : (
            <Rows parts={parts} total={total} />
          )}
        </Stack>
      )}
    </Panel>
  );
}

interface BodyProps {
  parts: MixPart[];
  total: number;
}

function Split({ parts, total, unit }: BodyProps & { unit: string }) {
  const sentence = parts
    .map(
      (part) => `${formatCount(part.count.value)} ${part.label.toLowerCase()}`,
    )
    .join(", ");

  return (
    <>
      <CellBar
        cells={SPLIT_CELLS}
        fluid
        label={`${sentence}, of ${formatCount(total)} ${unit}`}
        parts={parts.map((part) => ({
          value: part.count.value,
          tone: part.tone,
        }))}
      />
      <dl className={classes.legend}>
        {parts.map((part) => (
          <div className={classes.key} key={part.key}>
            <CellSwatch tone={part.tone} />
            <Eyebrow component="dt">{part.label}</Eyebrow>
            <Mono component="dd">{formatCount(part.count.value)}</Mono>
          </div>
        ))}
      </dl>
    </>
  );
}

function Rows({ parts, total }: BodyProps) {
  return (
    <dl className={classes.rows}>
      {parts.map((part) => (
        <div className={classes.row} key={part.key}>
          <Eyebrow component="dt">{part.label}</Eyebrow>
          <dd className={classes.measure}>
            <CellBar
              cells={ROW_CELLS}
              fluid
              parts={[
                { value: part.count.value, tone: "ink" },
                { value: total - part.count.value, tone: "faint" },
              ]}
            />
            <Mono className={classes.count}>
              {formatCount(part.count.value)}
            </Mono>
          </dd>
        </div>
      ))}
    </dl>
  );
}
