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
  Group,
  Modal,
  Stack,
  TextInput,
  Textarea,
} from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import { responseFormSchema } from "../../communications.schema";
import { NO_PORTAL_NOTICE } from "../../communications.constants";
import type { ResponseFormValues } from "../../communications.types";
import type { ResponseComposerModalProps } from "./response-composer-modal.types";

/**
 * Compose a new response, or correct an existing one's wording — one form,
 * two entry points, because the fields collected are identical either way.
 *
 * `key={editing?.id ?? "new"}` remounts `FormWrapper` when the target
 * changes, which is the documented way to reset `initial` — `FormWrapper`
 * reads it once at mount and ignores later changes.
 *
 * Modal body padding is `0` app-wide; restored on the `Box` wrapper, never
 * via the modal's own `styles`.
 */
export function ResponseComposerModal({
  opened,
  editing,
  onClose,
  onSubmit,
}: ResponseComposerModalProps) {
  return (
    <Modal
      centered
      opened={opened}
      title={editing ? "Correct the wording" : "Compose a response"}
      onClose={onClose}
    >
      <Box p="md">
        <FormWrapper<ResponseFormValues>
          key={editing?.id ?? "new"}
          formClearOnSuccess
          hasDirtCheck
          initial={{ title: editing?.title ?? "", body: editing?.body ?? "" }}
          validation={[responseFormSchema]}
          finalSubmitFn={async (values) => {
            try {
              await onSubmit(values);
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
            <Alert color="blue" icon={<InfoIcon size={14} />} variant="light">
              {NO_PORTAL_NOTICE}
            </Alert>
            <ResponseFields />
            <Group justify="flex-end">
              <ResponseCancel onClose={onClose} />
              <ResponseSubmit
                label={editing ? "Save correction" : "Save draft"}
              />
            </Group>
          </Stack>
        </FormWrapper>
      </Box>
    </Modal>
  );
}

function ResponseFields() {
  const { form } = useFormInstance<ResponseFormValues>();
  return (
    <>
      <TextInput
        label="Title"
        placeholder="What the complainant sees at the top"
        {...form.getInputProps("title")}
      />
      <Textarea
        autosize
        label="Reply"
        minRows={5}
        placeholder="The reply the complainant will read"
        {...form.getInputProps("body")}
      />
    </>
  );
}

function ResponseSubmit({ label }: { label: string }) {
  const { handleSubmit, isLoading } = useFormControls();
  return (
    <Button loading={isLoading} onClick={handleSubmit}>
      {label}
    </Button>
  );
}

function ResponseCancel({ onClose }: { onClose: () => void }) {
  const { isDirty } = useFormControls();
  return (
    <Button
      variant="default"
      onClick={() => {
        if (isDirty && !window.confirm("Discard these changes?")) return;
        onClose();
      }}
    >
      Cancel
    </Button>
  );
}
