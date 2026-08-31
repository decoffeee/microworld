"use client";

import { useState } from "react";
import {
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  useQuery,
} from "@peppermint/ui";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/dist/csr/ClockCounterClockwise";

import { tokens } from "@/config/design";
import {
  CHANGE_ACTION_TYPE_LABEL,
  listMyHistory,
  profileKeys,
} from "@/lib/profiles";
import { formatGregorian } from "@/lib/work";
import type { HistoryTabProps } from "../../Profile.types";

/**
 * What has changed on this profile, and who changed it.
 *
 * Loaded on request rather than on mount. `/me/history/` does not itself write
 * an access event — its administrative counterpart `/{id}/history/` does — but
 * it is a paginated read nobody needs on every visit, and keeping it behind a
 * click matches how the audited version has to behave.
 */
export function HistoryTab({ organizationId }: HistoryTabProps) {
  const [requested, setRequested] = useState(false);

  const query = useQuery({
    queryKey: profileKeys.meHistory(organizationId ?? undefined),
    queryFn: () => listMyHistory(organizationId ?? undefined),
    enabled: requested,
    retry: false,
  });

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center">
          <Text fw={600} size="sm">
            Change history
          </Text>
          {requested ? null : (
            <Button
              variant="subtle"
              size="compact-xs"
              color="brand"
              leftSection={<ClockCounterClockwiseIcon size={13} aria-hidden />}
              onClick={() => setRequested(true)}
            >
              Show history
            </Button>
          )}
        </Group>

        {!requested ? (
          <Text size="sm" c="dimmed">
            Every change to your profile is recorded — what changed, who changed
            it, and why.
          </Text>
        ) : query.isLoading ? (
          <Stack gap={6}>
            <Skeleton height={14} radius="sm" />
            <Skeleton height={14} radius="sm" w="60%" />
          </Stack>
        ) : query.isError ? (
          <Group gap="sm">
            <Text size="sm" c="dimmed">
              Couldn&apos;t load the history.
            </Text>
            <Button
              variant="subtle"
              size="compact-xs"
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </Group>
        ) : query.data && query.data.items.length > 0 ? (
          <Stack gap={0}>
            {query.data.items.map((event, index) => (
              <Stack
                key={event.id}
                gap={2}
                py={9}
                style={{
                  borderTop:
                    index === 0 ? undefined : `1px solid ${tokens.line}`,
                }}
              >
                <Group gap={8} wrap="nowrap">
                  <Text size="sm" fw={500}>
                    {CHANGE_ACTION_TYPE_LABEL[event.action_type] ??
                      event.action_type}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {event.section_type.replace(/_/g, " ")}
                  </Text>
                </Group>
                <Text size="xs" c="dimmed">
                  {event.actor_username || "Someone"} ·{" "}
                  {formatGregorian(event.occurred_at)}
                  {event.change_reason ? ` · ${event.change_reason}` : ""}
                </Text>
              </Stack>
            ))}
          </Stack>
        ) : (
          <Text size="sm" c="dimmed">
            Nothing has changed on your profile yet.
          </Text>
        )}
      </Stack>
    </Paper>
  );
}
