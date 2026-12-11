"use client";

import { useState } from "react";

import { useFormInstance } from "@peppermint/admin";
import { Divider, Stack, Text } from "@peppermint/ui";

import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import { SingleVariantFields } from "./SingleVariantFields";
import { VariantGenerator } from "./VariantGenerator";
import { VariantGrid } from "./VariantGrid";

/**
 * What the product costs and what is sold under it — in the shape the product
 * type calls for.
 *
 * - **A type with no options** (most accessories): the product is one thing
 *   with one price, so the card is plain price and SKU fields. Nobody is made
 *   to "add a variant" to a mouse mat.
 * - **A type with options** (RAM, storage, colour): the grid of what is
 *   sold, each row edited in place. "Add new variants" opens the generator
 *   below a divider — it builds every combination of the values picked — and
 *   it closes again once the rows are added.
 *
 * Either way a variant is a row in the page's one form, saved by the page's
 * one Save — there is no modal and no second submit.
 */
export function VariantsCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { productTypeId, axisAttributes, attributesPending } =
    useProductEditor();
  const [adding, setAdding] = useState(false);

  const hasAxes = axisAttributes.length > 0;
  // More than one row on a type without options cannot be saved; the grid is
  // shown so the surplus rows can be seen and removed.
  const single = !hasAxes && form.values.variants.length <= 1;
  const count = form.values.variants.filter((row) => !row.removed).length;

  const body = () => {
    if (attributesPending) {
      return (
        <Text c="dimmed" role="status" size="sm">
          Loading this category&rsquo;s options…
        </Text>
      );
    }
    if (productTypeId === null) {
      return (
        <Text c="dimmed" size="sm">
          Choose a category first — it decides whether this product comes in
          options like size or colour.
        </Text>
      );
    }
    if (single) return <SingleVariantFields />;
    if (!hasAxes) return <VariantGrid />;
    return (
      <>
        <VariantGrid hideAdd={adding} onAddRequest={() => setAdding(true)} />
        {adding ? (
          <Stack gap="sm">
            <Divider label="New variants" labelPosition="left" />
            <VariantGenerator onClose={() => setAdding(false)} />
          </Stack>
        ) : null}
      </>
    );
  };

  return (
    <EditorCard
      action={
        hasAxes && count > 0 ? (
          <Text c="dimmed" size="xs">
            {count} {count === 1 ? "variant" : "variants"}
          </Text>
        ) : undefined
      }
      anchor="variants"
      section="variants"
      title={hasAxes ? "Variants" : "Pricing"}
    >
      {body()}
    </EditorCard>
  );
}
