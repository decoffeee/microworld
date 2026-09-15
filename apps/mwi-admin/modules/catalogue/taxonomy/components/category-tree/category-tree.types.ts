import type {
  CategoryNode,
  Department,
  ProductType,
} from "../../taxonomy.types";

export interface CategoryTreeProps {
  nodes: CategoryNode[];
  departments: Department[];
  productTypes: ProductType[];
  /** Opens the edit modal for a node. */
  onEdit: (node: CategoryNode) => void;
  /** Opens the create modal, pre-parented to this node. `null` for a root. */
  onAddChild: (parent: CategoryNode | null) => void;
  onDelete: (node: CategoryNode) => void;
  /** Hidden for an `admin` — all six taxonomy deletes are superadmin-only. */
  canDelete: boolean;
  /** Moves a node, writing `parent` and `display_order`. */
  onMove: (input: {
    id: string;
    parent: string | null;
    display_order: number;
  }) => void;
}

export interface CategoryTreeRowProps extends Omit<
  CategoryTreeProps,
  "nodes" | "departments"
> {
  node: CategoryNode;
  /** Root rows are grouped by department; deeper rows inherit it. */
  isRoot: boolean;
}
