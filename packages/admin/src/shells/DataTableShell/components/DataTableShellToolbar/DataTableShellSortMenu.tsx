"use client";

import { useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@peppermint/ui";
import { useTableStore } from "../../../../wrappers/DataTableWrapper/index.js";
import type { DataTableShellColumn } from "../../DataTableShell.types.js";
import { ToolbarIconButton } from "./ToolbarIconButton.js";
import { getColumnKey, getColumnLabel } from "./toolbar.utils.js";
import { ArrowsDownUpIcon, MagnifyingGlassIcon } from "@peppermint/ui/icons";

interface DataTableShellSortMenuProps<T extends object> {
  columns: DataTableShellColumn<T>[];
  /** When true, renders inline content without the icon popover wrapper. */
  inline?: boolean;
}

export function DataTableShellSortMenu<T extends object>({
  columns,
  inline = false,
}: DataTableShellSortMenuProps<T>) {
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState("");

  const useTable = useTableStore();
  const sort = useTable((s) => s.sort);
  const toggleSort = useTable((s) => s.toggleSort);
  const setSort = useTable((s) => s.setSort);

  const sortableColumns = columns.filter((col) => col.sortable);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredColumns = sortableColumns.filter((col) =>
    getColumnLabel(col).toLowerCase().includes(normalizedQuery),
  );

  const getSortState = (key: string) => sort.find((s) => s.field === key);

  const handleClose = () => {
    setOpened(false);
    setQuery("");
  };

  const content = (
    <Stack gap="xs">
      <TextInput
        size="xs"
        placeholder="Sort by"
        leftSection={<MagnifyingGlassIcon size={14} />}
        value={query}
        onChange={(e) => setQuery(e.currentTarget.value)}
      />
      <Stack gap={0} mah={240} style={{ overflowY: "auto" }}>
        {filteredColumns.map((col) => {
          const key = getColumnKey(col);
          const label = getColumnLabel(col);
          const state = getSortState(key);
          const sortIndex = sort.findIndex((s) => s.field === key);

          return (
            <Button
              key={key}
              justify="space-between"
              variant={state ? "light" : "subtle"}
              size="xs"
              onClick={() => toggleSort(key)}
              rightSection={
                state ? (
                  <Badge size="xs" variant="light">
                    {String(sortIndex + 1)}{" "}
                    {state.direction === "asc" ? "\u2191" : "\u2193"}
                  </Badge>
                ) : null
              }
            >
              {label}
            </Button>
          );
        })}
        {filteredColumns.length === 0 && (
          <Text size="xs" c="dimmed" ta="center" py="sm">
            {sortableColumns.length === 0
              ? "No sortable columns"
              : "No columns match"}
          </Text>
        )}
      </Stack>
      {sort.length > 0 && (
        <Button size="xs" variant="subtle" onClick={() => setSort([])}>
          Clear sort
        </Button>
      )}
    </Stack>
  );

  if (inline) return content;

  if (sortableColumns.length === 0) {
    return (
      <Tooltip label="Sort" withArrow position="bottom">
        <ActionIcon
          variant="subtle"
          color="gray"
          size="md"
          aria-label="Sort"
          disabled
        >
          <ArrowsDownUpIcon size={18} />
        </ActionIcon>
      </Tooltip>
    );
  }

  return (
    <ToolbarIconButton
      label="Sort"
      icon={<ArrowsDownUpIcon size={18} />}
      opened={opened}
      onToggle={() => setOpened((v) => !v)}
      onClose={handleClose}
      width={280}
    >
      {content}
    </ToolbarIconButton>
  );
}
