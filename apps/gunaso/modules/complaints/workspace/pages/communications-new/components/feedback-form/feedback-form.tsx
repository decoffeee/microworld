"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Alert,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Rating,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  Title,
  modals,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import {
  FEEDBACK_ALREADY_RECORDED_NOTE,
  FEEDBACK_IMMUTABILITY_WARNING,
  FEEDBACK_STATUS_LABEL,
  FEEDBACK_STATUS_NEUTRAL_NOTE,
  MATTER_ADDRESSED_DATA,
} from "../../communications-new.constants";
import { useRecordFeedback } from "../../communications-new.hooks";
import { feedbackFormSchema } from "../../communications-new.schema";
import type { FeedbackFormValues } from "../../communications-new.types";
import type {
  FeedbackFormProps,
  FeedbackReadOnlyViewProps,
} from "./feedback-form.types";

/**
 * Form B — the complainant's verdict, and the "already recorded" read-only
 * view that replaces it once one exists.
 *
 * **The question this form exists to answer:** does the complainant think
 * this was handled, and how do they rate it — captured once, permanently.
 *
 * ## Why this is irreversible, and why the UI leans on that instead of
 * hiding it
 *
 * `FeedbackRecord` is never patched or deleted anywhere in this system —
 * not by this operator, not by an administrator, not directly against the
 * database. That is a genuinely unusual guarantee for a form to make, so
 * the warning is not a small print disclaimer: it sits directly above the
 * fields as a full-width `Alert`, and pressing "Confirm and record" opens a
 * second, explicit confirmation restating the same fact before anything is
 * sent. A clerk who has not actually read the feedback back to the
 * complainant yet should feel friction here, not glide through it.
 *
 * ## Why "read it back to them" cannot be enforced by this component
 *
 * There is no way to verify a phone conversation happened from a form. The
 * confirmation step is the honest ceiling of what software can do here: ask
 * the person at the keyboard to attest to it, in words, at the moment they
 * commit — not silently trust that they did.
 *
 * ## One record per complaint, refused not merged
 *
 * `useExistingFeedback` (called by the parent page, passed down as
 * `existingFeedback`) is the gate: a `FeedbackRecord` present means this
 * component never renders the form at all, only `FeedbackReadOnlyView`
 * below. The create endpoint (`communications-new.api.ts` →
 * `recordFeedback`) also refuses a second attempt server-side (or, in the
 * fixture, throws `FEEDBACK_ALREADY_RECORDED`) — this is the belt-and-braces
 * pair, not a redundancy either half could safely drop, because the read
 * that gates the form and the write that would create the duplicate are two
 * separate requests with a race between them.
 *
 * ## Recording feedback does not touch complaint status
 *
 * `FEEDBACK_STATUS_NEUTRAL_NOTE` is rendered, not merely true in the API —
 * five stars and "yes, addressed" describe the complainant's opinion, and an
 * opinion is not a status transition the office gets to grant itself.
 *
 * ## Output contract
 *
 * - **Loading** — `isLoadingExisting`: a centred `Loader`, replacing the
 *   whole card body (form vs read-only view is exactly what is loading).
 * - **Empty** — N/A; every field starts at a defined value (0 stars reads
 *   as "not yet rated", not hidden).
 * - **No-results** — N/A.
 * - **Request-failed** — two distinct paths: (1) the `useExistingFeedback`
 *   read failing (`isExistingFeedbackError`) shows a retry-worded `Alert`
 *   rather than guessing which of the two states to render — showing the
 *   form here would risk a duplicate attempt racing an existing record this
 *   page failed to learn about; (2) the record-feedback mutation failing
 *   surfaces as `useAppMutation`'s red notification via `finalSubmitFn`'s
 *   `{ ok: false }` path, and the form stays filled in.
 * - **Permission-denied** — N/A for this component; gated before the page mounts.
 * - **Read-only** — `FeedbackReadOnlyView`, the whole point of this file's
 *   second half. Every field is rendered as plain text, with no edit
 *   affordance anywhere — not disabled, not greyed-out-but-present, absent.
 * - **Archived** — a `FeedbackStatus` of `"archived"` still renders through
 *   `FeedbackReadOnlyView` (status is just a label here); the record itself
 *   is never deleted, so there is no separate archived-and-gone state.
 * - **Conflicting edits** — N/A; feedback is create-only, and the read gate
 *   above is what stands in for optimistic-concurrency here.
 * - **Unsaved changes** — deliberately no leave-confirmation on this form
 *   either, matching Form A; the confirmation this form does add is scoped
 *   to the submit action itself, not to navigating away from a half-filled one.
 */
