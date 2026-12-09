"use client";

import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";

import { DEFAULT_PAGE_SIZE } from "@/lib/pagination";
import { useCanUse } from "@/lib/superadmin";

import * as api from "./backups.api";
import { BACKUP_COLUMNS } from "./backups.columns";
import {
  BACKUPS_HEADING,
  BACKUPS_LEAD,
  BACKUPS_LIST_PERMISSION,
} from "./backups.constants";
import { backupKeys, useBackupsActivity } from "./backups.hooks";
import type { BackupRun } from "./backups.types";
import { BackupNowButton } from "./components/BackupNowButton";
import { BackupsMain } from "./components/BackupsMain";
import { BackupsRefusal } from "./components/BackupsRefusal";

/**
 * `/backups` — the database backup history and the one button that adds to it.
 *
 * **The question:** is there a recent good copy, and did the last one work?
 *
 * ## The gate comes before anything that fetches
 *
 * All three endpoints are superadmin-only. `useCanUse(BACKUPS_LIST_PERMISSION)`
 * is checked here, and the shell and its polling hooks live in `BackupsHistory`
 * below it — so an `admin` who reaches the route directly gets the refusal
 * screen and **no request is sent**, never a table that then 403s.
 *
 * ## Trigger only
 *
 * No download, path or restore control exists, by design (`backups.md`, the
 * leaked-token reasoning). The header copy says so and names the nightly host
 * backup.
 *
 * ### Output contract
 *
 * Loading, empty, request-failed and paging are the shell's own.
 * Pending-mutation is the button's. The open run's status line (including the
 * "job not running" notice) is `BackupsMain`. Permission-denied is the whole
 * module, above.
 */
export function ModuleBackups() {
  const canUse = useCanUse(BACKUPS_LIST_PERMISSION);

  return (
    <ModuleErrorBoundary moduleName="Backups">
      <VisuallyHidden component="h1">{BACKUPS_HEADING}</VisuallyHidden>
      {canUse ? <BackupsHistory /> : <BackupsRefusal />}
    </ModuleErrorBoundary>
  );
}

function BackupsHistory() {
  const activity = useBackupsActivity();

  return (
    <DataTableShell<BackupRun>
      columns={BACKUP_COLUMNS}
      dataKey="rows"
      defaultPageSize={DEFAULT_PAGE_SIZE}
      disableActions
      enableServerQuery
      headerRight={<BackupNowButton canStart={activity.canStart} />}
      hideToolbar
      mainComponent={BackupsMain}
      mainComponentProps={{ activity }}
      moduleInfo={{
        name: "backups",
        label: BACKUPS_HEADING,
        description: BACKUPS_LEAD,
      }}
      paginationKey="meta"
      queryGetFn={async (params) => {
        const { rows, total } = await api.listRuns(
          params?.page ?? 1,
          params?.pageSize ?? DEFAULT_PAGE_SIZE,
        );
        return { rows, meta: { total } };
      }}
      queryKey={backupKeys.lists()}
    />
  );
}

export default ModuleBackups;
