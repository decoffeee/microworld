"use client";

import type { CSSProperties } from "react";
import { rem } from "@peppermint/ui";
import { BarsList } from "@peppermint/ui/charts";
import { ChartBarIcon } from "@peppermint/ui/icons";

import { formatCount } from "../../dashboard.utils";
import { BentoTile } from "../bento-tile";

// The page owns the chart-entry beat — see `dashboard.module.css`, Motion.
import motion from "../../dashboard.module.css";

import type { CategoryTileProps } from "./CategoryTile.types";

/** Shared by the bar and its label's line height, which centres the text. */
const BAR_HEIGHT = 26;

/**
 * What people are actually complaining about.
 *
 * A `BarsList`, not a pie and not an axis chart: the labels are long municipal
 * service names, and a ranked list is the one form that keeps them readable and
 * comparable at once.
 *
 * `minBarSize` is the load-bearing prop. Left at its default the bar for the
 * fifth category is a sliver, and the name painted inside it is invisible —
 * which is the whole failure mode of this component. A floor of 45% costs the
 * bottom of the ranking some proportional accuracy, and the exact figure is
 * printed beside every bar precisely so that cost is recoverable.
 *
 * The bar label is switched from flex to a block with a matching line height so
 * `text-overflow` actually applies: a name longer than its bar then ends in an
 * ellipsis instead of spilling onto the tile behind it.
 *
 * A single brand shade across every bar — the ranking is the information, so
 * colouring the categories differently would encode nothing and spend attention
 * the exception tiles need (DESIGN.md Layer 4).
 */
export function CategoryTile({
  className,
  categories,
  loading = false,
  error = null,
  onRetry,
}: CategoryTileProps) {
  // `getBarProps` is handed the bar, not its position, and the position is what
  // the stagger needs. Built once rather than searched per bar.
  const rank = new Map(
    categories.map((entry, index) => [entry.category, index] as const),
  );

  return (
    <BentoTile
      className={className}
      empty={categories.length === 0}
      emptyLabel="No categorised grievances in this window."
      error={error}
      hint="Top 5"
      icon={<ChartBarIcon aria-label="Categories" size={14} />}
      loading={loading}
      onRetry={onRetry}
      title="Leading categories"
    >
      <BarsList
        barGap={6}
        barHeight={BAR_HEIGHT}
        barsLabel="Category"
        data={categories.map((entry) => ({
          name: entry.category,
          value: entry.count,
          color: "brand.6",
          variant: "filled",
        }))}
        // Each bar wipes out to its length, top of the ranking first — the
        // order the list is meant to be read in. `--row` is the bar's place in
        // that order; the delay arithmetic lives in the stylesheet.
        getBarProps={(item) => ({
          className: motion.draw,
          style: { "--row": rank.get(item.name) ?? 0 } as CSSProperties,
        })}
        minBarSize="45%"
        styles={{
          barLabel: {
            borderRadius: 0,
            display: "block",
            fontSize: rem(10),
            lineHeight: rem(BAR_HEIGHT),
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          },
          barValue: { fontSize: rem(10) },
          labelsRow: { fontSize: rem(10) },
        }}
        valueFormatter={formatCount}
        valueLabel="Grievances"
      />
    </BentoTile>
  );
}
