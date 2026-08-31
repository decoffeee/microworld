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
  TextInput,
} from "@peppermint/ui";
import { z } from "zod";

import type {
  LinkMemberFormValues,
  LinkMemberModalProps,
} from "./link-member-modal.types";

const linkMemberSchema = z.object({
  publicId: z.string().trim().min(1, "Enter the complaint's public ID."),
});

/**
 * "Link another complaint" — add a fourth (or first) member to this group.
 *
 * **The question:** which complaint, by the credential a person can actually
 * read out or type — never an internal id.
 *
 * This is grouping, nothing else: the linked complaint keeps its own id,
 * complainant, attachments, timeline and tracking credential, and is still
 * worked on its own after this. `finalSubmitFn`'s error path is where "no
 * complaint with that ID" and "this group is closed" both surface — the
 * fixture stand-in (`linkMemberFixture`, `linkMember`) raises the same two
 * cases a real 404/409 would.
 *
 * Output states:
 * - **unsaved changes** — no dirty-guard on close. The form is one short
 *   text field with no destructive side effect from losing it; a confirm
 *   dialogue over "you typed an ID" would be friction with nothing at risk,
 *   unlike the multi-field, harder-to-retype forms `FormShell`'s dirty
 *   banner exists for.
 * - **request-failed** — surfaces inline as the form's own error message
 *   (`finalSubmitFn`'s `{ ok: false, message }`), not a page-level state;
 *   the dialogue stays open with the typed ID intact so the operator can
 *   correct it and resubmit.
 * - **loading** — `isLoading` from `useFormControls()` disables Cancel and
 *   puts the submit button into its loading state.
 * - **permission-denied / read-only / archived** — N/A; this modal is not
 *   reachable at all once the group is closed — see `GroupActionsPanel`,
 *   which hides "Link another complaint" rather than opening this disabled.
 * - **conflicting edits** — N/A; a single create call, nothing to conflict
 *   with.
 */
export function LinkMemberModal({
  opened,
  onClose,
  onSubmit,
}: LinkMemberModalProps) {
  return (
    <Modal
      centered
      opened={opened}
      title="Link another complaint"
      // The theme zeroes modal body padding app-wide; restored below on the
      // structural Box, never through the modal's own `styles`.
      onClose={onClose}
    >
      <Box p="md">
        <FormWrapper<LinkMemberFormValues>
          initial={{ publicId: "" }}
          validation={[linkMemberSchema]}
          finalSubmitFn={async (values) => {
            try {
              await onSubmit(values.publicId);
              onClose();
              return { ok: true };
            } catch (error) {
              return {
                ok: false,
                message:
                  error instanceof Error
                    ? error.message
                    : "Could not link that complaint.",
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
  const { form } = useFormInstance<LinkMemberFormValues>();

  return (
    <Stack gap="xs">
      <TextInput
        description="The complaint's own credential — the one a colleague reads back over the phone. It keeps this ID after linking."
        label="Complaint public ID"
        placeholder="GN-2083-XXXXXXXXXX"
        {...form.getInputProps("publicId")}
      />
    </Stack>
  );
}

function Footer({ onCancel }: { onCancel: () => void }) {
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Group justify="flex-end">
      <Text c="dimmed" size="xs" style={{ flex: 1 }}>
        This complaint keeps its own id, complainant and timeline.
      </Text>
      <Button disabled={isLoading} variant="default" onClick={onCancel}>
        Cancel
      </Button>
      <Button loading={isLoading} onClick={handleSubmit}>
        Link complaint
      </Button>
    </Group>
  );
}
