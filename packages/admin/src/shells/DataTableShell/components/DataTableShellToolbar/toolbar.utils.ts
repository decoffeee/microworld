import { createElement, isValidElement } from "react";
import type { ComponentType, ReactNode } from "react";
import type {
  DataTableShellTab,
  TabIconProps,
  DataTableColumnFilter,
  DataTableColumnFilterType,
  DataTableShellColumn,
} from "../../DataTableShell.types.js";
import {
  CalendarIcon,
  CaretCircleDownIcon,
  HashIcon,
  TextAaIcon,
  type Icon,
} from "@peppermint/ui/icons";

type FilterIcon = Icon | ComponentType<{ size?: number; weight?: string }>;

const FILTER_TYPE_ICONS: Record<DataTableColumnFilterType, FilterIcon> = {
  text: TextAaIcon as FilterIcon,
  select: CaretCircleDownIcon as FilterIcon,
  number: HashIcon as FilterIcon,
  date: CalendarIcon as FilterIcon,
};

export function getColumnKey<T extends object>(
  col: DataTableShellColumn<T>,
): string {
  return col.key ?? String(col.accessor);
}

export function getColumnLabel<T extends object>(
  col: DataTableShellColumn<T>,
): string {
  return typeof col.title === "string" ? col.title : getColumnKey(col);
}

export function getFilterIcon(filter?: DataTableColumnFilter): FilterIcon {
  if (filter?.icon) return filter.icon as FilterIcon;
  const type = filter?.type ?? "text";
  return FILTER_TYPE_ICONS[type];
}

export function getFilterableColumns<T extends object>(
  columns: DataTableShellColumn<T>[],
) {
  return columns.filter((col) => col.filter != null);
}

export function buildColumnLabelMap<T extends object>(
  columns: DataTableShellColumn<T>[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const col of columns) {
    map[getColumnKey(col)] = getColumnLabel(col);
  }
  return map;
}

export function formatFilterValue(
  value: unknown,
  filter?: DataTableColumnFilter,
): string {
  if (value !== null && typeof value === "object" && "label" in value) {
    return String((value as Record<string, unknown>).label);
  }
  if (filter?.type === "select" && filter.options) {
    const match = filter.options.find((o) => o.value === value);
    if (match) return match.label;
  }
  return String(value);
}

/**
 * A tab's icon may be given either way: as an element the caller already built
 * (`<HouseIcon />`) or as the component itself (`HouseIcon`), so the toolbar can
 * size and colour it to match the surface it lands on. Passing a component is
 * the form that lets the toolbar do that, which is why both are accepted.
 */
export function renderTabIcon(
  icon: DataTableShellTab["icon"],
  props: TabIconProps,
): ReactNode {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;
  // Phosphor icons are `forwardRef` objects, not functions — both are
  // components and must be created, never rendered as a child.
  const isComponent =
    typeof icon === "function" ||
    (typeof icon === "object" && "render" in icon && "$$typeof" in icon);
  if (isComponent) {
    return createElement(icon as ComponentType<TabIconProps>, props);
  }
  return icon as ReactNode;
}
