"use client";

import { Alert, Box } from "@peppermint/ui";
import { HourglassMediumIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  BACKUP_NOT_RUNNING_NOTICE,
  BACKUP_WAITING_NOTICE,
} from "../../backups.constants";
import type { BackupRun } from "../../backups.types";
import { formatElapsed, isQueuedTooLong, msSince } from "../../backups.utils";

import type { BackupsMainProps } from "./BackupsMain.types";

interface Notice {
  tone: "red" | "gray";
  message: string;
}

/** What to say about the open run, or `null` when nothing is open. */
function noticeFor(run: BackupRun | null, now: number): Notice | null {
  if (!run) return null;
  if (run.status === "queued") {
    return isQueuedTooLong(run, now)
      ? { tone: "red", message: BACKUP_NOT_RUNNING_NOTICE }
      : { tone: "gray", message: BACKUP_WAITING_NOTICE };
  }
  if (run.status === "running") {
    // No progress figure exists — elapsed time is the best the API offers.
    const elapsed = formatElapsed(msSince(run.started_at, now));
    return {
      tone: "gray",
      message: `Running for ${elapsed}. The server gives no progress figure; this updates every 10 seconds.`,
    };
  }
  return null;
}

/**
 * The slot under the page header: a status line for the open run, then the
 * table.
 *
 * Mounted as `DataTableShell`'s `mainComponent` rather than rendered above the
 * shell, so the notice sits inside the shell's own layout instead of competing
 * with it for height.
 *
 * ### Output contract
 *
 * Renders nothing extra when no run is open. The "job not running" notice
 * (queued over 5 minutes) is derived on the client from `requested_at` — there
 * is no health endpoint for the server's timer — and is the only red here.
 * Loading, empty and error belong to the table beneath.
 */
export function BackupsMain({ children, activity }: BackupsMainProps) {
  const notice = noticeFor(activity.current, activity.now);

  return (
    <>
      {notice ? (
        <Box px="md" py="sm">
          <Alert
            color={notice.tone}
            icon={
              notice.tone === "red" ? (
                <WarningIcon aria-hidden />
              ) : (
                <HourglassMediumIcon aria-hidden />
              )
            }
            role="status"
            variant="light"
          >
            {notice.message}
          </Alert>
        </Box>
      ) : null}
      {children}
    </>
  );
}
