"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Box,
  Button,
  Group,
  NumberInput,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
} from "@peppermint/ui";
import { z } from "zod";

import { slugify } from "@/lib/slug";

import {
  ATTRIBUTE_IN_USE_NOTE,
  AXIS_EXPLAINER,
  DISPLAY_AS_LABELS,
  FILTERABLE_EXPLAINER,
  SWATCH_HINT,
  VALUE_TYPE_LABELS,
  VALUE_TYPE_LOCKED_NOTE,
} from "../../taxonomy.constants";
import type {
  AttributeFormValues,
  AttributeValueType,
} from "../../taxonomy.types";
import type {
  AttributeFieldsProps,
  AttributeFormProps,
} from "./attribute-form.types";

const VALUE_TYPES: AttributeValueType[] = [
  "text",
  "integer",
  "decimal",
  "boolean",
];

const schema = z.object({
  product_type: z.string().min(1),
  name: z.string().trim().min(1, "Give the attribute a name."),
  code: z
    .string()
    .trim()
    .min(1, "Give the attribute a code.")
    .regex(
      /^[a-z][a-z0-9_]*$/,
      "Lowercase letters, numbers and underscores, starting with a letter.",
    ),
  value_type: z.enum(["text", "integer", "decimal", "boolean"]),
  unit: z.string(),
  is_filterable: z.boolean(),
  is_variant_axis: z.boolean(),
  display_as: z.enum(["text", "swatch"]),
  display_order: z.number().int().min(0),
});

/**
 * One attribute — and the two switches that decide how the storefront behaves.
 *
 * ## The two switches carry an explanation each, not help text
 *
 * `is_variant_axis` and `is_filterable` are independent, both plausible, and
 * **wrong in either direction only on the storefront**. Nothing in the admin
 * complains: an axis marked as a facet leaves the variant picker with nothing to
 * pick, and a facet marked as an axis makes every variant demand a value for
 * something that is a property of the model.
 *
 * So each switch says what it *does to the shop* — *"picks a variant"*, *"becomes
 * a filter"* — rather than restating its own field name. That sentence is the
 * single highest-value piece of copy in this module.
 *
 * ## `code` is snake_case and unique per type, not globally
 *
 * §7. Two product types may both have `ram`. The format is enforced here because
 * the contract states it; the uniqueness is the server's, and it arrives as a
 * plain `VALIDATION_ERROR` on the field.
 *
 * The code is derived from the name on demand, for the same reason a slug is —
 * it is a second spelling of the same word, and nobody wants to type it twice.
 * Underscores rather than hyphens, because that is what the format wants.
 *
 * ## `value_type` locks, and the control goes with it
 *
 * `INVENTORY_ATTRIBUTE_TYPE_LOCKED` (400) fires once any value exists. The
 * `Select` is **disabled with the reason** rather than left live, because by the
 * time a 400 arrives the operator has already decided what they wanted and the
 * refusal reads as a bug.
 *
 * ## `unit` is only ever a label
 *
 * It renders beside a number on the storefront — `16 GB`. It is not used in
 * arithmetic or conversion, which is why the field accepts free text and says
 * so: somebody will otherwise expect `GB` and `TB` to interconvert.
 */
