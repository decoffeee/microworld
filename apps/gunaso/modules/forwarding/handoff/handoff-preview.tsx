"use client";

import { useParams, useRouter } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import {
  Alert,
  Anchor,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
} from "@peppermint/ui";
import { ArrowLeftIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  ConfirmHandoffForm,
  RenderedMessagePanel,
  StepStrip,
} from "./components";
import {
  useConfirmHandoff,
  useHandoffPreview,
  useReferencedEvidence,
  useReturnHandoffToDraft,
} from "./handoff.hooks";

/**
 * The confirmation screen for handing a complaint to an external office.
 *
 * **The question:** is this exactly what should leave the ministry, in whose
 * name, and is the operator sure?
 *
 * ## Output contract
 *
 * - **Empty / no-results** — N/A. One event, one message; there is nothing to
 *   list.
 * - **Loading** — a centred loader while the preview and evidence queries are
 *   in flight.
 * - **Request-failed (retry)** — an explicit failure card with "Try again"
 *   (refetch) and a way back to the draft. A 404 here means the event never
 *   existed or its draft was withdrawn; that is not distinguished from a
 *   transient failure client-side, matching the rest of the app's rule that a
 *   404 is an answer, not a special case.
 * - **Permission-denied** — N/A. `lib/api.ts` has no auth callbacks wired yet
 *   (`apps/gunaso/docs/AI.md` § API); this page has nothing to gate on.
 * - **Read-only** — once `preview.isConfirmed` is true. The recipients
 *   already froze at confirm time, so this screen retires its own form and
 *   shows the frozen copy labelled "history" instead of a blank reason field
 *   that would invite a second, impossible confirm.
 * - **Archived / conflicting-edits / long-running-job** — N/A on this
 *   screen. Archiving and the delivery wait both live on the detail page,
 *   which this one hands off to the moment confirm succeeds.
 */
export function ModuleForwardingPreview() {
  const router = useRouter();
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;

  const preview = useHandoffPreview(eventId);
  const evidence = useReferencedEvidence(eventId);
  const confirmHandoff = useConfirmHandoff(eventId);
  const returnToDraft = useReturnHandoffToDraft(eventId);

  if (preview.isLoading) {
    return (
      <Center h="100%">
        <Loader size="sm" />
      </Center>
    );
  }

  if (preview.isError || !preview.data) {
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
          <Text c="dimmed" size="xs" ta="center">
            It may have been withdrawn, or the request failed.
          </Text>
          <Group gap="xs" mt="xs">
            <Button
              size="xs"
              variant="light"
              onClick={() => void preview.refetch()}
            >
              Try again
            </Button>
          </Group>
        </Stack>
      </Center>
    );
  }

  const data = preview.data;
  const draftHref = `/complaints/${data.complaintId}/forwarding`;

  return (
    <ModuleErrorBoundary resetKeys={[eventId]}>
      <Stack gap="lg" p="md">
        <Anchor c="dimmed" component="a" href={draftHref} size="xs">
          <Group gap={4} wrap="nowrap">
            <ArrowLeftIcon aria-hidden size={12} />
            Back to the draft
          </Group>
        </Anchor>

        <Stack gap={4}>
          <Text fw={700} size="lg">
            This is what will leave the ministry. Read it before confirming.
          </Text>
        </Stack>

        <StepStrip activeStep={3} />

        <Alert color="blue" title="Live projection, not a frozen record.">
          Recipients are resolved from the directory right now. They freeze the
          moment you confirm — and from then on the preview shows the frozen
          copy instead, labelled as history.
        </Alert>

        <Group align="flex-start" gap="lg" wrap="wrap">
          <Box style={{ flex: "1 1 480px", minWidth: 320 }}>
            <RenderedMessagePanel message={data.message} />
          </Box>

          <Stack gap="md" style={{ flex: "0 1 340px", minWidth: 280 }}>
            {data.isConfirmed ? (
              <Paper withBorder p="lg" radius="sm">
                <Stack gap="xs">
                  <Text fw={600} size="sm">
                    Already confirmed
                  </Text>
                  <Text c="dimmed" size="sm">
                    This handoff was confirmed and is no longer previewable —
                    the message above is the frozen historical copy. Open the
                    handoff detail to follow delivery.
                  </Text>
                  <Button
                    component="a"
                    href={`/forwarding/${eventId}`}
                    variant="light"
                  >
                    Open handoff detail
                  </Button>
                </Stack>
              </Paper>
            ) : (
              <>
                <ConfirmHandoffForm
                  loading={confirmHandoff.isPending}
                  returning={returnToDraft.isPending}
                  onConfirm={(reason) => {
                    confirmHandoff.mutate(reason, {
                      onSuccess: () => router.push(`/forwarding/${eventId}`),
                    });
                  }}
                  onReturnToDraft={() => {
                    returnToDraft.mutate(undefined, {
                      onSuccess: () => router.push(draftHref),
                    });
                  }}
                />

                <Alert color="orange" title="This cannot be recalled.">
                  Confirming hands a citizen’s grievance to an external office.
                  It cannot be recalled — only cancelled before the worker picks
                  it up, and that is a race you should not plan on winning.
                </Alert>
              </>
            )}

            <Paper withBorder p="lg" radius="sm">
              <Stack gap="xs">
                <Text fw={600} size="sm">
                  Referenced evidence
                </Text>
                {evidence.isLoading ? (
                  <Loader size="xs" />
                ) : evidence.data && evidence.data.length > 0 ? (
                  <Stack gap={2}>
                    {evidence.data.map((item) => (
                      <Text key={item.id} size="sm">
                        {item.label}
                      </Text>
                    ))}
                  </Stack>
                ) : (
                  <Text c="dimmed" size="sm">
                    No evidence on file for this complaint.
                  </Text>
                )}
                <Text c="dimmed" size="xs">
                  Named in the message; not attached as files.
                </Text>
              </Stack>
            </Paper>
          </Stack>
        </Group>
      </Stack>
    </ModuleErrorBoundary>
  );
}
