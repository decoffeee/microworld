"use client";

import {
  ActionIcon,
  Group,
  Kbd,
  Text,
  Tooltip,
  UnstyledButton,
} from "@peppermint/ui";
import { MagnifyingGlassIcon } from "@peppermint/ui/icons";

import type { AdminShellSearchProps } from "./admin-shell-search.types.js";

/**
 * The search control, directly under the brand.
 *
 * It is a **button that looks like a field**, not a field. Search in an admin
 * tool opens a finder — a palette, a spotlight — and a box you can type into
 * that then hands off to a palette is two interactions pretending to be one.
 * Looking like a field is the affordance; being a button is the truth.
 *
 * Position is the other half: first thing under the brand, same place on every
 * screen, so it becomes something the operator reaches for without looking.
 */
export function AdminShellSearch({ search, collapsed }: AdminShellSearchProps) {
  const label = search.placeholder ?? "Search";

  if (collapsed) {
    return (
      <Tooltip label={label} position="right" withArrow>
        <ActionIcon
          aria-label={label}
          color="gray"
          size="md"
          variant="default"
          onClick={search.onTrigger}
        >
          <MagnifyingGlassIcon size={14} />
        </ActionIcon>
      </Tooltip>
    );
  }

  return (
    <UnstyledButton
      aria-label={label}
      onClick={search.onTrigger}
      px="xs"
      style={{
        width: "100%",
        border: "1px solid var(--mantine-color-default-border)",
        borderRadius: "var(--mantine-radius-sm)",
        paddingBlock: "calc(var(--mantine-spacing-xs) / 2)",
      }}
    >
      <Group gap="xs" wrap="nowrap">
        <Text c="dimmed" style={{ display: "flex" }}>
          <MagnifyingGlassIcon size={14} />
        </Text>
        <Text c="dimmed" fw={400} size="xs">
          {label}
        </Text>
        {search.shortcut && (
          <Kbd ml="auto" size="xs">
            {search.shortcut}
          </Kbd>
        )}
      </Group>
    </UnstyledButton>
  );
}
