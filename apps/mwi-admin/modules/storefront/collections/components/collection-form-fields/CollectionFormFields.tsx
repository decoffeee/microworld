"use client";

import {
  FormSection,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { Stack, TextInput, Textarea } from "@peppermint/ui";

import { SlugField } from "@/components";

import { LIMITS, SLUG_PREFIX } from "../../collections.constants";
import type { CollectionDetailsFormValues } from "../../collections.types";
import { CollectionColorField } from "../collection-color-field";
import type { CollectionFormFieldsProps } from "./CollectionFormFields.types";

/**
 * The collection's own fields, in the order the requirements fix:
 * names → words → look. Shared by `/new` (three titled groups) and the view
 * page's Details section (one flat stack under its own heading).
 *
 * **The slug warns, the page confirms.** `published` + `savedValue` make
 * `SlugField` state the consequence the moment the slug moves off the saved
 * one; the caller's submit then asks for a confirm.
 */
export function CollectionFormFields({
  grouped,
  published,
  savedSlug,
}: CollectionFormFieldsProps) {
  const { form } = useFormInstance<CollectionDetailsFormValues>();
  const { isLoading } = useFormControls();

  const names = (
    <>
      <TextInput
        autoComplete="off"
        description="The title on the home card."
        disabled={isLoading}
        label="Card title"
        maxLength={LIMITS.card_title}
        withAsterisk
        {...form.getInputProps("card_title")}
      />
      <TextInput
        autoComplete="off"
        description="Short name for menus."
        disabled={isLoading}
        label="Label"
        maxLength={LIMITS.label}
        withAsterisk
        {...form.getInputProps("label")}
      />
      <TextInput
        autoComplete="off"
        description="The heading on the collection's own page."
        disabled={isLoading}
        label="Page title"
        maxLength={LIMITS.page_title}
        withAsterisk
        {...form.getInputProps("page_title")}
      />
      <SlugField
        disabled={isLoading}
        maxLength={LIMITS.slug}
        prefix={SLUG_PREFIX}
        published={published}
        savedValue={savedSlug}
        sourceField="card_title"
      />
    </>
  );

  const words = (
    <>
      <TextInput
        autoComplete="off"
        disabled={isLoading}
        label="Tagline"
        maxLength={LIMITS.tagline}
        {...form.getInputProps("tagline")}
      />
      <Textarea
        autosize
        description="Plain text — no Markdown or HTML."
        disabled={isLoading}
        label="Description"
        maxLength={LIMITS.description}
        minRows={3}
        {...form.getInputProps("description")}
      />
    </>
  );

  const look = (
    <>
      <CollectionColorField
        description="Text on the card and page."
        disabled={isLoading}
        label="Text colour"
        name="text_color"
      />
      <CollectionColorField
        description="Buttons and links."
        disabled={isLoading}
        label="Action colour"
        name="action_color"
      />
    </>
  );

  if (!grouped) {
    return (
      <Stack gap="md">
        {names}
        {words}
        {look}
      </Stack>
    );
  }

  return (
    <Stack gap="xl">
      <FormSection title="Names">{names}</FormSection>
      <FormSection title="Words">{words}</FormSection>
      <FormSection title="Look">{look}</FormSection>
    </Stack>
  );
}
