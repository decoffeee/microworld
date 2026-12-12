"use client";

import { useState } from "react";

import { FormWrapper, useFormControls } from "@peppermint/admin";
import { Button, Group, Stack, Text, notifications } from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api";
import { formatBs } from "@/lib/bs";

import { updateCampaign } from "../../campaigns.api";
import { DATES_LOCKED_NOTE } from "../../campaigns.constants";
import { campaignKeys } from "../../campaigns.keys";
import { campaignFormSchema } from "../../campaigns.schema";
import type {
  CampaignFormValues,
  CampaignServerErrors,
} from "../../campaigns.types";
import {
  areDatesLocked,
  campaignServerErrors,
  campaignToFormValues,
  hasServerErrors,
  isCodeLocked,
  overlapSentences,
  toUpdatePayload,
} from "../../campaigns.utils";
import { CampaignFormFields } from "../CampaignFormFields";
import { openOverlapDialog } from "../OverlapDialog";
import type { CampaignDetailsFormProps } from "./CampaignDetailsForm.types";

/**
 * The detail's **Details** section — `PATCH /promotions/admin/campaigns/<id>/`
 * with only what changed.
 *
 * ## Locks (owner decisions)
 *
 * - **Code** is read-only once `first_published_at` is set, and is left out of
 *   the PATCH (`promotions.md` gap 6 — whether an identical code passes on a
 *   locked campaign is not stated, so it is never sent).
 * - **Dates** are read-only once the campaign has ended, with the reason beside
 *   them: nothing server-side stops moving an ended campaign's `ends_at`
 *   forward, which would re-open it (gap 5).
 *
 * ## Dirty is judged against the server's record
 *
 * `name` and `headline` come back Unicode-normalized, so after a save the form
 * remounts on the server's version and "unsaved changes" is computed against
 * *that*, not against what was typed.
 *
 * **Keyed on the server's values plus a save counter, not on `updated_at`.**
 * Publishing and a banner upload also move `updated_at`, and a remount then
 * threw away whatever was being typed. Keying on the form's own values (and a
 * counter, for a save the server normalised back to the same text) remounts
 * after a save and at no other time — the pattern `CollectionDetailsSection`
 * uses.
 *
 * Output contract: loading and pending-mutation are the Save button's;
 * request-failed is inline per field (`serverErrors`), an overlap dialog for a
 * window move, or `FormWrapper`'s notification; empty and no-results are N/A.
 */
export function CampaignDetailsForm({
  campaign,
  onOverlap,
}: CampaignDetailsFormProps) {
  const queryClient = useQueryClient();
  const [serverErrors, setServerErrors] = useState<CampaignServerErrors>({});
  const [saves, setSaves] = useState(0);
  const initial = campaignToFormValues(campaign);

  const datesLocked = areDatesLocked(campaign);
  const windowNote = datesLocked
    ? `${DATES_LOCKED_NOTE} Saved as ${formatBs(campaign.starts_at_bs)} – ${formatBs(campaign.ends_at_bs)} (BS).`
    : `Saved as ${formatBs(campaign.starts_at_bs)} – ${formatBs(campaign.ends_at_bs)} (BS).`;

  return (
    <FormWrapper<CampaignFormValues>
      key={`${JSON.stringify(initial)}:${saves}`}
      finalSubmitFn={async (values) => {
        setServerErrors({});
        const payload = toUpdatePayload(
          campaignFormSchema.parse(values),
          campaign,
        );
        if (Object.keys(payload).length === 0) return { ok: true };
        try {
          await updateCampaign(campaign.id, payload);
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: campaignKeys.detail(campaign.id),
            }),
            queryClient.invalidateQueries({ queryKey: campaignKeys.lists() }),
          ]);
          notifications.show({
            color: "ink",
            title: "Saved",
            message: "Campaign details saved.",
          });
          setSaves((count) => count + 1);
          return { ok: true };
        } catch (error) {
          const sentences = overlapSentences(error);
          if (sentences.length > 0) {
            openOverlapDialog({ sentences, attempt: "move the dates" });
            onOverlap?.(sentences);
            return { ok: false, reported: true };
          }
          const inline = campaignServerErrors(error);
          if (hasServerErrors(inline)) {
            setServerErrors(inline);
            return { ok: false, reported: true };
          }
          return { ok: false, message: getApiErrorMessage(error) };
        }
      }}
      hasDirtCheck
      initial={initial}
      validation={[campaignFormSchema]}
    >
      <Stack gap="md">
        <CampaignFormFields
          codeLocked={isCodeLocked(campaign)}
          datesLocked={datesLocked}
          serverErrors={serverErrors}
          windowNote={windowNote}
        />
        {campaign.state === "live" ? (
          <Text c="dimmed" size="xs">
            This campaign is live — a new name or headline reaches the
            storefront within a minute.
          </Text>
        ) : null}
        <SaveFooter />
      </Stack>
    </FormWrapper>
  );
}

function SaveFooter() {
  const { handleSubmit, isDirty, isLoading } = useFormControls();
  return (
    <Group justify="flex-end">
      <Button
        disabled={!isDirty}
        loading={isLoading}
        onClick={() => handleSubmit()}
        type="button"
      >
        Save changes
      </Button>
    </Group>
  );
}
