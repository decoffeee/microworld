"use client";

import Link from "next/link";

import {
  FormSection,
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Box,
  Button,
  Center,
  Group,
  Loader,
  NumberInput,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  notifications,
} from "@peppermint/ui";

import { useAttributes } from "@/modules/catalogue/taxonomy";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";

import { VariantAxisFields } from "../variant-axis-fields";
import * as api from "../../products.api";
import { productKeys } from "../../products.keys";
import {
  FIRST_VARIANT_DEFAULT_NOTE,
  SKU_DESCRIPTION,
  SKU_PATTERN,
  STOCK_ON_HAND_NOTE,
  variantWriteMessage,
} from "../../products.constants";
import { coordinatesToAxisValues } from "../../products.utils";
import type { VariantFormValues } from "../../products.types";
import type { VariantFormProps } from "./VariantForm.types";

/**
 * The schema, **built from the product type's variant axes.**
 *
 * ## Why it is a factory and not a constant
 *
 * This is the axis-completeness guard, and it has to be a *validation* rule
 * rather than only a control attribute. Mantine's `required` renders an
 * asterisk and sets `aria-required` — it does **not** block a submit. So a
 * schema with a permissive `z.record()` would let a variant through with an
 * axis unset, which is precisely the failure `inventory` §9 warns about:
 *
 * > *"Variant-axis coverage is not enforced on create — a variant may omit an
 * > axis… Complete coordinates are a client-side authoring concern for now."*
 *
 * A variant short one axis breaks the storefront's variant picker and
 * **nothing on the admin side ever reports it.** The server accepts it; only
 * this refine stands between a half-built variant and a broken picker.
 *
 * The axis list is runtime data, so the schema cannot exist at module scope.
 * `FormWrapper` captures `validation` **at mount**, which is why the form does
 * not render until the attributes have loaded — see the guard in `VariantForm`.
 */
const buildSchema = (axisIds: string[]) =>
  z
    .object({
      sku: z
        .string()
        .trim()
        .min(1, "Give the variant a SKU.")
        .regex(
          SKU_PATTERN,
          "Upper-case letters, numbers, dots, hyphens and underscores only.",
        ),
      name_suffix: z.string(),
      axisValues: z.record(z.string(), z.string()),
      price: z.union([
        z.number().positive("Enter a price above zero."),
        z.literal(""),
      ]),
      compare_at_price: z.union([z.number(), z.literal("")]),
      cost_price: z.union([z.number(), z.literal("")]),
      low_stock_threshold: z.number().int().min(0),
      is_default: z.boolean(),
      is_active: z.boolean(),
      barcode: z.string(),
      weight_grams: z.number().nullable(),
    })
    .refine(
      (values) =>
        values.compare_at_price === "" ||
        values.price === "" ||
        values.compare_at_price > values.price,
      {
        // "Must be above the price — it is the struck-through 'before' figure." (`forms.md` §2b)
        message:
          "Must be above the price — it is the struck-through 'before' figure.",
        path: ["compare_at_price"],
      },
    )
    // The guard. One issue per unset axis, pathed at that axis's own control, so
    // the operator is told which of three is missing rather than "something is
    // wrong".
    .superRefine((values, ctx) => {
      for (const axisId of axisIds) {
        if (!values.axisValues[axisId]) {
          ctx.addIssue({
            code: "custom",
            path: ["axisValues", axisId],
            message: "Choose a value — every axis has to be set.",
          });
        }
      }
    });

/**
 * The variant modal — five sections, `forms.md` §2b. Not an inline editable
 * grid: eleven fields plus one control per axis is past a comfortable row,
 * and pushing overflow into a row-expand would bury the axis controls, the
 * thing that must not be missed.
 */
