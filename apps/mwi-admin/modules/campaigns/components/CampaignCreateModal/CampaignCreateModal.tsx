"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { FormWrapper, useFormControls } from "@peppermint/admin";
import {
  Box,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  notifications,
} from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";

import { getApiErrorMessage } from "@/lib/api";

import { createCampaign } from "../../campaigns.api";
import { campaignKeys } from "../../campaigns.keys";
import { campaignFormSchema } from "../../campaigns.schema";
import type {
  CampaignFormValues,
  CampaignServerErrors,
} from "../../campaigns.types";
import {
  EMPTY_CAMPAIGN_FORM,
  campaignServerErrors,
  hasServerErrors,
  toCreatePayload,
} from "../../campaigns.utils";
import { CampaignFormFields } from "../CampaignFormFields";
import type { CampaignCreateModalProps } from "./CampaignCreateModal.types";

/**
 * `POST /promotions/admin/campaigns/` — the **New campaign** modal.
 *
 * ## No publish switch
 *
 * The contract allows a campaign to be created already published, which makes
 * it undeletable from its first second and publishes it with no deals
 * (`promotions.md` gap 2). Owner decision: publish only from the detail, with a
 * confirm. So the modal creates a draft and **navigates to it** — the next
 * thing to do is add deals.
 *
 * ## Unmounted while closed
 *
 * The form's server errors are local state, and reopening must not carry the
 * last attempt's. Returning `null` while closed is the reset (the same
 * technique as `accounts`' create modal) — no effect clearing state.
 *
 * Output contract: loading and pending-mutation are the submit button's;
 * request-failed is `serverErrors` inline (code taken, window invalid, field
 * errors) or a notification from `FormWrapper` for anything else; empty,
 * no-results and permission-denied are N/A (a create form).
 */
export function CampaignCreateModal({
  opened,
  onClose,
}: CampaignCreateModalProps) {
  if (!opened) return null;
  return <CampaignCreateForm onClose={onClose} />;
}

function CampaignCreateForm({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverErrors, setServerErrors] = useState<CampaignServerErrors>({});

  return (
    <Modal onClose={onClose} opened size="lg" title="New campaign">
      <Box p="md">
        <FormWrapper<CampaignFormValues>
          finalSubmitFn={async (values) => {
            setServerErrors({});
            try {
              const created = await createCampaign(
                toCreatePayload(campaignFormSchema.parse(values)),
              );
              await queryClient.invalidateQueries({
                queryKey: campaignKeys.lists(),
              });
              notifications.show({
                color: "ink",
                title: "Draft created",
                message: `${created.name} is saved as a draft. Add its deals, then publish.`,
              });
              onClose();
              router.push(`/campaigns/${created.id}`);
              return { ok: true };
            } catch (error) {
              const inline = campaignServerErrors(error);
              if (hasServerErrors(inline)) {
                setServerErrors(inline);
                return { ok: false, reported: true };
              }
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
          initial={EMPTY_CAMPAIGN_FORM}
          validation={[campaignFormSchema]}
        >
          <Stack gap="md">
            <CampaignFormFields serverErrors={serverErrors} />
            <Text c="dimmed" size="xs">
              It starts as a draft — nothing changes for shoppers until you
              publish it from the next screen.
            </Text>
            <CreateFooter onCancel={onClose} />
          </Stack>
        </FormWrapper>
      </Box>
    </Modal>
  );
}

function CreateFooter({ onCancel }: { onCancel: () => void }) {
  const { handleSubmit, isLoading } = useFormControls();
  return (
    <Group justify="flex-end">
      <Button disabled={isLoading} onClick={onCancel} variant="default">
        Cancel
      </Button>
      <Button loading={isLoading} onClick={() => handleSubmit()} type="button">
        Create campaign
      </Button>
    </Group>
  );
}
