"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { MultiSelect, Text } from "@peppermint/ui";

import { useAttributeValues } from "@/modules/catalogue/taxonomy";

import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";

/**
 * The product-level attribute values — what the storefront's filters match on.
 *
 * **Only non-axis attributes are ever offered.** An axis value sent to
 * `PUT …/attributes/` is `INVENTORY_VARIANT_COORDINATES_INVALID`; a card that
 * cannot produce the error does not need to handle it. The options a variant
 * is picked by live in the Variants card, on the same page.
 */
export function FiltersCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { productTypeId, facetAttributes, attributesPending } =
    useProductEditor();

  return (
    <EditorCard
      anchor="filters"
      description="What shoppers can filter by. These apply to the whole product."
      section="filters"
      title="Filters"
    >
      {productTypeId === null && !attributesPending ? (
        <Text c="dimmed" size="sm">
          Choose a category first — it decides which filters exist.
        </Text>
      ) : null}
      {attributesPending ? (
        <Text c="dimmed" role="status" size="sm">
          Loading this category&rsquo;s filters…
        </Text>
      ) : null}
      {productTypeId !== null &&
      !attributesPending &&
      facetAttributes.length === 0 ? (
        <Text c="dimmed" size="sm">
          This product type has no filters.
        </Text>
      ) : null}
      {facetAttributes.map((attribute) => (
        <FilterSelect
          key={attribute.id}
          attributeId={attribute.id}
          attributeName={attribute.name}
          value={form.values.facetValues[attribute.id] ?? []}
          onChange={(next) =>
            form.setFieldValue("facetValues", {
              ...form.values.facetValues,
              [attribute.id]: next,
            })
          }
        />
      ))}
    </EditorCard>
  );
}

/**
 * One attribute's own values query — a sibling component, because the number
 * of attributes is not known until they load and a hook cannot be called in a
 * loop of unknown length.
 */
function FilterSelect({
  attributeId,
  attributeName,
  value,
  onChange,
}: {
  attributeId: string;
  attributeName: string;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const { isLoading } = useFormControls();
  const { data: values = [] } = useAttributeValues(attributeId);

  return (
    <MultiSelect
      clearable
      data={values.map((row) => ({ value: row.id, label: row.value_text }))}
      disabled={isLoading}
      label={attributeName}
      placeholder={value.length === 0 ? "Any" : undefined}
      searchable
      value={value}
      onChange={onChange}
    />
  );
}
