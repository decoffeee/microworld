/**
 * Table column builders.
 *
 * These consolidate the three cells every list re-implements — a status pill, a
 * date, a yes/no — so a module writes its *vocabulary* (labels, colours, the
 * words for true and false) and not the markup.
 *
 * Each returns a `DataTableShellColumn<T>`, so they compose with hand-written
 * columns in the same array. Reach for these before writing a `render` that
 * produces a `<Badge>`.
 */
export { StatusBadge } from "./StatusBadge/index.js";
export type { StatusBadgeProps } from "./StatusBadge/index.js";

export { statusColumn, statusOptions } from "./statusColumn.js";
export { dateColumn } from "./dateColumn.js";
export { booleanColumn } from "./booleanColumn.js";

export type {
  BooleanColumnOptions,
  ColumnFactory,
  DateColumnOptions,
  StatusColumnOptions,
  StatusToneEntry,
  StatusToneMap,
} from "./columns.types.js";
