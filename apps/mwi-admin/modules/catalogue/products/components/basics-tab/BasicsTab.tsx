"use client";

import {
  FormSection,
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Alert,
  Box,
  Button,
  Group,
  NumberInput,
  Stack,
  Switch,
  TagsInput,
  Textarea,
  TextInput,
  notifications,
} from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { getApiErrorMessage } from "@/lib/api";

import { ProductIdentityFields } from "../product-identity-fields";
import * as api from "../../products.api";
import { productKeys } from "../../products.keys";
import { CATEGORY_CHANGE_WARNING } from "../../products.constants";
import { hasCoordinatedVariants } from "../../products.utils";
import type { ProductBasicsFormValues } from "../../products.types";
import type { BasicsTabProps } from "./BasicsTab.types";

const schema = z.object({
  name: z.string().trim().min(1, "Give the product a name."),
  slug: z
    .string()
    .trim()
    .min(1, "Give the product a slug.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Lowercase letters, numbers and hyphens only.",
    ),
  brand: z.string().min(1, "Choose a brand."),
  category: z.string().min(1, "Choose a category."),
  short_description: z.string(),
  description: z.string(),
  is_featured: z.boolean(),
  release_year: z
    .number()
    .int()
    .min(1990, "Enter a year between 1990 and 2100.")
    .max(2100, "Enter a year between 1990 and 2100.")
    .nullable(),
  warranty_months: z.number().int().min(0).nullable(),
  warranty_note: z.string(),
  tags: z
    .array(z.string().max(30, "Each tag must be 30 characters or fewer."))
    .max(20, "Up to 20 tags."),
  meta_title: z.string(),
  meta_description: z.string(),
});

/**
 * The Basics tab — one `FormWrapper`, one save, `PATCH /products/<id>/`
 * (`forms.md` §2a). `key={product.id}` at the call site (in
 * `product-edit.tsx`) is load-bearing: `initial` is read once at mount, and
 * without the key a second product's tab would keep showing the first's
 * values.
 */
export function BasicsTab({ product }: BasicsTabProps) {
  const queryClient = useQueryClient();

  const initial: ProductBasicsFormValues = {
    name: product.name,
    slug: product.slug,
    brand: product.brand,
    category: product.category,
    short_description: product.short_description,
    description: product.description,
    is_featured: product.is_featured,
    release_year: product.release_year,
    warranty_months: product.warranty_months,
    warranty_note: product.warranty_note,
    tags: product.tags,
    meta_title: product.meta_title,
    meta_description: product.meta_description,
  };

  return (
    <FormWrapper<ProductBasicsFormValues>
      hasDirtCheck
      finalSubmitFn={async (values) => {
        try {
          await api.updateProduct(product.id, values);
          await queryClient.invalidateQueries({
            queryKey: productKeys.detail(product.id),
          });
          await queryClient.invalidateQueries({
            queryKey: productKeys.lists(),
          });
          notifications.show({
            color: "ink",
            title: "Saved",
            message: "Basics saved.",
          });
          return { ok: true };
        } catch (error) {
          return { ok: false, message: getApiErrorMessage(error) };
        }
      }}
      initial={initial}
      validation={[schema]}
    >
      <BasicsFields
        originalCategory={product.category}
        variants={product.variants}
      />
    </FormWrapper>
  );
}

function BasicsFields({
  originalCategory,
  variants,
}: {
  originalCategory: string;
  variants: BasicsTabProps["product"]["variants"];
}) {
  const { form } = useFormInstance<ProductBasicsFormValues>();
  const { handleSubmit, isLoading } = useFormControls();

  const categoryChanged = String(form.values.category) !== originalCategory;
  const showCategoryWarning =
    categoryChanged && hasCoordinatedVariants(variants);

  return (
    <Box p="md">
      <Stack gap="xl">
        <FormSection title="Identity">
          <ProductIdentityFields disabled={isLoading} withAsterisk />
          {showCategoryWarning ? (
            <Alert
              color="ink"
              icon={<InfoIcon size={16} />}
              p="xs"
              radius="sm"
              variant="light"
            >
              {CATEGORY_CHANGE_WARNING}
            </Alert>
          ) : null}
        </FormSection>

        <FormSection title="Description">
          <Stack gap="sm">
            <Textarea
              autosize
              description="One line, on the product card."
              disabled={isLoading}
              label="Short description"
              minRows={2}
              {...form.getInputProps("short_description")}
            />
            <Textarea
              autosize
              disabled={isLoading}
              label="Description"
              minRows={6}
              {...form.getInputProps("description")}
            />
          </Stack>
        </FormSection>

        <FormSection title="Selling">
          <Stack gap="sm">
            <Switch
              checked={Boolean(form.values.is_featured)}
              description="Shows in the storefront's featured strip."
              disabled={isLoading}
              label="Featured"
              onChange={(event) =>
                form.setFieldValue("is_featured", event.currentTarget.checked)
              }
            />
            <NumberInput
              disabled={isLoading}
              label="Release year"
              max={2100}
              min={1990}
              w={140}
              {...form.getInputProps("release_year")}
            />
          </Stack>
        </FormSection>

        <FormSection title="Warranty">
          <Stack gap="sm">
            <NumberInput
              disabled={isLoading}
              label="Warranty"
              min={0}
              suffix=" months"
              w={160}
              {...form.getInputProps("warranty_months")}
            />
            <TextInput
              disabled={isLoading}
              label="Warranty note"
              {...form.getInputProps("warranty_note")}
            />
          </Stack>
        </FormSection>

        <FormSection title="Findability">
          <Stack gap="sm">
            <TagsInput
              description="Up to 20. Lowercased automatically."
              disabled={isLoading}
              label="Tags"
              maxTags={20}
              {...form.getInputProps("tags")}
            />
            <TextInput
              disabled={isLoading}
              label="Meta title"
              {...form.getInputProps("meta_title")}
            />
            <Textarea
              autosize
              disabled={isLoading}
              label="Meta description"
              {...form.getInputProps("meta_description")}
            />
          </Stack>
        </FormSection>

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="sm">
            Save basics
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
