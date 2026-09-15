"use client";

import Link from "next/link";

import {
  Anchor,
  Badge,
  Button,
  Group,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { LinkSimpleIcon } from "@peppermint/ui/icons";

import {
  DEPENDENCY_DIRECTION_LABELS,
  DEPENDENCY_TYPE_LABELS,
} from "../../policy.constants";
import { useEndpointDependencies } from "../../policy.hooks";
import type { PolicyDependencyEdge } from "../../policy.types";

import type { DependencyPanelProps } from "./dependency-panel.types";

/**
 * `GET /policy/endpoints/<key>/dependencies/` — the Dependencies tab.
 *
 * **The response is `{ forward, backward }`, an object, not an array**
 * (`policy_engine` §"Dependencies — the direction matters"), so the two
 * halves render as separately-labelled sections, never one merged list.
 * `forward` = "This needs"; `backward` = "Would break" — §7's own words, used
 * verbatim rather than the meaningless "forward/backward".
 *
 * ### Output contract
 *
 * Loading is two skeleton sections. `NOT_FOUND` is the tab-level
 * request-failed with retry (unreachable in practice since the parent page
 * already resolved the key, but the sub-resource has its own 404 per the
 * digest's error table, so it is handled here too). **Empty is content**: a
 * dependency-root endpoint (`is_dependency_root`) legitimately has empty
 * `forward`, and a leaf with nothing depending on it legitimately has empty
 * `backward` — both render as a plain sentence, not an error. Permission-denied
 * is N/A. Read-only: this is a warning panel, not a revoke control — this
 * module has no permission-granting or -revoking API to call
 * (`policy_engine_flows.md`'s "Cross-app dependencies").
 */
export function DependencyPanel({ permissionKey }: DependencyPanelProps) {
  const dependencies = useEndpointDependencies(permissionKey);

  if (dependencies.isPending) {
    return (
      <Stack gap="md">
        <Skeleton height={60} radius="sm" />
        <Skeleton height={60} radius="sm" />
      </Stack>
    );
  }

  if (dependencies.isError) {
    return (
      <Stack align="flex-start" gap="xs">
        <Text fz="sm">The dependency graph could not be loaded.</Text>
        <Button
          onClick={() => void dependencies.refetch()}
          size="xs"
          variant="default"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <DependencySection
        edges={dependencies.data?.forward ?? []}
        emptyNote="Nothing else has to be granted before this endpoint works."
        title={DEPENDENCY_DIRECTION_LABELS.forward}
      />
      <DependencySection
        edges={dependencies.data?.backward ?? []}
        emptyNote="Nothing else in this registry depends on this endpoint."
        title={DEPENDENCY_DIRECTION_LABELS.backward}
      />
    </Stack>
  );
}

function DependencySection({
  title,
  edges,
  emptyNote,
}: {
  title: string;
  edges: PolicyDependencyEdge[];
  emptyNote: string;
}) {
  return (
    <Stack gap={6}>
      <Text fw={600} fz="sm">
        {title}
      </Text>
      {edges.length === 0 ? (
        <Text c="dimmed" fz="xs">
          {emptyNote}
        </Text>
      ) : (
        <Stack gap={6}>
          {edges.map((edge) => (
            <Group
              gap="xs"
              justify="space-between"
              key={edge.target_endpoint__permission_key}
              wrap="wrap"
            >
              <Group gap={6} wrap="nowrap">
                <LinkSimpleIcon aria-hidden size={12} />
                <Anchor
                  component={Link}
                  ff="var(--font-mono)"
                  fz="xs"
                  href={`/policy/${edge.target_endpoint__permission_key}`}
                >
                  {edge.target_endpoint__permission_key}
                </Anchor>
              </Group>
              <Group gap={6}>
                <Badge color="gray" size="xs" variant="outline">
                  {DEPENDENCY_TYPE_LABELS[edge.dependency_type]}
                </Badge>
                {edge.reason ? (
                  <Text c="dimmed" fz="xs">
                    {edge.reason}
                  </Text>
                ) : null}
              </Group>
            </Group>
          ))}
        </Stack>
      )}
    </Stack>
  );
}
