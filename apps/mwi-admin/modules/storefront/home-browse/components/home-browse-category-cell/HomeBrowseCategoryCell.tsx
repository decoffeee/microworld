"use client";

import { Group, Stack, Text } from "@peppermint/ui";

import { useHomeBrowseContext } from "../../home-browse.context";
import type { HomeBrowseCategoryCellProps } from "./HomeBrowseCategoryCell.types";

/**
 * The pinned category: its name, and below it where it sits in the tree, so
 * two "Accessories" under different departments read apart. Marked inactive
 * when the section's own reference says so.
 */
export function HomeBrowseCategoryCell({ row }: HomeBrowseCategoryCellProps) {
  const { categories } = useHomeBrowseContext();
  const parentPath = categories.get(row.category.id)?.parentPath;

  return (
    <Stack gap={0}>
      <Group gap={6} wrap="nowrap">
        <Text size="sm">{row.category.name}</Text>
        {row.category.is_active ? null : (
          <Text c="dimmed" size="xs">
            inactive
          </Text>
        )}
      </Group>
      {parentPath ? (
        <Text c="dimmed" size="xs">
          {parentPath}
        </Text>
      ) : null}
    </Stack>
  );
}
