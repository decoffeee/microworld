"use client";

import {
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  useQuery,
} from "@peppermint/ui";

import { tokens } from "@/config/design";
import {
  ACCESS_ACTION_LABEL,
  documentKeys,
  listAccessEvents,
} from "@/lib/documents";
import { formatGregorian } from "@/lib/work";
import type { AccessTrailProps } from "../../DocumentDetail.types";

/**
 * Who retrieved this document, and when.
 *
 * Append-only, and it records refusals as well as successes — a denied attempt
 * is as much part of the record as a granted one. It shows authorization and
 * the start of a transfer, **not** confirmed delivery, so nothing here is
 * labelled "downloaded".
 *
 * Reading this trail does not append to it.
 */
export function AccessTrail({ documentId }: AccessTrailProps) {
  const query = useQuery({
    queryKey: documentKeys.accessEvents(documentId),
    queryFn: () => listAccessEvents(documentId),
    retry: false,
  });

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="sm">
        <Text fw={600} size="sm">
          Retrieval history
        </Text>

        {query.isLoading ? (
          <Skeleton height={40} radius="sm" />
        ) : query.isError ? (
          <Group gap="sm">
            <Text size="sm" c="dimmed">
              Couldn&apos;t load the retrieval history.
            </Text>
            <Button
              size="compact-xs"
              variant="subtle"
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </Group>
        ) : (query.data?.items.length ?? 0) === 0 ? (
          <Text size="sm" c="dimmed">
            Nobody has retrieved this file yet.
          </Text>
        ) : (
          <Stack gap={0}>
            {query.data?.items.map((event, index) => (
              <Stack
                key={event.id}
                gap={2}
                py={9}
                style={{
                  borderTop:
                    index === 0 ? undefined : `1px solid ${tokens.line}`,
                }}
              >
                <Text size="sm">{ACCESS_ACTION_LABEL[event.action]}</Text>
                <Text size="xs" c="dimmed">
                  {formatGregorian(event.occurred_at)}
                  {event.consumer_app ? ` · via ${event.consumer_app}` : ""}
                  {event.reason ? ` · ${event.reason}` : ""}
                </Text>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
