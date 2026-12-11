"use client";

import { Fragment, useState } from "react";

import Link from "next/link";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  ActionIcon,
  Anchor,
  Badge,
  Box,
  Button,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Switch,
  Table,
  Text,
  TextInput,
} from "@peppermint/ui";
import {
  CaretDownIcon,
  CaretRightIcon,
  PlusIcon,
  XIcon,
} from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";
import { useAttributeValues } from "@/modules/catalogue/taxonomy";

import { variantDeleteConsequence } from "../../products.constants";
import type { ProductEditorValues, VariantDraft } from "../../products.types";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import {
  blankVariant,
  numberOrBlank,
  numberOrNull,
} from "../product-editor/ProductEditor.utils";
import type { VariantGridProps } from "./VariantsCard.types";

/**
 * The variants, edited where they are listed.
 *
 * ## What is in the row, and what is behind the caret
 *
 * A row carries what differs between variants and what an operator checks
 * across them: the options, the SKU, the price, the stock, whether it is on
 * sale. Cost, barcode, weight, the low-stock threshold and the default flag
 * are set once and rarely compared, so they sit in the row's expansion.
 *
 * ## The options are in the row on purpose
 *
 * The server accepts a variant missing an option and never reports it
 * (`inventory` §9), and such a variant breaks the storefront's picker. So
 * every option is a column that is always visible, the schema refuses a row
 * with one unset, and the cell says so — the guard is never behind a caret.
 *
 * ## Removing
 *
 * A row the server has not seen is simply dropped. A saved one is struck out
 * until Save, says what goes with it, and can be undone — and only a
 * superadmin is offered it (`inventory.variant.delete`). Anyone can switch a
 * variant off, which is the right move for one that has ever held stock.
 */
