"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Box,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  Textarea,
} from "@peppermint/ui";
import { z } from "zod";

import { MINIMUM_REASON_LENGTH } from "../../../../workspace.constants";

import type {
  SummaryEditorProps,
  SummaryEditorValues,
} from "./summary-editor.types";

const summaryEditorSchema = z.object({
  summary: z.string().trim().min(1, "The summary can't be left empty."),
  reason: z
    .string()
    .trim()
    .min(
      MINIMUM_REASON_LENGTH,
      `Say why in at least ${MINIMUM_REASON_LENGTH} characters — this goes on the record.`,
    ),
});

/**
 * The only edit surface left once a complaint is registered.
 *
 * **The question:** what changed, and why is it on the record?
 *
 * The complainant's original account (`description`) is frozen at
 * registration — see the read-only card on the overview panel. `staffSummary`
 * is the one narrative field that stays open, because the office's
 * understanding of a matter legitimately develops after intake. That is also
 * exactly why every change to it needs a reason: the summary is the office's
 * own account, and a silent edit to it is indistinguishable from rewriting
 * history.
 *
 * A small `FormWrapper` rather than `openReasonConfirmModal` because this
 * dialogue needs two independent fields — the new summary text *and* the
 * reason for changing it — where the reason-confirm primitive only ever
 * carries one.
 */
export function SummaryEditor({
  opened,
  currentSummary,
  onClose,
  onSubmit,
}: SummaryEditorProps) {
  return (
    <Modal
      centered
      opened={opened}
      title="Edit summary"
      // The theme zeroes modal body padding app-wide; restored below on the
      // structural Box, never through the modal's own `styles`.
      onClose={onClose}
    >
      <Box p="md">
        <FormWrapper<SummaryEditorValues>
          initial={{ summary: currentSummary, reason: "" }}
          validation={[summaryEditorSchema]}
          finalSubmitFn={async (values) => {
            try {
              await onSubmit(values);
              onClose();
              return { ok: true };
            } catch (error) {
              return {
                ok: false,
                message:
                  error instanceof Error
                    ? error.message
                    : "Could not save the summary.",
              };
            }
          }}
        >
          <Stack gap="md">
            <Fields />
            <Footer onCancel={onClose} />
          </Stack>
        </FormWrapper>
      </Box>
    </Modal>
  );
}

function Fields() {
  const { form } = useFormInstance<SummaryEditorValues>();

  return (
    <Stack gap="sm">
      <Textarea
        autosize
        label="Staff summary"
        minRows={3}
        {...form.getInputProps("summary")}
      />
      <Textarea
        autosize
        description="Recorded permanently against this change."
        label="Reason for this change"
        minRows={2}
        placeholder="Why is the summary changing?"
        {...form.getInputProps("reason")}
      />
    </Stack>
  );
}

function Footer({ onCancel }: { onCancel: () => void }) {
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Group justify="flex-end">
      <Text c="dimmed" size="xs" style={{ flex: 1 }}>
        The complainant&apos;s original account is never edited here.
      </Text>
      <Button disabled={isLoading} variant="default" onClick={onCancel}>
        Cancel
      </Button>
      <Button loading={isLoading} onClick={handleSubmit}>
        Save summary
      </Button>
    </Group>
  );
}
