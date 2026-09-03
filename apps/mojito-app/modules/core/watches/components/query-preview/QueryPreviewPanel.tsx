"use client";

import { Button, Group, Skeleton, Stack } from "@peppermint/ui";
import { ArrowClockwiseIcon } from "@peppermint/ui/icons";

import { Caption, Eyebrow, Figure, Mono, SectionHeading } from "@/components";
import { formatCount, formatRelative } from "@/lib/format";

import type { QueryPreviewPanelProps } from "./QueryPreviewPanel.types";

import classes from "./QueryPreviewPanel.module.css";

const SOURCE_LIMIT = 5;
const SAMPLE_LIMIT = 5;

/**
 * What this query would have collected in the last seven days.
 *
 * The check the incumbent has no answer for. Its most expensive failure is a
 * saved search nobody ever tested: it collects the wrong thing quietly for a
 * month, and every figure built on it is wrong with it. Nothing about the query
 * screen there tells you what you are about to save.
 *
 * The panel leads with the count and immediately undercuts it with the
 * independent count, because those two numbers together are the only honest
 * reading — one wire story carried by fourteen syndicators is one story. The
 * five sources and five titles are there so the operator can recognise a wrong
 * match by eye, which is faster than reasoning about a query.
 *
 * All four unhappy states render here rather than in the form: idle is a
 * sentence saying what the button does, pending keeps the panel's shape,
 * failure offers the retry, and empty says which of the two knobs to turn.
 */
export function QueryPreviewPanel({
  preview,
  isPending,
  error,
  onRetry,
}: QueryPreviewPanelProps) {
  if (isPending) {
    return (
      <div className={classes.panel}>
        <Stack aria-busy aria-label="Testing the query" gap="sm" role="status">
          <Skeleton height={28} width="45%" />
          <Skeleton height={10} width="30%" />
          <Skeleton height={64} />
        </Stack>
      </div>
    );
  }

  if (error) {
    return (
      <div className={classes.panel}>
        <Stack align="flex-start" gap="sm" role="alert">
          <Caption>{error}</Caption>
          <Button
            leftSection={<ArrowClockwiseIcon aria-hidden size={12} />}
            onClick={onRetry}
            size="compact-sm"
            variant="outline"
          >
            Try again
          </Button>
        </Stack>
      </div>
    );
  }

  if (!preview) {
    return (
      <div className={classes.panel}>
        <Caption>
          Run the test to see what this would have collected in the last seven
          days — how much, from where, and how much of it is the same story
          carried again.
        </Caption>
      </div>
    );
  }

  if (preview.items7d === 0) {
    return (
      <div className={classes.panel}>
        <Caption>
          Nothing matched in the last seven days. Loosen the query or widen the
          scope — a watch that matches nothing collects nothing, quietly.
        </Caption>
      </div>
    );
  }

  return (
    <div className={classes.panel}>
      <Stack gap="md">
        <div className={classes.headline}>
          <Figure className={classes.figure}>
            {formatCount(preview.items7d)}
          </Figure>
          <Caption>
            items in the last seven days · {formatCount(preview.independent7d)}{" "}
            from original sources
          </Caption>
        </div>

        {preview.warnings.length > 0 ? (
          <ul className={classes.warnings}>
            {preview.warnings.map((warning) => (
              <li className={classes.warning} key={warning}>
                <span aria-hidden className={classes.warningMark} />
                <Caption>{warning}</Caption>
              </li>
            ))}
          </ul>
        ) : null}

        <Stack gap="xs">
          <SectionHeading level="h3" title="Where it came from" />
          <ul className={classes.sources}>
            {preview.bySource.slice(0, SOURCE_LIMIT).map((source) => (
              <li className={classes.source} key={source.name}>
                <Caption>{source.name}</Caption>
                <Eyebrow className={classes.sourceKind}>{source.kind}</Eyebrow>
                <Mono className={classes.num}>{formatCount(source.items)}</Mono>
              </li>
            ))}
          </ul>
        </Stack>

        <Stack gap="xs">
          <SectionHeading level="h3" title="A few of the items" />
          <ul className={classes.samples}>
            {preview.sample.slice(0, SAMPLE_LIMIT).map((item) => (
              <li className={classes.sample} key={item.title}>
                <Caption>{item.title}</Caption>
                <Group gap={6} wrap="nowrap">
                  <Eyebrow className={classes.sourceKind}>
                    {item.sourceName}
                  </Eyebrow>
                  <Eyebrow className={classes.sourceKind}>
                    {formatRelative(item.publishedAt)}
                  </Eyebrow>
                </Group>
              </li>
            ))}
          </ul>
        </Stack>
      </Stack>
    </div>
  );
}
