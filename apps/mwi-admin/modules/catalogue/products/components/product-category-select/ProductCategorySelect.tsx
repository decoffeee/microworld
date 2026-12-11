"use client";

import { Select, Stack, Text } from "@peppermint/ui";

import {
  useCategoryTree,
  useDepartments,
  useProductTypes,
} from "@/modules/catalogue/taxonomy";

import {
  CATEGORY_LEAF_DESCRIPTION,
  productTypeCopiedLine,
} from "../../products.constants";
import {
  leafOptionsByDepartment,
  productTypeNameForCategory,
} from "../../products.utils";
import type { ProductCategorySelectProps } from "./ProductCategorySelect.types";

/**
 * The category picker — leaves only, grouped by department.
 *
 * `inventory` §7: *"the category picker must offer leaves only."* A
 * structural category cannot hold products and nothing else would ever say
 * so, which is why it is **absent** from `data` rather than present and
 * disabled — see `taxonomy.utils.ts`'s `isLeaf`.
 *
 * The read-only "Product type: X — copied from the category" line beneath is
 * a fact, not a field: `product_type` is auto-copied and never settable
 * (`inventory` §7).
 */
export function ProductCategorySelect({
  value,
  onChange,
  disabled,
  error,
}: ProductCategorySelectProps) {
  const { tree } = useCategoryTree();
  const { data: departments = [] } = useDepartments();
  const { data: productTypes = [] } = useProductTypes();

  const groups = leafOptionsByDepartment(tree, departments, productTypes);
  const typeName = value
    ? productTypeNameForCategory(tree, productTypes, value)
    : null;

  return (
    <Stack gap={4}>
      <Select
        clearable={false}
        data={groups}
        description={CATEGORY_LEAF_DESCRIPTION}
        disabled={disabled}
        error={error}
        label="Category"
        placeholder="Choose a category"
        searchable
        value={value || null}
        onChange={(next) => onChange(next ?? "")}
      />
      {typeName ? (
        <Text c="dimmed" size="xs">
          {productTypeCopiedLine(typeName)}
        </Text>
      ) : null}
    </Stack>
  );
}
