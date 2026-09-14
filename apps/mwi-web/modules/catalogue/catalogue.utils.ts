/**
 * Catalogue helpers — the three derivations the contract forces on the client.
 *
 * Each of these exists because the API returns a flat or partial shape that the UI
 * cannot render directly. They are pure functions with no React and no Mantine, so
 * they are the same in a component, a fixture and a test.
 */

import type {
  CategoryNode,
  NavCategory,
  NavDepartment,
  ProductImage,
  VariantCoordinate,
  VariantPublic,
} from "./catalogue.types";

/* -------------------------------------------------------------------------- */
/* Category tree                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Rebuilds a department's category tree from its **flat** list.
 *
 * The navigation endpoint returns `categories` as a flat array with `parent`
 * carrying the structure — the contract states this and states that the client must
 * rebuild. Depth is capped at 3 server-side.
 *
 * Two defensive choices, both deliberate:
 *
 * - A category whose `parent` is not in the same department's list is treated as a
 *   **root**, not dropped. The endpoint returns active categories only, so an
 *   active child of a deactivated parent is a real and reachable state — dropping
 *   it would silently hide products from the menu.
 * - Sort is by `display_order` then `name`, because `display_order` is not
 *   guaranteed unique and an unstable menu order looks like a rendering bug.
 */
export function buildCategoryTree(categories: NavCategory[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>();
  for (const category of categories) {
    nodes.set(category.id, { ...category, children: [] });
  }

  const roots: CategoryNode[] = [];
  for (const category of categories) {
    const node = nodes.get(category.id);
    if (!node) continue;

    const parent = category.parent ? nodes.get(category.parent) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      // No parent, or an orphan whose parent was deactivated. Either way it is
      // reachable and must stay in the menu.
      roots.push(node);
    }
  }

  const byOrder = (a: CategoryNode, b: CategoryNode) =>
    a.display_order - b.display_order || a.name.localeCompare(b.name);

  const sortDeep = (list: CategoryNode[]): CategoryNode[] => {
    list.sort(byOrder);
    for (const node of list) sortDeep(node.children);
    return list;
  };

  return sortDeep(roots);
}

/** Departments in their intended order, each with its tree built. */
export function buildNavigation(
  departments: NavDepartment[],
): Array<NavDepartment & { tree: CategoryNode[] }> {
  return [...departments]
    .sort(
      (a, b) =>
        a.display_order - b.display_order || a.name.localeCompare(b.name),
    )
    .map((department) => ({
      ...department,
      tree: buildCategoryTree(department.categories ?? []),
    }));
}

/* -------------------------------------------------------------------------- */
/* Variant axes                                                               */
/* -------------------------------------------------------------------------- */

/** One axis of the variant picker, with every value any variant offers. */
export interface VariantAxis {
  code: string;
  label: string;
  values: string[];
}

/**
 * Derives the picker's axes from the variants themselves.
 *
 * There is no "axes" endpoint: the axes are whatever `coordinates` the variants
 * happen to carry, so they are discovered by walking every variant. Axis order
 * follows first appearance, which is the server's own `display_order` on the
 * attribute — no better signal exists client-side.
 */
export function deriveVariantAxes(variants: VariantPublic[]): VariantAxis[] {
  const axes = new Map<string, VariantAxis>();

  for (const variant of variants) {
    for (const coordinate of variant.coordinates ?? []) {
      const existing = axes.get(coordinate.code);
      if (!existing) {
        axes.set(coordinate.code, {
          code: coordinate.code,
          label: coordinate.attribute,
          values: [coordinate.value],
        });
      } else if (!existing.values.includes(coordinate.value)) {
        existing.values.push(coordinate.value);
      }
    }
  }

  return [...axes.values()];
}

function coordinateMap(coordinates: VariantCoordinate[]): Map<string, string> {
  return new Map(coordinates.map((c) => [c.code, c.value]));
}

