"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Stack, Text, TextInput } from "@peppermint/ui";
import { useTableStore } from "../../../../wrappers/DataTableWrapper/index.js";
import { ToolbarIconButton } from "./ToolbarIconButton.js";
import { MagnifyingGlassIcon } from "@peppermint/ui/icons";

interface DataTableShellSearchMenuProps {
  /** When true, renders inline content without the icon popover wrapper. */
  inline?: boolean;
  /** What the search covers. See `DataTableShellProps.searchScopeLabel`. */
  scopeLabel?: string;
  placeholder?: string;
}

export function DataTableShellSearchMenu({
  inline = false,
  scopeLabel = "all fields",
  placeholder = "Search…",
}: DataTableShellSearchMenuProps) {
  const [opened, setOpened] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const useTable = useTableStore();
  const search = useTable((s) => s.search);
  const setSearch = useTable((s) => s.setSearch);

  useEffect(() => {
    if (opened) {
      inputRef.current?.focus();
    }
  }, [opened]);

  const handleClose = () => {
    setOpened(false);
  };

  const content = (
    <Stack gap="xs">
      <Text size="xs" c="dimmed">
        Searches {scopeLabel}
      </Text>
      <TextInput
        ref={inputRef}
        size="xs"
        placeholder={placeholder}
        leftSection={<MagnifyingGlassIcon size={14} />}
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />
      {search.trim().length > 0 && (
        <Button size="xs" variant="subtle" onClick={() => setSearch("")}>
          Clear search
        </Button>
      )}
    </Stack>
  );

  if (inline) {
    return content;
  }

  return (
    <ToolbarIconButton
      label="Search"
      icon={<MagnifyingGlassIcon size={18} />}
      opened={opened}
      onToggle={() => setOpened((v) => !v)}
      onClose={handleClose}
      width={280}
    >
      {content}
    </ToolbarIconButton>
  );
}
