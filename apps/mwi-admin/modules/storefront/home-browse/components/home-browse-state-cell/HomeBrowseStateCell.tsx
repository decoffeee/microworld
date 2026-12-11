"use client";

import { LiveState } from "@/components";

import { useHomeBrowseContext } from "../../home-browse.context";
import { notShownReasonFor } from "../../home-browse.utils";
import type { HomeBrowseStateCellProps } from "./HomeBrowseStateCell.types";

/**
 * Whether shoppers see the tab: Draft, Live, or Not shown (red) with the cause
 * in a tooltip. A section has no window, so it is "live" exactly when
 * published; it is not shown when its category is inactive, or — known only
 * from the storefront's own read — when the category has no listed product.
 */
export function HomeBrowseStateCell({ row }: HomeBrowseStateCellProps) {
  const { shown } = useHomeBrowseContext();
  const reason = notShownReasonFor(row, shown);

  return (
    <LiveState
      notShownReason={reason}
      record={{
        is_published: row.is_published,
        is_live: row.is_published,
        visible: reason === undefined,
      }}
    />
  );
}
