"use client";

import { StatusBadge, useFormInstance } from "@peppermint/admin";
import { Group, Stack, Text } from "@peppermint/ui";
import { CheckCircleIcon, WarningCircleIcon } from "@peppermint/ui/icons";

import {
  PRODUCT_STATUS_TONES,
  PUBLISH_CONSEQUENCE,
} from "../../products.constants";
import type { ProductEditorValues } from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import { readinessOf } from "../product-editor/ProductEditor.utils";

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kathmandu",
});

/**
 * Where the product stands, and what stands between it and the storefront.
 *
 * The two requirements are read from the form, so they tick as the operator
 * adds a price or drops a photo — the checklist is a guide to the page, not a
 * report on the last save. Each is a word and an icon, never colour alone.
 */
export function StatusCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { product } = useProductEditor();
  const { hasActiveVariant, hasImage } = readinessOf(form.values);
  const live = product?.status === "published";

  return (
    <EditorCard anchor="status" title="Status">
      <Group gap="xs">
        {product ? (
          <StatusBadge tones={PRODUCT_STATUS_TONES} value={product.status} />
        ) : (
          <Text size="sm">Not saved yet</Text>
        )}
        {product?.published_at ? (
          <Text c="dimmed" size="xs">
            First published {DATE.format(new Date(product.published_at))}
          </Text>
        ) : null}
      </Group>
      <Stack gap={6}>
        <Text c="dimmed" size="xs">
          {live ? "A published product must keep" : "To publish, it needs"}
        </Text>
        <Requirement met={hasActiveVariant}>
          A price — one active variant
        </Requirement>
        <Requirement met={hasImage}>One image</Requirement>
      </Stack>
      {live ? null : (
        <Text c="dimmed" size="xs">
          {PUBLISH_CONSEQUENCE}
        </Text>
      )}
    </EditorCard>
  );
}

function Requirement({
  met,
  children,
}: {
  met: boolean;
  children: React.ReactNode;
}) {
  return (
    <Group gap={6} wrap="nowrap">
      {met ? (
        <CheckCircleIcon aria-label="Done" size={16} weight="fill" />
      ) : (
        <WarningCircleIcon aria-label="Missing" size={16} />
      )}
      <Text c={met ? "dimmed" : undefined} size="sm">
        {children}
      </Text>
    </Group>
  );
}
