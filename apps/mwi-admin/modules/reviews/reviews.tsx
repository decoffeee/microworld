"use client";

import { useState } from "react";

import {
  DataTableShell,
  ModuleErrorBoundary,
  useDataTableShellContext,
  useTableData,
} from "@peppermint/admin";
import { Group, Text, VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";
import { CheckCircleIcon } from "@peppermint/ui/icons";

import * as api from "./reviews.api";
import { buildReviewColumns } from "./reviews.columns";
import {
  QUEUE_EMPTY_NOTE,
  REVIEW_TABS,
  REVIEWS_LABEL,
  REVIEWS_LEAD,
  REVIEWS_SEARCH_SCOPE_NOTE,
} from "./reviews.constants";
import { reviewKeys } from "./reviews.keys";
import { PageRangeGuard } from "./components/page-range-guard";
import { VerdictModal } from "./components/verdict-modal";
import type { ReviewModeration, ReviewStatus } from "./reviews.types";

/**
 * `/reviews` — the moderation queue.
 *
 * **The question:** what is waiting for a verdict?
 *
 * `decisions.md` §"`/reviews`" / `customers` "Review moderation": three
 * tabs, **oldest first**, server-ordered with no sort control — it is a
 * queue, not a feed. `Waiting` is the default tab, matching the endpoint's
 * own default.
 *
 * ## There is no create, no edit, and no delete
 *
 * `[CONTAINED]` is the closest template fit — one route, a list, a modal —
 * but the only write on this screen is `POST .../moderate/`. The requirements
 * doc says so directly: *"the builder must not scaffold a create button, an
 * edit action, or a delete."* `disableActions` removes the checkbox column
 * and bulk bar together (nothing to bulk-act on — a verdict is one review at
 * a time), and `disableCreateButton` removes the Add button the shell would
 * otherwise render unconditionally.
 *
 * ## The search box has nothing to search
 *
 * `customers` documents exactly one filter on this endpoint, `?status=`,
 * already spent on the tab strip below — there is no `?q=`. `hideToolbar`
 * cannot be used here — it would take the required tab strip with it — and
 * `DataTableShell` has no prop to hide only the search control. So the icon
 * stays, and `searchScopeLabel` says plainly that it has nothing to search,
 * rather than defaulting to the shell's "Searches all fields", which would
 * be a claim this endpoint cannot back up. See `docs/AI.md`, risk 1.
 */
export function ModuleReviews() {
  const [moderating, setModerating] = useState<ReviewModeration | null>(null);
  const columns = buildReviewColumns((row) => setModerating(row));

  return (
    <ModuleErrorBoundary moduleName={REVIEWS_LABEL} resetKeys={[]}>
      <VisuallyHidden component="h1">{REVIEWS_LABEL}</VisuallyHidden>
      <DataTableShell<ReviewModeration>
        enableServerQuery
        columns={columns}
        dataKey="rows"
        defaultPageSize={20}
        disableActions
        disableCreateButton
        headerRight={<QueueStatus />}
        idAccessor="id"
        moduleInfo={{
          name: "reviews",
          label: REVIEWS_LABEL,
          description: REVIEWS_LEAD,
        }}
        paginationKey="meta"
        queryGetFn={async (params) => {
          const status = params?.filters?.status as ReviewStatus | undefined;
          const { rows, total } = await api.listReviews({
            page: params?.page,
            pageSize: params?.pageSize,
            status,
          });
          return { rows, meta: { total } };
        }}
        queryKey={reviewKeys.lists()}
        searchScopeLabel={REVIEWS_SEARCH_SCOPE_NOTE}
        tabs={REVIEW_TABS}
      />

      {moderating ? (
        <VerdictModal
          onClose={() => setModerating(null)}
          onModerated={() => setModerating(null)}
          opened
          review={moderating}
        />
      ) : null}
    </ModuleErrorBoundary>
  );
}

/**
 * Renders through `headerRight` — see the module docblock above.
 *
 * The empty note only ever fires on the **Waiting** tab (`activeTab === 0`,
 * `REVIEW_TABS`'s own order) — an empty Published or Rejected tab is not
 * "good news" the way an empty queue is, so the generic empty-state copy
 * underneath is left to speak for those two on its own.
 */
function QueueStatus() {
  const { activeTab } = useDataTableShellContext<ReviewModeration>();
  const { isLoading, isFetching, rows, total } =
    useTableData<ReviewModeration>();
  const empty = !isLoading && !isFetching && total === 0 && rows.length === 0;

  return (
    <>
      <PageRangeGuard />
      {empty && activeTab === 0 ? (
        <Group gap={4} wrap="nowrap">
          <CheckCircleIcon aria-hidden size={14} />
          <Text size="xs">{QUEUE_EMPTY_NOTE}</Text>
        </Group>
      ) : null}
    </>
  );
}

export default ModuleReviews;
