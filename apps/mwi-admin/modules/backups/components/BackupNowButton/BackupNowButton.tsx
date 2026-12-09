"use client";

import { Button } from "@peppermint/ui";
import { DatabaseIcon } from "@peppermint/ui/icons";

import { useCreateBackup } from "../../backups.hooks";

import type { BackupNowButtonProps } from "./BackupNowButton.types";

/**
 * The module's one action. Takes no input — `POST` has no body — so there is no
 * form and no confirm step: the call queues a run, it does not delete or send
 * anything, and the server allows at most one open run.
 *
 * Disabled while the newest run is open (decided by `canStartBackup`, which
 * reopens it for a run stuck `queued` over 30 minutes) and while its own
 * request is in flight.
 *
 * ### Output contract
 *
 * Disabled and pending are the button's own. Success and failure are
 * notifications from `useCreateBackup` (a 409 reads as "already in progress",
 * not as an error). Empty and permission-denied are N/A: the module renders
 * the refusal before this ever mounts.
 */
export function BackupNowButton({ canStart }: BackupNowButtonProps) {
  const create = useCreateBackup();

  return (
    <Button
      disabled={!canStart}
      loading={create.isPending}
      onClick={() => create.mutate()}
      rightSection={<DatabaseIcon aria-hidden size={13} />}
      size="xs"
    >
      Back up now
    </Button>
  );
}
