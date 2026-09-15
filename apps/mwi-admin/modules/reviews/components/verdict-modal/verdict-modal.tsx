"use client";

import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import {
  Box,
  Button,
  Group,
  Modal,
  Rating,
  Stack,
  Text,
  Textarea,
} from "@peppermint/ui";

import { formatGregorianDateTime } from "@/lib/bs";

import {
  MODERATION_NOTE_DESCRIPTION,
  MODERATION_NOTE_LABEL,
  MODERATION_NOTE_MAX,
  REJECT_NOTE_REQUIRED_MESSAGE,
  reviewsErrorCode,
} from "../../reviews.constants";
import { useModerateReview } from "../../reviews.hooks";
import { reviewKeys } from "../../reviews.keys";
import type { VerdictModalProps } from "./verdict-modal.types";

/**
 * The verdict modal — `decisions.md` Part 5E: *"status anchors the page,
 * evidence anchors the decision, the buttons anchor the action."*
 *
 * ## Why this is not a `FormWrapper` form
 *
 * `FormWrapper.md`'s own gotcha: `validation` is captured **once, at mount**,
 * and never re-read. Publish and Reject have different requirements for the
 * note — reject needs one (it is the only channel the customer's rejection
 * is explained through; `customers` "Review moderation": *"the note only
 * ever reaches the customer on rejection"*), publish does not (it is stored
 * and surfaces nowhere) — and a single schema built once at mount cannot
 * switch between them, because nothing about *which button gets pressed* is
 * knowable at mount time or expressible as a fixed Zod shape.
 *
 * Building the schema against a `superRefine` over an `approve` **form**
 * field was considered and rejected: the only way to set that field and
 * submit in the same click is `form.setFieldValue` immediately followed by
 * `handleSubmit()`, and `FormWrapper`'s `handleSubmit` reads
 * `formRef.current` — a ref written **during render**, one render behind a
 * synchronous `setFieldValue` call in the same event handler. The two
 * peer buttons would each be validating against the *previous* click's
 * `approve` value.
 *
 * So this follows `orders/components/transition-panel`'s proven pattern for
 * exactly this shape — one note field plus several peer buttons — instead:
 * plain `useState` for `note` (`.claude/CLAUDE.md`: local component state is
 * `useState`'s job, and one field is not a form), and each button validates
 * and submits for itself, synchronously, with no ref indirection to get
 * wrong.
 */
export function VerdictModal({
  onClose,
  onModerated,
  opened,
  review,
}: VerdictModalProps) {
  return (
    <Modal
      onClose={onClose}
      opened={opened}
      size="lg"
      title={`Moderate — ${review.product_name}`}
    >
      {opened ? (
        <VerdictBody
          onClose={onClose}
          onModerated={onModerated}
          review={review}
        />
      ) : null}
    </Modal>
  );
}

function VerdictBody({
  onClose,
  onModerated,
  review,
}: Omit<VerdictModalProps, "opened">) {
  const moderate = useModerateReview(review.id);
  const queryClient = useQueryClient();
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string>();

  const submit = (approve: boolean) => {
    const trimmed = note.trim();
    if (!approve && trimmed.length === 0) {
      setNoteError(REJECT_NOTE_REQUIRED_MESSAGE);
      return;
    }
    setNoteError(undefined);

    moderate.mutate(
      { approve, note: trimmed },
      {
        onSuccess: () => {
          onModerated();
          onClose();
        },
        onError: (error) => {
          // `customers` "Review moderation" · "Error → UI Behavior":
          // someone else's verdict landed first. `useModerateReview`'s own
          // notification already names it (`reviewsRefusalFor`); this is
          // the "and refresh the queue" half — the row this modal is
          // holding is already gone from the tab it came from, so leaving
          // the modal open over it would invite a second, identical
          // failure.
          if (reviewsErrorCode(error) === "CUSTOMERS_REVIEW_STATUS_INVALID") {
            void queryClient.invalidateQueries({
              queryKey: reviewKeys.lists(),
            });
            onClose();
          }
        },
      },
    );
  };

  return (
    // The theme renders modal bodies edge-to-edge, so the padding is
    // restored on a wrapper here — never via the modal's own `styles`.
    <Box p="md">
      <Stack gap="md">
        {/* Evidence — the full body, not the excerpt. The excerpt is the
            row; this is the decision. */}
        <Stack gap={4}>
          <Group gap={6}>
            <Rating readOnly size="xs" value={review.rating} />
            <Text size="xs">{review.rating} / 5</Text>
          </Group>
          <Text fw={500} size="sm">
            {review.title || "—"}
          </Text>
          <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
            {review.body}
          </Text>
          <Text c="dimmed" size="xs">
            {review.customer_name} · {review.customer_email}
          </Text>
          <Text c="dimmed" size="xs">
            {review.is_edited
              ? "Edited — re-entered the queue after a change."
              : "First submission."}{" "}
            · Waiting since {formatGregorianDateTime(review.created_at)}
          </Text>
        </Stack>

        <Textarea
          autosize
          description={MODERATION_NOTE_DESCRIPTION}
          disabled={moderate.isPending}
          error={noteError}
          label={MODERATION_NOTE_LABEL}
          maxLength={MODERATION_NOTE_MAX}
          minRows={2}
          onChange={(event) => {
            setNote(event.currentTarget.value);
            if (noteError) setNoteError(undefined);
          }}
          value={note}
        />

        {/* Two peer actions, not one primary — decisions.md Part 5E. */}
        <Group grow>
          <Button
            color="red"
            loading={moderate.isPending}
            onClick={() => submit(false)}
            variant="outline"
          >
            Reject
          </Button>
          <Button
            color="ink"
            loading={moderate.isPending}
            onClick={() => submit(true)}
          >
            Publish
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
