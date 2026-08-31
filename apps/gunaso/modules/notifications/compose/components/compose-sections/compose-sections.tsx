"use client";

import { FormSection, FormShell, useFormInstance } from "@peppermint/admin";
import { Alert, Select, Stack, Text } from "@peppermint/ui";
import { InfoIcon, WarningOctagonIcon } from "@peppermint/ui/icons";

import {
  PURPOSE_OPTIONS,
  SMS_UNAVAILABLE_REASON,
} from "../../notification-compose.constants";
import type {
  NotificationComposeFormValues,
  NotificationPurpose,
} from "../../notification-compose.types";
import {
  renderTemplate,
  resolveVariableValue,
} from "../../notification-compose.utils";
import { MessagePreview } from "../message-preview";
import { OccurrencePicker } from "../occurrence-picker";
import { RecipientList } from "../recipient-list";
import { VariableFields } from "../variable-fields";
import type { ComposeSectionsProps } from "./compose-sections.types";

/**
 * The FormShell chrome and every field on the compose page, in the order the
 * wireframe walks: what is being sent, what it is about, the values the
 * wording needs, recipients, then the live preview.
 *
 * A child of `FormWrapper`, not a sibling — `submitLabel` has to react to
 * `recipients.length`, and only a component inside the provider can read that
 * (mirrors `GrantShell` in `usage-doc/admin/FormShell.md`'s multi-step example).
 */
export function ComposeSections({
  complaintContext,
  templates,
  occurrences,
  onBack,
}: ComposeSectionsProps) {
  const { form } = useFormInstance<NotificationComposeFormValues>();

  const purpose = form.values.purpose;
  const activeTemplate = templates.find(
    (t) => t.purpose === purpose && t.channel === "email" && t.isActive,
  );
  const purposeOccurrences = occurrences.filter((o) => o.purpose === purpose);
  const hasRecipients = form.values.recipients.length > 0;

  // Mantine's Select hands back a plain `string | null`. The field's own type
  // is the purpose union plus `""` for "nothing chosen", so the narrowing
  // belongs here rather than in a wider field type — a wider field type would
  // let an unrecognised purpose reach the template lookup silently.
  function handlePurposeChange(next: string | null) {
    form.setFieldValue("purpose", (next ?? "") as NotificationPurpose | "");
    form.setFieldValue("occurrenceId", "");
    form.setFieldValue("variables", {});
  }

  function handleOccurrenceChange(occurrenceId: string) {
    form.setFieldValue("occurrenceId", occurrenceId);
    if (!activeTemplate) return;
    const occurrence = purposeOccurrences.find((o) => o.id === occurrenceId);
    const next: Record<string, string> = {};
    for (const key of activeTemplate.variables) {
      next[key] = resolveVariableValue(key, complaintContext, occurrence);
    }
    form.setFieldValue("variables", next);
  }

  const subject = activeTemplate
    ? renderTemplate(activeTemplate.subject, form.values.variables)
    : "";
  const body = activeTemplate
    ? renderTemplate(activeTemplate.body, form.values.variables)
    : "";

  return (
    <FormShell
      description={`About complaint ${complaintContext.publicId}`}
      submitLabel={
        hasRecipients ? "Queue it" : "Build the recipient list first"
      }
      title="Send a notification"
      onBack={onBack}
    >
      <Stack gap="xl">
        <FormSection title="What is being sent">
          <Select
            withAsterisk
            data={PURPOSE_OPTIONS}
            label="Purpose"
            placeholder="Choose a purpose"
            value={purpose || null}
            onChange={(next) => handlePurposeChange(next ?? "")}
          />
          <Text size="sm">
            Channel: Email{" "}
            <Text c="dimmed" component="span" inherit>
              — {SMS_UNAVAILABLE_REASON}
            </Text>
          </Text>
        </FormSection>

        <FormSection
          title="What is this about?"
          description="The specific event, not the complaint"
        >
          <OccurrencePicker
            occurrences={purposeOccurrences}
            value={form.values.occurrenceId}
            onChange={handleOccurrenceChange}
          />
          <Alert
            color="red"
            icon={<WarningOctagonIcon aria-hidden size={16} />}
            title="Pick the occurrence, not the complaint"
            variant="light"
          >
            Two notifications of the same purpose about the same complaint to
            the same address are treated as one — the second is accepted and
            never sent, with no error. Naming the specific event is what keeps
            them distinct.
          </Alert>
        </FormSection>

        {purpose && !activeTemplate ? (
          <Alert
            color="orange"
            icon={<InfoIcon aria-hidden size={16} />}
            title="No active template for this purpose"
            variant="light"
          >
            This purpose has no active wording to send. Setting one up is a
            template-console task, not something this form can invent.
          </Alert>
        ) : null}

        {activeTemplate ? (
          <FormSection title="Values this wording needs">
            <VariableFields variableKeys={activeTemplate.variables} />
          </FormSection>
        ) : null}

        <FormSection title="Recipients">
          <RecipientList />
        </FormSection>

        {activeTemplate ? (
          <FormSection title="Exactly what will be sent">
            <MessagePreview body={body} subject={subject} />
          </FormSection>
        ) : null}

        <Alert
          color="yellow"
          icon={<InfoIcon aria-hidden size={16} />}
          variant="light"
        >
          Nothing in this system sends anything by itself. A registered
          complaint produces no acknowledgement, a published response notifies
          nobody — every message is requested by a person, here.
        </Alert>

        <Alert
          color="blue"
          icon={<InfoIcon aria-hidden size={16} />}
          variant="light"
        >
          “Sent” will mean a mail server accepted it. There is no bounce
          handling and no read receipt, and the complainant has no other channel
          to tell you nothing arrived.
        </Alert>
      </Stack>
    </FormShell>
  );
}
