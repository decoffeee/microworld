"use client";

import { Button, Center, Stack, Text } from "@peppermint/ui";
import { SmileyNervousIcon, WarningIcon } from "@peppermint/ui/icons";

interface DataTableShellEmptyStateProps {
  /** Render the failure variant instead of either empty variant. */
  error?: boolean;
  /**
   * True when a search or filter is narrowing the table.
   *
   * This is the difference between "nothing matched what you asked for" and
   * "there is nothing here yet", and the two must not share copy: the first is
   * a dead end the operator can back out of, the second is a state of the world
   * they cannot. Only the first offers a way to widen.
   */
  filtered?: boolean;
  /**
   * What the search actually covers, e.g. "the complaint ID and title only".
   * Repeated here because a no-results state is exactly where a wrong
   * assumption about scope surfaces — someone searched a field that is not
   * searchable and got silence.
   */
  searchScopeLabel?: string;
  onClearFilters?: () => void;
}

export function DataTableShellEmptyState({
  error = false,
  filtered = false,
  searchScopeLabel,
  onClearFilters,
}: DataTableShellEmptyStateProps) {
  if (error) {
    return (
      <Center py="xl">
        <Stack align="center" gap="xs">
          <WarningIcon
            aria-hidden
            color="var(--mantine-color-red-6)"
            size={40}
            weight="duotone"
          />
          <Text c="red" size="sm" ta="center">
            Couldn’t load records.
          </Text>
          <Text c="dimmed" size="xs" ta="center">
            Something went wrong. Try again in a moment.
          </Text>
        </Stack>
      </Center>
    );
  }

  if (filtered) {
    return (
      <Center py="xl">
        <Stack align="center" gap="xs" maw={360}>
          <SmileyNervousIcon aria-hidden size={40} weight="duotone" />
          <Text c="dimmed" size="sm" ta="center">
            No results for these filters.
          </Text>
          <Text c="dimmed" size="xs" ta="center">
            {searchScopeLabel
              ? `Try widening them. Search covers ${searchScopeLabel}.`
              : "Try widening them."}
          </Text>
          {onClearFilters && (
            <Button
              mt={4}
              size="compact-xs"
              variant="light"
              onClick={onClearFilters}
            >
              Clear filters
            </Button>
          )}
        </Stack>
      </Center>
    );
  }

  return (
    <Center py="xl">
      <Stack align="center" gap="xs" maw={360}>
        <SmileyNervousIcon aria-hidden size={40} weight="duotone" />
        <Text c="dimmed" size="sm" ta="center">
          Nothing here yet.
        </Text>
        <Text c="dimmed" size="xs" ta="center">
          Records will appear as they are created.
        </Text>
      </Stack>
    </Center>
  );
}
