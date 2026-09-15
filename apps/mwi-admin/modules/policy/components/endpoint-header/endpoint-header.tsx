"use client";

import { StatusBadge } from "@peppermint/admin";
import { Alert, Badge, Group, Stack, Text } from "@peppermint/ui";
import { KeyIcon, WarningIcon } from "@peppermint/ui/icons";

import { requiresSuperadmin } from "@/lib/superadmin";
import { formatGregorianDateTime } from "@/lib/bs";

import { RISK_TONES } from "../../policy.constants";

import type { EndpointHeaderProps } from "./endpoint-header.types";

/**
 * The top of `/policy/[permissionKey]` — the endpoint's own record
 * (`GET /policy/endpoints/<key>/`, `policy_engine_flows.md`'s
 * "Audit one permission's full history", step 1).
 *
 * **`requires_superadmin` is not on `PolicyEndpoint`** — `PolicyEndpoint`
 * carries `risk_level`, `is_internal`, `is_dependency_root` and the six
 * retirement fields, but not that flag (`policy_engine` §"`requires_superadmin`
 * is not exposed by this API"). The **SA** badge below is the
 * `lib/superadmin.ts` join, exactly as it is in `permission-tree.tsx` — see
 * `docs/AI.md` for why the two must never disagree.
 *
 * The retirement banner reads `is_deprecated` / `sunset_at` /
 * `replaced_by_permission_key` — step 1's own note.
 */
export function EndpointHeader({ endpoint }: EndpointHeaderProps) {
  const sa = requiresSuperadmin(endpoint.permission_key);

  return (
    <Stack gap="sm">
      <Stack gap={4}>
        <Group gap={6} wrap="nowrap">
          <KeyIcon aria-hidden size={16} />
          <Text ff="var(--font-mono)" fw={700} fz="h4">
            {endpoint.permission_key}
          </Text>
        </Group>
        <Text c="dimmed" fz="sm">
          {endpoint.display_name}
        </Text>
      </Stack>

      <Group gap="xs" wrap="wrap">
        <Badge color="gray" size="sm" variant="outline">
          {endpoint.http_method}
        </Badge>
        <Text c="dimmed" ff="var(--font-mono)" fz="xs">
          {endpoint.route_pattern}
        </Text>
        <StatusBadge tones={RISK_TONES} value={endpoint.risk_level} />
        {sa ? (
          <Badge
            color="red"
            leftSection={<WarningIcon aria-hidden size={12} />}
            size="sm"
            title="Requires the superadmin authority tier — see lib/superadmin.ts"
            variant="light"
          >
            Superadmin only
          </Badge>
        ) : null}
        {endpoint.is_internal ? (
          <Badge color="gray" size="sm" variant="outline">
            Internal
          </Badge>
        ) : null}
        {endpoint.is_dependency_root ? (
          <Badge color="gray" size="sm" variant="outline">
            Dependency root
          </Badge>
        ) : null}
        <Badge color="gray" size="sm" variant="outline">
          v{endpoint.current_version}
        </Badge>
      </Group>

      {endpoint.is_deprecated ? (
        <Alert
          color="red"
          icon={<WarningIcon size={16} />}
          radius="sm"
          variant="light"
        >
          <Stack gap={2}>
            <Text fw={600} inherit>
              Deprecated
              {endpoint.sunset_at
                ? ` — migrate by ${formatGregorianDateTime(endpoint.sunset_at)}`
                : ""}
            </Text>
            {endpoint.replaced_by_permission_key ? (
              <Text inherit>
                Replaced by{" "}
                <Text ff="var(--font-mono)" span>
                  {endpoint.replaced_by_permission_key}
                </Text>
              </Text>
            ) : null}
            {endpoint.removal_reason ? (
              <Text c="dimmed" inherit>
                {endpoint.removal_reason}
              </Text>
            ) : null}
          </Stack>
        </Alert>
      ) : null}

      {!endpoint.is_active ? (
        <Alert
          color="ink"
          icon={<WarningIcon size={16} />}
          radius="sm"
          variant="light"
        >
          Retired. Only visible with “Show retired permissions” on the tree.
        </Alert>
      ) : null}
    </Stack>
  );
}