/**
 * Resolves a selection to a variant, or `null` when it does not identify one.
 *
 * **Axis coverage is not enforced server-side** (`inventory` §9) — a variant may
 * omit an axis entirely, and only duplicate combinations are rejected on create. So
 * a complete-looking selection can match zero variants or more than one, and both
 * are real states rather than bugs in this function.
 *
 * Returns null on an ambiguous match too, not the first hit: silently picking one of
 * two variants at different prices is worse than telling the shopper to choose
 * again. `pickDefaultVariant` is the caller's fallback.
 */
export function resolveVariant(
  variants: VariantPublic[],
  selection: Record<string, string>,
): VariantPublic | null {
  const wanted = Object.entries(selection).filter(([, value]) => value !== "");
  if (wanted.length === 0) return null;

  const matches = variants.filter((variant) => {
    const coordinates = coordinateMap(variant.coordinates ?? []);
    return wanted.every(([code, value]) => coordinates.get(code) === value);
  });

  return matches.length === 1 ? matches[0] : null;
}

/**
 * The variant to show before the shopper has chosen anything.
 *
 * Prefers an in-stock variant over an out-of-stock one, because landing a product
 * page on "out of stock" when a purchasable variant exists reads as "this product
 * is unavailable" and loses the sale. Falls back to the first variant so the page
 * always has a price to show.
 *
 * The API marks a default variant but `VariantPublic` does not expose `is_default` —
 * only the admin shape carries it — so the choice has to be made here.
 */
export function pickDefaultVariant(
  variants: VariantPublic[],
): VariantPublic | null {
  if (variants.length === 0) return null;
  return (
    variants.find((variant) => variant.availability === "in_stock") ??
    variants.find((variant) => variant.availability === "low_stock") ??
    variants[0]
  );
}

/** The selection that a given variant represents, to seed the picker. */
export function selectionForVariant(
  variant: VariantPublic | null,
): Record<string, string> {
  if (!variant) return {};
  return Object.fromEntries(
    (variant.coordinates ?? []).map((c) => [c.code, c.value]),
  );
}

/* -------------------------------------------------------------------------- */
/* Gallery                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * The images to show for a selected variant.
 *
 * Images may be **variant-scoped** (`variant` set) or product-level (`variant`
 * null). Showing all of them at once means a shopper looking at the 512 GB model
 * scrolls through the 1 TB model's photos, so the gallery is product-level images
 * plus the selected variant's — never another variant's.
 *
 * Primary first, then `display_order`: the primary image is the one the card
 * showed, and opening a detail page to a different photo is disorienting.
 */
export function galleryFor(
  images: ProductImage[],
  variantId: string | null,
): ProductImage[] {
  return images
    .filter((image) => !image.variant || image.variant === variantId)
    .sort(
      (a, b) =>
        Number(b.is_primary) - Number(a.is_primary) ||
        a.display_order - b.display_order,
    );
}

/* -------------------------------------------------------------------------- */
/* Specifications                                                             */
/* -------------------------------------------------------------------------- */

export interface SpecGroup {
  group: string;
  rows: Array<{ label: string; value: string }>;
}

/**
 * Groups the spec sheet by its `group` column, preserving first-seen group order
 * and `display_order` within each group.
 *
 * `group` may be an empty string — the field is free text with no required value —
 * so ungrouped rows collect under one unnamed heading rather than vanishing.
 */
export function groupSpecifications(
  rows: Array<{
    group: string;
    label: string;
    value: string;
    display_order: number;
  }>,
): SpecGroup[] {
  const groups = new Map<string, SpecGroup>();

  for (const row of [...rows].sort(
    (a, b) => a.display_order - b.display_order,
  )) {
    const key = row.group ?? "";
    const existing = groups.get(key);
    if (existing) {
      existing.rows.push({ label: row.label, value: row.value });
    } else {
      groups.set(key, {
        group: key,
        rows: [{ label: row.label, value: row.value }],
      });
    }
  }

  return [...groups.values()];
}
