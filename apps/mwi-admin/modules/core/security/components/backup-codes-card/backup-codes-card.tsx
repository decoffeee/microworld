"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Alert,
  Button,
  Group,
  Loader,
  Modal,
  PasswordInput,
  Stack,
  Text,
} from "@peppermint/ui";
import { KeyIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  BackupCodesPanel,
  backupCodesRegenerateSchema,
  CodeField,
  useBackupCodesStatus,
  useRegenerateBackupCodes,
} from "@/modules/core/auth";
import type { BackupCodesRegenerateValues } from "@/modules/core/auth";

import {
  BACKUP_CODES_LOW_AT,
  BACKUP_CODES_LOW_NOTE,
  BACKUP_CODES_NONE_NOTE,
  BACKUP_CODES_REGENERATE_NOTE,
} from "../../security.constants";
import type {
  BackupCodesCardProps,
  RegenerateModalProps,
} from "./backup-codes-card.types";

const EMPTY: BackupCodesRegenerateValues = { current_password: "", code: "" };

/**
 * How many backup codes are left, and a way to get ten new ones.
 *
 * Shown only while two-factor sign-in is on — `GET mfa/backup-codes/` answers
 * `{ remaining: 0 }` without it, which would read as a warning about nothing.
 * At `BACKUP_CODES_LOW_AT` or fewer the count turns into a warning: each code
 * works once, and the last one is the last way in without the authenticator.
 *
 * ### Output contract
 *
 * Loading is an inline loader. Request-failed is a dimmed sentence — the count
 * is advice, not a blocker, so the regenerate button stays. Pending is the
 * modal's own button.
 */
export function BackupCodesCard({ username }: BackupCodesCardProps) {
  const status = useBackupCodesStatus(true);
  const [open, setOpen] = useState(false);

  const remaining = status.data?.remaining;
  const low = remaining !== undefined && remaining <= BACKUP_CODES_LOW_AT;

  return (
    <Stack gap="xs" w="100%">
      <Group gap="xs" wrap="nowrap">
        <KeyIcon aria-hidden size={14} />
        {status.isPending ? (
          <Loader size="xs" type="dots" />
        ) : status.isError ? (
          <Text c="dimmed" size="sm">
            The number of backup codes left could not be loaded.
          </Text>
        ) : (
          <Text size="sm">
            {remaining === 1
              ? "1 backup code left"
              : `${remaining} backup codes left`}
          </Text>
        )}
      </Group>

      {low ? (
        <Alert
          color="orange"
          icon={<WarningIcon size={16} />}
          p="xs"
          variant="light"
        >
          <Text inherit size="sm">
            {remaining === 0 ? BACKUP_CODES_NONE_NOTE : BACKUP_CODES_LOW_NOTE}
          </Text>
        </Alert>
      ) : null}

      <Group>
        <Button onClick={() => setOpen(true)} size="xs" variant="default">
          Get new backup codes
        </Button>
      </Group>

      <RegenerateModal
        onClose={() => setOpen(false)}
        opened={open}
        username={username}
      />
    </Stack>
  );
}

/**
 * Password + a live code → ten new codes, which replace every old one.
 *
 * Once the codes are on screen the modal cannot be dismissed by Escape or a
 * click outside — they are never shown again, so only "I've saved them" closes
 * it.
 */
function RegenerateModal({ opened, onClose, username }: RegenerateModalProps) {
  const regenerate = useRegenerateBackupCodes();
  const [codes, setCodes] = useState<string[] | null>(null);

  const close = () => {
    setCodes(null);
    regenerate.reset();
    onClose();
  };

  return (
    <Modal
      closeOnClickOutside={!codes}
      closeOnEscape={!codes}
      onClose={close}
      opened={opened}
      title="New backup codes"
      withCloseButton={!codes}
    >
      {/* Modal bodies render edge-to-edge in this theme; the padding is the
          wrapper's (CLAUDE.md → Styling → Modals). */}
      <Stack gap="md" p="md">
        {codes ? (
          <BackupCodesPanel
            codes={codes}
            doneLabel="Done"
            notice="Your old backup codes no longer work."
            onDone={close}
            username={username}
          />
        ) : (
          <>
            <Text size="sm">{BACKUP_CODES_REGENERATE_NOTE}</Text>
            <FormWrapper<BackupCodesRegenerateValues>
              formClearOnSuccess={false}
              initial={EMPTY}
              validation={[backupCodesRegenerateSchema]}
              finalSubmitFn={async (values) => {
                try {
                  const result = await regenerate.mutateAsync(values);
                  setCodes(result.backup_codes);
                  return { ok: true };
                } catch {
                  // `useRegenerateBackupCodes` notified with the sentence.
                  return { ok: false, reported: true };
                }
              }}
            >
              <RegenerateFields />
            </FormWrapper>
          </>
        )}
      </Stack>
    </Modal>
  );
}

function RegenerateFields() {
  const { form } = useFormInstance<BackupCodesRegenerateValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="md">
      <PasswordInput
        autoComplete="current-password"
        autoFocus
        label="Your password"
        {...form.getInputProps("current_password")}
      />
      <CodeField disabled={isLoading} name="code" />
      <Button loading={isLoading} onClick={() => handleSubmit()} type="button">
        Replace my backup codes
      </Button>
    </Stack>
  );
}
