import type { CategoryNode, ProductType } from "../../taxonomy.types";
import type { CategoryHandlers } from "../category-actions";

export interface CategoryCardProps {
  node: CategoryNode;
  /** The node's siblings in on-screen order, for the move items. */
  siblings: CategoryNode[];
  productTypes: ProductType[];
  handlers: CategoryHandlers;
  /** True while this card's branch is open below the carousel. */
  open: boolean;
  onToggleOpen: (node: CategoryNode) => void;
}
