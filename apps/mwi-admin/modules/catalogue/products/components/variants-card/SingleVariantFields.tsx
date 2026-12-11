"use client";

import { useState } from "react";

import Link from "next/link";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Anchor,
  NumberInput,
  SimpleGrid,
  Switch,
  TextInput,
} from "@peppermint/ui";

import { SKU_DESCRIPTION } from "../../products.constants";
import type { ProductEditorValues, VariantDraft } from "../../products.types";
import {
  blankVariant,
  numberOrBlank,
  numberOrNull,
} from "../product-editor/ProductEditor.utils";

/**
 * The one variant of a product whose type has no options, as plain fields.
 *
 * The row may not exist yet: a new product starts with no variants, and these
 * fields must still be there to type into. Until the first keystroke they
 * show a stand-in that is not in the form — so an untouched Pricing card adds
 * nothing to a save and a bare draft is not refused for lacking a SKU.
 */
export function SingleVariantFields() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const [standIn] = useState(() => blankVariant(true));

  const existing = form.values.variants[0];
  const row = existing ?? standIn;

  const set = (change: Partial<VariantDraft>) => {
    if (!existing) {
      form.setFieldValue("variants", [{ ...standIn, ...change }]);
      return;
    }
    for (const [field, value] of Object.entries(change)) {
      form.setFieldValue(`variants.0.${field}`, value);
    }
  };
  const errorOf = (field: string) => form.errors[`variants.0.${field}`];

  return (
    <>
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <NumberInput
          decimalScale={2}
          disabled={isLoading}
          error={errorOf("price")}
          hideControls
          label="Price"
          min={0}
          prefix="NPR "
          thousandSeparator=","
          value={row.price}
          onChange={(value) => set({ price: numberOrBlank(value) })}
        />
        <NumberInput
          decimalScale={2}
          description="The struck-through “before” price."
          disabled={isLoading}
          error={errorOf("compare_at_price")}
          hideControls
          label="Compare-at price"
          min={0}
          prefix="NPR "
          thousandSeparator=","
          value={row.compare_at_price}
          onChange={(value) => set({ compare_at_price: numberOrBlank(value) })}
        />
        <NumberInput
          decimalScale={2}
          description="Never shown to shoppers."
          disabled={isLoading}
          hideControls
          label="Cost price"
          min={0}
          prefix="NPR "
          thousandSeparator=","
          value={row.cost_price}
          onChange={(value) => set({ cost_price: numberOrBlank(value) })}
        />
      </SimpleGrid>
      <SimpleGrid cols={{ base: 1, sm: 2 }}>
        <TextInput
          description={SKU_DESCRIPTION}
          disabled={isLoading}
          error={errorOf("sku")}
          label="SKU"
          value={row.sku}
          onChange={(event) =>
            set({ sku: event.currentTarget.value.toUpperCase() })
          }
        />
        <TextInput
          disabled={isLoading}
          label="Barcode"
          value={row.barcode}
          onChange={(event) => set({ barcode: event.currentTarget.value })}
        />
      </SimpleGrid>
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        {row.id === null ? (
          <NumberInput
            allowDecimal={false}
            description="Recorded in the stock ledger when you save."
            disabled={isLoading}
            label="Opening stock"
            min={0}
            placeholder="0"
            value={row.opening_stock}
            onChange={(value) => set({ opening_stock: numberOrBlank(value) })}
          />
        ) : (
          <TextInput
            description={
              <Anchor
                component={Link}
                href={`/catalogue/stock/${row.id}`}
                size="xs"
              >
                Change it in the stock ledger
              </Anchor>
            }
            label="On hand"
            readOnly
            value={String(row.stock_cached)}
            variant="filled"
          />
        )}
        <NumberInput
          allowDecimal={false}
          description="Flagged as low at or below this."
          disabled={isLoading}
          label="Low stock at"
          min={0}
          value={row.low_stock_threshold}
          onChange={(value) =>
            set({ low_stock_threshold: numberOrNull(value) ?? 0 })
          }
        />
        <NumberInput
          allowDecimal={false}
          disabled={isLoading}
          label="Weight"
          min={0}
          suffix=" g"
          value={row.weight_grams ?? ""}
          onChange={(value) => set({ weight_grams: numberOrNull(value) })}
        />
      </SimpleGrid>
      <Switch
        checked={row.is_active}
        description="Off hides the price from the storefront without deleting anything."
        disabled={isLoading}
        label="On sale"
        onChange={(event) => set({ is_active: event.currentTarget.checked })}
      />
    </>
  );
}
