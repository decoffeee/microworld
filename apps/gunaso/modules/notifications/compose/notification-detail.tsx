"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import {
  Alert,
  Anchor,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon, WarningIcon } from "@peppermint/ui/icons";
import { useQueryClient } from "@tanstack/react-query";

import { PollingNotice, usePollingInterval } from "@/components";

import { AttemptsTable, FrozenRecordPanel } from "./components";
import {
  STATUS_TONES,
  isTerminalStatus,
} from "./notification-compose.constants";
import {
  notificationKeys,
  useArchiveNotification,
  useCancelNotification,
  useNotificationEvent,
} from "./notification-compose.hooks";
import type { NotificationEvent } from "./notification-compose.types";

const QUEUE_ROUTE = "/queues/notifications";

/**
 * The notification detail — "the same shape as the handoff detail"
 * (`.references/ux-flows/wireframes/forwarding-detail.html`), applied to a
 * notification instead of a forwarding handoff.
 *
 * **The question:** did this go out, and if not, what is it waiting on?
 *
 * Reads the id from the route (`useParams`), takes no props. Polls with
 * `usePollingInterval`, which **stops dead** the moment the event reaches a
 * terminal state (`sent`, `permanent_failure`, `cancelled`, `archived`) — there
 * is nothing on this screen to wait for, and the copy says so.
 *
 * ## Output contract
 * - **Empty** — N/A; a single record's detail, not a list.
 * - **Loading** — status-region and card skeletons.
 * - **Request-failed (retry)** — the event failed to load; retry in place.
 * - **Permission-denied** — N/A here; the route guard is `AdminShell`'s concern.
 * - **Read-only** — the whole page **is** read-only except Cancel/Archive —
 *   nothing about a queued or sent notification is ever edited from here, by
 *   design (see `FrozenRecordPanel`).
 * - **Archived** — its own terminal status; Cancel and Archive both disappear,
 *   leaving only the frozen record and the attempt trail.
 * - **Conflicting edits** — N/A; nothing but the worker moves this record, and
 *   the worker only appends attempt rows, never rewrites one.
 * - **Unsaved changes** — N/A; no form lives on this page.
 * - **Long-running job** — this page's entire reason to exist: the status
 *   region + `PollingNotice` say "there is nothing to wait on this screen for"
 *   rather than a spinner that invites the operator to sit and watch.
 */
export function ModuleNotificationDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const queryClient = useQueryClient();

  // Peeked from the cache rather than from this render's own query result —
  // that result does not exist yet at the point `refetchInterval` has to be
  // built. A stale or absent cache entry defaults to "keep polling", which is
  // the safe default: it costs one extra request, never a stuck spinner.
  const cached = queryClient.getQueryData<NotificationEvent>(
    notificationKeys.detail(id),
  );
  const refetchInterval = usePollingInterval({
    isTerminal: cached ? isTerminalStatus(cached.status) : false,
  });

  const query = useNotificationEvent(id, refetchInterval);
  const cancelMutation = useCancelNotification(id);
  const archiveMutation = useArchiveNotification(id);

  if (query.isLoading) {
    return (
      <Stack gap="lg" p="md">
        <Skeleton height={12} width={120} />
        <Skeleton height={26} width="50%" />
        <Skeleton height={72} />
      </Stack>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Stack gap="lg" maw={480} p="xl">
        <Alert
          color="red"
          icon={<WarningIcon size={16} />}
          title="Could not load this notification"
          variant="light"
        >
          <Stack gap="sm">
            <Text size="sm">
              The request did not complete. Nothing has changed.
            </Text>
            <Group gap="xs">
              <Button size="xs" onClick={() => void query.refetch()}>
                Try again
              </Button>
              <Button
                component={Link}
                href={QUEUE_ROUTE}
                size="xs"
                variant="default"
              >
                Back to the queue
              </Button>
            </Group>
          </Stack>
        </Alert>
      </Stack>
    );
  }

  const event = query.data;
  const tone = STATUS_TONES[event.status];
  const isTerminal = isTerminalStatus(event.status);
  const canCancel = event.status === "queued";
  const canArchive = isTerminal && event.status !== "archived";

  return (
    <ModuleErrorBoundary resetKeys={[id]}>
      <Stack gap="lg" p="md">
        <Anchor c="dimmed" component={Link} href={QUEUE_ROUTE} size="xs">
          <Group gap={4}>
            <ArrowLeftIcon size={12} />
            Notification queue
          </Group>
        </Anchor>

        <Stack gap={4}>
          <Text c="dimmed" size="xs">
            {event.complaintPublicId}
          </Text>
          <Text fw={700} size="lg">
            {event.occurrenceLabel}
          </Text>
        </Stack>

        <Paper withBorder p="lg" radius="sm">
          <Stack gap={4}>
            <Group gap="sm">
              <Text fw={700} size="sm">
                {tone.label}
              </Text>
            </Group>
            <Text c="dimmed" size="xs">
              {tone.description}
            </Text>
            <PollingNotice
              isFetching={query.isFetching}
              isPolling={!isTerminal}
            />
          </Stack>
        </Paper>

        {event.channel === "sms" && event.status === "permanent_failure" ? (
          <Alert color="red" icon={<WarningIcon size={16} />} variant="light">
            No SMS gateway is configured in this release. This was never going
            to be delivered — it is not a transient failure waiting on a retry.
          </Alert>
        ) : null}

        <Paper withBorder p="lg" radius="sm">
          <FrozenRecordPanel event={event} />
        </Paper>

        <Paper withBorder p="lg" radius="sm">
          <Stack gap="md">
            <Text fw={600} size="sm">
              Dispatch attempts
            </Text>
            <AttemptsTable
              attempts={event.attempts}
              isSmsChannel={event.channel === "sms"}
            />
          </Stack>
        </Paper>

        <Group gap="xs">
          <Button
            color="red"
            disabled={!canCancel}
            loading={cancelMutation.isPending}
            size="xs"
            variant="light"
            onClick={() => cancelMutation.mutate()}
          >
            Cancel
          </Button>
          <Button
            disabled={!canArchive}
            loading={archiveMutation.isPending}
            size="xs"
            variant="default"
            onClick={() => archiveMutation.mutate()}
          >
            Archive
          </Button>
        </Group>
        <Text c="dimmed" size="xs">
          Cancel is refused once sending has started. Archive is only offered
          once this has settled. Retry is an administrator action — that control
          is absent here, for staff.
        </Text>
      </Stack>
    </ModuleErrorBoundary>
  );
}
