"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { TextInput, Textarea } from "@peppermint/ui";

import { SlugField } from "@/components";

import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";

/**
 * How the product is found from outside: its slug and what a search result
 * says about it. The slug sits here, not under the name — on a new
 * product it fills itself in (`DetailsCard`), so it is something to check,
 * not something to type.
 */
export function SearchListingCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { product } = useProductEditor();

  return (
    <EditorCard
      anchor="listing"
      description="The product's slug in storefront links, and how it reads in search results."
      title="Search listing"
    >
      <SlugField
        disabled={isLoading}
        placeholder="asus-rog-zephyrus-g14-2024"
        published={product?.status === "published"}
        savedValue={product?.slug}
        sourceField="name"
      />
      <TextInput
        description="Leave empty to use the product name."
        disabled={isLoading}
        label="Search title"
        {...form.getInputProps("meta_title")}
      />
      <Textarea
        autosize
        description="Leave empty to use the short description."
        disabled={isLoading}
        label="Search description"
        minRows={2}
        {...form.getInputProps("meta_description")}
      />
    </EditorCard>
  );
}
