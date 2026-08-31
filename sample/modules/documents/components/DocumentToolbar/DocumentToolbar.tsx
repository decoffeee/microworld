"use client";

import {
  Button,
  Group,
  Loader,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
} from "@peppermint/ui";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";

import { tokens } from "@/config/design";
import { CLASSIFICATION_LABEL, type Classification } from "@/lib/documents";
import type { DocumentToolbarProps } from "../../Documents.types";

/**
 * Search and filter the document list.
 *
 * The note about search overriding the filters is not padding: the backend
 * ignores `classification` and `include_withdrawn` entirely while `q` is
 * non-blank, so without saying so a user would watch their filter silently
 * stop applying the moment they typed.
 */
export function DocumentToolbar({
  filters,
  onChange,
  onClear,
  isFetching,
  total,
}: DocumentToolbarProps) {
  const searching = Boolean(filters.q.trim());
  const active =
    searching || Boolean(filters.classification) || filters.includeWithdrawn;

  return (
    <Stack gap="sm">
      <Group gap="sm" align="flex-end" wrap="wrap">
        <TextInput
          label="Search titles"
          placeholder="Title in Devanagari, English or romanized"
          leftSection={<MagnifyingGlassIcon size={15} aria-hidden />}
          rightSection={isFetching ? <Loader size={14} /> : null}
          value={filters.q}
          onChange={(event) => onChange({ q: event.currentTarget.value })}
          style={{ flex: "1 1 280px" }}
        />
        <Select
          label="Sensitivity"
          placeholder="Any"
          data={Object.entries(CLASSIFICATION_LABEL).map(([value, label]) => ({
            value,
            label,
          }))}
          value={filters.classification || null}
          onChange={(value) =>
            onChange({ classification: (value ?? "") as Classification | "" })
          }
          clearable
          disabled={searching}
          style={{ flex: "0 1 180px" }}
        />
      </Group>

      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Group gap="md">
          <Switch
            size="xs"
            color="brand"
            label="Include withdrawn"
            checked={filters.includeWithdrawn}
            disabled={searching}
            onChange={(event) =>
              onChange({ includeWithdrawn: event.currentTarget.checked })
            }
          />
          {active ? (
            <Button
              variant="subtle"
              size="compact-xs"
              color="gray"
              onClick={onClear}
            >
              Clear
            </Button>
          ) : null}
        </Group>
        {total !== null ? (
          <Text size="xs" c={tokens.muted}>
            {total} document{total === 1 ? "" : "s"}
          </Text>
        ) : null}
      </Group>

      {searching ? (
        <Text size="xs" c="dimmed">
          While searching, the sensitivity filter and “include withdrawn” don’t
          apply — search covers every document you can see.
        </Text>
      ) : null}
    </Stack>
  );
}