export function FeedbackForm({
  complaintId,
  existingFeedback,
  isLoadingExisting,
  isExistingFeedbackError,
  onRecorded,
}: FeedbackFormProps) {
  const recordFeedback = useRecordFeedback(complaintId);

  if (isLoadingExisting) {
    return (
      <Center mih={120}>
        <Loader aria-label="Checking for existing feedback" size="sm" />
      </Center>
    );
  }

  // A failed read is treated as "unknown", never as "none" — rendering the
  // capture form here would risk a second, wasted attempt racing a record
  // this page simply failed to learn about.
  if (isExistingFeedbackError) {
    return (
      <Alert
        color="red"
        icon={<WarningIcon aria-hidden size={16} />}
        variant="light"
        title="Could not check for existing feedback"
      >
        Reload this page before recording anything — recording without this
        check risks a second, refused attempt.
      </Alert>
    );
  }

  if (existingFeedback) {
    return <FeedbackReadOnlyView feedback={existingFeedback} />;
  }

  return (
    <Stack gap="md">
      <Title order={6} tt="uppercase" c="dimmed" fz={12}>
        Or: record their verdict on how this was handled
      </Title>

      <Alert
        icon={<WarningIcon aria-hidden size={16} />}
        variant="light"
        color="orange"
      >
        {FEEDBACK_IMMUTABILITY_WARNING}
      </Alert>

      <FormWrapper<FeedbackFormValues>
        initial={{ satisfaction: 0, matterAddressed: "", comment: "" }}
        validation={[feedbackFormSchema]}
        finalSubmitFn={async (values) => {
          try {
            await recordFeedback.mutateAsync(values);
            onRecorded();
            return { ok: true };
          } catch (error) {
            const isDuplicate =
              error instanceof Error &&
              error.message === "FEEDBACK_ALREADY_RECORDED";
            return {
              ok: false,
              message: isDuplicate
                ? "Feedback was already recorded for this complaint — refresh to see it."
                : error instanceof Error
                  ? error.message
                  : "Could not record the feedback.",
            };
          }
        }}
      >
        <Stack gap="md">
          <FeedbackFields />
          <Group gap="sm">
            <ConfirmAndSubmitButton />
          </Group>
          <Text c="dimmed" size="xs">
            {FEEDBACK_STATUS_NEUTRAL_NOTE}
          </Text>
        </Stack>
      </FormWrapper>
    </Stack>
  );
}

function FeedbackFields() {
  const { form } = useFormInstance<FeedbackFormValues>();

  return (
    <Group align="flex-start" gap="lg" grow>
      <Box>
        <Text component="label" size="sm" c="dimmed" display="block" mb={4}>
          Satisfaction
        </Text>
        <Rating
          value={form.values.satisfaction}
          onChange={(value) => form.setFieldValue("satisfaction", value)}
          count={5}
        />
        {form.errors.satisfaction && (
          <Text c="red" size="xs" mt={4}>
            {form.errors.satisfaction}
          </Text>
        )}
      </Box>

      <Box>
        <Text component="label" size="sm" c="dimmed" display="block" mb={4}>
          Do they consider the matter addressed?
        </Text>
        <SegmentedControl<FeedbackFormValues["matterAddressed"]>
          data={[...MATTER_ADDRESSED_DATA]}
          value={form.values.matterAddressed}
          onChange={(value) => form.setFieldValue("matterAddressed", value)}
          fullWidth
        />
        {form.errors.matterAddressed && (
          <Text c="red" size="xs" mt={4}>
            {form.errors.matterAddressed}
          </Text>
        )}
      </Box>

      <Box style={{ flexBasis: "100%" }}>
        <Textarea
          label="Comment"
          description="Optional."
          minRows={3}
          autosize
          {...form.getInputProps("comment")}
        />
      </Box>
    </Group>
  );
}

/**
 * Validates first, so a clerk who has not finished the form sees inline
 * field errors instead of a confirmation dialog for a submit that would
 * fail anyway. Only a form that already passes validation earns the
 * consequence-stating confirm step — the irreversible warning belongs to
 * the real decision point, not to catching a missed field.
 */
function ConfirmAndSubmitButton() {
  const { form } = useFormInstance<FeedbackFormValues>();
  const { handleSubmit, isLoading } = useFormControls();

  const openConfirmAndSubmit = () => {
    const { hasErrors } = form.validate();
    if (hasErrors) return;

    modals.openConfirmModal({
      title: "Record this feedback?",
      children: (
        <Text size="sm">
          This cannot be edited or removed afterwards, by anyone. Make sure you
          have read it back to the complainant before confirming.
        </Text>
      ),
      labels: { confirm: "Confirm and record", cancel: "Cancel" },
      confirmProps: { color: "orange" },
      // The theme zeroes modal body padding app-wide; a confirm modal restores
      // its own through `styles.inner`, per CLAUDE.md's Modals rule.
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () => {
        void handleSubmit();
      },
    });
  };

  return (
    <Button
      color="orange"
      onClick={openConfirmAndSubmit}
      loading={isLoading}
      disabled={isLoading}
    >
      Confirm and record
    </Button>
  );
}

/**
 * The permanent record, as read — no edit affordance anywhere on this
 * component, because there is nothing here that can ever be edited.
 */
function FeedbackReadOnlyView({ feedback }: FeedbackReadOnlyViewProps) {
  return (
    <Stack gap="md">
      <Title order={6} tt="uppercase" c="dimmed" fz={12}>
        Their verdict — already recorded
      </Title>
      <Alert icon={<WarningIcon aria-hidden size={16} />} variant="light">
        {FEEDBACK_ALREADY_RECORDED_NOTE}
      </Alert>
      <Group align="flex-start" gap="lg" grow>
        <Box>
          <Text c="dimmed" size="xs" mb={4}>
            Satisfaction
          </Text>
          <Rating value={feedback.satisfaction} count={5} readOnly />
        </Box>
        <Box>
          <Text c="dimmed" size="xs" mb={4}>
            Considered the matter addressed
          </Text>
          <Text size="sm">{feedback.matterAddressed ? "Yes" : "No"}</Text>
        </Box>
        <Box>
          <Text c="dimmed" size="xs" mb={4}>
            Status
          </Text>
          <Text size="sm">{FEEDBACK_STATUS_LABEL[feedback.status]}</Text>
        </Box>
      </Group>
      {feedback.comment && (
        <Box>
          <Text c="dimmed" size="xs" mb={4}>
            Comment
          </Text>
          <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
            {feedback.comment}
          </Text>
        </Box>
      )}
      <Text c="dimmed" size="xs">
        {FEEDBACK_STATUS_NEUTRAL_NOTE}
      </Text>
    </Stack>
  );
}
