"use client";

import {
  ActionIcon,
  Button,
  Group,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import { FolderIcon, InfoIcon } from "@peppermint/ui/icons";

import { ALL_APPS_LABEL } from "../../policy.constants";
import type { AppRailProps } from "./app-rail.types";

/**
 * The applications sidebar — `GET /policy/apps/`, paginated
 * (`policy_engine` §"Deviations": the apps list is the one list endpoint here
 * besides the changelog that paginates at all).
 *
 * Selecting a row **filters** the tree via `?app=<key>` (§"Applications
 * sidebar" in `policy_engine_flows.md`, step 3); the small info button opens
 * the **separate** detail drawer (step 4) — two different acts on the same
 * row, so they get two different controls rather than overloading a click.
 *
 * ### Output contract
 *
 * Loading, empty (an unsynced registry — `policy_engine_flows.md` step 1's
 * failure note) and request-failed are the caller's (`policy.tsx`), which
 * also owns the skeleton shape. Permission-denied is N/A. Read-only: nothing
 * here writes.
 */
export function AppRail({
  apps,
  total,
  page,
  pageSize,
  onPageChange,
  selectedAppKey,
  onSelect,
  onOpenDetail,
}: AppRailProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Stack gap={4}>
      <UnstyledButton
        onClick={() => onSelect(null)}
        style={{
          borderRadius: "var(--mantine-radius-sm)",
          fontWeight: selectedAppKey === null ? 600 : 400,
          padding: "4px var(--mantine-spacing-xs)",
        }}
      >
        <Text fz="xs">{ALL_APPS_LABEL}</Text>
      </UnstyledButton>

      {apps.map((app) => (
        <Group gap={4} justify="space-between" key={app.key} wrap="nowrap">
          <UnstyledButton
            onClick={() => onSelect(app.key)}
            style={{
              flex: 1,
              minWidth: 0,
              padding: "4px var(--mantine-spacing-xs)",
              textAlign: "left",
            }}
          >
            <Group gap="xs" wrap="nowrap">
              <FolderIcon aria-hidden size={13} />
              <Text
                fw={selectedAppKey === app.key ? 600 : 400}
                fz="xs"
                truncate
              >
                {app.display_name}
              </Text>
            </Group>
          </UnstyledButton>
          <ActionIcon
            aria-label={`View ${app.display_name} details`}
            onClick={() => onOpenDetail(app.key)}
            size="sm"
            variant="subtle"
          >
            <InfoIcon size={13} />
          </ActionIcon>
        </Group>
      ))}

      {pageCount > 1 ? (
        <Group gap="xs" justify="space-between" mt="xs">
          <Button
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            size="compact-xs"
            variant="default"
          >
            Previous
          </Button>
          <Text c="dimmed" fz="xs">
            Page {page} of {pageCount}
          </Text>
          <Button
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
            size="compact-xs"
            variant="default"
          >
            Next
          </Button>
        </Group>
      ) : null}
    </Stack>
  );
}
