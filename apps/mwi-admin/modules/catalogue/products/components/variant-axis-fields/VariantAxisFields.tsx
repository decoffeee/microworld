"use client";

import { FormSection, useFormInstance } from "@peppermint/admin";
import { Select, Text } from "@peppermint/ui";

import {
  useAttributeValues,
  useAttributes,
} from "@/modules/catalogue/taxonomy";

import {
  AXIS_GUARD_NOTE,
  NO_AXES_NOTE,
  axesSetCount,
} from "../../products.constants";
import type { VariantFormValues } from "../../products.types";
import type { VariantAxisFieldsProps } from "./VariantAxisFields.types";

/**
 * "What makes this variant" — one **required** `Select` per variant-axis
 * attribute of the product's type. This is the axis-completeness guard
 * itself, not a validation rule beside it: `inventory` §9 says the server
 * accepts a variant missing an axis and never reports it, so the only honest
 * fix is a control that cannot be submitted half-filled (`forms.md` §2b).
 *
 * When the type declares no axes, one line replaces the section — a second
 * variant would carry the same empty coordinate set and be refused as
 * `INVENTORY_VARIANT_COORDINATES_TAKEN`.
 */
export function VariantAxisFields({
  productTypeId,
  disabled,
}: VariantAxisFieldsProps) {
  const { form } = useFormInstance<VariantFormValues>();
  const { data: attributes = [] } = useAttributes(productTypeId);
  const axisAttributes = attributes.filter(
    (attribute) => attribute.is_variant_axis,
  );

  if (axisAttributes.length === 0) {
    return (
      <FormSection title="What makes this variant">
        <Text c="dimmed" size="sm">
          {NO_AXES_NOTE}
        </Text>
      </FormSection>
    );
  }

  const setCount = axisAttributes.filter((attribute) =>
    Boolean(form.values.axisValues[attribute.id]),
  ).length;

  return (
    <FormSection
      action={
        <Text c="dimmed" size="xs">
          {axesSetCount(setCount, axisAttributes.length)}
        </Text>
      }
      description={AXIS_GUARD_NOTE}
      title="What makes this variant"
    >
      {axisAttributes.map((attribute) => (
        <AxisValueSelect
          key={attribute.id}
          attributeId={attribute.id}
          attributeName={attribute.name}
          disabled={disabled}
          /*
            The completeness guard's message, per axis.
            `VariantForm`'s schema adds an issue at `["axisValues", <id>]` for
            every unset axis, and Mantine flattens a nested path to a
            dot-string key — so this is where that issue becomes visible.
            Without it the form would refuse to submit and say nothing, which
            is the worst of both.
          */
          error={form.errors[`axisValues.${attribute.id}`]}
          value={form.values.axisValues[attribute.id] ?? ""}
          onChange={(value) =>
            form.setFieldValue("axisValues", {
              ...form.values.axisValues,
              [attribute.id]: value,
            })
          }
        />
      ))}
    </FormSection>
  );
}

/**
 * One axis's own values query. A sibling component, not a loop of hook
 * calls in the parent — `useAttributeValues` is a hook, and the number of
 * axis attributes is not known until `useAttributes` resolves, so calling it
 * in a `.map()` inside `VariantAxisFields` itself would change the hook count
 * between renders.
 */
function AxisValueSelect({
  attributeId,
  attributeName,
  error,
  value,
  onChange,
  disabled,
}: {
  attributeId: string;
  attributeName: string;
  error?: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const { data: values = [], isPending } = useAttributeValues(attributeId);

  return (
    <Select
      data={values.map((row) => ({ value: row.id, label: row.value_text }))}
      disabled={disabled}
      // An axis with no values cannot be satisfied, so the field says that
      // rather than offering an empty dropdown. The fix is on the taxonomy
      // screen, and the description names it.
      description={
        !isPending && values.length === 0
          ? "This axis has no values yet — add some under Catalogue structure → Product types."
          : undefined
      }
      error={error}
      label={attributeName}
      onChange={(next) => onChange(next ?? "")}
      placeholder={isPending ? "Loading…" : "Choose one"}
      required
      value={value || null}
    />
  );
}
