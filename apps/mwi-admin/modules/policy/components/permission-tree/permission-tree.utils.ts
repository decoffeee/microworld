import type { PermissionTreeApp } from "../../policy.types";
import type { FlatTreeItem } from "./permission-tree.types";

export function categoryId(appKey: string, groupKey: string): string {
  return `category:${appKey}:${groupKey}`;
}

export function permissionId(permissionKey: string): string {
  return `permission:${permissionKey}`;
}

/**
 * The tree, flattened into DOM order — the single source both rendering and
 * keyboard navigation read from, so the two can never disagree about what
 * "next" means.
 *
 * A category's permissions are only included while it is **not** collapsed —
 * `ArrowDown`/`Home`/`End` must skip a hidden branch, not walk into it.
 */
export function flattenTree(
  apps: PermissionTreeApp[],
  collapsed: ReadonlySet<string>,
): FlatTreeItem[] {
  const items: FlatTreeItem[] = [];
  for (const app of apps) {
    for (const group of app.groups) {
      const id = categoryId(app.app, group.key);
      items.push({ type: "category", id, appKey: app.app, group });
      if (!collapsed.has(id)) {
        for (const node of group.permissions) {
          items.push({
            type: "permission",
            id: permissionId(node.key),
            categoryId: id,
            node,
          });
        }
      }
    }
  }
  return items;
}
