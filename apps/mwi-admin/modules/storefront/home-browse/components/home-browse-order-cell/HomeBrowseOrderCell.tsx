"use client";

import { MoveButtons } from "@/components";

import { useHomeBrowseContext } from "../../home-browse.context";
import type { HomeBrowseOrderCellProps } from "./HomeBrowseOrderCell.types";

/**
 * ↑ / ↓ for one row, placed against the **full** list in server order — the
 * shell's toolbar (and its search) is hidden, so the rows on screen are always
 * that list and a move never swaps with a row the operator cannot see.
 */
export function HomeBrowseOrderCell({ row }: HomeBrowseOrderCellProps) {
  const { rows, onMove, movePending } = useHomeBrowseContext();
  const index = rows.findIndex((section) => section.id === row.id);

  return (
    <MoveButtons
      disableDown={index === -1 || index >= rows.length - 1}
      disableUp={index <= 0}
      itemLabel={row.category.name}
      onDown={() => onMove(row.id, "down")}
      onUp={() => onMove(row.id, "up")}
      pending={movePending}
    />
  );
}
