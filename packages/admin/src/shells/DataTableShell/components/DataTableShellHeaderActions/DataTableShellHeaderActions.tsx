"use client";

import { ActionIcon, Menu, Tooltip } from "@peppermint/ui";
import {
  ArrowClockwiseIcon,
  DotsThreeVerticalIcon,
  DownloadSimpleIcon,
} from "@peppermint/ui/icons";

import { useTableData } from "../../../../wrappers/DataTableWrapper/index.js";

const ITEM_STYLE = { fontSize: "var(--mantine-font-size-xs)" };

/**
 * Serialises the current page's rows to CSV.
 *
 * Keys come from the union of every row rather than the first one: rows arriving
 * from a REST API routinely omit null fields, so keying off `rows[0]` silently
 * drops whole columns whenever the first record happens to be the sparse one.
 */
function exportRowsToCsv(rows: Record<string, unknown>[], filename: string) {
  if (rows.length === 0) return;

  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const csv = [
    keys.map((k) => JSON.stringify(k)).join(","),
    ...rows.map((row) =>
      keys.map((k) => JSON.stringify(row[k] ?? "")).join(","),
    ),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${filename}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

interface DataTableShellHeaderActionsProps {
  exportFilename?: string;
}

export function DataTableShellHeaderActions({
  exportFilename = "export",
}: DataTableShellHeaderActionsProps) {
  const { rows, refetch } = useTableData<Record<string, unknown>>();
  const hasRows = rows.length > 0;

  return (
    <Menu position="bottom-end" shadow="md" width={200} withinPortal>
      <Menu.Target>
        <Tooltip label="Table actions" position="bottom" withArrow>
          <ActionIcon
            aria-label="Table actions"
            color="gray"
            size="md"
            variant="subtle"
          >
            <DotsThreeVerticalIcon size={16} weight="bold" />
          </ActionIcon>
        </Tooltip>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Item
          leftSection={<ArrowClockwiseIcon aria-hidden size={14} />}
          style={ITEM_STYLE}
          onClick={() => refetch()}
        >
          Reload table
        </Menu.Item>

        <Menu.Item
          disabled={!hasRows}
          leftSection={<DownloadSimpleIcon aria-hidden size={14} />}
          style={ITEM_STYLE}
          onClick={() => exportRowsToCsv(rows, exportFilename)}
        >
          {hasRows ? "Export as CSV" : "Nothing to export"}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
