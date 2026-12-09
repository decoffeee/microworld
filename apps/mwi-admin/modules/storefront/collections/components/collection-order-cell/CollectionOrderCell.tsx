"use client";

import { useDataTableShellContext, useTableStore } from "@peppermint/admin";
import { Tooltip } from "@peppermint/ui";

import { MoveButtons } from "@/components";

import { REORDER_LOCKED_REASON } from "../../collections.constants";
import type { CollectionOrderCellProps } from "./CollectionOrderCell.types";

/**
 * ↑/↓ for one row of the list.
 *
 * A move is planned against the **complete** list, so it only makes sense when
 * the table shows the complete list: a search or a Live/Drafts tab leaves gaps
 * between neighbours, and the buttons lock — with the reason — until both are
 * cleared. The first and last collection lock their own end.
 */
export function CollectionOrderCell({
  collection,
  orderedIds,
  pending,
  onMove,
}: CollectionOrderCellProps) {
  const useTable = useTableStore();
  const search = useTable((state) => state.search);
  const { activeTab } = useDataTableShellContext();

  const locked = search.trim() !== "" || activeTab !== 0;
  const index = orderedIds.indexOf(collection.id);

  const buttons = (
    <MoveButtons
      disableDown={locked || index === -1 || index === orderedIds.length - 1}
      disableUp={locked || index <= 0}
      itemLabel={collection.card_title}
      onDown={() => onMove(collection.id, "down")}
      onUp={() => onMove(collection.id, "up")}
      pending={pending}
    />
  );

  if (!locked) return buttons;

  return (
    <Tooltip label={REORDER_LOCKED_REASON} withArrow>
      <span>{buttons}</span>
    </Tooltip>
  );
}
