import type { Category, CategoryNode } from "./taxonomy.types";

/**
 * Rebuilds the category hierarchy from a flat response.
 *
 * `GET /inventory/categories/` returns **the full tree, flat** — every category
 * in one array, each carrying a `parent` — so the shape the screen needs does
 * not exist on the wire and has to be assembled here.
 *
 * ## It is defensive on purpose
 *
 * The API caps depth at 3 and rejects cycles, so in principle none of the
 * guards below can fire. They are here because this function runs on data, and
 * a tree builder that trusts its input turns a single bad row into an infinite
 * render:
 *
 * - **An orphan** — a `parent` that is not in the array — is promoted to a root
 *   rather than dropped. A category the operator cannot see is a category they
 *   cannot fix, and its absence would look like a deletion that never happened.
 *   That can happen legitimately: an inactive parent is still returned, but a
 *   *filtered* view of this array would not contain it.
 * - **A cycle** is broken by the `seen` set, so a self-parent or an A→B→A pair
 *   renders once instead of recursing forever.
 *
 * ## Ordering
 *
 * `display_order` first, then `name` — the same order the storefront navigation
 * uses, so the tree the operator arranges is the tree a shopper sees. The name
 * tiebreak matters more than it looks: `display_order` defaults to 0 across a
 * fresh import, and without it the order would be whatever the database
 * happened to return.
 */
export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  const byParent = new Map<string | null, Category[]>();

  const ids = new Set(categories.map((category) => category.id));

  for (const category of categories) {
    // An unresolvable parent becomes a root — see the docblock.
    const key =
      category.parent && ids.has(category.parent) ? category.parent : null;
    const siblings = byParent.get(key);
    if (siblings) siblings.push(category);
    else byParent.set(key, [category]);
  }

  const sortSiblings = (rows: Category[]) =>
    [...rows].sort(
      (a, b) =>
        a.display_order - b.display_order || a.name.localeCompare(b.name),
    );

  const build = (
    parentId: string | null,
    depth: number,
    seen: Set<string>,
  ): CategoryNode[] =>
    sortSiblings(byParent.get(parentId) ?? []).flatMap((category) => {
      // A cycle. Render nothing rather than recursing — and since the row was
      // already rendered higher up, nothing is lost.
      if (seen.has(category.id)) return [];
      const branch = new Set(seen).add(category.id);
      return [
        {
          ...category,
          depth,
          children: build(category.id, depth + 1, branch),
        },
      ];
    });

  return build(null, 1, new Set());
}

/** Every node, depth-first, for a count or a flat picker. */
export function flattenTree(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((node) => [node, ...flattenTree(node.children)]);
}

/**
 * Which categories a product can actually be filed under.
 *
 * A **leaf** is a category with a `product_type`. Not a category with no
 * children — the two are different, and conflating them is the mistake this
 * helper exists to prevent: a category can have a bound type *and* children, and
 * it can have neither.
 *
 * Used by the tree's own badge and, in Phase 4, by the product form's category
 * picker — which must offer leaves **only**, because a structural category
 * silently cannot hold products.
 */
export function isLeaf(category: Category): boolean {
  return category.product_type !== null;
}

/** The depth a node would sit at under a given parent. Roots are 1. */
export function depthUnder(
  parentId: string | null,
  nodes: CategoryNode[],
): number {
  if (!parentId) return 1;
  const found = flattenTree(nodes).find((node) => node.id === parentId);
  return found ? found.depth + 1 : 1;
}

/** The API's hard ceiling. A child of a depth-3 category is refused. */
export const MAX_CATEGORY_DEPTH = 3;

/**
 * One line of counts for a category card: the products under it, and how many
 * categories sit directly inside it. A category at the depth ceiling cannot
 * hold others, so the "inside" count is left off rather than shown as a
 * permanent zero.
 */
export function categorySummary(node: CategoryNode): string {
  const products = node.product_count_total;
  const parts = [`${products} ${products === 1 ? "product" : "products"}`];
  if (node.depth < MAX_CATEGORY_DEPTH) {
    parts.push(`${node.children.length} inside`);
  }
  return parts.join(" · ");
}
