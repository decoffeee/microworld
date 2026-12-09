"use client";

import { useFormInstance } from "@peppermint/admin";
import { Select, Stack, TextInput } from "@peppermint/ui";

import { SlugField } from "@/components";
import { useBrands } from "@/modules/catalogue/taxonomy";

import { ProductCategorySelect } from "../product-category-select";
import type { ProductIdentityFieldsProps } from "./ProductIdentityFields.types";

/**
 * `name` → `slug` → `brand` → `category` — shared by `/new` (all four
 * fields) and the Basics tab's Identity section (`forms.md` §1, §2a). Reads
 * `useFormInstance` generically over `Record<string, unknown>` so it drops
 * into either `ProductNewFormValues` or `ProductBasicsFormValues` unchanged.
 */
export function ProductIdentityFields({
  disabled,
  withAsterisk,
  published,
  savedSlug,
}: ProductIdentityFieldsProps) {
  const { form } = useFormInstance<Record<string, unknown>>();
  const { data: brands = [] } = useBrands();

  return (
    <Stack gap="sm">
      <TextInput
        autoFocus
        disabled={disabled}
        label="Name"
        placeholder="ASUS ROG Zephyrus G14 (2024)"
        required
        withAsterisk={withAsterisk}
        {...form.getInputProps("name")}
      />

      <SlugField
        disabled={disabled}
        published={published}
        savedValue={savedSlug}
        sourceField="name"
      />

      <Select
        data={brands.map((brand) => ({ value: brand.id, label: brand.name }))}
        disabled={disabled}
        label="Brand"
        placeholder="Choose a brand"
        required
        searchable
        withAsterisk={withAsterisk}
        {...form.getInputProps("brand")}
      />

      <ProductCategorySelect
        disabled={disabled}
        error={form.errors.category as string | undefined}
        value={String(form.values.category ?? "")}
        onChange={(value) => form.setFieldValue("category", value)}
      />
    </Stack>
  );
}
