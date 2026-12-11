"use client";

import { useState } from "react";

import { useParams, useRouter } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Stack, Text, VisuallyHidden, modals } from "@peppermint/ui";

import { SectionHeading } from "@/components";

import {
  PUBLISH_CONSEQUENCE,
  UNPUBLISH_CONSEQUENCE,
  campaignsErrorCode,
} from "../../campaigns.constants";
import {
  useCampaign,
  useDeleteCampaign,
  useSetPublished,
} from "../../campaigns.hooks";
import {
  overlapSentences,
  overlapSkus,
  publishNotes,
} from "../../campaigns.utils";
import { CampaignBanner } from "../../components/CampaignBanner";
import { CampaignDetailsForm } from "../../components/CampaignDetailsForm";
import { CampaignHeader } from "../../components/CampaignHeader";
import { CampaignItems } from "../../components/CampaignItems";
import {
  CampaignFailure,
  CampaignLoading,
  CampaignNotFound,
} from "../../components/CampaignStates";
import { openDeleteCampaignConfirm } from "../../components/DeleteCampaignConfirm";
import { openOverlapDialog } from "../../components/OverlapDialog";

/**
 * `/campaigns/[id]` — one campaign: its header and acts, its deals, its
 * details. No `FormShell`: three writes (details, a deal, publishing) go to
 * different endpoints at different moments, so a single submit footer would
 * promise what the API cannot honour.
 *
 * ## Publishing is only here, and always confirmed
 *
 * Owner decision: a campaign is published from its detail, after the deals are
 * in, never from the create modal. Both directions ask first and say what
 * follows — publishing locks the code and ends deletability for good;
 * unpublishing puts every variant back to its regular price at once.
 *
 * ## An overlap refusal is a dialog, and marks the rows
 *
 * `PROMOTIONS_CAMPAIGN_OVERLAP` lists the server's sentences in a modal; the
 * SKU each begins with is kept in `highlightSkus` so the Deals table can mark
 * the rows to fix. It clears on the next successful publish.
 *
 * ## State is the server's, kept fresh
 *
 * `useCampaign` refetches on window focus and at the campaign's next start or
 * end boundary. Nothing here derives a state from the clock.
 */
export function ModuleCampaignView() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [highlightSkus, setHighlightSkus] = useState<string[]>([]);

  const {
    data: campaign,
    isPending,
    isError,
    error,
    refetch,
  } = useCampaign(id);
  const setPublished = useSetPublished(id);
  const deleteCampaign = useDeleteCampaign();

  if (isPending) return <CampaignLoading />;
  if (isError) {
    return campaignsErrorCode(error) === "NOT_FOUND" ? (
      <CampaignNotFound />
    ) : (
      <CampaignFailure onRetry={() => refetch()} />
    );
  }

  const markOverlap = (sentences: string[]) =>
    setHighlightSkus(overlapSkus(sentences));

  const changePublished = async (publish: boolean) => {
    try {
      await setPublished.mutateAsync(publish);
      setHighlightSkus([]);
    } catch (failure) {
      // Every other refusal was notified by the hook; overlap is ours.
      const sentences = overlapSentences(failure);
      if (sentences.length > 0) {
        openOverlapDialog({ sentences, attempt: "publish this campaign" });
        markOverlap(sentences);
      }
    }
  };

  const confirmPublish = () =>
    modals.openConfirmModal({
      title: "Publish this campaign?",
      // Read at click time, in the handler — the clock is not a render input.
      children: <PublishNotes notes={publishNotes(campaign, Date.now())} />,
      labels: { confirm: "Publish campaign", cancel: "Not yet" },
      styles: { inner: { padding: 16 } },
      onConfirm: () => changePublished(true),
    });

  const confirmUnpublish = () =>
    modals.openConfirmModal({
      title: "Unpublish this campaign?",
      children: (
        <Stack gap="xs">
          <Text size="sm">{UNPUBLISH_CONSEQUENCE}</Text>
          <Text c="dimmed" size="sm">
            The code stays locked, and the campaign can still never be deleted.
          </Text>
        </Stack>
      ),
      labels: { confirm: "Unpublish", cancel: "Keep it published" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: () => changePublished(false),
    });

  const confirmDelete = () =>
    openDeleteCampaignConfirm({
      campaign,
      onConfirm: async () => {
        await deleteCampaign.mutateAsync(campaign.id);
        router.push("/campaigns");
      },
    });

  return (
    <ModuleErrorBoundary moduleName="Campaign" resetKeys={[id]}>
      <VisuallyHidden component="h1">{campaign.name}</VisuallyHidden>
      <Stack gap="xl" p="lg">
        <CampaignHeader
          campaign={campaign}
          isChangingPublish={setPublished.isPending}
          onDelete={confirmDelete}
          onPublish={confirmPublish}
          onUnpublish={confirmUnpublish}
        />

        <CampaignItems
          campaign={campaign}
          highlightSkus={highlightSkus}
          onOverlap={markOverlap}
        />

        <CampaignBanner campaign={campaign} />

        <Stack gap="md">
          <SectionHeading title="Details" />
          <CampaignDetailsForm
            campaign={campaign}
            // Remounts on the server's version after every save, so "unsaved
            // changes" is judged against the normalized record, not the typing.
            key={`${campaign.id}:${campaign.updated_at}`}
            onOverlap={markOverlap}
          />
        </Stack>
      </Stack>
    </ModuleErrorBoundary>
  );
}

/** The publish confirm's body: the standing consequence, then `publishNotes`. */
function PublishNotes({ notes }: { notes: string[] }) {
  return (
    <Stack gap="xs">
      <Text size="sm">{PUBLISH_CONSEQUENCE}</Text>
      {notes.map((note) => (
        <Text c="dimmed" key={note} size="sm">
          {note}
        </Text>
      ))}
    </Stack>
  );
}

export default ModuleCampaignView;
