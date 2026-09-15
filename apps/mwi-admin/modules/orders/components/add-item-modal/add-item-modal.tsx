"use client";

import { useState } from "react";

import {
  Button,
  Modal,
  NumberInput,
  Select,
  Stack,
  Text,
  useDebouncedValue,
} from "@peppermint/ui";

import { formatAmount } from "@/lib/money";

import { MAX_LINE_QUANTITY } from "../../orders.constants";
import { useProductSearch, useProductVariants } from "../../orders.hooks";
import type { AddItemModalProps } from "./add-item-modal.types";

/**
 * One line, in two steps — and the contract is why it cannot be one.
 *
 * > `GET /inventory/products/?q=` searches name **or variant SKU** but returns
 * > `ProductAdminRow`, which carries **no variants** — only `variant_count`.
 * > The variants live on `GET /inventory/products/<id>/`.
 *
 * So there is no single control that picks a variant. Pretending otherwise would
 * mean fetching a detail for every search result, on every keystroke, to
 * populate one dropdown. Two steps is the honest shape: search a product, then
 * choose from *that* product's variants.
 *
 * It is a modal rather than inline in the table, because the two-step pick plus
 * a quantity needs room, and the table beside it stays a readable list of what
 * has been chosen rather than a grid of half-finished pickers.
 *
 * ## The variant options carry price and stock
 *
 * `stock_cached` is in the label because **an out-of-stock line blocks the whole
 * placement** (§7) — nothing is created, not even the lines that were fine. An
 * operator who can see the number before choosing does not hit that.
 *
 * ## The quantity is clamped, not validated
 *
 * §7 bounds a line at **1–20**. `ORDERS_CART_QUANTITY_INVALID` is otherwise how
 * an operator finds out, which is a round trip to learn a rule the control could
 * have expressed.
 *
 * ### Output contract
 *
 * Loading is the two selects' own "Searching…". Empty is a no-match message on
 * the product search. An **already-added variant is absent from the options**
 * rather than addable twice — the API would accept two lines for one variant,
 * and an order with the same SKU twice is a picking error waiting to happen.
 */
export function AddItemModal({
  onAdd,
  onClose,
  opened,
  takenVariants,
}: AddItemModalProps) {
  const [term, setTerm] = useState("");
  const [debounced] = useDebouncedValue(term, 300);
  const [productId, setProductId] = useState<string | null>(null);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number | string>(1);

  const products = useProductSearch(debounced);
  const variants = useProductVariants(productId);

  // The product that was picked, held across later searches. `products.data`
  // only ever holds the current term's results, so a product would drop out of
  // the options the moment the operator retypes — leaving the field blank above
  // a variant list that is still correctly loaded for it. The shape is read off
  // the hook rather than restated, so it cannot drift from the endpoint.
  const [pickedProduct, setPickedProduct] =
    useState<NonNullable<typeof products.data>[number]>();

  const found = products.data ?? [];
  const productOptions =
    pickedProduct && !found.some((row) => row.id === pickedProduct.id)
      ? [...found, pickedProduct]
      : found;

  const available = (variants.data ?? []).filter(
    (row) => !takenVariants.includes(row.variant),
  );
  const chosen = available.find((row) => row.variant === variantId);

  const reset = () => {
    setTerm("");
    setProductId(null);
    setPickedProduct(undefined);
    setVariantId(null);
    setQuantity(1);
  };

  return (
    <Modal
      onClose={() => {
        reset();
        onClose();
      }}
      opened={opened}
      title="Add a line"
    >
      {/* The theme renders modal bodies edge-to-edge, so the padding is
          restored on a wrapper here. */}
      <Stack gap="sm" p="md">
        <Select
          data={productOptions.map((product) => ({
            value: product.id,
            label: `${product.name} · ${product.variant_count} variant${
              product.variant_count === 1 ? "" : "s"
            }`,
          }))}
          description="Search by product name or by SKU."
          label="Product"
          nothingFoundMessage={
            products.isPending ? "Searching…" : "Nothing matches that."
          }
          onChange={(next) => {
            setProductId(next);
            setPickedProduct(productOptions.find((row) => row.id === next));
            // A variant from the previous product would be nonsense against
            // the new one.
            setVariantId(null);
          }}
          onSearchChange={setTerm}
          searchable
          searchValue={term}
          value={productId}
        />

        <Select
          data={available.map((row) => ({
            value: row.variant,
            // Price and stock in the label, because an out-of-stock line
            // refuses the whole placement.
            label: [
              row.variant_suffix || row.sku,
              formatAmount(row.unit_price),
              `${row.stock_cached} in stock`,
            ].join(" · "),
          }))}
          description={
            productId && available.length === 0 && !variants.isPending
              ? "Every variant of this product is already on the order."
              : undefined
          }
          disabled={!productId}
          label="Variant"
          nothingFoundMessage={
            variants.isPending ? "Loading…" : "No variant available."
          }
          onChange={setVariantId}
          value={variantId}
        />

        <NumberInput
          // Clamped, so `ORDERS_CART_QUANTITY_INVALID` is unreachable from here.
          clampBehavior="strict"
          disabled={!chosen}
          label="How many"
          max={MAX_LINE_QUANTITY}
          min={1}
          onChange={setQuantity}
          value={quantity}
          w={160}
        />

        {chosen && Number(quantity) > chosen.stock_cached ? (
          <Text c="red" size="xs">
            Only {chosen.stock_cached} in stock. An order with a short line is
            refused in full — nothing would be placed.
          </Text>
        ) : null}

        <Button
          disabled={!chosen || Number(quantity) < 1}
          onClick={() => {
            if (!chosen) return;
            onAdd({
              variant: chosen.variant,
              product_name: chosen.product_name,
              variant_suffix: chosen.variant_suffix,
              sku: chosen.sku,
              unit_price: chosen.unit_price,
              quantity: Number(quantity),
            });
            reset();
            onClose();
          }}
        >
          Add the line
        </Button>
      </Stack>
    </Modal>
  );
}
