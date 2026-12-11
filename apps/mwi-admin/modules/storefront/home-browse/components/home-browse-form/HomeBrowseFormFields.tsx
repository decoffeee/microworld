"use client";

import { useMemo, type ReactNode } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  Box,
  Button,
  Group,
  Select,
  Stack,
  Switch,
  TextInput,
  type ComboboxItem,
  type ComboboxItemGroup,
} from "@peppermint/ui";

import {
  CATEGORY_HELPER,
  HEADING_HELPER,
  HEADING_MAX,
} from "../../home-browse.constants";
import { useHomeBrowseContext } from "../../home-browse.context";
import type {
  CategoryOption,
  HomeSectionAdmin,
  HomeSectionFormValues,
} from "../../home-browse.types";
import { serverFieldError } from "../../home-browse.utils";
import type { HomeBrowseFormFieldsProps } from "./HomeBrowseForm.types";

/**
 * The picker's options: every category, grouped by department, labelled by its
 * full path. One pinned by another section is disabled (one section per
 * category); an inactive one stays pickable — it is staged until active.
 */
function categoryGroups(
  categories: Map<string, CategoryOption>,
  rows: HomeSectionAdmin[],
  editingId: string | undefined,
  current: { id: string; name: string } | undefined,
): ComboboxItemGroup<ComboboxItem>[] {
  const pinnedElsewhere = new Set(
    rows
      .filter((section) => section.id !== editingId)
      .map((section) => section.category.id),
  );
  const groups = new Map<string, ComboboxItemGroup<ComboboxItem>>();
  for (const option of categories.values()) {
    const group = groups.get(option.departmentId) ?? {
      group: option.departmentName || "Other",
      items: [],
    };
    const pinned = pinnedElsewhere.has(option.id);
    let label = option.path;
    if (pinned) label += " — already pinned";
    else if (!option.active) label += " (inactive)";
    group.items.push({ value: option.id, label, disabled: pinned });
    groups.set(option.departmentId, group);
  }
  // Until the taxonomy loads (or if it failed), the edited section's own
  // category is still shown, so the form never looks empty while holding a value.
  if (current && !categories.has(current.id)) {
    groups.set("current", {
      group: "Current",
      items: [{ value: current.id, label: current.name }],
    });
  }
  return [...groups.values()];
}

/**
 * The fields, in order: category, tab label, published. `position` is never
 * here — a pin appends and ↑/↓ reorders. Each field shows its client
 * validation first and, failing that, what the server refused.
 */
export function HomeBrowseFormFields({
  isLoading,
  editingId,
  currentCategory,
}: HomeBrowseFormFieldsProps) {
  const { form } = useFormInstance<HomeSectionFormValues>();
  const { handleSubmit } = useFormControls();
  const { categories, categoriesLoading, rows, serverErrors } =
    useHomeBrowseContext();

  const data = useMemo(
    () => categoryGroups(categories, rows, editingId, currentCategory),
    [categories, rows, editingId, currentCategory],
  );
  const chosenName = categories.get(form.values.category)?.name;

  const errorOf = (
    field: keyof HomeSectionFormValues & string,
  ): string | undefined => {
    const own: ReactNode = form.errors[field];
    return typeof own === "string"
      ? own
      : serverFieldError(serverErrors, form.values, field);
  };

  return (
    // The shell restores no padding inside the modal — the form owns it.
    <Box p="md">
      <Stack gap="sm">
        <Select
          data={data}
          description={CATEGORY_HELPER}
          disabled={isLoading || categoriesLoading}
          error={errorOf("category")}
          label="Category"
          nothingFoundMessage="No category matches."
          onChange={(value) => form.setFieldValue("category", value ?? "")}
          placeholder={
            categoriesLoading ? "Loading categories…" : "Search categories"
          }
          required
          searchable
          value={form.values.category || null}
          withAsterisk
        />

        <TextInput
          description={`${HEADING_HELPER} ${form.values.heading.length} / ${HEADING_MAX}`}
          disabled={isLoading}
          label="Tab label"
          maxLength={HEADING_MAX}
          placeholder={chosenName ?? "The category name"}
          {...form.getInputProps("heading")}
          error={errorOf("heading")}
        />

        <Switch
          checked={form.values.is_published}
          description="Off keeps it a draft the storefront never shows."
          disabled={isLoading}
          label="Published"
          onChange={(event) =>
            form.setFieldValue("is_published", event.currentTarget.checked)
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
