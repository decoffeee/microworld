"use client";

import { ActionIcon, Anchor, Group, Text, Tooltip } from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@peppermint/ui/icons";

import { Caption, Eyebrow, Pill } from "@/components";
import { formatCompact, formatRelative } from "@/lib/format";
import {
  CHANNEL_LABEL,
  SOURCE_KIND_LABEL,
} from "@/modules/core/_shared/labels";

import { ItemSentimentControl } from "../item-sentiment-control";
import type { ItemRowProps } from "./ItemRow.types";

import classes from "./ItemRow.module.css";

const ICON_SIZE = 14;

/**
 * One document under a story.
 *
 * The title is a real external anchor with `rel="noopener noreferrer"` — the
 * item lives somewhere else, and the row's job is to get the reader there
 * without losing this page.
 *
 * **"+3 similar" is a state, not a lever.** It says the machine thinks three
 * other items are the same thing, which is context for the count above. Expanding
 * a cluster is deliberately out of scope, so the badge does not pretend to be a
 * button that would do nothing.
 *
 * Hiding is reversible and stays visible: a hidden row shown under "Show hidden"
 * is dimmed with a lever to bring it back. An item that vanished with no way to
 * find it again would make the story's counts unauditable.
 */
export function ItemRow({
  item,
  onOverride,
  onHiddenChange,
  isOverridePending,
  isHidePending,
}: ItemRowProps) {
  return (
    <li className={classes.row} data-hidden={item.hidden || undefined}>
      <div className={classes.body}>
        <Anchor
          className={classes.title}
          href={item.url}
          lang={item.language === "en" ? undefined : item.language}
          rel="noopener noreferrer"
          target="_blank"
        >
          {item.title}
          <ArrowSquareOutIcon aria-hidden size={12} />
        </Anchor>

        <Group className={classes.meta} gap="xs" wrap="wrap">
          <Eyebrow>{item.sourceName}</Eyebrow>
          <Eyebrow>{SOURCE_KIND_LABEL[item.sourceKind]}</Eyebrow>
          <Eyebrow>{CHANNEL_LABEL[item.channel]}</Eyebrow>
          <Eyebrow>{formatRelative(item.publishedAt)}</Eyebrow>
          <Eyebrow>
            {item.reach === null
              ? "no reach reported"
              : formatCompact(item.reach)}
          </Eyebrow>
        </Group>

        <Text
          c="dimmed"
          lang={item.language === "en" ? undefined : item.language}
          lineClamp={2}
          size="xs"
        >
          {item.excerpt}
        </Text>

        {item.similarCount > 0 ? (
          <div className={classes.similar}>
            <Pill>+{item.similarCount} similar</Pill>
          </div>
        ) : null}
        {item.duplicateOf ? (
          <Caption>Carried from another source&rsquo;s copy.</Caption>
        ) : null}
      </div>

      <div className={classes.control}>
        <ItemSentimentControl
          isPending={isOverridePending}
          item={item}
          onOverride={onOverride}
        />
      </div>

      <Tooltip
        label={item.hidden ? "Show in this story" : "Hide from this story"}
        position="left"
        withArrow
      >
        <ActionIcon
          aria-label={
            item.hidden ? "Show in this story" : "Hide from this story"
          }
          loading={isHidePending}
          onClick={() => onHiddenChange(!item.hidden)}
          variant="subtle"
        >
          {item.hidden ? (
            <EyeIcon size={ICON_SIZE} />
          ) : (
            <EyeSlashIcon size={ICON_SIZE} />
          )}
        </ActionIcon>
      </Tooltip>
    </li>
  );
}
