"use client";

import { Stack } from "@peppermint/ui";

import { MediaSlot, SectionHeading } from "@/components";

import { CAMPAIGN_IMAGE_GUIDANCE } from "../../campaigns.constants";
import {
  useRemoveCampaignImage,
  useUploadCampaignImage,
} from "../../campaigns.hooks";
import type { CampaignBannerProps } from "./CampaignBanner.types";

/**
 * The campaign's banner — a request of its own, one file per PATCH, saved
 * the moment a file is chosen; Remove sends `image: null`.
 *
 * The preview is the server's copy through `AuthedImage` (inside
 * `MediaSlot`): the image stream answers the public only while the campaign is
 * live, so a draft's or a scheduled campaign's banner needs the staff token.
 * The server never crops, so the preview is `contain` — it shows the whole
 * file the storefront will receive.
 */
export function CampaignBanner({ campaign }: CampaignBannerProps) {
  const upload = useUploadCampaignImage(campaign.id);
  const remove = useRemoveCampaignImage(campaign.id);

  return (
    <Stack gap="md">
      <SectionHeading title="Banner" />
      <MediaSlot
        description={CAMPAIGN_IMAGE_GUIDANCE}
        fit="contain"
        label="Banner image"
        onRemove={() => remove.mutate()}
        onUpload={(file) => upload.mutate(file)}
        pending={upload.isPending || remove.isPending}
        previewHeight={160}
        previewWidth={320}
        url={campaign.image_url}
      />
    </Stack>
  );
}
