"use client";

import { useMemo, useState } from "react";

import Link from "next/link";

import {
  DataTableShell,
  ModuleErrorBoundary,
  type DataTableShellTab,
} from "@peppermint/admin";
import { VisuallyHidden } from "@peppermint/ui";
import "@peppermint/ui/styles/datatable.css";

import { listCampaigns } from "./campaigns.api";
import { buildCampaignColumns } from "./campaigns.columns";
import { CAMPAIGNS_HEADING, CAMPAIGNS_LEAD } from "./campaigns.constants";
import { useDeleteCampaign } from "./campaigns.hooks";
import { campaignKeys } from "./campaigns.keys";
import type { CampaignAdmin } from "./campaigns.types";
import { CampaignCreateModal } from "./components/CampaignCreateModal";
import { openDeleteCampaignConfirm } from "./components/DeleteCampaignConfirm";

/**
 * Tabs are the server's `?state=` filter — the only filter it has. **Draft
 * includes Paused**: both read `draft` on the wire, and telling them apart is
 * the State column's job, not a fifth request.
 */
const TABS: DataTableShellTab<CampaignAdmin>[] = [
  { label: "All" },
  { label: "Live", filter: { state: "live" } },
  { label: "Scheduled", filter: { state: "scheduled" } },
  { label: "Draft & paused", filter: { state: "draft" } },
  { label: "Ended", filter: { state: "ended" } },
];

/**
 * `/campaigns` — every campaign, and the **New campaign** modal.
 *
 * ## Create is a modal, not a route
 *
 * Four short fields and a date pair; on success the modal navigates to the
 * detail, where the deals are added and the publish happens. So the shell runs
 * `sustained` — **New** fires `onNewClick` instead of routing to `/new`, which
 * does not exist.
 *
 * ## Search is `?q=`
 *
 * This backend has no generic `?search=`. The toolbar's box lands on `?q=`
 * (campaign name or code, case-insensitive, ≤ 100 characters — `listCampaigns`
 * trims and caps it).
 *
 * ## Freshness
 *
 * `state` follows the server clock, so a campaign that went live a minute ago
 * can still read Scheduled here until the list refetches. React Query
 * refetches on window focus; the per-boundary schedule is the **detail's**
 * (`useCampaign`), where one campaign's boundary is knowable.
 *
 * Output contract: loading, empty, no-results and request-failed are the
 * shell's own; pending-mutation is the delete confirm's; no column sorts.
 */
export function ModuleCampaigns() {
  const [creating, setCreating] = useState(false);
  const { mutateAsync: deleteCampaign } = useDeleteCampaign();

  const columns = useMemo(
    () =>
      buildCampaignColumns({
        onDelete: (row) =>
          openDeleteCampaignConfirm({
            campaign: row,
            onConfirm: () => deleteCampaign(row.id),
          }),
      }),
    [deleteCampaign],
  );

  return (
    <ModuleErrorBoundary moduleName="Campaigns">
      <VisuallyHidden component="h1">{CAMPAIGNS_HEADING}</VisuallyHidden>
      <DataTableShell
        enableServerQuery
        basePath="/campaigns"
        columns={columns}
        dataKey="rows"
        // Row menus carry Open/Delete per row; a checkbox column with no bulk
        // act would be a lever that does nothing.
        disableActions
        linkComponent={Link}
        moduleInfo={{
          name: "campaign",
          label: CAMPAIGNS_HEADING,
          description: CAMPAIGNS_LEAD,
        }}
        onNewClick={() => setCreating(true)}
        paginationKey="meta"
        queryGetFn={async (params) => {
          const { rows, total } = await listCampaigns({
            page: params?.page,
            pageSize: params?.pageSize,
            filters: { ...params?.filters, q: params?.search },
          });
          return { rows, meta: { total } };
        }}
        queryKey={campaignKeys.lists()}
        searchPlaceholder="Search by name or code…"
        searchScopeLabel="the campaign name or its code"
        sustained
        tabs={TABS}
      />
      <CampaignCreateModal
        onClose={() => setCreating(false)}
        opened={creating}
      />
    </ModuleErrorBoundary>
  );
}

export default ModuleCampaigns;
