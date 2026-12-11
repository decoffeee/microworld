import { dateColumn, type DataTableShellColumn } from "@peppermint/admin";
import { Text } from "@peppermint/ui";
import {
  ArrowsDownUpIcon,
  CalendarBlankIcon,
  PulseIcon,
  TagIcon,
  TreeStructureIcon,
} from "@peppermint/ui/icons";

import { HomeBrowseCategoryCell } from "./components/home-browse-category-cell";
import { HomeBrowseOrderCell } from "./components/home-browse-order-cell";
import { HomeBrowseRowActions } from "./components/home-browse-row-actions";
import { HomeBrowseStateCell } from "./components/home-browse-state-cell";
import type { HomeSectionAdmin } from "./home-browse.types";

/**
 * The Browse table, in scan order: where it sits → which category → what the
 * tab says → whether shoppers see it → when it last changed → the levers.
 *
 * A module-scope constant: everything a cell needs from the list (neighbours,
 * the category paths, the public read) comes from `HomeBrowseContext`.
 *
 * No column is sortable — the order **is** the data, and ↑/↓ changes it.
 */
export const HOME_BROWSE_COLUMNS: DataTableShellColumn<HomeSectionAdmin>[] = [
  {
    accessor: "position",
    title: "Order",
    icon: ArrowsDownUpIcon,
    width: 96,
    render: (row) => <HomeBrowseOrderCell row={row} />,
  },
  {
    accessor: "category.name",
    title: "Category",
    icon: TreeStructureIcon,
    render: (row) => <HomeBrowseCategoryCell row={row} />,
  },
  {
    accessor: "heading",
    title: "Tab label",
    icon: TagIcon,
    ellipsis: true,
    width: 220,
    render: (row) =>
      row.heading ? (
        <Text size="sm">{row.heading}</Text>
      ) : (
        <Text c="dimmed" size="sm">
          Uses the category name
        </Text>
      ),
  },
  {
    accessor: "state",
    title: "Storefront",
    icon: PulseIcon,
    width: 130,
    render: (row) => <HomeBrowseStateCell row={row} />,
  },
  {
    ...dateColumn<HomeSectionAdmin>({
      accessor: "updated_at",
      title: "Updated",
    }),
    icon: CalendarBlankIcon,
  },
  {
    // `rowActionsColumn`'s shape with a component for the cell — its actions
    // need the shell's modal context and mutations (see `HomeBrowseRowActions`).
    accessor: "__actions",
    key: "__actions",
    title: "",
    width: 56,
    textAlign: "right",
    defaultVisible: true,
    render: (row) => <HomeBrowseRowActions row={row} />,
  },
];
