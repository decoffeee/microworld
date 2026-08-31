"use client";

import { useState } from "react";

import { Box, Button, Group, Stack, Text, Textarea } from "@peppermint/ui";

import {
  DEFAULT_REASON_MIN_LENGTH,
  type ReasonConfirmModalProps,
} from "./ReasonConfirmModal.types.js";

/**
 * The body of a reason-with-a-minimum confirmation.
 *
 * Kept as a real component rather than static `children` on
 * `modals.openConfirmModal` because the textarea is stateful and the confirm
 * button's availability depends on it — the imperative confirm modal cannot
 * express either.
 *
 * The dialogue is padded here, on a structural `Box`, because the shared theme
 * sets modal body padding to `0` app-wide. Padding never goes on the modal's own
 * `styles`.
 */
export function ReasonConfirmModal({
  consequence,
  reasonLabel = "Reason",
  reasonPlaceholder,
  reasonDescription = "Recorded permanently against this record. It cannot be edited or removed afterwards.",
  minLength = DEFAULT_REASON_MIN_LENGTH,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
  close,
}: ReasonConfirmModalProps) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const trimmed = reason.trim();
  const remaining = minLength - trimmed.length;
  const isValid = remaining <= 0;

  // The shortfall is only shown once the operator has left the field. Counting
  // down at them while they type is nagging, not help (.claude/DESIGN.md §1.7).
  const error =
    touched && !isValid
      ? `${remaining} more character${remaining === 1 ? "" : "s"} needed.`
      : undefined;

  const handleConfirm = async () => {
    setTouched(true);
    if (!isValid || submitting) return;

    setSubmitting(true);
    try {
      await onConfirm(trimmed);
      close();
    } catch {
      // The caller owns the error message — `useAppMutation` already notifies.
      // The dialogue stays open with the reason intact so a failed request
      // never costs the operator what they typed.
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    onCancel?.();
    close();
  };

  return (
    <Box p="md">
      <Stack gap="md">
        <Text size="sm">{consequence}</Text>

        <Textarea
          autosize
          data-autofocus
          description={reasonDescription}
          error={error}
          label={reasonLabel}
          minRows={3}
          onBlur={() => setTouched(true)}
          onChange={(event) => setReason(event.currentTarget.value)}
          placeholder={reasonPlaceholder}
          required
          value={reason}
        />

        <Group justify="flex-end">
          <Button
            disabled={submitting}
            onClick={handleCancel}
            variant="default"
          >
            {cancelLabel}
          </Button>
          <Button
            color={destructive ? "red" : undefined}
            // Disabled rather than hidden: this is the one control the dialogue
            // exists to offer, and its unavailability is explained inline by the
            // field's own error. Hiding it would leave a dead-end dialogue.
            disabled={!isValid}
            loading={submitting}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
