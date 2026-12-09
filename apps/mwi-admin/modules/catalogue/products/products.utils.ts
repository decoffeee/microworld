import { flattenTree, isLeaf } from "@/modules/catalogue/taxonomy";
import type {
  CategoryNode,
  Department,
  ProductType,
} from "@/modules/catalogue/taxonomy";

import {
  PUBLISH_REQUIREMENT_IMAGE,
  PUBLISH_REQUIREMENT_VARIANT,
} from "./products.constants";
import type {
  ProductAdminDetail,
  ProductAdminOrdering,
  ProductAttributeLink,
  SpecGroupFormValue,
  SpecificationRow,
  VariantAdmin,
  VariantCoordinate,
} from "./products.types";

/**
 * The mappings the contract puts on the API layer, exercised here so both
 * `products.api.ts` and every tab component call the same function instead of
 * re-deriving the shape.
 */

// ─── List ordering ───────────────────────────────────────────────────────

const ORDERING_FIELDS = ["name", "created_at", "updated_at"] as const;

/**
 * The shell's sort stack → the one `?ordering=` the endpoint takes. The API
 * orders by a single key, so only the **primary** sort is sent; a field the
 * endpoint does not know is dropped rather than sent to 400. `undefined` (no
 * sort) leaves the server default, `-created_at`.
 */
export function toOrdering(
  sort: { field: string; direction: "asc" | "desc" }[] | undefined,
): ProductAdminOrdering | undefined {
  const primary = sort?.[0];
  const field = ORDERING_FIELDS.find((name) => name === primary?.field);
  if (!primary || !field) return undefined;
  return primary.direction === "desc" ? `-${field}` : field;
}

// ─── Coordinates / facets ↔ attribute_value_ids ──────────────────────────────

/** `Record<attributeId, valueId>` → the flat wire array. Drops unset axes. */
export function axisValuesToIds(axisValues: Record<string, string>): string[] {
  return Object.values(axisValues).filter((id) => id.length > 0);
}

/** The read shape → the UI's per-axis map, for populating the variant modal. */
export function coordinatesToAxisValues(
  coordinates: VariantCoordinate[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const coordinate of coordinates) {
    map[coordinate.attribute_id] = coordinate.value_id;
  }
  return map;
}

/** `Record<attributeId, valueId[]>` → the flat wire array, for the Attributes tab. */
export function facetValuesToIds(
  facetValues: Record<string, string[]>,
): string[] {
  return Object.values(facetValues).flat();
}

/** The read shape → the UI's per-attribute map, for populating the Attributes tab. */
export function attributeLinksToFacetValues(
  links: ProductAttributeLink[],
): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const link of links) {
    const existing = map[link.attribute_id];
    if (existing) existing.push(link.value_id);
    else map[link.attribute_id] = [link.value_id];
  }
  return map;
}

// ─── Specifications ───────────────────────────────────────────────────────

/**
 * Groups → the bare array the `PUT` sends. `display_order` is array
 * position — never a field on the form (`inventory` §7).
 */
export function specGroupsToRows(
  groups: SpecGroupFormValue[],
): SpecificationRow[] {
  const rows: SpecificationRow[] = [];
  let order = 0;
  for (const group of groups) {
    for (const row of group.rows) {
      rows.push({
        group: group.name,
        label: row.label,
        value: row.value,
        display_order: order,
      });
      order += 1;
    }
  }
  return rows;
}

/** The read array → groups, for populating the Accordion editor. */
export function specRowsToGroups(
  rows: SpecificationRow[],
): SpecGroupFormValue[] {
  const groups: SpecGroupFormValue[] = [];
  const byName = new Map<string, SpecGroupFormValue>();
  for (const row of [...rows].sort(
    (a, b) => a.display_order - b.display_order,
  )) {
    let group = byName.get(row.group);
    if (!group) {
      group = { name: row.group, rows: [] };
      byName.set(row.group, group);
      groups.push(group);
    }
    group.rows.push({ label: row.label, value: row.value });
  }
  return groups;
}

/**
 * The duplicate check the spec editor runs **before** submit — the payload is
 * already in hand, so a round trip to learn `INVENTORY_PRODUCT_SPEC_DUPLICATE`
 * is a round trip wasted (`inventory` §7).
 *
 * Returns the `group:label` key of the first repeat, or `null`.
 */
export function findDuplicateSpec(
  groups: SpecGroupFormValue[],
): { groupIndex: number; rowIndex: number } | null {
  const seen = new Set<string>();
  for (let groupIndex = 0; groupIndex < groups.length; groupIndex += 1) {
    const group = groups[groupIndex]!;
    for (let rowIndex = 0; rowIndex < group.rows.length; rowIndex += 1) {
      const row = group.rows[rowIndex]!;
      const key = `${group.name.trim().toLowerCase()}:${row.label.trim().toLowerCase()}`;
      if (seen.has(key)) return { groupIndex, rowIndex };
      seen.add(key);
    }
  }
  return null;
}

// ─── Publish readiness ────────────────────────────────────────────────────

/**
 * The publish blockers, computed **client-side** from `variants` and
 * `images` already on the detail (`inventory` §7 — publish needs ≥ 1 active
 * variant and ≥ 1 image). Feeds both the persistent readiness strip and the
 * blocking dialog on `INVENTORY_PRODUCT_PUBLISH_BLOCKED`.
 */
export function publishBlockers(detail: ProductAdminDetail): string[] {
  const blockers: string[] = [];
  if (!detail.variants.some((variant) => variant.is_active)) {
    blockers.push(PUBLISH_REQUIREMENT_VARIANT);
  }
  if (detail.images.length === 0) {
    blockers.push(PUBLISH_REQUIREMENT_IMAGE);
  }
  return blockers;
}

/**
 * `inventory` §7: a category change "is refused while variants carry
 * coordinates of the old type." Drives the inline `Alert` on the Basics tab.
 */
export function hasCoordinatedVariants(variants: VariantAdmin[]): boolean {
  return variants.some((variant) => variant.coordinates.length > 0);
}

// ─── Category picker ──────────────────────────────────────────────────────

export interface CategorySelectGroup {
  group: string;
  items: { value: string; label: string }[];
}

/**
 * Leaves only, grouped by department — `inventory` §7: a structural category
 * is **absent** from the picker, not disabled, and each option carries its
 * bound type as a suffix so the choice is legible without opening it.
 */
export function leafOptionsByDepartment(
  tree: CategoryNode[],
  departments: Department[],
  productTypes: ProductType[],
): CategorySelectGroup[] {
  const typeName = (id: string | null) =>
    productTypes.find((type) => type.id === id)?.name ?? "";

  const byDepartment = new Map<string, { value: string; label: string }[]>();
  for (const node of flattenTree(tree)) {
    if (!isLeaf(node) || !node.is_active) continue;
    const options = byDepartment.get(node.department) ?? [];
    options.push({
      value: node.id,
      label: `${node.name} · ${typeName(node.product_type)}`,
    });
    byDepartment.set(node.department, options);
  }

  return departments
    .filter((department) => byDepartment.has(department.id))
    .map((department) => ({
      group: department.name,
      items: byDepartment.get(department.id) ?? [],
    }));
}

/** The read-only "Product type: X — copied from the category" line's value. */
export function productTypeNameForCategory(
  tree: CategoryNode[],
  productTypes: ProductType[],
  categoryId: string,
): string | null {
  const node = flattenTree(tree).find((row) => row.id === categoryId);
  if (!node || !node.product_type) return null;
  return (
    productTypes.find((type) => type.id === node.product_type)?.name ?? null
  );
}
