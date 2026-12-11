import Link from "next/link";

import {
  booleanColumn,
  dateColumn,
  rowActionsColumn,
  statusColumn,
  type DataTableShellColumn,
  type RowAction,
} from "@peppermint/admin";
import { Center, Group, Text } from "@peppermint/ui";
import {
  ArrowSquareOutIcon,
  CalendarBlankIcon,
  CalendarDotIcon,
  HashIcon,
  ImageIcon,
  PackageIcon,
  PulseIcon,
  SealCheckIcon,
  SparkleIcon,
  StackIcon,
  TagIcon,
  TreeStructureIcon,
} from "@peppermint/ui/icons";

import { AuthedImage } from "@/components";
import { formatAmount } from "@/lib/money";

import { PRODUCT_STATUS_TONES } from "./products.constants";
import type { ProductAdminRow } from "./products.types";

/** The list thumbnail's square frame, in pixels. */
const THUMBNAIL_SIZE = 40;

/**
 * Yes / no / any. "Any" is the absence of the filter — the picker's chip is
 * removable — and `false` now genuinely means "not featured" (1.13.0), so the
 * old toggle-only workaround is gone.
 */
const FEATURED_FILTER_OPTIONS = [
  { label: "Featured", value: "true" },
  { label: "Not featured", value: "false" },
];

/** `price_min`–`price_max` over active variants; both null = none is active. */
function priceRange(row: ProductAdminRow) {
  if (row.price_min === null || row.price_max === null) {
    return (
      <Text c="dimmed" fz="xs">
        No active variant
      </Text>
    );
  }
  const range =
    row.price_min === row.price_max
      ? formatAmount(row.price_min)
      : `${formatAmount(row.price_min)}–${formatAmount(row.price_max)}`;
  return <Text fz="xs">{range}</Text>;
}

function thumbnail(row: ProductAdminRow) {
  if (!row.primary_image_url) {
    // Same footprint as a picture, so every name starts at the same x.
    return (
      <Center
        aria-label="No image"
        c="dimmed"
        h={THUMBNAIL_SIZE}
        role="img"
        style={{ flexShrink: 0 }}
        w={THUMBNAIL_SIZE}
      >
        <ImageIcon aria-hidden size={18} />
      </Center>
    );
  }
  return (
    <AuthedImage
      alt={`${row.name} — primary image`}
      productWidth={320}
      size={THUMBNAIL_SIZE}
      src={row.primary_image_url}
      unavailableLabel=""
    />
  );
}

/** The picture and the name in one cell — the row's identity, read as one. */
function productCell(row: ProductAdminRow) {
  return (
    <Group gap="sm" wrap="nowrap">
      {thumbnail(row)}
      <Text fz="xs" lineClamp={2}>
        {row.name}
      </Text>
    </Group>
  );
}

/**
 * The list columns, in reading order: the product (picture and name in one
 * cell), then the two org facts, then status, then the publish blocker
 * (`variant_count`), the money and stock the row now carries, the storefront
 * flag, and when.
 *
 * Built as a function rather than a module-scope constant because `category`
 * and `brand` filter **by id**, and their option lists are dynamic (leaf
 * categories, the brand list) — `ModuleProducts` memoises the result.
 *
 * Sortable: `name`, `updated_at` and `created_at` — exactly the keys
 * `?ordering=` accepts (`toOrdering` in `products.utils.ts`). Price and stock
 * are derived columns the endpoint cannot order by, so they carry no arrow.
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
    {
      accessor: "name",
      title: "Product",
      icon: PackageIcon,
      sortable: true,
      render: productCell,
    },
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
      accessor: "price_min",
      title: "Price (NPR)",
      icon: TagIcon,
      key: "price",
      render: priceRange,
    },
    // Summed over every variant, inactive included.
    { accessor: "stock_total", title: "Stock", icon: StackIcon },
    {
      ...booleanColumn<ProductAdminRow>({
        accessor: "is_featured",
        title: "Featured",
        trueLabel: "Featured",
        falseLabel: "—",
      }),
      icon: SparkleIcon,
      // The API param is `featured`, not the row field `is_featured`.
      key: "featured",
      filter: { type: "select", options: FEATURED_FILTER_OPTIONS },
    },
    {
      ...dateColumn<ProductAdminRow>({
        accessor: "updated_at",
        title: "Updated",
      }),
      icon: CalendarBlankIcon,
      sortable: true,
    },
    {
      ...dateColumn<ProductAdminRow>({
        accessor: "created_at",
        title: "Created",
      }),
      icon: CalendarDotIcon,
      sortable: true,
      defaultVisible: false,
    },
    rowActionsColumn<ProductAdminRow>({ actions, linkComponent: Link }),
  ];
}
