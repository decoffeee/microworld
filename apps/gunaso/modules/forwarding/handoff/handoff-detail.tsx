"use client";

import { useParams } from "next/navigation";

import { ModuleErrorBoundary, openReasonConfirmModal } from "@peppermint/admin";
import { useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Anchor,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon, InfoIcon, WarningIcon } from "@peppermint/ui/icons";

import { PollingNotice, usePollingInterval } from "@/components";

import { AttemptsTable, FrozenRecordPanel } from "./components";
import {
  HANDOFF_STATUS_LABELS,
  isTerminalHandoffStatus,
} from "./handoff.constants";
import {
  handoffKeys,
  useArchiveHandoff,
  useCancelHandoff,
  useHandoffAttempts,
  useHandoffEvent,
} from "./handoff.hooks";
import type { HandoffEvent } from "./handoff.types";

/**
 * The handoff's own page: what was sent, what has happened since, and
 * whether it can still be stopped.
 *
 * **The question:** did this leave, and is it still moving?
 *
 * ## Output contract
 *
 * - **Empty / no-results** — N/A. One event; the delivery-attempts trail has
 *   its own empty state ("No attempt yet…") owned by `AttemptsTable`.
 * - **Loading** — a centred loader for the first fetch only; every poll after
 *   that is a quiet background refetch surfaced by `PollingNotice`, never a
 *   full-page spinner again.
 * - **Request-failed (retry)** — an explicit failure card with "Try again".
 * - **Permission-denied** — N/A. No auth callbacks are wired in `lib/api.ts`
 *   yet (`apps/gunaso/docs/AI.md` § API).
 * - **Read-only** — the whole page, by design. Nothing here is a field; the
 *   only levers are two acts — Cancel and Archive — and everything else is a
 *   fact. There is no third state to add.
 * - **Archived** — once `status === "archived"`, both action buttons
 *   disappear and a plain banner replaces "What you can do".
 * - **Conflicting-edits** — N/A. The worker is the only writer; this screen
 *   only ever re-reads, so there is nothing for two edits to conflict over.
 * - **Long-running job** — yes, this page's whole reason to exist.
 *   `usePollingInterval` backs off 5s → 60s and stops dead at a terminal
 *   state (`sent`, `gave_up`, `cancelled`, `archived`); `PollingNotice`
 *   renders the "nothing to wait on this screen for" message and disappears
 *   once settled.
 */
