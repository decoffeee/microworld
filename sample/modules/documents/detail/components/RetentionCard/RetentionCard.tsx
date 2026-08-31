"use client";

import { useState } from "react";
import {
  Button,
  Group,
  Paper,
  Select,
  Stack,
  Text,
  useQuery,
} from "@peppermint/ui";

import { tokens } from "@/config/design";
import {
  RETENTION_TRIGGER_LABEL,
  documentKeys,
  listRetentionPolicies,
  useAssignRetentionPolicy,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import type { RetentionCardProps } from "../../DocumentDetail.types";

/**
 * How long this document must be kept, and until when.
 *
 * A `null` due date is correct rather than missing data: a schedule that
 * triggers on withdrawal has no due date while the document is still in
 * circulation, and the clock starts the moment it is withdrawn. Rendering that
 * as "not set" would be wrong for every such schedule, so it is spelled out.
 */
export function RetentionCard({
  document,
  organizationId,
}: RetentionCardProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const assign = useAssignRetentionPolicy(document.id, organizationId ?? "");

  const policies = useQuery({
    queryKey: documentKeys.retentionPolicyList({
      organization_id: organizationId ?? "",
    }),
    queryFn: () =>
      listRetentionPolicies({ organization_id: organizationId as string }),
    enabled: Boolean(organizationId),
    retry: false,
  });

  const current = policies.data?.items.find(
    (policy) => policy.id === document.retention_policy,
  );

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Text fw={600} size="sm">
          Retention
        </Text>

        {document.retention_policy ? (
          <Stack gap={4}>
            <Text size="sm">
              {current
                ? current.display_name_en || current.display_name_np
                : "On a schedule"}
            </Text>
            {current ? (
              <Text size="xs" c="dimmed">
                {current.retention_days} days ·{" "}
                {RETENTION_TRIGGER_LABEL[current.retention_trigger]}
              </Text>
            ) : null}
            <Text size="xs" c={tokens.muted}>
              {document.retention_due_at
                ? `Due for disposal ${formatGregorian(document.retention_due_at)}`
                : "No due date yet — this schedule starts counting when the document is withdrawn."}
            </Text>
          </Stack>
        ) : (
          <Stack gap="xs">
            <Text size="sm" c="dimmed">
              No retention schedule. A document can&apos;t be disposed of
              without one — destruction needs a rule behind it.
            </Text>
            <Select
              placeholder={
                policies.isLoading ? "Loading schedules…" : "Choose a schedule"
              }
              data={(policies.data?.items ?? []).map((policy) => ({
                value: policy.id,
                label: policy.display_name_en || policy.display_name_np,
              }))}
              value={selected}
              onChange={setSelected}
              size="xs"
            />
            <Group justify="flex-end">
              <Button
                size="compact-xs"
                color="brand"
                disabled={!selected}
                loading={assign.isPending}
                onClick={() => selected && assign.mutate(selected)}
              >
                Assign schedule
              </Button>
            </Group>
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
