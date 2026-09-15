"use client";

import { useState } from "react";

import { Alert, Button, Modal, modals, Stack, Text } from "@peppermint/ui";
import {
  LockKeyIcon,
  ShieldCheckIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import {
  RESET_MFA_CONSEQUENCE,
  RESET_PASSWORD_CONSEQUENCE,
  SECURE_ACCOUNT_LEAD,
  TEMP_PASSWORD_TITLE,
} from "../../accounts.constants";
import {
  useResetAccountMfa,
  useResetAccountPassword,
} from "../../accounts.hooks";
import { OneTimeReveal } from "../one-time-reveal";
import type { SecureAccountPanelProps } from "./secure-account-panel.types";

/**
 * "Secure this account" — the guided sequence, not a button.
 *
 * `authenticate` §9, this module's single most consequential sentence:
 * *"`block`/`restore` alone **do not rotate credentials**."* An operator who
 * blocks a compromised account and stops has left its password and MFA
 * secret working everywhere else the block does not reach. This panel is
 * what stands between that operator and believing the block was enough.
 *
 * ## Two steps, offered in order, neither gated on the other
 *
 * "Reset password" and "Reset MFA" are independent endpoints, not a state
 * machine — nothing here disables the second until the first completes.
 * Ordering them visually is the guidance; forcing a sequence would be a
 * wizard around two calls that do not depend on each other, and an operator
 * who only needs one (a lost authenticator, say, with the password still
 * good) should not have to walk through a step that does not apply.
 * `SECURE_ACCOUNT_LEAD` is what carries the *should do both* judgment instead
 * of a disabled button pretending to enforce it.
 *
 * ## Reset password shares the create modal's reveal
 *
 * `authenticate` §4: `reset-password` returns `{ temporary_password? }` under
 * the identical one-shot rule as `create`. This flow never offers a custom
 * password — see `accounts.api.ts`'s `resetAccountPassword` — so the result
 * always has one to reveal, and `OneTimeReveal` is reused rather than
 * rebuilt.
 *
 * ### Output contract
 *
 * Pending-mutation is each button's own `loading`. Request-failed is the
 * mutation's notification (`accountsRefusalFor`). Every other state belongs
 * to the page.
 */
export function SecureAccountPanel({ account }: SecureAccountPanelProps) {
  const resetPassword = useResetAccountPassword(account.id);
  const resetMfa = useResetAccountMfa(account.id);
  const [temporaryPassword, setTemporaryPassword] = useState<string>();

  const confirmResetPassword = () => {
    modals.openConfirmModal({
      children: <Text size="sm">{RESET_PASSWORD_CONSEQUENCE}</Text>,
      labels: { cancel: "Cancel", confirm: "Reset the password" },
      onConfirm: async () => {
        const result = await resetPassword.mutateAsync();
        if (result.temporary_password)
          setTemporaryPassword(result.temporary_password);
      },
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      title: "Reset this account's password?",
    });
  };

  const confirmResetMfa = () => {
    modals.openConfirmModal({
      children: <Text size="sm">{RESET_MFA_CONSEQUENCE}</Text>,
      labels: { cancel: "Cancel", confirm: "Reset two-factor sign-in" },
      onConfirm: () => resetMfa.mutate(),
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      title: "Reset this account's two-factor sign-in?",
    });
  };

  return (
    <Stack gap="sm">
      {/* `ink`, not `red` — this is a caution said before anything has gone
          wrong, the same tone `PasswordSection`'s `PASSWORD_REVOKES_NOTE`
          and `MfaEnrolPanel`'s admin-tier warning use. `red` stays for an
          actual bad state (a failed request, a blocked account). */}
      <Alert
        color="ink"
        icon={<WarningIcon size={16} />}
        p="xs"
        radius="sm"
        variant="light"
      >
        <Text inherit>{SECURE_ACCOUNT_LEAD}</Text>
      </Alert>

      <Stack gap="xs">
        <Button
          leftSection={<LockKeyIcon size={14} />}
          loading={resetPassword.isPending}
          onClick={confirmResetPassword}
          style={{ alignSelf: "flex-start" }}
          variant="default"
        >
          1. Reset password
        </Button>
        <Button
          leftSection={<ShieldCheckIcon size={14} />}
          loading={resetMfa.isPending}
          onClick={confirmResetMfa}
          style={{ alignSelf: "flex-start" }}
          variant="default"
        >
          2. Reset two-factor sign-in
        </Button>
      </Stack>

      <Modal
        closeOnClickOutside={false}
        closeOnEscape={false}
        // Deliberately inescapable except through the acknowledgement below:
        // the password is shown exactly once. `onClose` clears it, which is the
        // only safe thing to do if anything ever reaches it.
        onClose={() => setTemporaryPassword(undefined)}
        opened={Boolean(temporaryPassword)}
        title={TEMP_PASSWORD_TITLE}
        withCloseButton={false}
      >
        {temporaryPassword ? (
          <Stack gap="md" p="md">
            <Text size="sm">
              The password was reset. Give this one to them yourself.
            </Text>
            <OneTimeReveal
              onDone={() => setTemporaryPassword(undefined)}
              password={temporaryPassword}
            />
          </Stack>
        ) : null}
      </Modal>
    </Stack>
  );
}
