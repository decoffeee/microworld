"use client";

import { openReasonConfirmModal } from "@peppermint/admin";
import { Button, modals, Text } from "@peppermint/ui";

import {
  BLOCK_CONSEQUENCE,
  RESTORE_CONSEQUENCE,
} from "../../accounts.constants";
import { useBlockAccount, useRestoreAccount } from "../../accounts.hooks";
import type { AccountAccessControlProps } from "./account-access-control.types";

/**
 * Block / Restore — the header's one lever, and the asymmetric pair.
 *
 * ## Block uses `openReasonConfirmModal`; restore does not
 *
 * `authenticate` §4: `block` accepts `reason?` — optional on the wire — and
 * `restore` sends **no body at all**. Blocking a staff account for cause is
 * exactly the kind of act worth a recorded reason even where the server does
 * not insist on one, so this asks for it anyway through the shared
 * consequential-act dialogue (the same primitive roughly thirty other call
 * sites in this app use). Restore has nothing to collect — a reason field the
 * request would just discard is worse than no field, the same reasoning
 * `DevicesSection` gives for skipping a reason on its own-device revoke — so
 * it gets the plainer `modals.openConfirmModal`, same as
 * `customers.pages.view`'s restore control.
 *
 * ## Neither response updates the cache directly
 *
 * §4: both `block` and `restore` return **empty** here, unlike `customers`'
 * versions which return the refreshed record. `useBlockAccount` /
 * `useRestoreAccount` invalidate the detail and list queries instead of
 * writing a response into them — see those hooks' docblocks.
 *
 * ### Output contract
 *
 * Pending-mutation is this button's own `loading`. Everything else belongs
 * to the page that renders it.
 */
export function AccountAccessControl({ account }: AccountAccessControlProps) {
  const block = useBlockAccount(account.id);
  const restore = useRestoreAccount(account.id);

  if (account.is_active) {
    return (
      <Button
        color="red"
        loading={block.isPending}
        onClick={() =>
          openReasonConfirmModal({
            confirmLabel: "Block the account",
            consequence: BLOCK_CONSEQUENCE,
            destructive: true,
            onConfirm: (reason) => block.mutateAsync({ reason }),
            reasonDescription:
              "Recorded against the account, not shown to the account holder.",
            title: "Block this account",
          })
        }
        size="xs"
      >
        Block…
      </Button>
    );
  }

  return (
    <Button
      loading={restore.isPending}
      onClick={() =>
        modals.openConfirmModal({
          children: <Text size="sm">{RESTORE_CONSEQUENCE}</Text>,
          labels: { cancel: "Cancel", confirm: "Restore access" },
          onConfirm: () => restore.mutate(),
          // The shared theme zeroes modal body padding — restored on
          // `styles.inner`, the documented seam for `openConfirmModal`
          // (CLAUDE.md → Styling → Modals).
          styles: { inner: { padding: "var(--mantine-spacing-md)" } },
          title: "Restore this account's access?",
        })
      }
      size="xs"
      variant="default"
    >
      Restore access
    </Button>
  );
}
