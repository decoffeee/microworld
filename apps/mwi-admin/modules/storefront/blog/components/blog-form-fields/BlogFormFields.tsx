"use client";

import { useEffect, useState } from "react";

import {
  FormSection,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Accordion,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@peppermint/ui";

import { MarkdownEditor, SlugField } from "@/components";

import {
  BLOG_AUTHOR_MAX,
  BLOG_BODY_MAX,
  BLOG_EXCERPT_HINT,
  BLOG_EXCERPT_MAX,
  BLOG_SEO_DESCRIPTION_MAX,
  BLOG_SEO_TITLE_MAX,
  BLOG_SLUG_MAX,
  BLOG_TITLE_MAX,
} from "../../blog.constants";
import type { BlogFormValues } from "../../blog.types";
import { counterText } from "../../blog.utils";
import type { BlogFormFieldsProps } from "./BlogFormFields.types";

/**
 * The editor's fields, shared by `/new` and `/[id]`, laid out as a page being
 * written rather than a form being filled in: the **title** as a quiet line of
 * heading type, the **details** (address, author, excerpt), then the **body**
 * in a rich text editor. Search engines stay collapsed underneath.
 *
 * The body is still stored as Markdown; `MarkdownEditor` converts. The cover is
 * not a form field — it is its own request against a saved post.
 */

/** The title reads as the post's heading, not as a boxed input. */
const TITLE_STYLES = {
  input: {
    fontSize: "var(--mantine-h3-font-size)",
    fontWeight: 600,
    lineHeight: "var(--mantine-h3-line-height)",
  },
};

export function BlogFormFields({
  formRef,
  published,
  savedSlug,
}: BlogFormFieldsProps) {
  const { form } = useFormInstance<BlogFormValues>();
  const { isLoading } = useFormControls();
  const [seoOpen, setSeoOpen] = useState(false);

  // Hand the editor the form so a refused save can mark the field it names.
  useEffect(() => {
    formRef.current = form;
    return () => {
      formRef.current = null;
    };
  });

  // A collapsed section must never hide an error the owner has to fix.
  const seoHasError = Boolean(
    form.errors.seo_title || form.errors.seo_description,
  );
  const seoExpanded = seoOpen || seoHasError;

  return (
    <Stack gap="xl">
      <TextInput
        aria-label="Title"
        aria-required
        disabled={isLoading}
        maxLength={BLOG_TITLE_MAX}
        placeholder="Post title"
        size="lg"
        styles={TITLE_STYLES}
        variant="unstyled"
        {...form.getInputProps("title")}
      />

      <FormSection title="Details">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <SlugField
            disabled={isLoading}
            label="Address"
            maxLength={BLOG_SLUG_MAX}
            placeholder="how-to-choose-a-laptop"
            prefix="/blog/"
            published={published}
            savedValue={savedSlug}
            sourceField="title"
          />
          <TextInput
            description="A plain byline, not an account."
            disabled={isLoading}
            label="Author"
            maxLength={BLOG_AUTHOR_MAX}
            {...form.getInputProps("author_name")}
          />
        </SimpleGrid>
        <Textarea
          autosize
          description={`${BLOG_EXCERPT_HINT} ${counterText(form.values.excerpt, BLOG_EXCERPT_MAX)}`}
          disabled={isLoading}
          label="Excerpt"
          minRows={2}
          {...form.getInputProps("excerpt")}
        />
      </FormSection>

      <MarkdownEditor
        disabled={isLoading}
        label="Post body"
        maxLength={BLOG_BODY_MAX}
        name="body"
      />

      <Accordion
        onChange={(value) => setSeoOpen(value === "seo")}
        value={seoExpanded ? "seo" : null}
        variant="contained"
      >
        <Accordion.Item value="seo">
          <Accordion.Control>
            <Text component="span" display="block" fw={500} size="sm">
              Search engines
            </Text>
            <Text c="dimmed" component="span" display="block" size="xs">
              Optional. Left empty, the title and the excerpt are used.
            </Text>
          </Accordion.Control>
          <Accordion.Panel>
            <Stack gap="sm" pt="xs">
              <TextInput
                description={counterText(
                  form.values.seo_title,
                  BLOG_SEO_TITLE_MAX,
                )}
                disabled={isLoading}
                label="Search title"
                placeholder={String(form.values.title)}
                {...form.getInputProps("seo_title")}
              />
              <Textarea
                autosize
                description={counterText(
                  form.values.seo_description,
                  BLOG_SEO_DESCRIPTION_MAX,
                )}
                disabled={isLoading}
                label="Search description"
                minRows={2}
                placeholder={String(form.values.excerpt)}
                {...form.getInputProps("seo_description")}
              />
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </Stack>
  );
}
