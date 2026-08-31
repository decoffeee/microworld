"use client";

import {
  Alert,
  Radio,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import { InfoIcon, LockSimpleIcon } from "@peppermint/ui/icons";
import { FormSection, useFormInstance } from "@peppermint/admin";

import {
  CHANNEL_LABELS,
  IDENTITY_LABELS,
  IDENTITY_OPTION_HINTS,
} from "../../registry.constants";
import type { ComplaintFormValues, IdentityMode } from "../../registry.types";
import type { ComplaintFormFieldsProps } from "./complaint-form-fields.types";

const CHANNEL_DATA = Object.entries(CHANNEL_LABELS).map(([value, label]) => ({
  value,
  label,
}));

const IDENTITY_ORDER: IdentityMode[] = [
  "identified",
  "confidential",
  "anonymous",
];

/**
 * The complaint draft form.
 *
 * **Three sections, one scroll — deliberately not a stepper.** The operator is
 * transcribing while a complainant talks, in whatever order the story comes out;
 * a wizard that demanded the channel before the narrative would fight the task
 * it exists to serve. The sections are there to group, not to sequence.
 *
 * Order follows the operator's attention, not the schema: what was reported
 * first (it is why the call is happening), then where it came from, then who
 * complained — which is last because it is the part that is sometimes refused
 * and always the most sensitive.
 */
export function ComplaintFormFields({
  frozen = false,
}: ComplaintFormFieldsProps) {
  const { form } = useFormInstance<ComplaintFormValues>();

  const identityMode = form.values.identityMode;
  const isAnonymous = identityMode === "anonymous";
  // Anonymous disables the block rather than hiding it. A hidden block teaches
  // nothing — the operator who picked Anonymous by mistake sees fields vanish
  // and does not know why. Disabled-plus-explanation states the rule at the
  // moment it applies (DESIGN.md Layer 5).
  const personalDisabled = frozen || isAnonymous;

  return (
    <Stack gap="xl">
      {frozen && (
        <Alert
          color="gray"
          icon={<LockSimpleIcon aria-hidden size={16} />}
          title="This complaint is registered"
          variant="light"
        >
          The narrative froze when the public ID was minted. Only the staff
          summary can still be edited — anything else now needs an administrator
          correction.
        </Alert>
      )}

      <FormSection
        description="The complaint itself, in the complainant's words and then in yours."
        title="What was reported"
      >
        <TextInput
          description="One of the two things registry search matches — the other is the Complaint ID."
          disabled={frozen}
          label="Title"
          placeholder="Water supply cut for eleven days, Ward 6"
          required
          {...form.getInputProps("title")}
        />
        <Textarea
          autosize
          description="The complainant's account, as given. Transcribe it as spoken — do not tidy it up."
          disabled={frozen}
          label="Description"
          minRows={4}
          placeholder="On Saturday the supply stopped without notice…"
          required
          {...form.getInputProps("description")}
        />
        <Textarea
          autosize
          description="Your own summary. The only narrative field that stays editable after registration."
          label="Staff summary"
          minRows={3}
          placeholder="Eleven-day outage affecting roughly 40 households."
          {...form.getInputProps("staffSummary")}
        />
      </FormSection>

      <FormSection
        description="How it reached the office, and what was checked before it was recorded."
        title="Where it came from"
      >
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Select
            data={CHANNEL_DATA}
            disabled={frozen}
            label="Source channel"
            required
            searchable
            {...form.getInputProps("sourceChannel")}
          />
          <TextInput
            description="Whatever ties this to its paper trail."
            disabled={frozen}
            label="Source reference"
            placeholder="Call log 4471"
            {...form.getInputProps("sourceReference")}
          />
        </SimpleGrid>
        <Textarea
          autosize
          description="Verification happened outside this system. This records what was checked, and how."
          disabled={frozen}
          label="Verification note"
          minRows={2}
          placeholder="Citizenship number confirmed against the ward register at the counter."
          {...form.getInputProps("verificationNote")}
        />
      </FormSection>

      <FormSection
        description="Identity mode decides what may be recorded here — and what anyone can read back."
        title="Who complained"
      >
        <Radio.Group
          label="Identity mode"
          required
          {...form.getInputProps("identityMode")}
        >
          <Stack gap="xs" mt="xs">
            {IDENTITY_ORDER.map((mode) => (
              <Radio
                key={mode}
                description={IDENTITY_OPTION_HINTS[mode]}
                disabled={frozen}
                label={IDENTITY_LABELS[mode]}
                value={mode}
              />
            ))}
          </Stack>
        </Radio.Group>

        {isAnonymous && !frozen && (
          <Alert
            color="blue"
            icon={<InfoIcon aria-hidden size={16} />}
            variant="light"
          >
            Anonymous complaints carry no personal details. Sending a name,
            phone, or email with one is refused by the server, so these fields
            are disabled — switch to Confidential to record them without
            exposing them.
          </Alert>
        )}

        <TextInput
          // Never autofilled: these are a third party's details, and the
          // browser would offer the operator's own.
          autoComplete="off"
          disabled={personalDisabled}
          label="Full name"
          placeholder="Sita Rai"
          {...form.getInputProps("complainantName")}
        />
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <TextInput
            autoComplete="off"
            disabled={personalDisabled}
            inputMode="tel"
            label="Phone"
            placeholder="+977 98…"
            {...form.getInputProps("complainantPhone")}
          />
          <TextInput
            autoComplete="off"
            disabled={personalDisabled}
            inputMode="email"
            label="Email"
            placeholder="sita@example.com"
            {...form.getInputProps("complainantEmail")}
          />
        </SimpleGrid>
        <TextInput
          autoComplete="off"
          description="Set this when someone reported for another person."
          disabled={personalDisabled}
          label="Recorded on behalf of"
          placeholder="Ward secretary, on behalf of the household"
          {...form.getInputProps("onBehalfOf")}
        />

        {!frozen && (
          <Text c="dimmed" size="xs">
            Drafts are freely editable and leave no revision trail. Nothing here
            is public.
          </Text>
        )}
      </FormSection>
    </Stack>
  );
}
