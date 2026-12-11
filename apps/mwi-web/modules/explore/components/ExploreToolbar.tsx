"use client";

import {
  Badge,
  Button,
  Grid,
  Group,
  Menu,
  Text,
  TextInput,
} from "@peppermint/ui";
import { CaretDownIcon, MagnifyingGlassIcon } from "@peppermint/ui/icons";

import { GRID, PANEL } from "@/config/theme/tokens";
import type { SortOption } from "../types";
import { SORT_OPTIONS } from "../types";

interface ExploreToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  sort: SortOption;
  onSortChange: (value: SortOption) => void;
  total: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
}

export function ExploreToolbar({
  search,
  onSearchChange,
  sort,
  onSortChange,
  total,
  page,
  pageSize,
  isLoading,
}: ExploreToolbarProps) {
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const sortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sort)?.label || "Sort";

  return (
    <Grid gap={GRID.colGap} align="center" h={PANEL.toolbarHeight} columns={12}>
      <Grid.Col span={{ base: 12, lg: 3, xl: 2 }} visibleFrom="lg">
        <Text size="xs" fw={600} c="brand.6">
          Advanced Search Filter
        </Text>
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 2 }} visibleFrom="lg">
        {isLoading ? (
          <Text size="xs" c="dimmed">
            Loading...
          </Text>
        ) : total === 0 ? (
          <Text size="xs" c="dimmed">
            No results
          </Text>
        ) : (
          <Text size="xs" c="dimmed">
            Showing {start} – {end} of {total}
          </Text>
        )}
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 5, xl: 6 }}>
        <TextInput
          placeholder="Search by name, brand, specs..."
          rightSection={<MagnifyingGlassIcon weight="bold" />}
          value={search}
          onChange={(e) => onSearchChange(e.currentTarget.value)}
          aria-label="Search products"
          styles={{
            input: {
              borderRadius: 0,
              textSize: "var(--mantine-font-size-xs)",
            },
          }}
        />
      </Grid.Col>

      <Grid.Col span={{ base: 12, lg: 2 }} visibleFrom="lg">
        <Menu position="bottom-end" offset={0}>
          <Menu.Target>
            <Button
              fullWidth
              justify="space-between"
              rightSection={<CaretDownIcon />}
            >
              {sortLabel}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {SORT_OPTIONS.map((option) => (
              <Menu.Item
                key={option.value}
                onClick={() => onSortChange(option.value)}
              >
                <Group justify="space-between">
                  <Text size="sm">{option.label}</Text>
                  {sort === option.value && <Badge size="sm">✓</Badge>}
                </Group>
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
      </Grid.Col>
    </Grid>
  );
}
