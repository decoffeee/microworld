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
  TextInput,
  Textarea,
} from "@peppermint/ui";

import { groupEditSchema } from "../../group-detail.schema";
import type { GroupEditValues } from "../../group-detail.types";

import type { EditGroupModalProps } from "./edit-group-modal.types";

/**
 * "Edit title and summary" — the group's own label, not any complaint's.
 *
 * **The question:** does the short description at the top of this page still
 * describe the incident, now that more is known about it?
 *
 * No reason field — see `group-detail.schema.ts` for why this one is
 * different from every other consequential act on this screen: it edits a
 * label the office wrote about the group, not a lifecycle state, and it
 * changes nothing about any linked complaint's own record.
 *
 * Output states:
 * - **unsaved changes** — no dirty-guard on close; `FormWrapper`'s
 *   `hasDirtCheck` is for `FormShell`'s persistent banner on a full-page
 *   route, not a two-field modal the operator can reopen in one click.
 * - **request-failed** — inline in the form via `finalSubmitFn`'s
 *   `{ ok: false, message }`; the dialogue stays open with both fields
 *   intact.
 * - **loading** — `isLoading` disables Cancel and the submit button shows
 *   its loading state.
 * - **permission-denied / read-only / archived / conflicting edits** — N/A;
 *   available regardless of group status, and a single write with no
 *   concurrent editor modelled.
 */
export function EditGroupModal({
  opened,
  currentTitle,
  currentSummary,
  onClose,
  onSubmit,
}: EditGroupModalProps) {
  return (
    <Modal
      centered
      opened={opened}
      title="Edit title and summary"
      // The theme zeroes modal body padding app-wide; restored below on the
      // structural Box, never through the modal's own `styles`.
      onClose={onClose}
    >
      <Box p="md">
        <FormWrapper<GroupEditValues>
          initial={{ title: currentTitle, summary: currentSummary }}
          validation={[groupEditSchema]}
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
                    : "Could not save the group.",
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
  const { form } = useFormInstance<GroupEditValues>();

  return (
    <Stack gap="sm">
      <TextInput label="Title" {...form.getInputProps("title")} />
      <Textarea
        autosize
        label="Summary"
        minRows={3}
        {...form.getInputProps("summary")}
      />
    </Stack>
  );
}

function Footer({ onCancel }: { onCancel: () => void }) {
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Group justify="flex-end">
      <Button disabled={isLoading} variant="default" onClick={onCancel}>
        Cancel
      </Button>
      <Button loading={isLoading} onClick={handleSubmit}>
        Save
      </Button>
    </Group>
  );
}
