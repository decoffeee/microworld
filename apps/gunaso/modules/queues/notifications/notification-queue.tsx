"use client";

import Link from "next/link";

import { Box, Button, Group, SimpleGrid, Text } from "@peppermint/ui";
import {
  PaperPlaneTiltIcon,
  TimerIcon,
  TrayIcon,
  WarningOctagonIcon,
} from "@peppermint/ui/icons";
import { DataTableShell, ModuleErrorBoundary } from "@peppermint/admin";

// The table engine's stylesheet is opt-in: AppWrapper loads the core Mantine
// sheets, but not this one, so a route rendering a DataTableShell has to bring
// it. Without it the table renders unstyled.
import "@peppermint/ui/styles/datatable.css";

import { QueueStatTile } from "./components";
import { notificationQueueColumns } from "./notification-queue.columns";
import {
  PAGE_DESCRIPTION,
  SEARCH_PLACEHOLDER,
  SEARCH_SCOPE_LABEL,
} from "./notification-queue.constants";
import {
  fetchNotificationEventsPage,
  notificationQueueKeys,
  useNotificationQueueSummary,
} from "./notification-queue.hooks";
import type { NotificationEvent } from "./notification-queue.types";

const TILE_ICON_SIZE = 18;

/**
 * Every message this office has asked to send — request, delivery attempt,
 * and outcome, oldest queued item first.
 *
 * **The question this page answers:** is anything stuck, and how has sending
 * been going lately? Three tiles carry that: how many are waiting right now,
 * how long the oldest of them has waited (the figure this page is organised
 * around — see the emphasized tile below), and how the week's requests have
 * actually landed.
 *
 * ## Nothing here sends anything by itself
 *
 * A registered complaint produces no acknowledgement on its own; a published
 * response notifies nobody by itself (UC-012). Every row on this page exists
 * because a person clicked **Send a notification** — that sentence is in the
 * page subtitle, not just this comment, because it is the reason the button
 * is the page's one primary action rather than a queue that fills itself.
 *
 * ## Addresses are masked, and stay masked
 *
 * `to` never carries a real address — see `notification-queue.utils.ts`. The
 * domain (email) or last four digits (phone) survive because a delivery
 * failure is usually a domain problem; seeing the unmasked value is a
 * separate, deliberate administrator action this list never performs.
 *
 * ## SMS fails on arrival, and says so
 *
 * There is no SMS gateway in this release. An SMS request queues and then
 * fails on its very first attempt — `sms_not_implemented`, a state of its own
 * so the row cannot be misread as a transient fault worth retrying (see
 * `NotificationState` in `notification-queue.types.ts`).
 *
 * ## `ContainedModule`
 *
 * A `DataTableShell` on `NotificationEvent`, `disableActions` — no bulk
 * operation exists on a notification (UC-012 defines none; a message either
 * has been requested or has not, and nothing here revokes one in flight).
 * The shell's own Add is switched off (`disableCreateButton`) because the
 * page's primary action already lives in the header, matching the
 * wireframe's placement rather than duplicating it in the toolbar.
 *
 * ## Output-contract states
 *
 * | State             | Where it lives                                                                 |
 * | ------------------ | ------------------------------------------------------------------------------ |
 * | Loading            | shell — `fetching` on the table; each tile shows its own skeleton              |
 * | Empty              | shell's own empty state ("nothing queued" reads calm, not as a fault — a queue at zero is good news); tile 1 shows "0" in the same neutral tone as any other count |
 * | No-results         | shell — distinct copy, repeats `SEARCH_SCOPE_LABEL`, offers Clear filters       |
 * | Request-failed     | shell's empty-state error variant catches the table fetch; each tile fails independently with its own retry (`onRetry`); `ModuleErrorBoundary` catches a render throw |
 * | Permission-denied  | **N/A** until `lib/api.ts` gains auth callbacks — same as every other queue in this app |
 * | Read-only          | **the whole page.** No row here is ever edited or deleted from this screen — only requested, on its own route |
 * | Archived           | **N/A** — a notification event has no archived state distinct from its terminal one |
 * | Conflicting edits  | **N/A** — no edit surface exists on this screen                                |
 */
