import type { CollectionRow, MoveDirection } from "../../collections.types";

export interface CollectionOrderCellProps {
  collection: CollectionRow;
  /** Every collection's id, in server order — the base the move is planned on. */
  orderedIds: string[];
  /** A move is in flight anywhere in the list. */
  pending: boolean;
  onMove: (id: string, direction: MoveDirection) => void;
}
