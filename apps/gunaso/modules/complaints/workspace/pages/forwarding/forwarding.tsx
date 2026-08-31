"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { FormWrapper } from "@peppermint/admin";
import {
  Alert,
  Anchor,
  Box,
  Center,
  Grid,
  Loader,
  Paper,
  Skeleton,
  Stack,
  Text,
  modals,
} from "@peppermint/ui";
import { TagIcon } from "@peppermint/ui/icons";

import { useComplaint } from "../../workspace.hooks";
import {
  DraftForm,
  EvidencePanel,
  IdentityNotice,
  PreviousHandoffsList,
  StepStrip,
} from "./components";
import {
  defaultForwardingSubject,
  FORWARDING_STEPS,
} from "./forwarding.constants";
import {
  useAwaitingInspectionCount,
  useCancelForwardingDraft,
  useForwardableAttachments,
  useForwardingBodies,
  useForwardingEvents,
  useMarkForwardingDraftReady,
  useSaveForwardingDraft,
} from "./forwarding.hooks";
import type {
  ForwardingDraftFormValues,
  ForwardingDraftPayload,
} from "./forwarding.types";

/**
 * The Forwarding tab — "New handoff · draft", step 1 of 5.
 *
 * **The question:** which bodies has this complaint been handed to already,
 * and — if there is unfinished business — what does the next handoff say?
 *
 * This tab owns exactly two of the five steps (`Draft`, `Mark ready`). It
 * never sends, never previews, and never confirms — `Mark ready` only flips
 * the event to `ready` and hands off to `/forwarding/{eventId}/preview`,
 * a sibling route built separately. Collapsing preview/confirm into this
 * screen would remove the one moment a person sees exactly what is about to
 * leave the ministry, which is the entire reason those steps are separate.
 *
 * Reads `useParams()` directly, matching `ModuleRegistryEdit` — this
 * component takes no props, and the `app/` route stays a bare re-export.
 *
 * ## Output contract
 *
 * - **Loading** — a skeleton stands in for the whole panel until both the
 *   complaint and the event list have resolved; `FormWrapper`'s `initial` is
 *   captured once at mount, so the form must not mount before there is a
 *   real draft (or the certainty there is none) to seed it with.
 * - **Request-failed** — the complaint's own failure is owned by
 *   `WorkspaceShell`; a failure in this tab's *own* reads (events, bodies,
 *   attachments) is scoped to the panel that needed them, with its own
 *   retry, so one slow endpoint does not blank the whole tab.
 * - **Empty** — "Nothing has been handed off yet" in the previous-handoffs
 *   list; an empty destination directory disables the picker with a stated
 *   reason rather than rendering a silently unusable select.
 * - **No-results** — N/A, nothing here is filtered or searched.
 * - **Permission-denied** — N/A, gated above this tab.
 * - **Read-only** — N/A for this release: a complaint always has exactly one
 *   editable draft slot, and once it is marked ready this tab's next visit
 *   simply shows no active draft (a new one may be started) rather than a
 *   frozen view of the one that left.
 * - **Archived** — N/A, owned by `WorkspaceShell`'s 404 handling.
 * - **Conflicting edits** — every write goes through `useAppMutation`, which
 *   notifies on failure and never assumes success ahead of the server.
 */
/** This tab owns step one. `preview` onward belong to sibling routes. */
const CURRENT_STEP = FORWARDING_STEPS[0];

