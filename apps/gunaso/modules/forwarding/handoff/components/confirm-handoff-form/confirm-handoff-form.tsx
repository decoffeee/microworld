"use client";

import { useState } from "react";

import { Button, Paper, Stack, Text, Textarea, modals } from "@peppermint/ui";

import { MIN_HANDOFF_REASON_LENGTH } from "../../handoff.constants";
import type { ConfirmHandoffFormProps } from "./confirm-handoff-form.types";

/**
 * Captures the reason, then gates the send behind a second, explicit step.
 *
 * **The question:** why is this leaving the ministry, and does the operator
 * really mean to send it?
 *
 * Two separate acts on purpose. The reason field is an ordinary required
 * input — filled in, validated on blur, exactly like every other reason field
 * in this app. "Confirm and queue" does **not** submit it directly; it opens
 * a consequence-stating dialogue (`modals.openConfirmModal`, padded on
 * `inner` per the shared modal rule) that restates what an irrecoverable send
 * does, and only *that* click calls `onConfirm`. A reason textarea alone reads
 * as a form to save; this is not a save.
 */
export function ConfirmHandoffForm({
  loading,
  returning,
  onConfirm,
  onReturnToDraft,
}: ConfirmHandoffFormProps) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);

  const tooShort = reason.trim().length < MIN_HANDOFF_REASON_LENGTH;
  const showError = touched && tooShort;

  const openConsequenceDialogue = () => {
    modals.openConfirmModal({
      title: "Confirm and queue this handoff",
      children: (
        <Stack gap="xs">
          <Text size="sm">
            This hands the complaint to an external office. It cannot be
            recalled — only cancelled before the worker picks it up, and that is
            a race you should not plan on winning.
          </Text>
          <Text c="dimmed" size="xs">
            No complainant identity and no attachment bytes travel in this
            message.
          </Text>
        </Stack>
      ),
      labels: { confirm: "Confirm and queue", cancel: "Keep reviewing" },
      confirmProps: { color: "orange", loading },
      // Modal body padding is 0 app-wide — restored here via `inner`, never
      // via the modal's own `styles`, per the shared modal rule.
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () => onConfirm(reason.trim()),
    });
  };

  return (
    <Paper withBorder p="lg" radius="sm">
      <Stack gap="sm">
        <Text fw={600} size="sm">
          Confirm this handoff
        </Text>

        <Textarea
          autosize
          description="Required, at least 10 characters."
          disabled={loading || returning}
          error={
            showError ? "Give a reason of at least 10 characters." : undefined
          }
          label="Why is this being forwarded?"
          minRows={3}
          value={reason}
          onBlur={() => setTouched(true)}
          onChange={(event) => setReason(event.currentTarget.value)}
        />

        <Stack gap={8} mt="xs">
          <Button
            disabled={tooShort}
            loading={loading}
            onClick={openConsequenceDialogue}
          >
            Confirm and queue
          </Button>
          <Button
            disabled={loading}
            loading={returning}
            variant="subtle"
            onClick={onReturnToDraft}
          >
            Return to draft
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}
