"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Badge,
  Button,
  Group,
  Modal,
  PasswordInput,
  Stack,
  Text,
} from "@peppermint/ui";
import { ShieldCheckIcon } from "@peppermint/ui/icons";

import {
  CodeField,
  mfaDisableSchema,
  MfaSetupFlow,
  useMfaDisable,
} from "@/modules/core/auth";
import type { MfaDisableValues } from "@/modules/core/auth";

import {
  MFA_DISABLE_NOTE,
  MFA_MANDATORY_NOTE,
  MFA_OFF_LEAD,
  MFA_ON_LEAD,
} from "../../security.constants";
import { BackupCodesCard } from "../backup-codes-card";
import type { MfaSectionProps } from "./mfa-section.types";

const EMPTY_DISABLE: MfaDisableValues = { current_password: "", code: "" };

/**
 * Two-factor sign-in — on, off, or being turned on.
 *
 * ## Three states, and the third is a one-way door
 *
 * | State | What is shown |
 * | --- | --- |
 * | Off | what it is, and a button to start |
 * | Setting up | `MfaSetupFlow`: password → secret + code → backup codes |
 * | On | that it is on, the backup codes left, and — for an admin only — how to turn it off |
 *
 * The middle state is not a modal, and that is the point. The secret and the
 * backup codes are each returned **once and never again** (`authenticate`
 * 1.7.0). A modal invites dismissal — a click outside, an Escape, a stray Back —
 * and every one of those throws away something the operator may have
 * half-transcribed. So setup takes over the section and stays there until it is
 * finished or cancelled at the password step.
 *
 * ## The turn-off control is hidden for the owner, not disabled
 *
 * §7: `disable` requires *"the account is not a superadmin"* and returns
 * `AUTH_MFA_MANDATORY` (403) otherwise. A disabled switch would invite a click
 * and then have to explain itself; `MFA_MANDATORY_NOTE` explains it without one.
 *
 * ## Disabling *is* a modal, for the opposite reason
 *
 * It needs the password **and** a live code, it revokes every session, and it is
 * done perhaps once in the life of an account. That is a rare, dangerous action
 * — the case for deliberate friction (`.claude/DESIGN.md` §1.5) — and a modal
 * that can be abandoned by pressing Escape is exactly the right amount of it.
 *
 * ### Output contract
 *
 * Loading is each pressed control's own. Request-failed is the mutation's
 * notification, which carries the per-code sentence — including the
 * replay-protection note for a bad code and the 15-minute lock after five bad
 * codes (`AUTH_MFA_LOCKED`).
 * Read-only is the owner's missing turn-off control. Empty and no-results are
 * N/A: this section reads one record it was handed.
 */
export function MfaSection({ user }: MfaSectionProps) {
  const disable = useMfaDisable();
  const [settingUp, setSettingUp] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);

  const isSuperadmin = user.authority_type === "superadmin";

  if (settingUp && !user.mfa_enabled) {
    return (
      <MfaSetupFlow
        isSuperadmin={isSuperadmin}
        // No redirect: `verify` keeps this session, and once the codes are
        // saved the session user is re-read, so the section re-renders as On.
        onCancel={() => setSettingUp(false)}
        onFinished={() => setSettingUp(false)}
        username={user.username}
      />
    );
  }

  return (
    <Stack align="flex-start" gap="sm">
      <Group gap="xs">
        <Badge
          color={user.mfa_enabled ? "ink" : "gray"}
          leftSection={<ShieldCheckIcon size={12} />}
          size="sm"
          variant="light"
        >
          {user.mfa_enabled ? "On" : "Off"}
        </Badge>
      </Group>

      <Text size="sm">{user.mfa_enabled ? MFA_ON_LEAD : MFA_OFF_LEAD}</Text>

      {user.mfa_enabled ? <BackupCodesCard username={user.username} /> : null}

      {!user.mfa_enabled ? (
        <Button onClick={() => setSettingUp(true)} variant="default">
          Set up two-factor sign-in
        </Button>
      ) : isSuperadmin ? (
        // Not a disabled button. The control does not exist for this tier, and
        // a sentence is a better answer than a thing that cannot be pressed.
        <Text c="dimmed" size="xs">
          {MFA_MANDATORY_NOTE}
        </Text>
      ) : (
        <Stack gap={4}>
          <Button
            color="red"
            onClick={() => setDisableOpen(true)}
            variant="subtle"
          >
            Turn off two-factor sign-in
          </Button>
          <Text c="dimmed" size="xs">
            {MFA_DISABLE_NOTE}
          </Text>
        </Stack>
      )}

      <Modal
        onClose={() => setDisableOpen(false)}
        opened={disableOpen}
        title="Turn off two-factor sign-in"
      >
        {/* The theme renders modal bodies edge-to-edge, so the padding is
            restored on a wrapper here — never via the modal's own `styles`
            (CLAUDE.md → Styling → Modals). */}
        <Stack gap="md" p="md">
          <Text size="sm">{MFA_DISABLE_NOTE}</Text>

          <FormWrapper<MfaDisableValues>
            formClearOnSuccess={false}
            initial={EMPTY_DISABLE}
            validation={[mfaDisableSchema]}
            finalSubmitFn={async (values) => {
              try {
                await disable.mutateAsync(values);
                // The hook clears the session and replaces the route.
                return { ok: true };
              } catch {
                return { ok: false, reported: true };
              }
            }}
          >
            <DisableFields />
          </FormWrapper>
        </Stack>
      </Modal>
    </Stack>
  );
}

/** The password and a live code — both required to turn it off. */
function DisableFields() {
  const { form } = useFormInstance<MfaDisableValues>();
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

      {/* One primary action, and it is the destructive one — so it is red and
          it names its consequence rather than saying "Confirm". */}
      <Button
        color="red"
        loading={isLoading}
        onClick={() => handleSubmit()}
        type="button"
      >
        Turn it off and sign me out
      </Button>
    </Stack>
  );
}
