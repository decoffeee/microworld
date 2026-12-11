"use client";

import { useTableStore } from "@peppermint/admin";

import { MoveButtons } from "@/components";

import { useFaqListContext } from "../../faq.context";
import { isViewNarrowed } from "../../faq.utils";

import type { FaqOrderCellProps } from "./FaqOrderCell.types";

/**
 * ↑ / ↓ for one row.
 *
 * A move swaps a row with its neighbour **in the full list**, so the buttons are
 * only honest when the table shows that list: they are disabled while a search,
 * a sort, a filter or the Published / Drafts tab narrows or reorders the view.
 * Every button also waits while any move is in flight (`moving`), so two swaps
 * can never interleave.
 */
export function FaqOrderCell({ row }: FaqOrderCellProps) {
  const { rows, move, moving } = useFaqListContext();
  const useTable = useTableStore();
  const search = useTable((state) => state.search);
  const sort = useTable((state) => state.sort);
  const filters = useTable((state) => state.filters);

  const narrowed = isViewNarrowed({ search, sort, filters });
  const index = rows.findIndex((item) => item.id === row.id);

  return (
    <MoveButtons
      disableDown={narrowed || index === rows.length - 1}
      disableUp={narrowed || index <= 0}
      itemLabel={row.question}
      onDown={() => move(row.id, "down")}
      onUp={() => move(row.id, "up")}
      pending={moving}
    />
  );
}
