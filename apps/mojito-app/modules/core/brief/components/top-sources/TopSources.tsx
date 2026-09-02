"use client";

import { Stack, Table, Text } from "@peppermint/ui";

import { SOURCES_HREF } from "../../brief.constants";
import { formatCompact, formatCount } from "../../brief.utils";
import { BitSplit } from "../bit-split";
import { MaybeLink } from "../maybe-link";
import { SectionHeading } from "../section-heading";

import board from "../../brief.module.css";
import classes from "./TopSources.module.css";
import type { TopSourcesProps } from "./TopSources.types";

const TONE_WIDTH = 96;

/**
 * The outlets that carried the subject in the last day, as a real table.
 *
 * Table semantics because it is tabular: five columns a screen reader should
 * be able to walk by header. A source that has gone quiet keeps its row —
 * absence is the finding — with its name greyed and a red tag saying for how
 * long, in place of a tone strip it has no items to draw.
 */
export function TopSources({ sources, meta }: TopSourcesProps) {
  const independentPct =
    meta.items === 0
      ? 0
      : Math.round((meta.independentItems / meta.items) * 100);

  return (
    <Stack component="section" gap="sm">
      <SectionHeading title="Top sources · 24h" />

      {sources.length === 0 ? (
        <p className={board.caption}>No sources delivered in the window.</p>
      ) : (
        <Table className={classes.table} verticalSpacing="xs" withRowBorders>
          <Table.Thead>
            <Table.Tr>
              <Table.Th className={board.eyebrow}>Source</Table.Th>
              <Table.Th className={board.eyebrow}>Type</Table.Th>
              <Table.Th className={[board.eyebrow, classes.num].join(" ")}>
                Items
              </Table.Th>
              <Table.Th className={[board.eyebrow, classes.num].join(" ")}>
                Reach
              </Table.Th>
              <Table.Th className={board.eyebrow}>Tone</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {sources.map((source) => {
              const quiet = source.quietHours !== null;
              return (
                <Table.Tr key={source.id}>
                  <Table.Td>
                    <Text
                      className={classes.name}
                      component="span"
                      data-quiet={quiet || undefined}
                      size="sm"
                    >
                      {source.name}
                    </Text>
                    {quiet ? (
                      <span className={classes.quietTag}>
                        Quiet {source.quietHours}h
                      </span>
                    ) : null}
                  </Table.Td>
                  <Table.Td className={classes.kind}>{source.kind}</Table.Td>
                  <Table.Td className={[board.mono, classes.num].join(" ")}>
                    {formatCount(source.items)}
                  </Table.Td>
                  <Table.Td className={[board.mono, classes.num].join(" ")}>
                    {source.reach === null ? "—" : formatCompact(source.reach)}
                  </Table.Td>
                  <Table.Td>
                    {quiet ? null : (
                      <BitSplit split={source.split} width={TONE_WIDTH} />
                    )}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      )}

      <div className={classes.foot}>
        <span className={board.eyebrow}>
          Independent originals {formatCount(meta.independentItems)} of{" "}
          {formatCount(meta.items)} · {independentPct}%
        </span>
        <MaybeLink href={SOURCES_HREF}>All sources</MaybeLink>
      </div>
    </Stack>
  );
}
