"use client";

import { useState } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { useQueryClient } from "@tanstack/react-query";

import {
  Button,
  Group,
  MultiSelect,
  NumberInput,
  SimpleGrid,
  Stack,
  Text,
} from "@peppermint/ui";
import { PlusIcon, SparkleIcon } from "@peppermint/ui/icons";

import {
  attributeValueKeys,
  useAttributeValues,
  type AttributeValue,
} from "@/modules/catalogue/taxonomy";

import type { ProductEditorValues } from "../../products.types";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import {
  blankVariant,
  combinationKey,
  combinationsOf,
  liveVariants,
  numberOrBlank,
  suggestSku,
} from "../product-editor/ProductEditor.utils";
import type { VariantGeneratorProps } from "./VariantsCard.types";

/**
 * Pick the values, get the rows.
 *
 * A laptop in two memory sizes and three drives is six variants, and typing
 * six rows of two dropdowns each is the part of product entry people dread.
 * Here the operator picks `16GB, 32GB` and `512GB, 1TB, 2TB` once and the six
 * rows are written for them — each with a suggested SKU and, optionally, a
 * shared price — ready to be corrected in the grid above.
 *
 * Only combinations the grid does not already hold are added, so it is safe
 * to come back later, add one more value, and generate again.
 *
 * It is the card's add panel: opened by "Add new variants", closed by
 * whichever way out the operator takes — generate, a blank row, or Cancel —
 * so the card goes back to being the list of what is sold.
 */
export function VariantGenerator({ onClose }: VariantGeneratorProps) {
  const queryClient = useQueryClient();
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { axisAttributes } = useProductEditor();
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [price, setPrice] = useState<number | "">("");

  const axisIds = axisAttributes.map((attribute) => attribute.id);
  const existing = new Set(
    liveVariants(form.values.variants).map((variant) =>
      combinationKey(variant.axisValues, axisIds),
    ),
  );
  const missing = combinationsOf(picked, axisIds).filter(
    (combination) => !existing.has(combinationKey(combination, axisIds)),
  );

  /** The picked values' own text, read from the lists the pickers loaded. */
  const labelOf = (axisId: string, valueId: string): string =>
    queryClient
      .getQueryData<AttributeValue[]>(
        attributeValueKeys.list({ attribute: axisId }),
      )
      ?.find((value) => value.id === valueId)?.value_text ?? "";

  const handleGenerate = () => {
    const current = form.values.variants;
    const hasDefault = current.some((row) => !row.removed && row.is_default);
    const rows = missing.map((combination, index) => {
      const labels = axisIds.map((id) => labelOf(id, combination[id] ?? ""));
      return {
        ...blankVariant(!hasDefault && index === 0),
        axisValues: combination,
        sku: suggestSku(form.values.name, labels),
        name_suffix: labels.filter(Boolean).join(" / "),
        price,
      };
    });
    form.setFieldValue("variants", [...current, ...rows]);
    onClose();
  };

  /** A row the generator cannot express — filled in by hand in the grid. */
  const handleBlankRow = () => {
    const current = form.values.variants;
    const first = !current.some((row) => !row.removed);
    form.setFieldValue("variants", [...current, blankVariant(first)]);
    onClose();
  };

  return (
    <Stack gap="xs">
      <Text c="dimmed" size="xs">
        Pick the values this product comes in. One variant is made for every
        combination.
      </Text>
      <SimpleGrid cols={{ base: 1, sm: Math.min(axisAttributes.length, 3) }}>
        {axisAttributes.map((attribute) => (
          <AxisPicker
            attributeId={attribute.id}
            attributeName={attribute.name}
            disabled={isLoading}
            key={attribute.id}
            value={picked[attribute.id] ?? []}
            onChange={(next) =>
              setPicked((current) => ({ ...current, [attribute.id]: next }))
            }
          />
        ))}
      </SimpleGrid>
      <NumberInput
        decimalScale={2}
        disabled={isLoading}
        hideControls
        label="Price for the new variants"
        min={0}
        placeholder="Optional"
        prefix="NPR "
        size="xs"
        thousandSeparator=","
        value={price}
        w={200}
        onChange={(value) => setPrice(numberOrBlank(value))}
      />
      <Group justify="space-between" mt="xs">
        <Button
          color="gray"
          disabled={isLoading}
          onClick={onClose}
          size="xs"
          variant="subtle"
        >
          Cancel
        </Button>
        <Group gap="xs">
          <Button
            disabled={isLoading}
            leftSection={<PlusIcon aria-hidden size={14} />}
            onClick={handleBlankRow}
            size="xs"
            variant="default"
          >
            Add a blank row
          </Button>
          <Button
            disabled={missing.length === 0 || isLoading}
            leftSection={<SparkleIcon aria-hidden size={14} />}
            onClick={handleGenerate}
            size="xs"
          >
            {missing.length === 0
              ? "Generate variants"
              : `Generate ${missing.length} ${missing.length === 1 ? "variant" : "variants"}`}
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}

/** One axis's own values query — a sibling, because the axis count is runtime data. */
function AxisPicker({
  attributeId,
  attributeName,
  value,
  onChange,
  disabled,
}: {
  attributeId: string;
  attributeName: string;
  value: string[];
  onChange: (next: string[]) => void;
  disabled: boolean;
}) {
  const { data: values = [], isPending } = useAttributeValues(attributeId);

  return (
    <MultiSelect
      clearable
      data={values.map((row) => ({ value: row.id, label: row.value_text }))}
      description={
        !isPending && values.length === 0
          ? "No values yet — add some under Catalogue structure → Product types."
          : undefined
      }
      disabled={disabled}
      label={attributeName}
      placeholder={value.length === 0 ? "Choose values" : undefined}
      searchable
      size="xs"
      value={value}
      onChange={onChange}
    />
  );
}
