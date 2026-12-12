import type { ReactNode } from "react";

import type { CategoryNode } from "../../taxonomy.types";

export interface CategoriesTabProps {
  _?: never;
}

/** What the create modal was opened for. */
export interface CategoryCreateTarget {
  /** The node "Add inside" was pressed on; `null` for a top-level category. */
  parent: CategoryNode | null;
  /** The department "Add category" was pressed on, pre-selected in the form. */
  department: string | null;
}

export interface SummaryCardProps {
  nodes: CategoryNode[];
  movePending: boolean;
  onCreate: () => void;
}

export interface NoticeAlertProps {
  children: ReactNode;
}

export interface CategoriesFailedProps {
  onRetry: () => void;
}
