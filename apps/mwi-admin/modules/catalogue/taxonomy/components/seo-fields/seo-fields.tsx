"use client";

import { useFormInstance } from "@peppermint/admin";
import { Textarea, TextInput } from "@peppermint/ui";

import type { SeoFieldsProps } from "./seo-fields.types";

/**
 * `meta_title` (≤ 70) and `meta_description` (≤ 160) — the search-engine copy
 * a category or brand landing page carries (`inventory` 1.11.0).
 *
 * Blank is fine: the storefront falls back to the name and description. The
 * counter is in the description because the limit is the one rule here.
 */
export function SeoFields({ disabled }: SeoFieldsProps) {
  const { form } = useFormInstance<{
    meta_title: string;
    meta_description: string;
  }>();
  const title = String(form.values.meta_title ?? "");
  const description = String(form.values.meta_description ?? "");

  return (
    <>
      <TextInput
        description={`For search results — blank uses the name. ${title.length} / 70`}
        disabled={disabled}
        label="Search title"
        maxLength={70}
        {...form.getInputProps("meta_title")}
      />
      <Textarea
        autosize
        description={`The snippet under the title in search results. ${description.length} / 160`}
        disabled={disabled}
        label="Search description"
        maxLength={160}
        minRows={2}
        {...form.getInputProps("meta_description")}
      />
    </>
  );
}
