"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { Button, Group, PasswordInput, Stack, Text } from "@peppermint/ui";

import {
  MFA_BACKUP_CODES_AHEAD,
  MFA_BACKUP_CODES_AHEAD_SUPERADMIN,
  MFA_OTHERS_SIGNED_OUT,
  MFA_PASSWORD_LEAD,
} from "../../auth.constants";
import {
  useFinishMfaSetup,
  useMfaEnroll,
  useMfaVerify,
} from "../../auth.hooks";
import { mfaCodeSchema, mfaPasswordSchema } from "../../auth.schema";
import type {
  MfaCodeValues,
  MfaEnrollment,
  MfaPasswordValues,
} from "../../auth.types";
import { BackupCodesPanel } from "../backup-codes-panel";
import { CodeField } from "../code-field";
import { MfaEnrolPanel } from "../mfa-enrol-panel";
import type {
  MfaSetupFlowProps,
  PasswordStepProps,
} from "./mfa-setup-flow.types";

const EMPTY_PASSWORD: MfaPasswordValues = { current_password: "" };
const EMPTY_CODE: MfaCodeValues = { code: "" };

/**
 * Turning on two-factor sign-in, in three steps (`authenticate` 1.7.0):
 *
 * 1. **Password** — `mfa/enroll` needs `current_password`, so setup can no
 *    longer start on mount.
 * 2. **Scan and confirm** — the QR and secret (returned once), then a code.
 *    `mfa/verify` signs out every other device.
 * 3. **Backup codes** — ten, shown once. Only after "I've saved them" is the
 *    session user re-read, which is what lets the forced gate through; doing
 *    it earlier would navigate away from codes that are never shown again.
 *
 * Shared by the forced gate (`/mfa-enroll`) and `/security`.
 */
export function MfaSetupFlow({
  username,
  isSuperadmin,
  onFinished,
  onCancel,
}: MfaSetupFlowProps) {
  const enroll = useMfaEnroll();
  const verify = useMfaVerify();
  const finish = useFinishMfaSetup();
  const [enrollment, setEnrollment] = useState<MfaEnrollment | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [finishing, setFinishing] = useState(false);

  if (codes) {
    return (
      <BackupCodesPanel
        codes={codes}
        notice="Two-factor sign-in is on. Every other device on this account was signed out."
        onDone={async () => {
          setFinishing(true);
          try {
            await finish();
            onFinished?.();
          } finally {
            setFinishing(false);
          }
        }}
        pending={finishing}
        username={username}
      />
    );
  }

  if (enrollment) {
    return (
      <Stack gap="lg">
        <MfaEnrolPanel enrollment={enrollment} isSuperadmin={isSuperadmin} />

        <FormWrapper<MfaCodeValues>
          formClearOnSuccess={false}
          initial={EMPTY_CODE}
          validation={[mfaCodeSchema]}
          finalSubmitFn={async (values) => {
            try {
              const result = await verify.mutateAsync(values.code);
              setCodes(result.backup_codes);
              return { ok: true };
            } catch {
              // `useMfaVerify` notified with the sentence for the code.
              return { ok: false, reported: true };
            }
          }}
        >
          <CodeStep />
        </FormWrapper>
      </Stack>
    );
  }

  return (
    <FormWrapper<MfaPasswordValues>
      formClearOnSuccess={false}
      initial={EMPTY_PASSWORD}
      validation={[mfaPasswordSchema]}
      finalSubmitFn={async (values) => {
        try {
          setEnrollment(await enroll.mutateAsync(values.current_password));
          return { ok: true };
        } catch {
          return { ok: false, reported: true };
        }
      }}
    >
      <PasswordStep isSuperadmin={isSuperadmin} onCancel={onCancel} />
    </FormWrapper>
  );
}

function PasswordStep({ isSuperadmin, onCancel }: PasswordStepProps) {
  const { form } = useFormInstance<MfaPasswordValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="md">
      <Text size="sm">{MFA_PASSWORD_LEAD}</Text>
      <Text c="dimmed" size="xs">
        {isSuperadmin
          ? MFA_BACKUP_CODES_AHEAD_SUPERADMIN
          : MFA_BACKUP_CODES_AHEAD}{" "}
        {MFA_OTHERS_SIGNED_OUT}
      </Text>

      <PasswordInput
        autoComplete="current-password"
        autoFocus
        label="Your password"
        onKeyDown={(event) => {
          if (event.key === "Enter") handleSubmit();
        }}
        {...form.getInputProps("current_password")}
      />

      <Group gap="sm">
        <Button
          loading={isLoading}
          onClick={() => handleSubmit()}
          type="button"
        >
          Continue
        </Button>
        {onCancel ? (
          <Button disabled={isLoading} onClick={onCancel} variant="subtle">
            Cancel
          </Button>
        ) : null}
      </Group>
    </Stack>
  );
}

function CodeStep() {
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack align="flex-start" gap="md">
      <Text size="sm">Enter the six digits your authenticator shows now.</Text>
      <CodeField autoFocus disabled={isLoading} name="code" />
      <Button loading={isLoading} onClick={() => handleSubmit()} type="button">
        Turn on two-factor sign-in
      </Button>
    </Stack>
  );
}
