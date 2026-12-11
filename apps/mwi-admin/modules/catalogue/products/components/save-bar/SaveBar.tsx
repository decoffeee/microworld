"use client";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Box, Button, Group, Text, notifications } from "@peppermint/ui";

import type { ProductEditorValues } from "../../products.types";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import {
  anchorOfPath,
  scrollToAnchor,
} from "../product-editor/ProductEditor.utils";

/**
 * Says where a refused save went wrong. `FormWrapper`'s own submit returns
 * silently when validation fails, and on a page this long the field at fault
 * is usually off screen — so the count is announced and its card brought up.
 */
export function reportInvalid(errors: Record<string, unknown>) {
  const paths = Object.keys(errors);
  const first = paths[0];
  if (!first) return;
  notifications.show({
    color: "red",
    title: "Not saved yet",
    message:
      paths.length === 1
        ? "One field needs attention — it is marked on the page."
        : `${paths.length} fields need attention — they are marked on the page.`,
  });
  scrollToAnchor(anchorOfPath(first));
}

/**
 * The page's one Save, pinned to the bottom of the view.
 *
 * It is always there rather than appearing when the form turns dirty: a bar
 * that slides in moves the page under the operator's cursor, and on `/new`
 * there is no moment at which Save is not the point.
 */
export function SaveBar() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { handleSubmit, isLoading, isDirty } = useFormControls();
  const { product, discard } = useProductEditor();

  const state = isDirty
    ? "Unsaved changes"
    : product
      ? "All changes saved"
      : "Nothing saved yet";

  const handleSave = async () => {
    const result = form.validate();
    if (result.hasErrors) {
      reportInvalid(result.errors);
      return;
    }
    await handleSubmit();
  };

  return (
    <Box
      bg="var(--mantine-color-body)"
      mt="md"
      px="lg"
      py="sm"
      style={{
        position: "sticky",
        bottom: 0,
        zIndex: 5,
        borderTop: "1px solid var(--mantine-color-default-border)",
      }}
    >
      <Group justify="space-between" wrap="nowrap">
        <Text aria-live="polite" c={isDirty ? undefined : "dimmed"} size="sm">
          {state}
        </Text>
        <Group gap="xs" wrap="nowrap">
          <Button
            disabled={!isDirty || isLoading}
            onClick={discard}
            size="sm"
            variant="default"
          >
            Discard
          </Button>
          <Button
            disabled={!isDirty}
            loading={isLoading}
            onClick={() => void handleSave()}
            size="sm"
          >
            {product ? "Save" : "Save draft"}
          </Button>
        </Group>
      </Group>
    </Box>
  );
}
