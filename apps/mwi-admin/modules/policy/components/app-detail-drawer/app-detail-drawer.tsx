"use client";

import { StatusBadge } from "@peppermint/admin";
import {
  Badge,
  Button,
  Drawer,
  Group,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
} from "@peppermint/ui";
import { KeyIcon } from "@peppermint/ui/icons";

import { useApplication } from "../../policy.hooks";
import { RISK_TONES } from "../../policy.constants";

import type { AppDetailDrawerProps } from "./app-detail-drawer.types";

/**
 * `GET /policy/apps/<app_key>/` — the application detail drawer
 * (`policy_engine_flows.md`, "Render a role editor…" step 4).
 *
 * Models have no defined shape in the digest (`policy.types.ts`'s
 * `PolicyModel` docblock); this renders the placeholder list. Endpoints are
 * the app's full registered set — **not** filtered by the tree's category
 * mapping, which is exactly why `audit.event.facets` (deprecated, absent from
 * the tree) is reachable from here.
 *
 * ### Output contract
 *
 * Loading is a skeleton shaped like the drawer's body. `NOT_FOUND` renders
 * "not registered" inline (`policy_engine_flows.md` step 4's own failure
 * note) rather than closing silently. Permission-denied is N/A. Read-only:
 * nothing here writes, and clicking an endpoint only navigates.
 */
export function AppDetailDrawer({
  appKey,
  onClose,
  onOpenEndpoint,
}: AppDetailDrawerProps) {
  const detail = useApplication(appKey);

  return (
    <Drawer
      onClose={onClose}
      opened={appKey !== null}
      position="right"
      size="md"
      title={detail.data?.display_name ?? appKey ?? ""}
    >
      <Stack gap="md" p="md">
        {detail.isPending ? (
          <Stack gap="sm">
            <Skeleton height={16} radius="sm" width="60%" />
            <Skeleton height={60} radius="sm" />
            <Skeleton height={120} radius="sm" />
          </Stack>
        ) : detail.isError ? (
          <Stack align="flex-start" gap="xs">
            <Text fw={600} fz="sm">
              That application could not be opened
            </Text>
            <Text c="dimmed" fz="xs">
              It may not be registered, or the connection dropped.
            </Text>
            <Button
              onClick={() => void detail.refetch()}
              size="xs"
              variant="default"
            >
              Try again
            </Button>
          </Stack>
        ) : detail.data ? (
          <>
            <Stack gap={4}>
              <Text c="dimmed" fz="xs">
                {detail.data.description || "No description."}
              </Text>
              <Group gap="xs">
                <Badge color="gray" size="xs" variant="outline">
                  v{detail.data.current_version}
                </Badge>
                {detail.data.is_deprecated ? (
                  <Badge color="red" size="xs" variant="light">
                    Deprecated
                  </Badge>
                ) : null}
              </Group>
            </Stack>

            <Stack gap={4}>
              <Text c="dimmed" fw={600} fz="xs" tt="uppercase">
                Models
              </Text>
              {detail.data.policy_models.length === 0 ? (
                <Text c="dimmed" fz="xs">
                  None registered.
                </Text>
              ) : (
                detail.data.policy_models.map((model) => (
                  <Text fz="xs" key={model.key}>
                    {model.display_name}
                  </Text>
                ))
              )}
            </Stack>

            <Stack gap={4}>
              <Text c="dimmed" fw={600} fz="xs" tt="uppercase">
                Endpoints ({detail.data.endpoints.length})
              </Text>
              {detail.data.endpoints.map((endpoint) => (
                <UnstyledButton
                  key={endpoint.permission_key}
                  onClick={() => onOpenEndpoint(endpoint.permission_key)}
                  style={{ textAlign: "left" }}
                >
                  <Group gap="xs" wrap="nowrap">
                    <KeyIcon aria-hidden size={12} />
                    <Text ff="var(--font-mono)" fz="xs" truncate>
                      {endpoint.permission_key}
                    </Text>
                    <StatusBadge
                      tones={RISK_TONES}
                      value={endpoint.risk_level}
                    />
                    {endpoint.is_deprecated ? (
                      <Badge color="gray" size="xs" variant="outline">
                        retired
                      </Badge>
                    ) : null}
                  </Group>
                </UnstyledButton>
              ))}
            </Stack>
          </>
        ) : null}
      </Stack>
    </Drawer>
  );
}
