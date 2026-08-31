"use client";

import { useState } from "react";

import {
  Box,
  Button,
  Code,
  Group,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@peppermint/ui";

import { DEFAULT_REASON_MIN_LENGTH } from "../ReasonConfirmModal/index.js";
import type { TypedConfirmModalProps } from "./TypedConfirmModal.types.js";

/**
 * The strongest confirmation this system has: type the record's own identifier.
 *
 * Reserved for acts that are irreversible **and** destructive — where the
 * plausible mistake is not "did I mean to do this" but "is this the record I
 * think it is". Copying the phrase off the screen forces the operator to look at
 * the identifier they are about to act on.
 *
 * The comparison is exact, including case. A dictation-safe public ID is
 * uppercase by construction, and quietly accepting a lowercase match would
 * defeat the point of making them read it.
 */
export function TypedConfirmModal({
  consequence,
  phrase,
  phraseLabel = "identifier",
  confirmLabel,
  cancelLabel = "Cancel",
  withReason = false,
  reasonLabel = "Reason",
  reasonMinLength = DEFAULT_REASON_MIN_LENGTH,
  onConfirm,
  onCancel,
  close,
}: TypedConfirmModalProps) {
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const phraseMatches = typed === phrase;
  const reasonOk = !withReason || reason.trim().length >= reasonMinLength;
  const canConfirm = phraseMatches && reasonOk;

  const handleConfirm = async () => {
    if (!canConfirm || submitting) return;

    setSubmitting(true);
    try {
      await onConfirm({ reason: reason.trim() });
      close();
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <Box p="md">
      <Stack gap="md">
        <Text size="sm">{consequence}</Text>

        <TextInput
          autoComplete="off"
          data-autofocus
          description={
            <>
              Type <Code>{phrase}</Code> to continue.
            </>
          }
          label={`Confirm the ${phraseLabel}`}
          onChange={(event) => setTyped(event.currentTarget.value)}
          required
          spellCheck={false}
          value={typed}
        />

        {withReason ? (
          <Textarea
            autosize
            description="Recorded permanently. It cannot be edited or removed afterwards."
            label={reasonLabel}
            minRows={3}
            onChange={(event) => setReason(event.currentTarget.value)}
            required
            value={reason}
          />
        ) : null}

        <Group justify="flex-end">
          <Button
            disabled={submitting}
            onClick={() => {
              onCancel?.();
              close();
            }}
            variant="default"
          >
            {cancelLabel}
          </Button>
          <Button
            color="red"
            disabled={!canConfirm}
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
