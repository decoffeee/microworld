"use client";

import { Button, Menu } from "@peppermint/ui";
import { CaretDownIcon } from "@peppermint/ui/icons";

import { Caption, Eyebrow, Mono } from "@/components";
import { formatRelative, formatScore } from "@/lib/format";
import { POLARITY_LABEL, POLARITY_ORDER } from "@/modules/core/_shared/labels";

import type { ItemSentimentControlProps } from "./ItemSentimentControl.types";

import classes from "./ItemSentimentControl.module.css";

/**
 * What the machine scored this item, what a person said instead, and the lever
 * that changes it.
 *
 * **The word is a fact and the button is a lever, and they are not the same
 * shape** (DESIGN.md 1.9). The polarity reads as text above; the menu button
 * below is the only pressable thing. A polarity rendered as a coloured button
 * would be the worst class of admin error — acting when you meant to read.
 *
 * **The machine's score is never erased.** An override sits beside it, and the
 * audit line underneath says who disagreed and when. "Use the machine's score"
 * restores it rather than deleting the fact that someone once disagreed — truth
 * over tidiness, and the counts in the heading above depend on it.
 *
 * Not optimistic: the control shows its pending state and the row waits for the
 * server rather than displaying a guess it may have to take back.
 */
export function ItemSentimentControl({
  item,
  onOverride,
  isPending,
}: ItemSentimentControlProps) {
  const reading = item.override?.polarity ?? item.polarity;
  const overridden = item.override !== null;

  return (
    <div className={classes.control}>
      <div className={classes.reading}>
        <Caption
          className={reading === "negative" ? classes.negative : undefined}
        >
          {POLARITY_LABEL[reading]}
        </Caption>
        <Mono>{formatScore(item.score)}</Mono>
      </div>

      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <Button
            aria-label={`Change the polarity of ${item.title}`}
            loading={isPending}
            rightSection={<CaretDownIcon aria-hidden size={11} />}
            size="compact-xs"
            variant="subtle"
          >
            Change
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>Set the polarity</Menu.Label>
          {POLARITY_ORDER.map((polarity) => (
            <Menu.Item
              key={polarity}
              disabled={polarity === item.override?.polarity}
              onClick={() => onOverride(polarity)}
            >
              {POLARITY_LABEL[polarity]}
            </Menu.Item>
          ))}
          {overridden ? (
            <>
              <Menu.Divider />
              <Menu.Item onClick={() => onOverride(null)}>
                Use the machine&rsquo;s score
              </Menu.Item>
            </>
          ) : null}
        </Menu.Dropdown>
      </Menu>

      {item.override ? (
        <Eyebrow className={classes.audit}>
          overridden · {item.override.by} · {formatRelative(item.override.at)}
        </Eyebrow>
      ) : null}
    </div>
  );
}
