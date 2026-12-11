"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { TextInput, Textarea } from "@peppermint/ui";

import { slugify } from "@/lib/slug";

import { VIDEO_URL_DESCRIPTION, VIDEO_URL_MAX } from "../../products.constants";
import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";

/**
 * What the product is, in words. The name leads the page: it is the one field
 * every other card's copy, SKU suggestions and image descriptions draw on.
 */
export function DetailsCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { product } = useProductEditor();

  /**
   * On a product that has never been saved, the slug writes itself from the
   * name — for as long as it still *is* the name's slug. The moment the
   * operator edits it by hand the two differ and this stops, with no flag to
   * keep. A saved product's slug is part of an address and never moves by
   * itself.
   */
  const handleName = (next: string) => {
    const followsName =
      product === null && form.values.slug === slugify(form.values.name);
    form.setFieldValue("name", next);
    if (followsName) form.setFieldValue("slug", slugify(next));
  };

  return (
    <EditorCard anchor="details" section="details" title="Details">
      <TextInput
        autoFocus={product === null}
        disabled={isLoading}
        label="Name"
        placeholder="ASUS ROG Zephyrus G14 (2024)"
        required
        {...form.getInputProps("name")}
        onChange={(event) => handleName(event.currentTarget.value)}
      />
      <Textarea
        autosize
        description="One line, shown on the product card."
        disabled={isLoading}
        label="Short description"
        minRows={2}
        {...form.getInputProps("short_description")}
      />
      <Textarea
        autosize
        disabled={isLoading}
        label="Description"
        maxRows={18}
        minRows={6}
        {...form.getInputProps("description")}
      />
      <TextInput
        description={VIDEO_URL_DESCRIPTION}
        disabled={isLoading}
        label="Video link"
        maxLength={VIDEO_URL_MAX}
        placeholder="https://"
        {...form.getInputProps("video_url")}
      />
    </EditorCard>
  );
}
