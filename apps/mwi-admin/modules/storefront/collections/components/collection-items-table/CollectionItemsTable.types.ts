import type { CollectionItem, MoveDirection } from "../../collections.types";

export interface CollectionItemsTableProps {
  items: CollectionItem[];
  /** A reorder or removal is in flight — every control waits. */
  pending: boolean;
  /** Move the row at `index` one place. */
  onMove: (index: number, direction: MoveDirection) => void;
  onRemove: (item: CollectionItem) => void;
}