export function ModuleForwardingDetail() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;

  // `usePollingInterval` needs to know whether the record is terminal, but
  // that fact only exists inside the query it is about to configure. Track
  // the last-seen status in state, one render behind the fetch that produced
  // it — the interval passed to *this* render's `useQuery` call governs the
  // *next* scheduled poll, so a one-render lag never costs a missed stop.
  // Before the first fetch resolves, `status` is `undefined` and is treated
  // as non-terminal, which is what lets the initial poll happen at all.
  // Read the cache directly rather than mirroring the status into local state.
  //
  // The obvious shape — an effect that copies `event.data.status` into
  // `useState` — is a synchronous setState inside an effect, which schedules a
  // second render on every poll and lags the terminal check by one cycle. The
  // cache already holds the answer by the time the interval is next consulted,
  // so reading it is both correct and one render cheaper.
  const client = useQueryClient();
  const cached = client.getQueryData<HandoffEvent>(handoffKeys.detail(eventId));
  const pollInterval = usePollingInterval({
    isTerminal: cached !== undefined && isTerminalHandoffStatus(cached.status),
  });

  const event = useHandoffEvent(eventId, pollInterval);
  const attempts = useHandoffAttempts(eventId, pollInterval);
  const cancelHandoff = useCancelHandoff(eventId);
  const archiveHandoff = useArchiveHandoff(eventId);

  if (event.isLoading) {
    return (
      <Center h="100%">
        <Loader size="sm" />
      </Center>
    );
  }

  if (event.isError || !event.data) {
    return (
      <Center h="100%" p="xl">
        <Stack align="center" gap="xs" maw={420}>
          <WarningIcon
            aria-hidden
            color="var(--mantine-color-red-6)"
            size={40}
            weight="duotone"
          />
          <Text size="sm" ta="center">
            Couldn’t load this handoff.
          </Text>
          <Group gap="xs" mt="xs">
            <Button
              size="xs"
              variant="light"
              onClick={() => void event.refetch()}
            >
              Try again
            </Button>
          </Group>
        </Stack>
      </Center>
    );
  }

  const data = event.data;
  const terminal = isTerminalHandoffStatus(data.status);
  const attemptRows = attempts.data ?? [];
  const latestAttempt = attemptRows[attemptRows.length - 1];
  const addressRejected =
    data.status === "gave_up" &&
    latestAttempt?.outcome === "gave_up" &&
    latestAttempt.smtpCode === 550;

  return (
    <ModuleErrorBoundary resetKeys={[eventId]}>
      <Stack gap="lg" p="md">
        <Anchor c="dimmed" component="a" href="/queues/forwarding" size="xs">
          <Group gap={4} wrap="nowrap">
            <ArrowLeftIcon aria-hidden size={12} />
            Forwarding · {data.complaintPublicId}
          </Group>
        </Anchor>

        <Text fw={700} size="lg">
          Handoff to {data.bodyNameEn}
        </Text>

        <Paper withBorder p="lg" radius="sm">
          <Stack gap={4}>
            <Text fw={700} size="md">
              {HANDOFF_STATUS_LABELS[data.status]}
            </Text>
            {data.frozen && data.status === "queued" ? (
              <Text c="dimmed" size="sm">
                A scheduled worker sends queued messages; there is nothing to
                wait on this screen for.
              </Text>
            ) : null}
            <PollingNotice
              isFetching={event.isFetching}
              isPolling={!terminal}
            />
          </Stack>
        </Paper>

        <Group align="flex-start" gap="lg" wrap="wrap">
          <Stack gap="lg" style={{ flex: "1 1 480px", minWidth: 320 }}>
            {data.frozen ? (
              <FrozenRecordPanel frozen={data.frozen} />
            ) : (
              <Alert color="gray" icon={<InfoIcon aria-hidden size={16} />}>
                This handoff has not been confirmed yet, so there is no frozen
                record to show. Return to its preview to confirm.
              </Alert>
            )}

            <Paper withBorder p="lg" radius="sm">
              <Stack gap="sm">
                <Text fw={600} size="sm">
                  Delivery attempts
                </Text>
                <AttemptsTable
                  addressRejected={addressRejected}
                  attempts={attemptRows}
                />
              </Stack>
            </Paper>
          </Stack>

          <Stack gap="md" style={{ flex: "0 1 340px", minWidth: 280 }}>
            <Paper withBorder p="lg" radius="sm">
              <Stack gap="sm">
                <Text fw={600} size="sm">
                  What you can do
                </Text>

                {data.status === "archived" ? (
                  <Text c="dimmed" size="sm">
                    Archived. There is nothing further to do here.
                  </Text>
                ) : (
                  <Stack gap="xs">
                    <Button
                      disabled={!data.canCancel || cancelHandoff.isPending}
                      loading={cancelHandoff.isPending}
                      variant="light"
                      onClick={() =>
                        openReasonConfirmModal({
                          title: "Cancel this handoff",
                          consequence:
                            "Stops the queued send before the worker picks it up. Refused once sending has started — if that happens, this screen re-reads and tells you.",
                          confirmLabel: "Cancel this handoff",
                          onConfirm: (reason) =>
                            cancelHandoff.mutateAsync(reason),
                        })
                      }
                    >
                      Cancel this handoff
                    </Button>
                    <Button
                      disabled={!data.canArchive || archiveHandoff.isPending}
                      loading={archiveHandoff.isPending}
                      variant="subtle"
                      onClick={() =>
                        openReasonConfirmModal({
                          title: "Archive this handoff",
                          consequence:
                            "Only housekeeping — the delivery record stays exactly as it is.",
                          confirmLabel: "Archive",
                          onConfirm: () => archiveHandoff.mutateAsync(),
                        })
                      }
                    >
                      {data.canArchive
                        ? "Archive"
                        : "Archive — only once it has settled"}
                    </Button>
                  </Stack>
                )}

                {!data.canCancel && data.status !== "archived" && !terminal ? (
                  <Text c="dimmed" size="xs">
                    Cancelling is refused once the worker has started sending.
                  </Text>
                ) : null}
              </Stack>
            </Paper>

            <Alert color="blue" title='What "sent" will mean.'>
              A mail server accepted the message. Not that the department opened
              it, read it, or acted on it — nothing in this system can tell you
              that, and no field here will ever claim to.
            </Alert>

            <Alert color="orange" title="If it fails.">
              “Still retrying” and “gave up” are shown differently. Retrying is
              an administrator action, and it re-sends to the frozen addresses
              above — so if the address itself was wrong, the fix is to correct
              the directory in the console, then cancel this handoff and draft a
              new one.
            </Alert>
          </Stack>
        </Group>
      </Stack>
    </ModuleErrorBoundary>
  );
}
