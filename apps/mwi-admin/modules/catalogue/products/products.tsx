"use client";

import { useMemo, useState } from "react";

import Link from "next/link";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { Switch, VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";

import { useCanUse } from "@/lib/superadmin";
import {
  useBrands,
  useCategoryTree,
  useDepartments,
  useProductTypes,
} from "@/modules/catalogue/taxonomy";

import * as api from "./products.api";
import { buildProductColumns } from "./products.columns";
import { PRODUCTS_HEADING, PRODUCTS_LEAD } from "./products.constants";
import {
  useArchiveProductRow,
  useDeleteProduct,
  usePublishProductRow,
} from "./products.hooks";
import { productKeys } from "./products.keys";
import { leafOptionsByDepartment } from "./products.utils";

/**
 * `/catalogue/products` — which products are ready to sell, and which are
 * stuck.
 *
 * ## No tabs, four filters
 *
 * `decisions.md` §2's call: a status **filter**, because the list already
 * filters by category, brand, `?q=` and featured — a tab strip on top would
 * be a second control system answering the same question.
 *
 * ## The featured filter is a toggle, never a tri-state
 *
 * `inventory` §3: a boolean filter param activates only on `true`/`1`; any
 * other value — **including `false`** — deactivates it rather than inverting
 * it. So there is no "not featured" to ask for, and offering one (a select
 * with True/False) would silently do nothing on the False branch. The
 * `Switch` in `headerRight` sends `{ featured: "true" }` through
 * `forceFilters` when on, and nothing at all when off.
 *
 * ## No sort affordances
 *
 * `inventory` §3: no admin list in this backend accepts an ordering param.
 * Columns are not `sortable`, on purpose — a sort arrow that does nothing is
 * a lever with no linkage.
 */
export function ModuleProducts() {
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const { tree } = useCategoryTree();
  const { data: departments = [] } = useDepartments();
  const { data: productTypes = [] } = useProductTypes();
  const { data: brands = [] } = useBrands();

  const canDelete = useCanUse("inventory.product.delete");
  const publish = usePublishProductRow();
  const archive = useArchiveProductRow();
  const deleteProduct = useDeleteProduct();

  const categoryGroups = leafOptionsByDepartment(
    tree,
    departments,
    productTypes,
  );
  const categoryOptions = categoryGroups.flatMap((group) => group.items);
  const brandOptions = brands.map((brand) => ({
    value: brand.id,
    label: brand.name,
  }));

  const columns = useMemo(
    () =>
      buildProductColumns({
        categoryOptions,
        brandOptions,
        actions: {
          canDelete,
          onPublish: (row) => publish.mutate(row.id),
          onArchive: (row) => archive.mutate(row.id),
          onDelete: (row) => deleteProduct.mutate(row.id),
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt only when the option lists or the gate change
    [categoryOptions, brandOptions, canDelete],
  );

  return (
    <ModuleErrorBoundary moduleName="Products">
      <VisuallyHidden component="h1">Products</VisuallyHidden>
      <DataTableShell
        enableServerQuery
        basePath="/catalogue/products"
        columns={columns}
        dataKey="rows"
        // The row-actions column already carries Edit/Publish/Archive/Delete
        // per row; a checkbox column with no bulk act would be a lever that
        // does nothing (`contained-multi-page.md` Step 5).
        disableActions
        forceFilters={featuredOnly ? { featured: "true" } : undefined}
        headerRight={
          <Switch
            checked={featuredOnly}
            label="Featured only"
            onChange={(event) => setFeaturedOnly(event.currentTarget.checked)}
            size="sm"
          />
        }
        linkComponent={Link}
        moduleInfo={{
          name: "product",
          label: PRODUCTS_HEADING,
          description: PRODUCTS_LEAD,
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          // This backend has no generic `?search=` — the toolbar's search
          // box has to land on `?q=` explicitly (`inventory` §7: name or
          // variant SKU).
          const { rows, total } = await api.listProducts({
            page: params?.page,
            pageSize: params?.pageSize,
            filters: { ...params?.filters, q: params?.search },
          });
          return { rows, meta: { total } };
        }}
        queryKey={productKeys.lists()}
        searchPlaceholder="Search by name or SKU…"
        searchScopeLabel="the product name or a variant SKU"
      />
    </ModuleErrorBoundary>
  );
}

export default ModuleProducts;
