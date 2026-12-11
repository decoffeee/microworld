import type { MoveDirection } from "@/lib/positions";

import type { CategoryNode } from "../../taxonomy.types";

/** Everything a category's controls can do, shared by every row. */
export interface CategoryHandlers {
  onEdit: (node: CategoryNode) => void;
  /** Opens the create modal, parented to this node. */
  onAddChild: (parent: CategoryNode) => void;
  onDelete: (node: CategoryNode) => void;
  /** One place earlier (`up`) or later (`down`) among `siblings`. */
  onMove: (
    siblings: CategoryNode[],
    node: CategoryNode,
    direction: MoveDirection,
  ) => void;
  /** Hidden for an `admin` — every taxonomy delete is superadmin-only. */
  canDelete: boolean;
  /** A move is in flight somewhere — every move control waits for it. */
  movePending: boolean;
}

export interface CategoryActionsProps {
  node: CategoryNode;
  /** The node's siblings in on-screen order, for the move items. */
  siblings: CategoryNode[];
  handlers: CategoryHandlers;
}