export function ModuleQueueNotifications() {
  const summary = useNotificationQueueSummary();

  return (
    <ModuleErrorBoundary>
      {/* Bounded flex column, never `height: 100%` — the shell fills whatever
          height its parent actually has, and a parent with none falls back
          to a 320px floor (see DataTableShell.md's gotchas).

          `p="md"` because `AdminShell.Main` deliberately carries none: a
          shell-wide inset is a guess about content the shell cannot see, so
          each page owns its gutter (the same `p="md"` the dashboard and the
          other queues take). This page is not the registry — the table is one
          region among a heading, three tiles and two notices, so it is inset
          with them rather than run edge to edge. Without this the heading and
          the tiles sat flush against the navbar and the viewport. */}
      <Box
        display="flex"
        p="md"
        style={{ flex: 1, flexDirection: "column", minHeight: 0 }}
      >
        <Group align="flex-start" justify="space-between" mb="md" wrap="nowrap">
          <Box>
            <Text component="h1" fw={700} fz="lg">
              Notifications
            </Text>
            <Text c="dimmed" fz="sm">
              {PAGE_DESCRIPTION}
            </Text>
          </Box>

          <Button
            component={Link}
            href="/notifications/new"
            leftSection={<PaperPlaneTiltIcon size={14} />}
          >
            Send a notification
          </Button>
        </Group>

        {/* Four figures, four tiles — one answer each.

            "Sent this week" and "Failed this week" used to share a card, which
            made one tile twice as wide and twice as loaded as its neighbours;
            a row of tiles is only scannable when every card holds the same
            amount. They are also the two halves of the same question (did the
            week's messages land?) and belong side by side as equals, not as a
            figure and its afterthought.

            Two columns before four: at `sm` a four-up row gives each figure
            about 90px, and "12 min" starts to wrap. */}
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} mb="md" spacing="sm">
          <QueueStatTile
            error={summary.error}
            icon={<TrayIcon size={TILE_ICON_SIZE} />}
            label="Queued"
            loading={summary.isPending}
            value={String(summary.data?.queuedCount ?? 0)}
            onRetry={() => void summary.refetch()}
          />

          <QueueStatTile
            error={summary.error}
            icon={<TimerIcon size={TILE_ICON_SIZE} />}
            label="Oldest waiting"
            loading={summary.isPending}
            value={formatOldestWaiting(summary.data?.oldestWaitingMinutes)}
            onRetry={() => void summary.refetch()}
          />

          <QueueStatTile
            error={summary.error}
            icon={<PaperPlaneTiltIcon size={TILE_ICON_SIZE} />}
            label="Sent this week"
            loading={summary.isPending}
            value={String(summary.data?.sentThisWeek ?? 0)}
            onRetry={() => void summary.refetch()}
          />

          <QueueStatTile
            error={summary.error}
            icon={<WarningOctagonIcon size={TILE_ICON_SIZE} />}
            label="Failed this week"
            loading={summary.isPending}
            value={String(summary.data?.failedThisWeek ?? 0)}
            onRetry={() => void summary.refetch()}
          />
        </SimpleGrid>

        <DataTableShell<NotificationEvent>
          columns={notificationQueueColumns}
          disableActions
          disableCreateButton
          enableServerQuery
          linkComponent={Link}
          moduleInfo={{
            name: "notification-queue",
            label: "Notifications",
            description: "Messages this office has asked to send.",
          }}
          queryGetFn={fetchNotificationEventsPage}
          queryKey={notificationQueueKeys.lists()}
          searchPlaceholder={SEARCH_PLACEHOLDER}
          searchScopeLabel={SEARCH_SCOPE_LABEL}
        />
      </Box>
    </ModuleErrorBoundary>
  );
}

/**
 * "12 min", "2 hours" — or "—" when nothing is queued. `0 min` would claim
 * something is waiting zero minutes; there being nothing to measure is a
 * different fact, and this says that one instead (UC-012: a queue at zero
 * reads as calm, not as a warning).
 */
function formatOldestWaiting(minutes: number | null | undefined): string {
  if (minutes == null) return "—";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

export default ModuleQueueNotifications;