export function VariantGrid({
  onAddRequest,
  hideAdd = false,
}: VariantGridProps) {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { axisAttributes } = useProductEditor();
  const canDeleteSaved = useCanUse("inventory.variant.delete");
  const [expanded, setExpanded] = useState<string[]>([]);

  const variants = form.values.variants;
  const columnCount = axisAttributes.length + 7;

  const set = (index: number, change: Partial<VariantDraft>) => {
    for (const [field, value] of Object.entries(change)) {
      form.setFieldValue(`variants.${index}.${field}`, value);
    }
  };
  const errorOf = (index: number, field: string) =>
    form.errors[`variants.${index}.${field}`];

  const makeDefault = (key: string) =>
    form.setFieldValue(
      "variants",
      variants.map((row) => ({ ...row, is_default: row.key === key })),
    );

  const remove = (variant: VariantDraft) => {
    if (variant.id !== null) {
      form.setFieldValue(
        "variants",
        variants.map((row) =>
          row.key === variant.key ? { ...row, removed: true } : row,
        ),
      );
      return;
    }
    const rest = variants.filter((row) => row.key !== variant.key);
    const needsDefault =
      variant.is_default && !rest.some((row) => !row.removed && row.is_default);
    const heir = rest.find((row) => !row.removed);
    form.setFieldValue(
      "variants",
      needsDefault && heir
        ? rest.map((row) => ({ ...row, is_default: row.key === heir.key }))
        : rest,
    );
  };

  const toggle = (key: string) =>
    setExpanded((current) =>
      current.includes(key)
        ? current.filter((row) => row !== key)
        : [...current, key],
    );

  const addRow = () => {
    const first = !variants.some((row) => !row.removed);
    form.setFieldValue("variants", [...variants, blankVariant(first)]);
  };

  return (
    <>
      {variants.length === 0 ? (
        <Text c="dimmed" size="sm">
          {onAddRequest
            ? "No variants yet. Add them with the button below."
            : "No variants yet. Add one with the button below."}
        </Text>
      ) : (
        <Table.ScrollContainer minWidth={560 + axisAttributes.length * 130}>
          <Table verticalSpacing={6}>
            <Table.Thead>
              <Table.Tr>
                <Table.Th w={28} />
                {axisAttributes.map((attribute) => (
                  <Table.Th key={attribute.id}>{attribute.name}</Table.Th>
                ))}
                <Table.Th>SKU</Table.Th>
                <Table.Th>Price (NPR)</Table.Th>
                <Table.Th>Was (NPR)</Table.Th>
                <Table.Th>Stock</Table.Th>
                <Table.Th>On sale</Table.Th>
                <Table.Th w={28} />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {variants.map((variant, index) => {
                const name = variant.sku || `row ${index + 1}`;
                if (variant.removed) {
                  return (
                    <RemovedRow
                      columnCount={columnCount}
                      disabled={isLoading}
                      key={variant.key}
                      variant={variant}
                      onRestore={() => set(index, { removed: false })}
                    />
                  );
                }
                const isOpen = expanded.includes(variant.key);
                return (
                  <Fragment key={variant.key}>
                    <Table.Tr>
                      <Table.Td>
                        <ActionIcon
                          aria-expanded={isOpen}
                          aria-label={`More fields for ${name}`}
                          color="gray"
                          onClick={() => toggle(variant.key)}
                          size="sm"
                          variant="subtle"
                        >
                          {isOpen ? (
                            <CaretDownIcon size={14} />
                          ) : (
                            <CaretRightIcon size={14} />
                          )}
                        </ActionIcon>
                      </Table.Td>
                      {axisAttributes.map((attribute) => (
                        <Table.Td key={attribute.id}>
                          <AxisSelect
                            attributeId={attribute.id}
                            disabled={isLoading}
                            error={errorOf(index, `axisValues.${attribute.id}`)}
                            label={`${attribute.name} for ${name}`}
                            value={variant.axisValues[attribute.id] ?? ""}
                            onChange={(value) =>
                              form.setFieldValue(
                                `variants.${index}.axisValues.${attribute.id}`,
                                value,
                              )
                            }
                          />
                        </Table.Td>
                      ))}
                      <Table.Td>
                        <Group gap={6} wrap="nowrap">
                          <TextInput
                            aria-label={`SKU for row ${index + 1}`}
                            disabled={isLoading}
                            error={errorOf(index, "sku")}
                            miw={150}
                            size="xs"
                            styles={{
                              input: { fontFamily: "var(--font-mono)" },
                            }}
                            value={variant.sku}
                            onChange={(event) =>
                              set(index, {
                                sku: event.currentTarget.value.toUpperCase(),
                              })
                            }
                          />
                          {variant.is_default ? (
                            <Badge color="gray">Default</Badge>
                          ) : null}
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <NumberInput
                          aria-label={`Price for ${name}`}
                          decimalScale={2}
                          disabled={isLoading}
                          error={errorOf(index, "price")}
                          hideControls
                          min={0}
                          miw={104}
                          size="xs"
                          thousandSeparator=","
                          value={variant.price}
                          onChange={(value) =>
                            set(index, { price: numberOrBlank(value) })
                          }
                        />
                      </Table.Td>
                      <Table.Td>
                        <NumberInput
                          aria-label={`Compare-at price for ${name}`}
                          decimalScale={2}
                          disabled={isLoading}
                          error={errorOf(index, "compare_at_price")}
                          hideControls
                          min={0}
                          miw={104}
                          size="xs"
                          thousandSeparator=","
                          value={variant.compare_at_price}
                          onChange={(value) =>
                            set(index, {
                              compare_at_price: numberOrBlank(value),
                            })
                          }
                        />
                      </Table.Td>
                      <Table.Td>
                        {variant.id === null ? (
                          <NumberInput
                            allowDecimal={false}
                            aria-label={`Opening stock for ${name}`}
                            disabled={isLoading}
                            hideControls
                            min={0}
                            miw={64}
                            placeholder="0"
                            size="xs"
                            value={variant.opening_stock}
                            onChange={(value) =>
                              set(index, {
                                opening_stock: numberOrBlank(value),
                              })
                            }
                          />
                        ) : (
                          <Anchor
                            aria-label={`${variant.stock_cached} on hand — open the stock ledger for ${name}`}
                            component={Link}
                            href={`/catalogue/stock/${variant.id}`}
                            size="sm"
                          >
                            {variant.stock_cached}
                          </Anchor>
                        )}
                      </Table.Td>
                      <Table.Td>
                        <Switch
                          aria-label={`${name} is on sale`}
                          checked={variant.is_active}
                          disabled={isLoading}
                          onChange={(event) =>
                            set(index, {
                              is_active: event.currentTarget.checked,
                            })
                          }
                        />
                      </Table.Td>
                      <Table.Td>
                        {variant.id === null || canDeleteSaved ? (
                          <ActionIcon
                            aria-label={`Remove ${name}`}
                            color="gray"
                            disabled={isLoading}
                            onClick={() => remove(variant)}
                            size="sm"
                            variant="subtle"
                          >
                            <XIcon size={14} />
                          </ActionIcon>
                        ) : null}
                      </Table.Td>
                    </Table.Tr>
                    {isOpen ? (
                      <Table.Tr>
                        <Table.Td />
                        <Table.Td colSpan={columnCount - 1}>
                          <RowDetails
                            disabled={isLoading}
                            variant={variant}
                            onChange={(change) => set(index, change)}
                            onMakeDefault={() => makeDefault(variant.key)}
                          />
                        </Table.Td>
                      </Table.Tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
      <Group justify={hideAdd ? "flex-end" : "space-between"}>
        {hideAdd ? null : (
          <Button
            disabled={isLoading}
            leftSection={<PlusIcon aria-hidden size={14} />}
            onClick={onAddRequest ?? addRow}
            size="xs"
            variant="default"
          >
            {onAddRequest ? "Add new variants" : "Add variant"}
          </Button>
        )}
        {variants.some((row) => row.id === null) ? (
          <Text c="dimmed" size="xs">
            Stock typed on a new row is recorded in the ledger when you save.
          </Text>
        ) : null}
      </Group>
    </>
  );
}

/** The fields set once per variant and rarely compared across them. */
function RowDetails({
  variant,
  disabled,
  onChange,
  onMakeDefault,
}: {
  variant: VariantDraft;
  disabled: boolean;
  onChange: (change: Partial<VariantDraft>) => void;
  onMakeDefault: () => void;
}) {
  return (
    <Box pb="xs">
      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
        <TextInput
          description="Added to the product name."
          disabled={disabled}
          label="Label"
          placeholder="16GB / 1TB"
          size="xs"
          value={variant.name_suffix}
          onChange={(event) =>
            onChange({ name_suffix: event.currentTarget.value })
          }
        />
        <NumberInput
          decimalScale={2}
          description="Never shown to shoppers."
          disabled={disabled}
          hideControls
          label="Cost price"
          min={0}
          prefix="NPR "
          size="xs"
          thousandSeparator=","
          value={variant.cost_price}
          onChange={(value) => onChange({ cost_price: numberOrBlank(value) })}
        />
        <TextInput
          disabled={disabled}
          label="Barcode"
          size="xs"
          value={variant.barcode}
          onChange={(event) => onChange({ barcode: event.currentTarget.value })}
        />
        <NumberInput
          allowDecimal={false}
          disabled={disabled}
          label="Weight"
          min={0}
          size="xs"
          suffix=" g"
          value={variant.weight_grams ?? ""}
          onChange={(value) => onChange({ weight_grams: numberOrNull(value) })}
        />
        <NumberInput
          allowDecimal={false}
          description="Flagged as low at or below this."
          disabled={disabled}
          label="Low stock at"
          min={0}
          size="xs"
          value={variant.low_stock_threshold}
          onChange={(value) =>
            onChange({ low_stock_threshold: numberOrNull(value) ?? 0 })
          }
        />
        <Switch
          checked={variant.is_default}
          description="The one a shopper sees first."
          // The default is moved by choosing another row, never by switching
          // this one off — a product always has exactly one.
          disabled={disabled || variant.is_default}
          label="Default variant"
          mt="lg"
          size="xs"
          onChange={onMakeDefault}
        />
      </SimpleGrid>
    </Box>
  );
}

function RemovedRow({
  variant,
  columnCount,
  disabled,
  onRestore,
}: {
  variant: VariantDraft;
  columnCount: number;
  disabled: boolean;
  onRestore: () => void;
}) {
  const { form } = useFormInstance<ProductEditorValues>();
  const imageCount = form.values.images.filter(
    (image) => image.variantKey === variant.key && image.id !== null,
  ).length;

  return (
    <Table.Tr>
      <Table.Td colSpan={columnCount}>
        <Group gap="sm" justify="space-between" wrap="nowrap">
          <Text c="dimmed" size="sm">
            <Text
              component="span"
              ff="var(--font-mono)"
              size="xs"
              td="line-through"
            >
              {variant.sku}
            </Text>{" "}
            is deleted when you save. {variantDeleteConsequence(imageCount)}
          </Text>
          <Button
            disabled={disabled}
            onClick={onRestore}
            size="compact-xs"
            variant="default"
          >
            Undo
          </Button>
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}

/** One option cell. Its own component because each axis loads its own values. */
function AxisSelect({
  attributeId,
  label,
  value,
  error,
  disabled,
  onChange,
}: {
  attributeId: string;
  label: string;
  value: string;
  error?: React.ReactNode;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const { data: values = [], isPending } = useAttributeValues(attributeId);

  return (
    <Select
      allowDeselect={false}
      aria-label={label}
      data={values.map((row) => ({ value: row.id, label: row.value_text }))}
      disabled={disabled}
      error={error}
      miw={110}
      placeholder={isPending ? "Loading…" : "Choose"}
      searchable
      size="xs"
      value={value || null}
      onChange={(next) => onChange(next ?? "")}
    />
  );
}
