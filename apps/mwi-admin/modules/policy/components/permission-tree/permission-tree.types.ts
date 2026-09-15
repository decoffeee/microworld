import type {
  PermissionTreeApp,
  PermissionTreeGroup,
  PermissionTreeNode,
} from "../../policy.types";

export interface PermissionTreeProps {
  apps: PermissionTreeApp[];
  /** Navigates to `/policy/<permissionKey>` — owned by the caller. */
  onActivate: (permissionKey: string) => void;
}

export interface FlatCategoryItem {
  type: "category";
  id: string;
  appKey: string;
  group: PermissionTreeGroup;
}

export interface FlatPermissionItem {
  type: "permission";
  id: string;
  categoryId: string;
  node: PermissionTreeNode;
}

export type FlatTreeItem = FlatCategoryItem | FlatPermissionItem;
