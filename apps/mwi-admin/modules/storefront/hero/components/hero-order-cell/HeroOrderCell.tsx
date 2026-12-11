"use client";

import { MoveButtons } from "@/components";

import { useHeroContext } from "../../hero.context";
import type { HeroOrderCellProps } from "./HeroOrderCell.types";

/**
 * ↑ / ↓ for one row.
 *
 * Where a row sits is read from the **full** list in server order — the shell's
 * toolbar (and with it the search box) is hidden for this module, so the rows on
 * screen are always that full list and a move can never swap with a row the
 * operator cannot see.
 */
export function HeroOrderCell({ row }: HeroOrderCellProps) {
  const { rows, onMove, movePending } = useHeroContext();
  const index = rows.findIndex((slide) => slide.id === row.id);

  return (
    <MoveButtons
      disableDown={index === -1 || index >= rows.length - 1}
      disableUp={index <= 0}
      itemLabel={row.product.name}
      onDown={() => onMove(row.id, "down")}
      onUp={() => onMove(row.id, "up")}
      pending={movePending}
    />
  );
}
