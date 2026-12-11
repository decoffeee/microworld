"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Alert, Select, Switch, TagsInput } from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";

import { useBrands } from "@/modules/catalogue/taxonomy";

import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { ProductCategorySelect } from "../product-category-select";
import { useProductEditor } from "../product-editor/ProductEditor.context";

/**
 * Where the product sits in the catalogue. The category leads the rail
 * because it decides the rest of the page: the product type it carries is
 * what gives the Variants card its options and the Filters card its fields.
 */
export function OrganisationCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { product, productTypeId, categoryMoveBlocked } = useProductEditor();
  const { data: brands = [] } = useBrands();

  const typeChanges =
    product !== null &&
    productTypeId !== null &&
    productTypeId !== product.product_type;
  const dropsFilters =
    typeChanges && !categoryMoveBlocked && product.attribute_links.length > 0;

  return (
    <EditorCard anchor="organisation" title="Organisation">
      <ProductCategorySelect
        disabled={isLoading}
        error={
          typeof form.errors.category === "string"
            ? form.errors.category
            : undefined
        }
        value={form.values.category}
        onChange={(value) => form.setFieldValue("category", value)}
      />
      {categoryMoveBlocked ? (
        <Alert
          color="red"
          icon={<InfoIcon aria-hidden size={16} />}
          p="xs"
          radius="sm"
          variant="light"
        >
          This category is a different product type, and this product&rsquo;s
          variants carry options of the current one. To move it: put the
          category back, remove the variants, save, then choose this category
          again.
        </Alert>
      ) : null}
      {dropsFilters ? (
        <Alert
          color="ink"
          icon={<InfoIcon aria-hidden size={16} />}
          p="xs"
          radius="sm"
          variant="light"
        >
          This category is a different product type. Saving removes the filters
          set for the old type — set the new ones below before you save.
        </Alert>
      ) : null}
      <Select
        data={brands.map((brand) => ({ value: brand.id, label: brand.name }))}
        disabled={isLoading}
        label="Brand"
        placeholder="Choose a brand"
        required
        searchable
        {...form.getInputProps("brand")}
        onChange={(value) => form.setFieldValue("brand", value ?? "")}
      />
      <TagsInput
        description="Up to 20. Lowercased automatically."
        disabled={isLoading}
        label="Tags"
        maxTags={20}
        {...form.getInputProps("tags")}
      />
      <Switch
        checked={form.values.is_featured}
        description="Shows in the storefront's featured strip."
        disabled={isLoading}
        label="Featured"
        onChange={(event) =>
          form.setFieldValue("is_featured", event.currentTarget.checked)
        }
      />
    </EditorCard>
  );
}
