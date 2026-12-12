"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Alert,
  Box,
  Button,
  Group,
  Modal,
  NumberInput,
  Stack,
  Text,
  notifications,
} from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import { Mono, VariantPicker, type VariantOption } from "@/components";
import { getApiErrorMessage } from "@/lib/api";
import { compareMoney, formatMoney, toMoneyString } from "@/lib/money";

import { createCampaignItem, updateCampaignItem } from "../../campaigns.api";
import {
  LIVE_WRITE_NOTE,
  NON_DEFAULT_VARIANT_NOTICE,
} from "../../campaigns.constants";
import { useInvalidateCampaign } from "../../campaigns.hooks";
import { campaignItemFormSchema } from "../../campaigns.schema";
import type {
  CampaignItemFormValues,
  CampaignItemServerErrors,
} from "../../campaigns.types";
import {
  hasServerErrors,
  itemServerErrors,
  overlapSentences,
} from "../../campaigns.utils";
import { openOverlapDialog } from "../OverlapDialog";
import type {
  CampaignItemFieldsProps,
  CampaignItemModalProps,
} from "./CampaignItemModal.types";

/**
 * Add a deal (`POST …/items/`) or change one's price (`PATCH …/items/<id>/`) —
 * one modal, because the second is the first with the variant fixed.
 *
 * ## The price is checked live against the regular price
 *
 * A deal must be above zero and **below** the variant's current price
 * (`PROMOTIONS_ITEM_PRICE_INVALID`). The regular price is only known after the
 * picker answers, and `FormWrapper` captures its schema at mount — so the
 * fields compare as the operator types, show the limit beside the input, and
 * hold the Save button back. The server's refusal is still mapped inline as the
 * backstop.
 *
 * ## Why non-default variants get a notice, not a block
 *
 * A product **card** carries a deal only for the product's default variant;
 * another variant's deal shows on the product page and in the cart. Both are
 * valid, so the add is allowed and the sentence says what will happen.
 *
 * ## Live campaigns
 *
 * Item writes on a live campaign reach cards, product pages and carts at once
 * (`promotions.md` §What freezes when), so the modal says so before Save.
 *
 * Output contract: loading is the picker's own spinner; pending-mutation is
 * the Save button's; request-failed is inline on the picker or the price, an
 * overlap dialog, or `FormWrapper`'s notification; empty/no-results are the
 * picker's; permission-denied N/A (any staff account).
 */
export function CampaignItemModal({
  campaign,
  item,
  excludeIds,
  onClose,
  onOverlap,
}: CampaignItemModalProps) {
  const invalidate = useInvalidateCampaign(campaign.id);
  const [serverErrors, setServerErrors] = useState<CampaignItemServerErrors>(
    {},
  );
  const [picked, setPicked] = useState<VariantOption | null>(null);

  return (
    <Modal
      onClose={onClose}
      opened
      size="md"
      title={item ? "Change the deal price" : "Add a deal"}
    >
      <Box p="md">
        <FormWrapper<CampaignItemFormValues>
          finalSubmitFn={async (values) => {
            setServerErrors({});
            const parsed = campaignItemFormSchema.parse(values);
            const deal_price = toMoneyString(parsed.deal_price);
            try {
              if (item) {
                await updateCampaignItem(campaign.id, item.id, { deal_price });
              } else {
                await createCampaignItem(campaign.id, {
                  variant: parsed.variant,
                  deal_price,
                });
              }
              await invalidate();
              notifications.show({
                color: "ink",
                title: "Saved",
                message: item ? "Deal price changed." : "Deal added.",
              });
              onClose();
              return { ok: true };
            } catch (error) {
              const sentences = overlapSentences(error);
              if (sentences.length > 0) {
                openOverlapDialog({ sentences, attempt: "add this deal" });
                onOverlap(sentences);
                return { ok: false, reported: true };
              }
              const inline = itemServerErrors(error);
              if (hasServerErrors(inline)) {
                setServerErrors(inline);
                return { ok: false, reported: true };
              }
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
          initial={{
            variant: item?.variant ?? null,
            // A `NumberInput` holds a number, not a decimal string — the one
            // sanctioned float parse (`lib/money.ts`, place 3). The wire only
            // ever sees `toMoneyString` of it.
            deal_price: item ? Number(item.deal_price) : "",
          }}
          validation={[campaignItemFormSchema]}
        >
          <CampaignItemFields
            campaign={campaign}
            excludeIds={excludeIds}
            item={item}
            onCancel={onClose}
            onPick={setPicked}
            picked={picked}
            serverErrors={serverErrors}
          />
        </FormWrapper>
      </Box>
    </Modal>
  );
}

function CampaignItemFields({
  campaign,
  item,
  excludeIds,
  picked,
  onPick,
  serverErrors,
  onCancel,
}: CampaignItemFieldsProps) {
  const { form } = useFormInstance<CampaignItemFormValues>();
  const { handleSubmit, isLoading } = useFormControls();

  const regularPrice = item?.regular_price ?? picked?.price ?? null;
  const dealPrice = form.values.deal_price;
  const priceInputProps = form.getInputProps("deal_price");
  const variantInputProps = form.getInputProps("variant");

  const tooHigh =
    regularPrice !== null &&
    dealPrice !== "" &&
    compareMoney(toMoneyString(dealPrice), regularPrice) >= 0;
  const limitError = tooHigh
    ? `Must be below the regular price, ${formatMoney(regularPrice)}.`
    : undefined;
  const needsVariant = !item && picked === null;

  return (
    <Stack gap="md">
      {item ? (
        <Stack gap={2}>
          <Text fw={500} size="sm">
            {item.variant_suffix
              ? `${item.product_name} · ${item.variant_suffix}`
              : item.product_name}
          </Text>
          <Mono>{item.sku}</Mono>
        </Stack>
      ) : (
        <VariantPicker
          description="Active variants only. Search by SKU or product name."
          error={serverErrors.variant ?? variantInputProps.error}
          excludeIds={excludeIds}
          onChange={(id, option) => {
            form.setFieldValue("variant", id);
            onPick(option);
          }}
          required
          value={form.values.variant}
        />
      )}

      {regularPrice !== null ? (
        <Text size="sm">
          Regular price now: <Mono>{formatMoney(regularPrice)}</Mono>
        </Text>
      ) : null}

      {picked && !picked.is_default ? (
        <Alert color="gray" icon={<InfoIcon size={16} />} variant="light">
          {NON_DEFAULT_VARIANT_NOTICE}
        </Alert>
      ) : null}

      <NumberInput
        allowNegative={false}
        decimalScale={2}
        description="Above zero, and below the regular price."
        disabled={isLoading || needsVariant}
        label="Deal price"
        min={0}
        prefix="NPR "
        required
        withAsterisk
        {...priceInputProps}
        error={serverErrors.deal_price ?? limitError ?? priceInputProps.error}
      />

      {campaign.state === "live" ? (
        <Alert color="gray" icon={<InfoIcon size={16} />} variant="light">
          {LIVE_WRITE_NOTE}
        </Alert>
      ) : null}

      <Group justify="flex-end">
        <Button disabled={isLoading} onClick={onCancel} variant="default">
          Cancel
        </Button>
        <Button
          disabled={tooHigh || needsVariant}
          loading={isLoading}
          onClick={() => handleSubmit()}
          type="button"
        >
          {item ? "Save price" : "Add deal"}
        </Button>
      </Group>
    </Stack>
  );
}
