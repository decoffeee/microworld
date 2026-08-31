export { DataTableShell } from "./DataTableShell.js";
export {
  DataTableShellContext,
  useDataTableShellContext,
} from "./DataTableShell.context.js";
export type { DataTableShellContextValue } from "./DataTableShell.context.js";
export { DataTableShellToolbar } from "./components/DataTableShellToolbar/index.js";
export { DataTableShellTable } from "./components/DataTableShellTable/index.js";
export { DataTableShellNestedTable } from "./components/DataTableShellNestedTable/index.js";
export type { DataTableShellNestedTableProps } from "./components/DataTableShellNestedTable/index.js";

// `AccessMenu` and `BookmarkButton` are @peppermint/ui components — import them
// from there. Only their *types* are re-exported, under the shell's own names,
// because they appear in `DataTableShellProps` and a consumer typing a handler
// should not need a second import to name its argument.
export type {
  DataTableShellProps,
  DataTableShellTab,
  DataTableShellColumn,
  DataTableShellColumnIcon,
  DataTableColumnFilter,
  DataTableColumnFilterType,
  DataTableShellModuleInfo,
  DataTableShellModuleAccess,
  DataTableShellModuleAccessChange,
  ModuleAccessAccount,
  ModuleAccessRole,
  ModuleAccessLevel,
  DataTableShellToolbarProps,
  DataTableShellTableProps,
  DataTableShellTableActionsProps,
} from "./DataTableShell.types.js";
