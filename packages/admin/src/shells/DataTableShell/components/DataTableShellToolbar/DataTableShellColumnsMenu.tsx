"use client";

import { useState } from "react";
import { useTableStore } from "../../../../wrappers/DataTableWrapper/index.js";
import type { DataTableShellColumn } from "../../DataTableShell.types.js";
import { ColumnToggleList } from "./ColumnToggleList.js";
import { ToolbarIconButton } from "./ToolbarIconButton.js";
import { getColumnKey, getColumnLabel } from "./toolbar.utils.js";
import { ColumnsIcon } from "@peppermint/ui/icons";

interface DataTableShellColumnsMenuProps<T extends object> {
  columns: DataTableShellColumn<T>[];
}

export function DataTableShellColumnsMenu<T extends object>({
  columns,
}: DataTableShellColumnsMenuProps<T>) {
  const [opened, setOpened] = useState(false);

  const useTable = useTableStore();
  const columnVisibility = useTable((s) => s.columnVisibility);
  const toggleColumn = useTable((s) => s.toggleColumn);

  const isColumnVisible = (key: string, defaultVisible = true): boolean => {
    if (!(key in columnVisibility)) return defaultVisible;
    return columnVisibility[key] !== false;
  };

  const handleResetColumns = () => {
    columns.forEach((col) => {
      const key = getColumnKey(col);
      toggleColumn(key, col.defaultVisible !== false);
    });
  };

  const columnToggles = columns.map((col) => {
    const key = getColumnKey(col);
    return {
      key,
      label: getColumnLabel(col),
      visible: isColumnVisible(key, col.defaultVisible !== false),
    };
  });

  return (
    <ToolbarIconButton
      label="Columns"
      icon={<ColumnsIcon size={18} />}
      opened={opened}
      onToggle={() => setOpened((v) => !v)}
      onClose={() => setOpened(false)}
      width={220}
    >
      <ColumnToggleList
        columnToggles={columnToggles}
        toggleColumn={toggleColumn}
        handleResetColumns={handleResetColumns}
      />
    </ToolbarIconButton>
  );
}
