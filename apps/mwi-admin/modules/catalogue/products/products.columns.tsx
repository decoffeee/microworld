import Link from "next/link";

import {
  booleanColumn,
  dateColumn,
  rowActionsColumn,
  statusColumn,
  type DataTableShellColumn,
  type RowAction,
} from "@peppermint/admin";
import {
  ArrowSquareOutIcon,
  CalendarBlankIcon,
  HashIcon,
  PackageIcon,
  PulseIcon,
  SealCheckIcon,
  SparkleIcon,
  TreeStructureIcon,
} from "@peppermint/ui/icons";

import { PRODUCT_STATUS_TONES } from "./products.constants";
import type { ProductAdminRow } from "./products.types";

/**
 * The list columns — `decisions.md` §6's order exactly: identity, then the
 * two org facts, then status, then the publish blocker (`variant_count`),
 * then the storefront flag, then when.
 *
 * Built as a function rather than a module-scope constant because `category`
 * and `brand` filter **by id**, and their option lists are dynamic (leaf
 * categories, the brand list) — `ModuleProducts` memoises the result.
 */
export function buildProductColumns(options: {
  categoryOptions: { value: string; label: string }[];
  brandOptions: { value: string; label: string }[];
  actions: {
    canDelete: boolean;
    onPublish: (row: ProductAdminRow) => void;
    onArchive: (row: ProductAdminRow) => void;
    onDelete: (row: ProductAdminRow) => void;
  };
}): DataTableShellColumn<ProductAdminRow>[] {
  const actions: RowAction<ProductAdminRow>[] = [
    {
      key: "edit",
      label: "Open",
      icon: <ArrowSquareOutIcon size={14} />,
      href: (row) => `/catalogue/products/${row.id}`,
    },
    {
      key: "publish",
      label: "Publish",
      hidden: (row) => row.status !== "draft" && row.status !== "archived",
      onClick: (row) => options.actions.onPublish(row),
    },
    {
      key: "archive",
      label: "Archive",
      hidden: (row) => row.status !== "published",
      onClick: (row) => options.actions.onArchive(row),
    },
    {
      key: "delete",
      label: "Delete…",
      destructive: true,
      hidden: () => !options.actions.canDelete,
      onClick: (row) => options.actions.onDelete(row),
    },
  ];

  return [
    { accessor: "name", title: "Product", icon: PackageIcon, sortable: false },
    {
      accessor: "brand_name",
      title: "Brand",
      icon: SealCheckIcon,
      key: "brand",
      filter: { type: "select", options: options.brandOptions },
    },
    {
      accessor: "category_name",
      title: "Category",
      icon: TreeStructureIcon,
      key: "category",
      // Server-side, `?category=` already includes descendants (`inventory` §7).
      filter: { type: "select", options: options.categoryOptions },
    },
    {
      ...statusColumn<ProductAdminRow, ProductAdminRow["status"]>({
        accessor: "status",
        tones: PRODUCT_STATUS_TONES,
        filterable: true,
      }),
      icon: PulseIcon,
    },
    // 0 means the product cannot be published — a blocker, not a statistic.
    { accessor: "variant_count", title: "Variants", icon: HashIcon },
    {
      ...booleanColumn<ProductAdminRow>({
        accessor: "is_featured",
        title: "Featured",
        trueLabel: "Featured",
        falseLabel: "—",
      }),
      icon: SparkleIcon,
    },
    {
      ...dateColumn<ProductAdminRow>({
        accessor: "updated_at",
        title: "Updated",
      }),
      icon: CalendarBlankIcon,
    },
    rowActionsColumn<ProductAdminRow>({ actions, linkComponent: Link }),
  ];
}
