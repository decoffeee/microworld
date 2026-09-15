"use client";

import { useState } from "react";

import {
  Badge,
  Box,
  Button,
  Code,
  Group,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import { CaretDownIcon, CaretRightIcon } from "@peppermint/ui/icons";

import { formatGregorianDateTime } from "@/lib/bs";

import { useEndpointVersions } from "../../policy.hooks";
import type { PolicyEndpointVersion } from "../../policy.types";

import type { VersionHistoryTabProps } from "./version-history-tab.types";

/**
 * `GET /policy/endpoints/<key>/versions/` — the Version history tab.
 *
 * Most-recent-first, never deleted, exactly one `is_current: true` — derived
 * server-side, not stored (`policy_engine` §"Versions and the changelog"), so
 * this component only renders the flag, never computes it.
 *
 * `snapshot` is opaque — its keys are not contractually pinned, so it renders
 * as a raw JSON block behind a twisty, never a typed diff. Inline, not a
 * nested modal (`DESIGN.md` Part 5F), the same accordion shape
 * `taxonomy`'s `AttributePanel` uses for a value list.
 *
 * ### Output contract
 *
 * Loading is skeleton rows. Never paginated, so there is no page-range case.
 * Request-failed is inline with retry. Empty is unreachable in practice — a
 * registered endpoint always has at least its creating version — but renders
 * a plain sentence rather than nothing if the registry is ever in that state.
 * Permission-denied is N/A. Read-only throughout.
 */
export function VersionHistoryTab({ permissionKey }: VersionHistoryTabProps) {
  const versions = useEndpointVersions(permissionKey);

  if (versions.isPending) {
    return (
      <Stack gap="xs">
        {[0, 1].map((row) => (
          <Skeleton height={48} key={row} radius="sm" />
        ))}
      </Stack>
    );
  }

  if (versions.isError) {
    return (
      <Stack align="flex-start" gap="xs">
        <Text fz="sm">Version history could not be loaded.</Text>
        <Button
          onClick={() => void versions.refetch()}
          size="xs"
          variant="default"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  if ((versions.data?.length ?? 0) === 0) {
    return (
      <Text c="dimmed" fz="sm">
        No version history recorded.
      </Text>
    );
  }

  return (
    <Stack gap={4}>
      {versions.data?.map((version) => (
        <VersionRow key={version.id} version={version} />
      ))}
    </Stack>
  );
}

function VersionRow({ version }: { version: PolicyEndpointVersion }) {
  const [open, setOpen] = useState(false);

  return (
    <Box
      style={{ borderBottom: "1px solid var(--bit-hair)", paddingBottom: 4 }}
    >
      <Group gap="xs" wrap="wrap">
        <UnstyledButton
          aria-expanded={open}
          aria-label={open ? "Hide snapshot" : "Show snapshot"}
          onClick={() => setOpen((value) => !value)}
          style={{ display: "flex" }}
        >
          {open ? (
            <CaretDownIcon aria-hidden size={12} />
          ) : (
            <CaretRightIcon aria-hidden size={12} />
          )}
        </UnstyledButton>

        <Text ff="var(--font-mono)" fw={600} fz="xs">
          v{version.version}
        </Text>
        <Badge color="gray" size="xs" variant="outline">
          {version.http_method}
        </Badge>
        <Text c="dimmed" fz="xs" truncate>
          {version.route_pattern}
        </Text>
        {version.is_current ? (
          <Badge color="ink" size="xs" variant="light">
            current
          </Badge>
        ) : null}
        {version.is_deprecated ? (
          <Badge color="gray" size="xs" variant="outline">
            deprecated
          </Badge>
        ) : null}
        <Text c="dimmed" fz="xs" ml="auto">
          {formatGregorianDateTime(version.created_at)}
        </Text>
      </Group>

      {open ? (
        <Box pb="xs" pl={20} pt={4}>
          <Code block fz={10}>
            {JSON.stringify(version.snapshot, null, 2)}
          </Code>
        </Box>
      ) : null}
    </Box>
  );
}
