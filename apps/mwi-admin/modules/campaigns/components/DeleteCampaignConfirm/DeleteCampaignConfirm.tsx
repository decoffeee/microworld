"use client";

import { Stack, Text, modals } from "@peppermint/ui";

import { DELETE_CAMPAIGN_CONSEQUENCE } from "../../campaigns.constants";
import type { DeleteCampaignConfirmInput } from "./DeleteCampaignConfirm.types";

/**
 * The delete confirm, shared by the list's row menu and the detail header.
 *
 * Says what goes with the campaign — **its deals are deleted with it**
 * (`promotions.md` §Delete rules) — and that there is no restore. Offered only
 * for a never-published campaign; both call sites hide the action otherwise.
 *
 * Output contract: pending-mutation is the confirm button's own; failure is the
 * caller's (`useAppMutation` notifies). Loading, empty, no-results and
 * permission-denied are N/A.
 */
export function openDeleteCampaignConfirm({
  campaign,
  onConfirm,
}: DeleteCampaignConfirmInput): void {
  const deals =
    campaign.item_count === 0
      ? "It has no deals."
      : `Its ${campaign.item_count} ${campaign.item_count === 1 ? "deal goes" : "deals go"} with it.`;

  modals.openConfirmModal({
    title: `Delete ${campaign.name}?`,
    children: (
      <Stack gap="xs">
        <Text size="sm">{DELETE_CAMPAIGN_CONSEQUENCE}</Text>
        <Text c="dimmed" size="sm">
          {deals}
        </Text>
      </Stack>
    ),
    labels: { confirm: "Delete campaign", cancel: "Keep it" },
    confirmProps: { color: "red" },
    // The shared theme renders modal bodies edge-to-edge; a confirm modal
    // restores its padding on `styles.inner` (CLAUDE.md → Modals).
    styles: { inner: { padding: 16 } },
    onConfirm: async () => {
      try {
        await onConfirm();
      } catch {
        // The caller's mutation has already notified; the dialog just closes.
      }
    },
  });
}
