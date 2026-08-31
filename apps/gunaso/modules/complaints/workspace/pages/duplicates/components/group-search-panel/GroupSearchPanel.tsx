"use client";

import Link from "next/link";

import {
  Anchor,
  Group,
  Skeleton,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { MagnifyingGlassIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  GROUP_SEARCH_CAPTION,
  GROUP_SEARCH_PLACEHOLDER,
} from "../../duplicates.constants";
import type { GroupSearchPanelProps } from "./GroupSearchPanel.types";

/**
 * "Search existing groups" — the side panel's first section.
 *
 * **The question:** does a group already exist for this incident under a
 * title or code the operator can name?
 *
 * The one path to a group that already has two members reporting the same
 * incident — a third report otherwise has nowhere to go but "Suggested
 * matches", which only proposes *ungrouped* complaints (`duplicates.types.ts`).
 *
 * Fires on submit, not on keystroke — consistent with the app's no-fetch-on-
 * every-keystroke posture, even though only the "Suggested matches" panel
 * next to it carries the hard behavioural rule.
 *
 * ## Output contract
 * - **Empty** (idle, nothing searched yet) — the caption only.
 * - **No-results** — "No group matches “{query}”." once a search has run.
 * - **Loading** — two skeleton rows.
 * - **Request-failed** — inline note.
 * - **Permission-denied / Read-only / Archived / Conflicting-edits** — N/A;
 *   a read-only lookup with no per-row action beyond navigation.
 */
export function GroupSearchPanel({
  query,
  onQueryChange,
  onSearch,
  results,
  isFetching,
  isError,
  hasSearched,
}: GroupSearchPanelProps) {
  return (
    <Stack gap="xs">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
        }}
      >
        <TextInput
          leftSection={<MagnifyingGlassIcon aria-hidden="true" size={14} />}
          onChange={(event) => onQueryChange(event.currentTarget.value)}
          placeholder={GROUP_SEARCH_PLACEHOLDER}
          size="sm"
          value={query}
        />
      </form>

      <Text c="dimmed" fz="xs">
        {GROUP_SEARCH_CAPTION}
      </Text>

      <GroupSearchResults
        hasSearched={hasSearched}
        isError={isError}
        isFetching={isFetching}
        query={query}
        results={results}
      />
    </Stack>
  );
}

function GroupSearchResults({
  results,
  isFetching,
  isError,
  hasSearched,
  query,
}: Pick<
  GroupSearchPanelProps,
  "results" | "isFetching" | "isError" | "hasSearched" | "query"
>) {
  if (isFetching) {
    return (
      <Stack gap={6}>
        <Skeleton height={28} />
        <Skeleton height={28} />
      </Stack>
    );
  }

  if (isError) {
    return (
      <Group c="red" gap={6} wrap="nowrap">
        <WarningIcon aria-label="Failed" size={14} />
        <Text size="sm">The search did not complete.</Text>
      </Group>
    );
  }

  if (!hasSearched) return null;

  if (!results || results.length === 0) {
    return (
      <Text c="dimmed" size="sm">
        No group matches &ldquo;{query}&rdquo;.
      </Text>
    );
  }

  return (
    <Stack gap={6}>
      {results.map((group) => (
        <Group
          gap={6}
          justify="space-between"
          key={group.code}
          style={{
            border: "1px solid var(--mantine-color-default-border)",
            borderRadius: "var(--mantine-radius-sm)",
          }}
          p={8}
          wrap="nowrap"
        >
          <Stack gap={0} style={{ minWidth: 0 }}>
            <Text ff="monospace" fz="xs">
              {group.code}
            </Text>
            <Text fz="sm" truncate>
              {group.title}
            </Text>
          </Stack>
          <Anchor
            component={Link}
            fz="xs"
            href={`/duplicates/groups/${group.code}`}
            style={{ flexShrink: 0 }}
          >
            Open
          </Anchor>
        </Group>
      ))}
    </Stack>
  );
}