export function VariantForm({
  productId,
  productTypeId,
  variant,
  isFirstVariant,
  onSaved,
}: VariantFormProps) {
  const queryClient = useQueryClient();
  const attributes = useAttributes(productTypeId);

  /**
   * The form waits for the axis list, and that wait is load-bearing.
   *
   * `FormWrapper` captures `validation` at mount. Rendering before the
   * attributes arrive would mount a schema built from **zero** axes — which is
   * permissive, and would stay permissive for the life of the modal. The guard
   * would silently not exist, which is worse than not having written it.
   *
   * A brief loader is the honest cost: the form genuinely cannot be validated
   * until it knows what a complete variant is.
   */
  if (attributes.isPending) {
    return (
      <Center mih={200} p="md">
        <Loader size="sm" type="dots" />
      </Center>
    );
  }

  if (attributes.isError) {
    return (
      <Stack align="flex-start" gap="xs" p="md">
        <Text size="sm">
          This product type&rsquo;s axes could not be loaded, so a variant
          cannot be checked for completeness. Nothing has been saved.
        </Text>
        <Button
          onClick={() => void attributes.refetch()}
          size="xs"
          variant="default"
        >
          Try again
        </Button>
      </Stack>
    );
  }

  const axisIds = (attributes.data ?? [])
    .filter((attribute) => attribute.is_variant_axis)
    .map((attribute) => attribute.id);

  const initial: VariantFormValues = {
    sku: variant?.sku ?? "",
    name_suffix: variant?.name_suffix ?? "",
    axisValues: variant ? coordinatesToAxisValues(variant.coordinates) : {},
    price: variant ? Number(variant.price) : "",
    compare_at_price: variant?.compare_at_price
      ? Number(variant.compare_at_price)
      : "",
    cost_price: variant?.cost_price ? Number(variant.cost_price) : "",
    low_stock_threshold: variant?.low_stock_threshold ?? 5,
    is_default: variant?.is_default ?? isFirstVariant,
    is_active: variant?.is_active ?? true,
    barcode: variant?.barcode ?? "",
    weight_grams: variant?.weight_grams ?? null,
  };

  return (
    <FormWrapper<VariantFormValues>
      finalSubmitFn={async (values) => {
        try {
          if (variant) await api.updateVariant(variant.id, values);
          else await api.createVariant(productId, values);
          await queryClient.invalidateQueries({
            queryKey: productKeys.detail(productId),
          });
          // The list row now shows the price range and stock total.
          await queryClient.invalidateQueries({
            queryKey: productKeys.lists(),
          });
          notifications.show({
            color: "ink",
            title: "Saved",
            message: variant ? "Variant saved." : "Variant added.",
          });
          onSaved();
          return { ok: true };
        } catch (error) {
          return {
            ok: false,
            message: variantWriteMessage(error) ?? getApiErrorMessage(error),
          };
        }
      }}
      initial={initial}
      validation={[buildSchema(axisIds)]}
    >
      <VariantFields
        isFirstVariant={isFirstVariant || Boolean(variant?.is_default)}
        productTypeId={productTypeId}
        variantId={variant?.id}
      />
    </FormWrapper>
  );
}

function VariantFields({
  productTypeId,
  variantId,
  isFirstVariant,
}: {
  productTypeId: string;
  variantId?: string;
  isFirstVariant: boolean;
}) {
  const { form } = useFormInstance<VariantFormValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Box p="md">
      <Stack gap="xl">
        <FormSection title="Identity">
          <Stack gap="sm">
            <TextInput
              autoFocus
              description={SKU_DESCRIPTION}
              disabled={isLoading}
              label="SKU"
              required
              {...form.getInputProps("sku")}
              // Upper-cased as typed, so what the operator sees is what the
              // server stores — after `getInputProps`, which would otherwise
              // supply its own `onChange`.
              onChange={(event) =>
                form.setFieldValue(
                  "sku",
                  event.currentTarget.value.toUpperCase(),
                )
              }
            />
            <TextInput
              disabled={isLoading}
              label="Suffix"
              placeholder="16GB / 1TB / Eclipse Grey"
              {...form.getInputProps("name_suffix")}
            />
          </Stack>
        </FormSection>

        <VariantAxisFields disabled={isLoading} productTypeId={productTypeId} />

        <FormSection title="Price">
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <NumberInput
              decimalScale={2}
              disabled={isLoading}
              label="Price"
              prefix="NPR "
              required
              {...form.getInputProps("price")}
            />
            <NumberInput
              decimalScale={2}
              disabled={isLoading}
              label="Compare-at price"
              prefix="NPR "
              {...form.getInputProps("compare_at_price")}
            />
            <NumberInput
              decimalScale={2}
              disabled={isLoading}
              label="Cost price"
              prefix="NPR "
              {...form.getInputProps("cost_price")}
            />
          </SimpleGrid>
        </FormSection>

        <FormSection title="Stock and shipping">
          <Stack gap="sm">
            <Text c="dimmed" size="xs">
              {STOCK_ON_HAND_NOTE}
              {variantId ? (
                <>
                  {" "}
                  <Link href={`/catalogue/stock/${variantId}`}>
                    View the ledger.
                  </Link>
                </>
              ) : null}
            </Text>
            <NumberInput
              disabled={isLoading}
              label="Low stock threshold"
              min={0}
              w={180}
              {...form.getInputProps("low_stock_threshold")}
            />
            <NumberInput
              disabled={isLoading}
              label="Weight"
              suffix=" g"
              w={160}
              {...form.getInputProps("weight_grams")}
            />
            <TextInput
              disabled={isLoading}
              label="Barcode"
              {...form.getInputProps("barcode")}
            />
          </Stack>
        </FormSection>

        <FormSection title="Availability">
          <Stack gap="sm">
            <Switch
              checked={Boolean(form.values.is_active)}
              disabled={isLoading}
              label="Active"
              onChange={(event) =>
                form.setFieldValue("is_active", event.currentTarget.checked)
              }
            />
            <Switch
              checked={isFirstVariant || Boolean(form.values.is_default)}
              description={
                isFirstVariant ? FIRST_VARIANT_DEFAULT_NOTE : undefined
              }
              disabled={isLoading || isFirstVariant}
              label="Default variant"
              onChange={(event) =>
                form.setFieldValue("is_default", event.currentTarget.checked)
              }
            />
          </Stack>
        </FormSection>

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="sm">
            Save variant
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
