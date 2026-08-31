"use client";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Alert, Button, Skeleton, Stack, Text, Title } from "@peppermint/ui";
import {
  ArrowClockwiseIcon,
  TrayIcon,
  WarningIcon,
} from "@peppermint/ui/icons";

import { supplementsSubtitle } from "./supplements-queue.constants";
import { useSupplementsQueue } from "./supplements-queue.hooks";
import type { SupplementQueueItem } from "./supplements-queue.types";
import { SupplementCard } from "./components";

const SKELETON_COUNT = 3;

/**
 * Supplements awaiting a decision — a staff **read**, not the moderation
 * console.
 *
 * **The one question:** what has a complainant added since their complaint
 * was filed, that nobody has acted on yet? A supplement is a staff member
 * typing up a phone call, a counter visit, a letter, or an email on the
 * complainant's behalf (UC-008) — the complainant never touches this system
 * directly. Once transcribed, a supplement sits here until an administrator
 * either lets it stand or hides it with a stated reason (UC-021), in the
 * moderation console — a different route this module does not build.
 *
 * **Why this reads instead of hides.** "You can read these; the decision
 * belongs to an administrator" is the page's whole design (UC-021). Nothing
 * is held back from staff while it waits, which is why every message here
 * renders in full rather than behind a reveal or a redaction — and why there
 * is no approve/reject/hide control anywhere on this page: not disabled,
 * **absent**. That lever exists exactly once, in the console, next to the
 * reason field a hide decision requires.
 *
 * **Why a list of cards, not a table.** The message *is* the content a staff
 * member needs to weigh — see `SupplementCard`'s doc comment. A table cell
 * would clamp exactly the text this screen exists to make legible, which is
 * why `DataTableShell` is not reached for here despite this being a queue
 * like `unclassified` or `candidates`.
 *
 * **Why nothing here is ever edited or deleted.** A supplement is a record of
 * what someone said, including when what they said is blunt or unfair to the
 * office (see the fixture with the "this office does nothing" message). A
 * client-side filter or a quiet edit would make this queue lie about what was
 * actually reported; the only way a message stops being shown to the public
 * is the console's recorded, reasoned hide.
 *
 * Output contract:
 * - **Loading** — three skeleton cards, same shape as a real one.
 * - **Empty** — "Nothing is waiting on an administrator," styled as calm
 *   information, not a red/warning badge — an empty queue is the good
 *   outcome, not an alert.
 * - **Request-failed** — an inline alert with a retry button.
 * - **No-results** — N/A. There is no search or filter on this page; the
 *   queue's entire membership is always shown.
 * - **Permission-denied** — N/A, same reasoning as the dashboard: gunaso has
 *   no auth wired yet, so there is no role to deny. Becomes real the day
 *   `lib/api.ts` gains its auth callbacks.
 * - **Read-only** — this is the module's whole mode, not one state among
 *   several. Every card ends in a link out; nothing on this page mutates
 *   anything, by design (see above).
 * - **Archived / conflicting-edits** — N/A. A supplement is never edited, so
 *   there is no stale-write race to resolve, and hiding one is a console
 *   action on a different route, not a state this list can enter.
 */
export function ModuleQueueSupplements() {
  const supplements = useSupplementsQueue();

  return (
    <ModuleErrorBoundary moduleName="supplements-queue">
      {/* AdminShell.Main carries no padding — each page owns its own gutter. */}
      <Stack gap="lg" p="md">
        <Stack gap={4}>
          <Title order={2}>Supplements awaiting a decision</Title>
          <Text c="dimmed" fz="sm">
            {supplementsSubtitle(supplements.data?.length ?? 0)}
          </Text>
        </Stack>

        <SupplementsQueueBody
          error={supplements.error}
          items={supplements.data}
          loading={supplements.isPending}
          onRetry={() => void supplements.refetch()}
        />
      </Stack>
    </ModuleErrorBoundary>
  );
}

interface SupplementsQueueBodyProps {
  items: SupplementQueueItem[] | undefined;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
}

function SupplementsQueueBody({
  items,
  loading,
  error,
  onRetry,
}: SupplementsQueueBodyProps) {
  if (loading) {
    return (
      <Stack gap="md">
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <Skeleton height={96} key={index} radius="md" />
        ))}
      </Stack>
    );
  }

  if (error || !items) {
    return (
      <Alert
        color="red"
        icon={<WarningIcon aria-hidden size={16} />}
        title="Couldn't load the queue"
      >
        <Stack align="flex-start" gap="sm">
          <Text fz="sm">
            The supplements queue failed to load. Nothing was changed.
          </Text>
          <Button
            leftSection={<ArrowClockwiseIcon size={14} />}
            onClick={onRetry}
            size="xs"
            variant="light"
          >
            Try again
          </Button>
        </Stack>
      </Alert>
    );
  }

  if (items.length === 0) {
    return (
      <Stack align="center" c="dimmed" gap={6} py="xl">
        <TrayIcon aria-hidden size={24} />
        <Text fz="sm">Nothing is waiting on an administrator.</Text>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      {items.map((item) => (
        <SupplementCard item={item} key={item.id} />
      ))}
    </Stack>
  );
}

export default ModuleQueueSupplements;
