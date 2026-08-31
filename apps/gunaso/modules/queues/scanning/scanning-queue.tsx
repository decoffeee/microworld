"use client";

import Link from "next/link";

import { Alert, Box, Stack, Text } from "@peppermint/ui";
import { InfoIcon, WarningIcon } from "@peppermint/ui/icons";
import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";

// The table engine's stylesheet is opt-in: AppWrapper loads the core Mantine
// sheets, but not this one, so a route rendering a DataTableShell has to bring
// it. Without it the table renders unstyled.
import "@peppermint/ui/styles/datatable.css";

import {
  scanningQueueActionsColumn,
  scanningQueueColumns,
} from "./scanning-queue.columns";
import {
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
  formatWaiting,
} from "./scanning-queue.constants";
import {
  fetchScanQueuePage,
  scanQueueKeys,
  useScanQueueSummary,
} from "./scanning-queue.hooks";
import type { ScanQueueFile } from "./scanning-queue.types";

/**
 * Files awaiting inspection — every held upload on this operator's
 * complaints, oldest first.
 *
 * **The question this page answers:** "why can't I open this file?" — and the
 * answer, on every single row, is the same one: nothing is wrong with it, it
 * simply has not been inspected yet. That sentence is this module's entire
 * reason to exist, so it is the banner, not a caption — a `Warning`-toned
 * `Alert` sits above the table and states it before any row is read.
 *
 * ## There is no release control here — deliberately, not by omission
 *
 * This screen cannot clear a single row. There is no "Release" or "Approve"
 * button, disabled or otherwise, because a disabled control still promises
 * the operator that they are the one who acts here, and they are not. Every
 * upload is held until an administrator records an inspection verdict on the
 * attachment's own page — this deployment runs no automatic scanner, and that
 * is a design decision, not a missing feature. `Open` in the row menu takes
 * the operator to that page (`/attachments/{id}`) so an urgent file can be
 * escalated; it does not clear anything on the way.
 *
 * ## `ContainedModule`
 *
 * A `DataTableShell` on `ScanQueueFile`. No tabs (there is exactly one state
 * a row can be in here — see `scanning-queue.constants.ts`), no bulk bar
 * (`disableActions` — a checkbox column with no bulk action on this screen
 * would be a lever that does nothing), and no `basePath` (the row's own
 * target is `Open`, in `scanningQueueActionsColumn`, not a shell-generated
 * Add/Edit/Review flow this queue has none of).
 *
 * ## Output-contract states
 *
 * | State              | Where it lives                                                              |
 * | ------------------- | ---------------------------------------------------------------------------- |
 * | Loading             | shell — `fetching` on the table, plus a skeleton on the summary banner       |
 * | Empty                | shell's own empty state, plus the summary line reading "Nothing is waiting" — calm, not a red badge (no files held is good news here, not a fault) |
 * | No-results          | shell — distinct copy, repeats `SEARCH_SCOPE_LABEL`, offers Clear filters    |
 * | Request-failed      | shell's empty-state error variant catches the table fetch; `ModuleErrorBoundary` catches a render throw; the summary query fails silently into the generic subtitle rather than blocking the page |
 * | Permission-denied   | **N/A** until `lib/api.ts` gains auth callbacks — same as every other queue in this app |
 * | Read-only           | **the whole page.** Nothing here mutates anything — see "no release control" above |
 * | Archived            | **N/A** — a held file has no archived state distinct from pending           |
 * | Conflicting edits   | **N/A** — no edit surface exists on this screen                             |
 */
export function ModuleQueueScanning() {
  const summary = useScanQueueSummary();

  return (
    <ModuleErrorBoundary>
      {/* Bounded flex column, never `height: 100%` — the shell fills
          whatever height its parent actually has, and a parent with none
          falls back to a 320px floor (see DataTableShell.md's gotchas). */}
      <Box
        display="flex"
        style={{ flex: 1, flexDirection: "column", minHeight: 0 }}
      >
        <Stack gap="md" mb="md">
          <Box>
            <Text component="h1" fw={700} fz="lg">
              Files awaiting inspection
            </Text>
            <Text c="dimmed" fz="sm">
              {summaryLine(summary.data?.total)}
            </Text>
          </Box>

          {/* This is the module's whole point, stated plainly rather than
              buried in a tooltip or an empty-state caption — see the module
              doc comment above. Warning tone because it is the answer to a
              question an operator is actively stuck on, not because
              anything here is actually wrong. */}
          <Alert
            color="orange"
            icon={<WarningIcon size={16} />}
            title="You cannot clear these yourself, and nothing is wrong with them"
            variant="light"
          >
            <Text size="sm">
              Every upload is held until an administrator records an inspection
              verdict. This deployment has no automatic scanner — that is by
              design, not a fault.
              {summary.data && summary.data.total > 0
                ? ` The oldest here has been waiting ${formatWaiting(summary.data.oldestWaitingDays)}.`
                : null}
            </Text>
          </Alert>
        </Stack>

        <DataTableShell<ScanQueueFile>
          columns={[...scanningQueueColumns, scanningQueueActionsColumn]}
          // A read-only report: no row selection, no bulk bar, no Add. This
          // queue reports a wait; it has no lifecycle action of its own.
          disableActions
          enableServerQuery
          linkComponent={Link}
          moduleInfo={{
            name: "scan-queue",
            label: "Files awaiting inspection",
            description: "Every held upload on your complaints.",
          }}
          queryGetFn={fetchScanQueuePage}
          queryKey={scanQueueKeys.lists()}
          searchPlaceholder={SEARCH_PLACEHOLDER}
          searchScopeLabel={SEARCH_SCOPE_LABEL}
        />

        <Alert
          color="blue"
          icon={<InfoIcon size={16} />}
          mt="md"
          variant="light"
        >
          <Text size="sm">
            This queue exists so that &ldquo;the evidence will not open&rdquo;
            is visibly a waiting state, not a broken feature. If a file is
            urgent, ask an administrator — the file&rsquo;s own page (via Open,
            above) has the link that takes them straight to it.
          </Text>
        </Alert>
      </Box>
    </ModuleErrorBoundary>
  );
}

/**
 * The subtitle. Reads "Loading…" while the summary query is in flight rather
 * than a stale or fabricated count, and "Nothing is waiting" — calm wording,
 * not an empty-state warning — when the queue is genuinely clear.
 */
function summaryLine(total: number | undefined): string {
  if (total === undefined) return "Loading the queue…";
  if (total === 0) {
    return "Nothing is waiting on your complaints right now.";
  }
  const noun = total === 1 ? "file" : "files";
  return `${total === 1 ? "One" : total} ${noun} on your complaints cannot be opened yet.`;
}
