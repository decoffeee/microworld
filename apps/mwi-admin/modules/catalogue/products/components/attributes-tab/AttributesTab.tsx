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
  MultiSelect,
  Stack,
  Text,
  notifications,
} from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";
import {
  useAttributeValues,
  useAttributes,
} from "@/modules/catalogue/taxonomy";

import * as api from "../../products.api";
import { productKeys } from "../../products.keys";
import {
  ATTRIBUTES_REPLACE_LABEL,
  axisAttributesNote,
} from "../../products.constants";
import { attributeLinksToFacetValues } from "../../products.utils";
import type { AttributesFormValues } from "../../products.types";
import type { AttributesTabProps } from "./AttributesTab.types";

const attributesSchema = z.object({
  facetValues: z.record(z.string(), z.array(z.string())),
});

/**
 * Attributes — product-level facets only (`forms.md` §2d). Axis attributes
 * are **never rendered here at all**: sending one to `PUT …/attributes/` is
 * `INVENTORY_VARIANT_COORDINATES_INVALID`, and a form that cannot produce the
 * error does not need to handle it. The line beneath names the axes and
 * points at Variants instead of leaving the operator to wonder where RAM
 * went.
 */
export function AttributesTab({ product }: AttributesTabProps) {
  const queryClient = useQueryClient();
  const { data: attributes = [] } = useAttributes(product.product_type);
  const axisAttributes = attributes.filter((a) => a.is_variant_axis);
  const facetAttributes = attributes.filter((a) => !a.is_variant_axis);

  const initial: AttributesFormValues = {
    facetValues: attributeLinksToFacetValues(product.attribute_links),
  };

  return (
    <FormWrapper<AttributesFormValues>
      finalSubmitFn={async (values) => {
        try {
          await api.replaceAttributes(product.id, values.facetValues);
          await queryClient.invalidateQueries({
            queryKey: productKeys.detail(product.id),
          });
          notifications.show({
            color: "ink",
            title: "Saved",
            message: "Attributes saved.",
          });
          return { ok: true };
        } catch (error) {
          return { ok: false, message: getApiErrorMessage(error) };
        }
      }}
      initial={initial}
      validation={[attributesSchema]}
    >
      <Box p="md">
        <Stack gap="md">
          {axisAttributes.length > 0 ? (
            <Text c="dimmed" size="sm">
              {axisAttributesNote(axisAttributes.map((a) => a.name))}
            </Text>
          ) : null}

          {facetAttributes.length === 0 ? (
            <Text c="dimmed" size="sm">
              This product type has no facet attributes.
            </Text>
          ) : (
            facetAttributes.map((attribute) => (
              <FacetMultiSelect
                key={attribute.id}
                attributeId={attribute.id}
                attributeName={attribute.name}
              />
            ))
          )}

          <SaveButton />
        </Stack>
      </Box>
    </FormWrapper>
  );
}

function FacetMultiSelect({
  attributeId,
  attributeName,
}: {
  attributeId: string;
  attributeName: string;
}) {
  const { form } = useFormInstance<AttributesFormValues>();
  const { isLoading } = useFormControls();
  const { data: values = [] } = useAttributeValues(attributeId);

  return (
    <MultiSelect
      data={values.map((row) => ({ value: row.id, label: row.value_text }))}
      disabled={isLoading}
      label={attributeName}
      value={form.values.facetValues[attributeId] ?? []}
      onChange={(next) =>
        form.setFieldValue("facetValues", {
          ...form.values.facetValues,
          [attributeId]: next,
        })
      }
    />
  );
}

function SaveButton() {
  const { handleSubmit, isLoading } = useFormControls();
  return (
    <Group justify="flex-end">
      <Button loading={isLoading} onClick={handleSubmit} size="sm">
        {ATTRIBUTES_REPLACE_LABEL}
      </Button>
    </Group>
  );
}
