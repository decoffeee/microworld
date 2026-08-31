"use client";

import { Alert, Button, Group, Stack } from "@peppermint/ui";
import { InfoIcon } from "@phosphor-icons/react/dist/csr/Info";

import { ChangePasswordForm } from "@/modules/auth/_shared/ChangePasswordForm";
import type { StepPasswordProps } from "./StepPassword.types";

/**
 * Replace the credential someone else issued.
 *
 * This step cannot be enforced. `password_change_required` exists on the
 * backend's `UserSecurityState` but is exposed nowhere — not on
 * `GET /auth/me/`, not in the login response — so the client genuinely cannot
 * tell a temporary password from a chosen one. It is therefore offered with an
 * honest explanation and a skip, rather than presented as a wall it would be
 * lying about. See `docs/GAPS.md`.
 */
export function StepPassword({ onDone }: StepPasswordProps) {
  return (
    <Stack gap="md">
      <Alert
        variant="light"
        color="brand"
        icon={<InfoIcon size={16} aria-hidden />}
      >
        If your administrator gave you this password, change it now. If you
        already chose it yourself, you can skip this.
      </Alert>

      <ChangePasswordForm onSuccess={onDone} />

      <Group justify="flex-end">
        <Button variant="subtle" color="gray" onClick={onDone}>
          I already chose my password
        </Button>
      </Group>
    </Stack>
  );
}