export function WorkspaceForwarding() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: complaint } = useComplaint(id);
  const eventsQuery = useForwardingEvents(id);
  const bodiesQuery = useForwardingBodies();
  const attachmentsQuery = useForwardableAttachments(id);
  const awaitingQuery = useAwaitingInspectionCount(id);

  const saveDraft = useSaveForwardingDraft(id);
  const markReady = useMarkForwardingDraftReady();
  const cancelDraft = useCancelForwardingDraft();

  // The two submit buttons share one `saveDraft` mutation (create-or-update
  // is the same call either way) but must not both light up while it is in
  // flight — a state and an action look identical only when nothing tells
  // them apart. This tracks which button actually started the request.
  const [pendingAction, setPendingAction] = useState<"ready" | "save" | null>(
    null,
  );

  // Defensive only — `WorkspaceShell` does not mount this tab before the
  // complaint is in cache.
  if (!complaint) {
    return (
      <Center mih={160}>
        <Loader aria-label="Loading the complaint" size="sm" />
      </Center>
    );
  }

  const events = eventsQuery.data ?? [];
  const currentDraft = events.find((event) => event.status === "draft") ?? null;
  const previousHandoffs = events.filter(
    (event) => event.id !== currentDraft?.id,
  );

  const initialValues: ForwardingDraftFormValues = currentDraft
    ? {
        bodyId: currentDraft.bodyId,
        subject: currentDraft.subject,
        message: currentDraft.message,
        attachmentIds: currentDraft.referencedAttachmentIds,
      }
    : {
        bodyId: "",
        subject: defaultForwardingSubject(complaint.title, complaint.publicId),
        message: "",
        attachmentIds: [],
      };

  const goToPreview = (eventId: string) =>
    router.push(`/forwarding/${eventId}/preview`);

  const handleMarkReady = async (payload: ForwardingDraftPayload) => {
    setPendingAction("ready");
    try {
      const event = await saveDraft.mutateAsync({
        eventId: currentDraft?.id ?? null,
        payload,
      });
      await markReady.mutateAsync(event.id);
      goToPreview(event.id);
    } finally {
      setPendingAction(null);
    }
  };

  const handleSaveAndComeBack = async (payload: ForwardingDraftPayload) => {
    setPendingAction("save");
    try {
      await saveDraft.mutateAsync({
        eventId: currentDraft?.id ?? null,
        payload,
      });
      router.push(`/complaints/${id}`);
    } finally {
      setPendingAction(null);
    }
  };

  const handleCancel = () => {
    if (!currentDraft) return;
    // Cancelling a draft is safe — nothing has left the ministry yet — so
    // this confirms lightly, without asking for a reason the way a
    // consequential post-confirmation cancel would need.
    modals.openConfirmModal({
      title: "Cancel this handoff?",
      children: (
        <Text size="sm">
          The draft to {currentDraft.bodyNameEn} is discarded. Nothing has been
          sent, so nothing about the complaint&apos;s record changes.
        </Text>
      ),
      labels: { confirm: "Cancel this handoff", cancel: "Keep drafting" },
      confirmProps: { color: "red" },
      // The theme zeroes modal body padding app-wide; restored here through
      // `styles.inner`, per CLAUDE.md's Modals rule.
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () => cancelDraft.mutateAsync(currentDraft.id),
    });
  };

  // `FormWrapper.initial` is read once at mount — the form must not mount
  // until the event list has actually resolved, or a real draft's values
  // would be replaced by the blank-form defaults forever.
  const eventsLoaded = eventsQuery.isSuccess;

  const isUnclassified = !complaint.classificationId;

  return (
    <Grid gap="md">
      {/* Two of three: the handoff being written, in one card. */}
      <Grid.Col span={{ base: 12, lg: 8 }}>
        <Paper p="md" radius="sm" withBorder>
          <Stack gap="md">
            <Stack gap={2}>
              <Text c="dimmed" fz="xs" tt="uppercase">
                {CURRENT_STEP.label}
              </Text>
              <Text c="dimmed" size="xs">
                {CURRENT_STEP.caption}
              </Text>
            </Stack>

            {eventsQuery.isError ? (
              <Text c="dimmed" size="sm">
                The draft form needs the handoff history to load first. Retry it
                in the panel on the right to continue.
              </Text>
            ) : !eventsLoaded ? (
              <Skeleton height={260} />
            ) : (
              <FormWrapper<ForwardingDraftFormValues>
                key={currentDraft?.id ?? "new-draft"}
                initial={initialValues}
                validation={[]}
                // Never actually invoked: `DraftForm` validates and submits
                // through its own two buttons (ready / save-and-return) rather
                // than `handleSubmit`, because this form has two distinct
                // submit destinations and `FormWrapper` is built around one.
                // Required by the prop type regardless.
                finalSubmitFn={async () => ({ ok: true })}
              >
                <DraftForm
                  // Both of these sit between the message and "Mark ready"
                  // because both are checks you make after writing and before
                  // committing. `EvidencePanel` also *has* to be inside
                  // `FormWrapper` — it writes `attachmentIds` through
                  // `useFormInstance`.
                  beforeActions={
                    <Stack gap="md">
                      <EvidencePanel
                        attachments={attachmentsQuery.data ?? []}
                        awaitingCount={awaitingQuery.data ?? 0}
                        isError={attachmentsQuery.isError}
                        isLoading={attachmentsQuery.isLoading}
                        onRetry={() => void attachmentsQuery.refetch()}
                      />
                      <IdentityNotice identity={complaint.identity} />
                    </Stack>
                  }
                  bodies={bodiesQuery.data ?? []}
                  canCancel={Boolean(currentDraft)}
                  isBodiesError={bodiesQuery.isError}
                  isBodiesLoading={bodiesQuery.isLoading}
                  isCancelling={cancelDraft.isPending}
                  isMarkingReady={pendingAction === "ready"}
                  isSaving={pendingAction === "save"}
                  onCancel={handleCancel}
                  onMarkReady={(payload) => void handleMarkReady(payload)}
                  onRetryBodies={() => void bodiesQuery.refetch()}
                  onSaveAndComeBack={(payload) =>
                    void handleSaveAndComeBack(payload)
                  }
                />
              </FormWrapper>
            )}
          </Stack>
        </Paper>
      </Grid.Col>

      {/* One of three: everything you read while writing it, and nothing you
          type into. Same shape as the Classification rail — the prerequisite,
          where the complaint stands, and what has already been done. */}
      <Grid.Col span={{ base: 12, lg: 4 }}>
        <Stack gap="md">
          {isUnclassified && (
            // Stated, not enforced: the backend owns the rule, and a form the
            // operator cannot see is a form whose shape they cannot
            // understand. Naming the prerequisite and the screen that clears
            // it beats a disabled button with no explanation.
            <Alert
              color="yellow"
              icon={<TagIcon aria-hidden size={16} />}
              title="This complaint has not been classified"
              variant="light"
            >
              <Stack gap="xs">
                <Text size="sm">
                  A government body is chosen from what kind of matter this is
                  and where it happened. Neither is on record yet.
                </Text>
                <Anchor
                  component={Link}
                  href={`/complaints/${id}/classification`}
                  size="sm"
                >
                  Classify this complaint first →
                </Anchor>
              </Stack>
            </Alert>
          )}

          <Paper p="md" radius="sm" withBorder>
            <Text c="dimmed" fz="xs" tt="uppercase">
              Handoff steps
            </Text>
            <Box mt="sm">
              <StepStrip current="draft" orientation="timeline" />
            </Box>
          </Paper>

          <PreviousHandoffsList
            events={previousHandoffs}
            isError={eventsQuery.isError}
            isLoading={eventsQuery.isLoading}
            onRetry={() => void eventsQuery.refetch()}
          />
        </Stack>
      </Grid.Col>
    </Grid>
  );
}