export function AttributeForm({
  attribute,
  inUse,
  isLoading,
  onSubmit,
  productTypeId,
  typeLocked,
}: AttributeFormProps) {
  return (
    <FormWrapper<AttributeFormValues>
      initial={{
        product_type: productTypeId,
        name: attribute?.name ?? "",
        code: attribute?.code ?? "",
        value_type: attribute?.value_type ?? "text",
        unit: attribute?.unit ?? "",
        is_filterable: attribute?.is_filterable ?? false,
        is_variant_axis: attribute?.is_variant_axis ?? false,
        display_as: attribute?.display_as ?? "text",
        display_order: attribute?.display_order ?? 0,
      }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
    >
      <AttributeFields
        inUse={inUse}
        isLoading={isLoading}
        typeLocked={typeLocked}
      />
    </FormWrapper>
  );
}

function AttributeFields({
  inUse,
  isLoading,
  typeLocked,
}: AttributeFieldsProps) {
  const { form } = useFormInstance<AttributeFormValues>();
  const { handleSubmit } = useFormControls();

  const name = String(form.values.name ?? "");
  const code = String(form.values.code ?? "");
  // Underscores, not hyphens — the format is `^[a-z][a-z0-9_]*$`.
  const suggestion = slugify(name).replace(/-/g, "_");
  const canDeriveCode = Boolean(suggestion) && suggestion !== code;

  const valueType = String(form.values.value_type ?? "text");
  const isNumeric = valueType === "integer" || valueType === "decimal";

  return (
    <Box p="md">
      <Stack gap="sm">
        <TextInput
          autoFocus
          disabled={isLoading}
          label="Name"
          placeholder="RAM"
          {...form.getInputProps("name")}
        />

        <TextInput
          description="Used by the storefront's filters. Lowercase, underscores."
          disabled={isLoading}
          label={
            <Group gap="xs" justify="space-between" w="100%" wrap="nowrap">
              <span>Code</span>
              {canDeriveCode && !isLoading ? (
                <Text
                  component="button"
                  onClick={(event) => {
                    event.preventDefault();
                    form.setFieldValue("code", suggestion);
                  }}
                  size="xs"
                  style={{
                    background: "none",
                    border: 0,
                    cursor: "pointer",
                    padding: 0,
                    textDecoration: "underline",
                  }}
                  type="button"
                >
                  Use the name
                </Text>
              ) : null}
            </Group>
          }
          placeholder={suggestion || "ram"}
          {...form.getInputProps("code")}
        />

        <Stack gap={4}>
          <Select
            data={VALUE_TYPES.map((type) => ({
              value: type,
              label: VALUE_TYPE_LABELS[type],
            }))}
            disabled={isLoading || typeLocked}
            label="Kind of value"
            {...form.getInputProps("value_type")}
          />
          {typeLocked ? (
            <Text c="dimmed" size="xs">
              {VALUE_TYPE_LOCKED_NOTE}
            </Text>
          ) : null}
        </Stack>

        <TextInput
          description={
            isNumeric
              ? "Shown after the number on the shop — GB, inches, Hz. A label only; nothing is converted."
              : "Usually empty for text values."
          }
          disabled={isLoading}
          label="Unit"
          placeholder={isNumeric ? "GB" : ""}
          // Narrow: a unit is two or three characters.
          w={160}
          {...form.getInputProps("unit")}
        />

        {/* The two decisions this whole panel exists for. Adjacent, each with
            its consequence, because they are chosen against each other. */}
        <Stack gap="xs">
          <Switch
            checked={Boolean(form.values.is_variant_axis)}
            description={inUse ? ATTRIBUTE_IN_USE_NOTE : AXIS_EXPLAINER}
            disabled={isLoading || inUse}
            label="Picks a variant"
            onChange={(event) =>
              form.setFieldValue("is_variant_axis", event.currentTarget.checked)
            }
          />

          <Switch
            checked={Boolean(form.values.is_filterable)}
            description={FILTERABLE_EXPLAINER}
            disabled={isLoading}
            label="Filterable on the shop"
            onChange={(event) =>
              form.setFieldValue("is_filterable", event.currentTarget.checked)
            }
          />
        </Stack>

        <Select
          allowDeselect={false}
          data={(["text", "swatch"] as const).map((value) => ({
            value,
            label: DISPLAY_AS_LABELS[value],
          }))}
          description={SWATCH_HINT}
          disabled={isLoading}
          label="Show values as"
          w={220}
          {...form.getInputProps("display_as")}
        />

        <NumberInput
          description="Lower numbers come first wherever this attribute is listed."
          disabled={isLoading}
          label="Order"
          min={0}
          w={140}
          {...form.getInputProps("display_order")}
        />

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="xs">
            Save
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
