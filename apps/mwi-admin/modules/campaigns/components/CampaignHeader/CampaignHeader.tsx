"use client";

import Link from "next/link";

import { StatusBadge } from "@peppermint/admin";
import { Anchor, Button, Group, Stack, Text, Title } from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import { Mono } from "@/components";

import {
  CAMPAIGN_STATE_TONES,
  STOREFRONT_DELAY_NOTE,
} from "../../campaigns.constants";
import {
  campaignDisplayState,
  isCodeLocked,
  isPublishedNow,
} from "../../campaigns.utils";
import type { CampaignHeaderProps } from "./CampaignHeader.types";

/**
 * The detail's header: name, code, state, and the two acts on the campaign.
 *
 * ## Which button, when
 *
 * - **Publish** — Draft or Paused. Primary; it asks first (the page's confirm).
 * - **Unpublish** — Scheduled or Live. Quiet; it asks first too, because every
 *   variant goes back to its regular price at once.
 * - **Ended** carries neither: the window is over and the dates are fixed.
 * - **Delete** — only while `first_published_at` is null, and quiet. Removed,
 *   never greyed, once the campaign has been published.
 *
 * The state sentence under the title is the tone map's own description, so
 * "Paused" explains itself where the operator is looking.
 *
 * Output contract: pending-mutation is the Publish/Unpublish button's loading;
 * loading and request-failed are the page's; empty and no-results are N/A.
 */
export function CampaignHeader({
  campaign,
  isChangingPublish,
  onPublish,
  onUnpublish,
  onDelete,
}: CampaignHeaderProps) {
  const display = campaignDisplayState(campaign);
  const canPublish = campaign.state === "draft";
  const canUnpublish = isPublishedNow(campaign);
  const canDelete = !isCodeLocked(campaign);

  return (
    <Stack gap="xs">
      <Anchor component={Link} href="/campaigns" size="sm">
        <Group gap={4}>
          <ArrowLeftIcon aria-hidden size={14} />
          Campaigns
        </Group>
      </Anchor>

      <Group align="flex-start" justify="space-between" wrap="wrap">
        <Stack gap={4}>
          <Group gap="sm">
            <Title order={2} size="h3">
              {campaign.name}
            </Title>
            <StatusBadge tones={CAMPAIGN_STATE_TONES} value={display} />
          </Group>
          <Group gap="xs">
            <Text c="dimmed" size="sm">
              Offer code
            </Text>
            <Mono>{campaign.code}</Mono>
          </Group>
          <Text c="dimmed" size="sm">
            {CAMPAIGN_STATE_TONES[display].description}
          </Text>
        </Stack>

        <Group gap="xs">
          {canDelete ? (
            <Button color="red" onClick={onDelete} size="xs" variant="subtle">
              Delete…
            </Button>
          ) : null}
          {canUnpublish ? (
            <Button
              loading={isChangingPublish}
              onClick={onUnpublish}
              size="xs"
              variant="light"
            >
              Unpublish
            </Button>
          ) : null}
          {canPublish ? (
            <Button loading={isChangingPublish} onClick={onPublish} size="xs">
              Publish
            </Button>
          ) : null}
        </Group>
      </Group>

      <Text c="dimmed" size="xs">
        {STOREFRONT_DELAY_NOTE}
      </Text>
    </Stack>
  );
}
