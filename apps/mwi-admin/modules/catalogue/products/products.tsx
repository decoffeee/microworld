"use client";

import { useMemo } from "react";

import Link from "next/link";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";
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
import { openDeleteProductModal } from "./products.modals";
import { leafOptionsByDepartment, toOrdering } from "./products.utils";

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
 * ## Featured is a tri-state filter
 *
 * Since `inventory` 1.13.0 the admin list treats `?featured=false` as "not
 * featured", so the `featured` column's select offers Featured / Not featured
 * and clearing it is "any". The key is `featured` (the API param), not the
 * row's `is_featured`.
 *
 * ## Server ordering
 *
 * `name`, `created_at` and `updated_at` are sortable; the shell's primary sort
 * becomes `?ordering=` through `toOrdering`. An empty sort sends nothing and
 * the server's default (`-created_at`) applies.
 */
export function ModuleProducts() {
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
        brands,
        actions: {
          canDelete,
          onPublish: (row) => publish.mutate(row.id),
          onArchive: (row) => archive.mutate(row.id),
          // Permanent, so it confirms here as it does in the editor.
          onDelete: (row) =>
            openDeleteProductModal({
              name: row.name,
              remove: () => deleteProduct.mutateAsync(row.id),
            }),
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt only when the option lists or the gate change
    [categoryOptions, brandOptions, brands, canDelete],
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
            filters: {
              ...params?.filters,
              q: params?.search || undefined,
              ordering: toOrdering(params?.sort),
            },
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
