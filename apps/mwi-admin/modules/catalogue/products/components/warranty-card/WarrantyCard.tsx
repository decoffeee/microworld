"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Group, NumberInput, TextInput } from "@peppermint/ui";

import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { numberOrNull } from "../product-editor/ProductEditor.utils";

/**
 * Two short numbers and a note. The number fields are narrow on purpose —
 * width is a hint about the expected input, and a full-width box for `2024`
 * invites a paragraph.
 */
export function WarrantyCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();

  return (
    <EditorCard anchor="warranty" title="Warranty and release">
      <Group align="flex-start" gap="sm" grow>
        <NumberInput
          allowDecimal={false}
          disabled={isLoading}
          label="Warranty"
          min={0}
          suffix=" months"
          {...form.getInputProps("warranty_months")}
          value={form.values.warranty_months ?? ""}
          onChange={(value) =>
            form.setFieldValue("warranty_months", numberOrNull(value))
          }
        />
        <NumberInput
          allowDecimal={false}
          disabled={isLoading}
          label="Release year"
          max={2100}
          min={1990}
          {...form.getInputProps("release_year")}
          value={form.values.release_year ?? ""}
          onChange={(value) =>
            form.setFieldValue("release_year", numberOrNull(value))
          }
        />
      </Group>
      <TextInput
        disabled={isLoading}
        label="Warranty note"
        placeholder="Covers manufacturing defects"
        {...form.getInputProps("warranty_note")}
      />
    </EditorCard>
  );
}
