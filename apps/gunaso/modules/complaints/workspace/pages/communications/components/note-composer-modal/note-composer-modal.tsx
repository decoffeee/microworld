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

import { noteFormSchema } from "../../communications.schema";
import type { NoteFormValues } from "../../communications.types";
import type { NoteComposerModalProps } from "./note-composer-modal.types";

/**
 * Write an internal note — the one composer in this tab with no reason
 * field. It is staff-only from the moment it is saved, so there is nothing
 * to justify to anyone.
 *
 * The theme zeroes modal body padding app-wide; it is restored here on the
 * `Box` wrapper, never through the modal's own `styles` (CLAUDE.md's modal
 * rule).
 */
export function NoteComposerModal({
  opened,
  onClose,
  onSubmit,
}: NoteComposerModalProps) {
  return (
    <Modal centered opened={opened} title="Write a note" onClose={onClose}>
      <Box p="md">
        <FormWrapper<NoteFormValues>
          formClearOnSuccess
          hasDirtCheck
          initial={{ body: "" }}
          validation={[noteFormSchema]}
          finalSubmitFn={async (values) => {
            try {
              await onSubmit(values.body);
              onClose();
              return { ok: true };
            } catch (error) {
              return {
                ok: false,
                message:
                  error instanceof Error ? error.message : "Could not save.",
              };
            }
          }}
        >
          <Stack gap="md">
            <NoteFields />
            <Group justify="flex-end">
              <NoteCancel onClose={onClose} />
              <NoteSubmit />
            </Group>
          </Stack>
        </FormWrapper>
      </Box>
    </Modal>
  );
}

/**
 * Guards against a silent close on a note the operator has already started
 * writing — this modal's only "unsaved changes" surface, since it has no
 * multi-step chrome to carry `FormShell`'s own banner.
 */
function NoteCancel({ onClose }: { onClose: () => void }) {
  const { isDirty } = useFormControls();
  return (
    <Button
      variant="default"
      onClick={() => {
        if (isDirty && !window.confirm("Discard this note?")) return;
        onClose();
      }}
    >
      Cancel
    </Button>
  );
}

function NoteFields() {
  const { form } = useFormInstance<NoteFormValues>();
  return (
    <Stack gap={4}>
      <Textarea
        autosize
        label="Note"
        minRows={4}
        placeholder="What should the next person picking this up know?"
        {...form.getInputProps("body")}
      />
      <Text c="dimmed" size="xs">
        No reason needed — this is staff-only from the moment it is saved.
      </Text>
    </Stack>
  );
}

function NoteSubmit() {
  const { handleSubmit, isLoading } = useFormControls();
  return (
    <Button loading={isLoading} onClick={handleSubmit}>
      Save note
    </Button>
  );
}
