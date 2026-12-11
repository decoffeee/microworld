"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Stack, Text, TextInput, Textarea } from "@peppermint/ui";

import { WindowFields } from "@/components";

import {
  CAMPAIGN_DESCRIPTION_MAX,
  CODE_HELPER,
  CODE_LOCKED_NOTE,
  WINDOW_DESCRIPTION,
} from "../../campaigns.constants";
import type { CampaignFormValues } from "../../campaigns.types";
import type { CampaignFormFieldsProps } from "./CampaignFormFields.types";

/**
 * The five campaign fields, shared by the create modal and the detail's
 * Details section: name → code → headline → description → the date pair.
 *
 * ## Code is upper-cased as it is typed
 *
 * The server stores it upper-case and ignores case when checking uniqueness
 * (`promotions.md`), so showing the operator what shoppers will see — as they
 * type it — beats a silent transformation on save.
 *
 * ## Locks are read-only, not disabled
 *
 * A locked code or an ended window is a fact the operator should still be able
 * to read, select and copy; `readOnly` keeps it legible where `disabled` greys
 * it out, and each lock says why in its own description.
 *
 * Output contract: loading is the submit button's own (the parent's); empty and
 * no-results are N/A (a form); request-failed is `serverErrors` inline on the
 * field the server named; disabled while a submit is in flight.
 */
export function CampaignFormFields({
  codeLocked,
  datesLocked,
  serverErrors,
  windowNote,
}: CampaignFormFieldsProps) {
  const { form } = useFormInstance<CampaignFormValues>();
  const { isLoading } = useFormControls();

  const nameProps = form.getInputProps("name");
  const codeProps = form.getInputProps("code");
  const headlineProps = form.getInputProps("headline");
  const descriptionProps = form.getInputProps("description");
  const descriptionLength = form.values.description.length;

  return (
    <Stack gap="md">
      <TextInput
        autoFocus={!codeLocked}
        disabled={isLoading}
        label="Name"
        maxLength={150}
        required
        withAsterisk
        {...nameProps}
        error={serverErrors?.name ?? nameProps.error}
      />

      <TextInput
        description={codeLocked ? CODE_LOCKED_NOTE : CODE_HELPER}
        disabled={isLoading}
        label="Code"
        maxLength={40}
        readOnly={codeLocked}
        required
        withAsterisk
        {...codeProps}
        error={serverErrors?.code ?? codeProps.error}
        onChange={(event) =>
          form.setFieldValue("code", event.currentTarget.value.toUpperCase())
        }
      />

      <TextInput
        description="Optional. The deals strip's subtitle on the storefront."
        disabled={isLoading}
        label="Headline"
        maxLength={200}
        {...headlineProps}
        error={serverErrors?.headline ?? headlineProps.error}
      />

      <Textarea
        autosize
        description={`Optional. Shown under the banner on the deals page. Plain text — line breaks are kept. ${descriptionLength} / ${CAMPAIGN_DESCRIPTION_MAX}`}
        disabled={isLoading}
        label="Description"
        maxLength={CAMPAIGN_DESCRIPTION_MAX}
        maxRows={8}
        minRows={3}
        placeholder="Five laptops and two phones at their lowest price this year."
        {...descriptionProps}
        error={serverErrors?.description ?? descriptionProps.error}
      />

      <Stack gap={4}>
        <WindowFields
          description={WINDOW_DESCRIPTION}
          disabled={isLoading || datesLocked}
          fromLabel="Starts"
          fromName="starts_at"
          required
          untilLabel="Ends"
          untilName="ends_at"
        />
        {serverErrors?.window ? (
          <Text c="red" size="xs">
            {serverErrors.window}
          </Text>
        ) : null}
        {windowNote ? (
          <Text c="dimmed" size="xs">
            {windowNote}
          </Text>
        ) : null}
      </Stack>
    </Stack>
  );
}
