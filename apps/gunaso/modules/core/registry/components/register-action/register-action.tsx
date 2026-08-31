"use client";

import {
  Button,
  List,
  Stack,
  Text,
  modals,
  notifications,
} from "@peppermint/ui";
import { SealCheckIcon } from "@peppermint/ui/icons";

import type { RegisterActionProps } from "./register-action.types";

/**
 * The Register button and its confirmation.
 *
 * Register is the one irreversible act in this module: it mints the public ID,
 * freezes the narrative, and discloses a credential that no endpoint can ever
 * produce again. The confirmation therefore explains **consequences** rather
 * than asking for certainty — "Are you sure?" defends against neither a slip nor
 * a mistake (DESIGN.md §1.10), so this one lists what is about to become true.
 *
 * The button is `disabled` while the form is dirty rather than silently saving
 * first. Registering freezes whatever the server currently holds, and an
 * operator who has unsaved edits on screen would reasonably assume those were
 * included. Making them save first is one extra click that removes an entire
 * class of "the frozen text is not what I typed".
 */
export function RegisterAction({
  complaintTitle,
  disabled,
  disabledReason,
  loading,
  onRegister,
}: RegisterActionProps) {
  const openConfirm = () =>
    modals.openConfirmModal({
      title: "Register this complaint?",
      children: (
        <Stack gap="sm">
          <Text size="sm">
            Registering <strong>{complaintTitle || "this complaint"}</strong>{" "}
            cannot be undone, and cannot be safely retried if it fails. It will:
          </Text>
          <List size="sm" spacing={4}>
            <List.Item>mint the public Complaint ID</List.Item>
            <List.Item>
              freeze the narrative — only the staff summary stays editable
            </List.Item>
            <List.Item>
              show the tracking credential once, and never again
            </List.Item>
          </List>
          <Text fw={500} size="sm">
            Have the complainant ready to receive the credential before you
            continue.
          </Text>
        </Stack>
      ),
      labels: { confirm: "Register", cancel: "Keep as draft" },
      confirmProps: { color: "brand" },
      // The theme zeroes modal body padding; a confirm modal is the one case
      // CLAUDE.md restores it through `styles`, on `inner`.
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: onRegister,
    });

  const handleClick = () => {
    if (disabled && disabledReason) {
      // A disabled control that explains itself beats one that just sits there
      // (DESIGN.md Layer 5). The button stays clickable so the reason is
      // reachable by keyboard as well as by hover.
      notifications.show({ color: "yellow", message: disabledReason });
      return;
    }
    openConfirm();
  };

  return (
    <Button
      color="brand"
      data-disabled={disabled || undefined}
      leftSection={<SealCheckIcon aria-hidden size={16} />}
      loading={loading}
      title={disabled ? disabledReason : "Register this complaint"}
      onClick={handleClick}
    >
      Register…
    </Button>
  );
}
