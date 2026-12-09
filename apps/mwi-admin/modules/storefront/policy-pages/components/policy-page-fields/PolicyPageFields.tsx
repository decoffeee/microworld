"use client";

import { useEffect, useState } from "react";

import {
  FormSection,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { Accordion, Stack, Text, TextInput } from "@peppermint/ui";

import { MarkdownField, SlugField } from "@/components";

import {
  LAST_UPDATED_NOTE,
  PAGE_BODY_MAX,
  PAGE_SEO_DESCRIPTION_MAX,
  PAGE_SEO_TITLE_MAX,
  PAGE_SLUG_MAX,
  PAGE_SLUG_PREFIX,
  PAGE_TITLE_MAX,
} from "../../policy-pages.constants";
import type { PolicyPageFormValues } from "../../policy-pages.types";
import type { PolicyPageFieldsProps } from "./PolicyPageFields.types";

function counter(value: string, max: number): string {
  return `${value.length} / ${max}`;
}

/**
 * `title` → `slug` → `body` → Search engines (collapsed) — shared by `/new` and
 * `/[id]`. The SEO section opens by itself when one of its fields has an error,
 * so a server refusal is never hidden behind a closed panel.
 */
export function PolicyPageFields({
  published,
  savedSlug,
  registerSetFieldError,
}: PolicyPageFieldsProps) {
  const { form } = useFormInstance<PolicyPageFormValues>();
  const { isLoading } = useFormControls();
  const [seoOpen, setSeoOpen] = useState<string | null>(null);

  useEffect(() => {
    registerSetFieldError((field, message) =>
      form.setFieldError(field, message),
    );
  }, [form, registerSetFieldError]);

  const seoHasError = Boolean(
    form.errors.seo_title || form.errors.seo_description,
  );
  const seoValue = seoOpen === "seo" || seoHasError ? "seo" : null;

  return (
    <Stack gap="xl">
      <FormSection title="Page">
        <TextInput
          disabled={isLoading}
          label="Title"
          maxLength={PAGE_TITLE_MAX}
          placeholder="Returns and refunds"
          required
          {...form.getInputProps("title")}
        />
        <SlugField
          disabled={isLoading}
          maxLength={PAGE_SLUG_MAX}
          placeholder="returns-and-refunds"
          prefix={PAGE_SLUG_PREFIX}
          published={published}
          savedValue={savedSlug}
          sourceField="title"
        />
      </FormSection>

      <FormSection title="Body">
        <MarkdownField
          disabled={isLoading}
          label="Body"
          maxLength={PAGE_BODY_MAX}
          name="body"
          required
        />
        <Text c="dimmed" size="xs">
          {LAST_UPDATED_NOTE}
        </Text>
      </FormSection>

      <Accordion onChange={setSeoOpen} value={seoValue} variant="separated">
        <Accordion.Item value="seo">
          <Accordion.Control>Search engines</Accordion.Control>
          <Accordion.Panel>
            <Stack gap="sm">
              <TextInput
                description={counter(form.values.seo_title, PAGE_SEO_TITLE_MAX)}
                disabled={isLoading}
                label="SEO title"
                maxLength={PAGE_SEO_TITLE_MAX}
                placeholder={form.values.title || "Defaults to the title"}
                {...form.getInputProps("seo_title")}
              />
              <TextInput
                description={counter(
                  form.values.seo_description,
                  PAGE_SEO_DESCRIPTION_MAX,
                )}
                disabled={isLoading}
                label="SEO description"
                maxLength={PAGE_SEO_DESCRIPTION_MAX}
                placeholder="Shown under the title in search results"
                {...form.getInputProps("seo_description")}
              />
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </Stack>
  );
}
