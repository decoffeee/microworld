"use client";

import { useState } from "react";
import {
  Button,
  Group,
  Pagination,
  Skeleton,
  Stack,
  Switch,
} from "@peppermint/ui";
import { ArrowClockwiseIcon } from "@peppermint/ui/icons";

import { Caption, Eyebrow, Pill, SectionHeading } from "@/components";
import { getApiErrorMessage } from "@/lib/api";
import {
  CHANNEL_LABEL,
  POLARITY_LABEL,
  POLARITY_ORDER,
} from "@/modules/core/_shared/labels";
import type { Channel, Polarity } from "@/modules/core/_shared/media.types";
import { formatCount } from "@/lib/format";

import { ITEMS_PAGE_SIZE } from "../../../../stories.constants";
import {
  useHideItem,
  useOverrideItem,
  useStoryItems,
} from "../../../../stories.hooks";
import { ItemRow } from "../item-row";
import type { ItemListProps } from "./ItemList.types";

import classes from "./ItemList.module.css";
import page from "../../../../stories.module.css";

const SKELETON_ROWS = 5;

/**
 * The documents under the story, newest first.
 *
 * This is where the counts above become inspectable. The heading says how many
 * are shown, how many are hidden and how many a person has overridden, because a
 * figure whose adjustments are invisible is a figure nobody can check.
 *
 * The filters are `Pill` buttons rather than a select: there are three or four
 * of each, they are switched constantly while reading, and a dropdown would put
 * two clicks between the reader and a comparison they make twenty times.
 *
 * The list has its own loading and failed states rather than taking the page
 * down with it. Everything above this region is already on screen and still
 * true; blanking it because one paged request failed would be the page punishing
 * the reader for the network.
 */
export function ItemList({ story }: ItemListProps) {
  const [pageNumber, setPageNumber] = useState(1);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [polarity, setPolarity] = useState<Polarity | null>(null);
  const [includeHidden, setIncludeHidden] = useState(false);

  const params = {
    storyId: story.id,
    page: pageNumber,
    pageSize: ITEMS_PAGE_SIZE,
    ...(channel ? { channel } : {}),
    ...(polarity ? { polarity } : {}),
    includeHidden,
  };

  const items = useStoryItems(params);
  const override = useOverrideItem(story.id);
  const hide = useHideItem(story.id);

  const rows = items.data?.rows ?? [];
  const total = items.data?.total ?? 0;
  const hiddenTotal = items.data?.hiddenTotal ?? story.hidden;
  const pages = Math.max(1, Math.ceil(total / ITEMS_PAGE_SIZE));

  /** Any filter change restarts at page one — page 4 of a narrower list is a lie. */
  const reset =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPageNumber(1);
    };

  return (
    <Stack component="section" gap="sm">
      <SectionHeading
        aside={`${formatCount(total)} shown · ${formatCount(hiddenTotal)} hidden · ${formatCount(story.overrides)} overridden`}
        title="Items · newest first"
      />

      <div className={page.controls}>
        <div className={page.controlGroup}>
          <Eyebrow>Channel</Eyebrow>
          <Pill
            active={channel === null}
            onClick={() => reset(setChannel)(null)}
          >
            All
          </Pill>
          {CHANNELS_PRESENT.map((option) => (
            <Pill
              active={channel === option}
              key={option}
              onClick={() => reset(setChannel)(option)}
            >
              {CHANNEL_LABEL[option]}
            </Pill>
          ))}
        </div>

        <div className={page.controlGroup}>
          <Eyebrow>Polarity</Eyebrow>
          <Pill
            active={polarity === null}
            onClick={() => reset(setPolarity)(null)}
          >
            All
          </Pill>
          {POLARITY_ORDER.map((option) => (
            <Pill
              active={polarity === option}
              key={option}
              onClick={() => reset(setPolarity)(option)}
            >
              {POLARITY_LABEL[option]}
            </Pill>
          ))}
        </div>

        <Switch
          checked={includeHidden}
          label={`Show hidden (${formatCount(hiddenTotal)})`}
          onChange={(event) =>
            reset(setIncludeHidden)(event.currentTarget.checked)
          }
          size="xs"
        />
      </div>

      {items.isPending ? (
        <div
          aria-busy
          aria-label="Loading the items"
          className={classes.skeletons}
          role="status"
        >
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton height={52} key={index} />
          ))}
        </div>
      ) : items.isError ? (
        <Stack align="flex-start" gap="sm" role="alert">
          <Caption>{getApiErrorMessage(items.error)}</Caption>
          <Button
            leftSection={<ArrowClockwiseIcon aria-hidden size={12} />}
            onClick={() => void items.refetch()}
            size="compact-sm"
            variant="outline"
          >
            Try again
          </Button>
        </Stack>
      ) : rows.length === 0 ? (
        <Caption>
          {emptyMessage({
            channel,
            polarity,
            includeHidden,
            hiddenTotal,
            storyItems: story.items,
          })}
        </Caption>
      ) : (
        <>
          <ul className={classes.rows}>
            {rows.map((item) => (
              <ItemRow
                isHidePending={hide.isPending && hide.variables?.id === item.id}
                isOverridePending={
                  override.isPending && override.variables?.id === item.id
                }
                item={item}
                key={item.id}
                onHiddenChange={(hidden) =>
                  hide.mutate({ id: item.id, hidden })
                }
                onOverride={(next) =>
                  override.mutate({ id: item.id, polarity: next })
                }
              />
            ))}
          </ul>

          {pages > 1 ? (
            <Group className={page.pagination} justify="center">
              <Pagination
                onChange={setPageNumber}
                size="sm"
                total={pages}
                value={pageNumber}
              />
            </Group>
          ) : null}
        </>
      )}
    </Stack>
  );
}

/** The channels an item can be on. Every story's items come from these five. */
const CHANNELS_PRESENT: Channel[] = [
  "press",
  "social",
  "broadcast",
  "forums",
  "blogs",
];

/**
 * Empty says which knob to turn.
 *
 * "No items" is true and useless. Whether the list is empty because the story
 * has none, because a filter removed them, or because every one of them is
 * hidden are three different situations with three different next moves.
 */
function emptyMessage({
  channel,
  polarity,
  includeHidden,
  hiddenTotal,
  storyItems,
}: {
  channel: Channel | null;
  polarity: Polarity | null;
  includeHidden: boolean;
  hiddenTotal: number;
  storyItems: number;
}): string {
  if (storyItems === 0) return "No items in this story yet.";

  if (!includeHidden && hiddenTotal > 0 && !channel && !polarity) {
    return "Every item here is hidden. Turn on Show hidden to see them.";
  }

  if (channel && polarity) {
    return `No ${POLARITY_LABEL[polarity].toLowerCase()} ${CHANNEL_LABEL[channel].toLowerCase()} items here. Clear one of the filters.`;
  }
  if (channel) {
    return `No ${CHANNEL_LABEL[channel].toLowerCase()} items here. Clear the filter.`;
  }
  if (polarity) {
    return `No ${POLARITY_LABEL[polarity].toLowerCase()} items here. Clear the filter.`;
  }

  return "No items in this story yet.";
}
