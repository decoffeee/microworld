"use client";

import { useState } from "react";

import {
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
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import { InfoIcon } from "@peppermint/ui/icons";
import { z } from "zod";

import { MediaSlot, SlugField } from "@/components";
import { SLUG_HINT, SLUG_PATTERN } from "@/lib/slug";

import {
  LEAF_EXPLAINER,
  STRUCTURAL_EXPLAINER,
  TREE_RULES,
  TYPE_LOCKED_NOTE,
} from "../../taxonomy.constants";
import { useSetCategoryImage } from "../../taxonomy.hooks";
import type { Category, CategoryFormValues } from "../../taxonomy.types";
import {
  depthUnder,
  flattenTree,
  MAX_CATEGORY_DEPTH,
} from "../../taxonomy.utils";
import { SeoFields } from "../seo-fields";
import type {
  CategoryFieldsProps,
  CategoryFormProps,
  CategoryImageProps,
} from "./category-form.types";

const schema = z.object({
  name: z.string().trim().min(1, "Give the category a name."),
  slug: z
    .string()
    .trim()
    .min(1, "Give the category a slug.")
    .regex(SLUG_PATTERN, SLUG_HINT),
  department: z.string().min(1, "Choose a department."),
  parent: z.string(),
  product_type: z.string(),
  description: z.string(),
  meta_title: z.string().max(70, "Keep it to 70 characters."),
  meta_description: z.string().max(160, "Keep it to 160 characters."),
  display_order: z.number().int().min(0),
  is_active: z.boolean(),
});

/**
 * The category form — the one place the structural-versus-leaf decision is made.
 *
 * ## The product type is not an optional extra
 *
 * It is the field that decides whether the category can ever hold a product, and
 * the form says which way it currently falls **as the operator changes it**.
 * Leaving it empty is a legitimate, common choice — a folder — and the danger is
 * not that it is wrong but that it is *invisible*: a structural category looks
 * finished, and nothing downstream complains until somebody tries to file a
 * product and finds the category missing from the picker.
 *
 * So the field carries a live explainer rather than help text: *"a folder: it
 * groups other categories but cannot hold products itself"* against *"can hold
 * products of that type"*.
 *
 * ## The parent picker enforces depth here, not at the server
 *
 * A category at depth 3 cannot take children, so it is **absent from the
 * picker** rather than present and refused with
 * `INVENTORY_CATEGORY_TREE_INVALID`. Same for the category itself and its own
 * descendants, which would be a cycle.
 *
 * That leaves one rule the picker cannot enforce: a parent in a **different
 * department**. It cannot, because the department field is on this same form and
 * either one may change last. So the department is filtered by the chosen parent
 * *and* vice versa is not attempted — instead the parent list is scoped to the
 * selected department, which makes the mismatch unreachable from the UI while
 * leaving the server's check as the backstop it should be.
 *
 * ## The lock
 *
 * `INVENTORY_CATEGORY_TYPE_LOCKED` fires when the type changes on a category
 * that has products. The control is **disabled** with the reason, because by the
 * time a 400 arrives the operator has already decided what they wanted.
 */
export function CategoryForm({
  category,
  defaultParent,
  defaultDepartment,
  departments,
  productTypes,
  tree,
  typeLocked,
  isLoading,
  onSubmit,
}: CategoryFormProps) {
  return (
    <FormWrapper<CategoryFormValues>
      initial={{
        name: category?.name ?? "",
        slug: category?.slug ?? "",
        department:
          category?.department ??
          defaultParent?.department ??
          defaultDepartment ??
          departments[0]?.id ??
          "",
        // A Select cannot hold null, so "" is the root. `taxonomy.api.ts` maps
        // it back.
        parent: category?.parent ?? defaultParent?.id ?? "",
        product_type: category?.product_type ?? "",
        description: category?.description ?? "",
        meta_title: category?.meta_title ?? "",
        meta_description: category?.meta_description ?? "",
        display_order: category?.display_order ?? 0,
        is_active: category?.is_active ?? true,
      }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
    >
      <CategoryFields
        category={category}
        editingId={category?.id}
        isLoading={isLoading}
        departments={departments}
        productTypes={productTypes}
        tree={tree}
        typeLocked={typeLocked}
      />
    </FormWrapper>
  );
}

function CategoryFields({
  category,
  departments,
  editingId,
  isLoading,
  productTypes,
  tree,
  typeLocked,
}: CategoryFieldsProps) {
  const { form } = useFormInstance<CategoryFormValues>();
  const { handleSubmit } = useFormControls();

  const selectedDepartment = String(form.values.department ?? "");
  const selectedParent = String(form.values.parent ?? "");
  const selectedType = String(form.values.product_type ?? "");

  const flat = flattenTree(tree);

  // Everything that cannot legally be a parent is absent, not disabled:
  // the wrong department, the ceiling, itself, and its own descendants.
  const descendants = editingId
    ? new Set(
        flattenTree(
          flat
            .filter((node) => node.id === editingId)
            .flatMap((n) => n.children),
        ).map((node) => node.id),
      )
    : new Set<string>();

  const parentOptions = flat
    .filter(
      (node) =>
        node.department === selectedDepartment &&
        node.depth < MAX_CATEGORY_DEPTH &&
        node.id !== editingId &&
        !descendants.has(node.id),
    )
    .map((node) => ({
      value: node.id,
      // The depth is in the label, because a flat select of a tree is otherwise
      // ambiguous about where a name sits.
      label: `${"— ".repeat(node.depth - 1)}${node.name}`,
    }));

  const wouldBeDepth = depthUnder(selectedParent || null, tree);
  const isStructural = !selectedType;

  return (
    <Box p="md">
      <Stack gap="sm">
        <TextInput
          autoFocus
          disabled={isLoading}
          label="Name"
          placeholder="Gaming laptops"
          {...form.getInputProps("name")}
        />

        <SlugField disabled={isLoading} sourceField="name" />

        <Select
          data={departments.map((department) => ({
            value: department.id,
            label: department.is_active
              ? department.name
              : `${department.name} (hidden)`,
          }))}
          description={TREE_RULES}
          disabled={isLoading}
          label="Department"
          onChange={(value) => {
            form.setFieldValue("department", value ?? "");
            // A parent in the old department would be an immediate
            // `INVENTORY_CATEGORY_TREE_INVALID`. Clearing it is the honest
            // response to a change that invalidates it.
            form.setFieldValue("parent", "");
          }}
          value={selectedDepartment}
        />

        <Select
          clearable
          data={parentOptions}
          description={
            wouldBeDepth >= MAX_CATEGORY_DEPTH
              ? `This category will sit at level ${wouldBeDepth} — the deepest allowed. It will not be able to contain others.`
              : "Leave empty to put it at the top of the department."
          }
          disabled={isLoading}
          label="Inside"
          {...form.getInputProps("parent")}
        />

        <Stack gap={4}>
          <Select
            clearable
            data={productTypes.map((type) => ({
              value: type.id,
              label: type.name,
            }))}
            description={isStructural ? STRUCTURAL_EXPLAINER : LEAF_EXPLAINER}
            disabled={isLoading || typeLocked}
            label="Product type"
            {...form.getInputProps("product_type")}
          />

          {typeLocked ? (
            <Text c="dimmed" size="xs">
              {TYPE_LOCKED_NOTE}
            </Text>
          ) : null}
        </Stack>

        {/* The consequence of the choice above, in the one place it is visible.
            A structural category looks finished and silently cannot receive
            stock — the whole reason this screen exists. */}
        {isStructural ? (
          <Alert
            color="ink"
            icon={<InfoIcon size={16} />}
            p="xs"
            radius="sm"
            variant="light"
          >
            <Text inherit>
              Products cannot be filed under this category. Give it a product
              type, or use it to group other categories.
            </Text>
          </Alert>
        ) : null}

        <Textarea
          autosize
          description="Shown at the top of the category's page on the storefront."
          disabled={isLoading}
          label="Description"
          minRows={2}
          {...form.getInputProps("description")}
        />

        {category ? (
          <CategoryImage category={category} disabled={isLoading} />
        ) : (
          <Text c="dimmed" size="xs">
            Save the category first, then add its header image.
          </Text>
        )}

        <SeoFields disabled={isLoading} />

        {category ? (
          <Text c="dimmed" size="xs">
            {productCountLine(category)}
          </Text>
        ) : null}

        <NumberInput
          description="Lower numbers come first among its siblings."
          disabled={isLoading}
          label="Order"
          min={0}
          w={140}
          {...form.getInputProps("display_order")}
        />

        <Switch
          checked={Boolean(form.values.is_active)}
          description="Hiding a category also hides everything inside it from the shop."
          disabled={isLoading}
          label="Show on the shop"
          onChange={(event) =>
            form.setFieldValue("is_active", event.currentTarget.checked)
          }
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

/**
 * The listing-header image — its own PATCH, saved when chosen, so it lives
 * only on an edit (a create has no record to attach it to).
 *
 * The URL is held locally after a save: the modal was opened with the row as
 * it was, and the list refetch does not reach back into an open modal's props.
 */
function CategoryImage({ category, disabled }: CategoryImageProps) {
  const setImage = useSetCategoryImage();
  const [url, setUrl] = useState(category.image_url);

  const save = (file: File | null) =>
    setImage.mutate(
      { id: category.id, file },
      { onSuccess: (saved) => setUrl(saved.image_url) },
    );

  return (
    <MediaSlot
      description="The wide banner over the category's listing — about 4:1, at least 2400 × 600. JPEG, PNG or WEBP, up to 5 MB. Shown cropped to fit."
      disabled={disabled}
      fit="cover"
      label="Header image"
      onRemove={() => save(null)}
      onUpload={(file) => save(file)}
      pending={setImage.isPending}
      previewHeight={80}
      previewWidth={320}
      url={url}
    />
  );
}

function productCountLine(category: Category): string {
  const here = category.product_count;
  const all = category.product_count_total;
  const noun = (count: number) => (count === 1 ? "product" : "products");
  if (all === here) return `${here} ${noun(here)} filed here.`;
  return `${here} ${noun(here)} filed here, ${all} including the categories inside it.`;
}
