"use client";

import { useState } from "react";

import Link from "next/link";

import { RowActionsMenu, type RowAction } from "@peppermint/admin";
import {
  Badge,
  Box,
  Button,
  Group,
  Modal,
  Stack,
  Table,
  Text,
  modals,
} from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";
import { formatMoney } from "@/lib/money";

import { openBlockedDialog } from "../blocked-dialog";
import { VariantForm } from "../variant-form";
import { useDeleteVariant, useSetVariantActive } from "../../products.hooks";
import {
  VARIANT_DELETE_PUBLISHED_NOTE,
  VARIANT_LAST_ACTIVE_NOTE,
  productsErrorCode,
  variantDeleteConsequence,
} from "../../products.constants";
import type { VariantAdmin } from "../../products.types";
import type { VariantsTabProps } from "./VariantsTab.types";

/**
 * Variants — a table, not an inline editable grid (`forms.md` §2b). Eleven
 * fields plus one control per axis is past a comfortable row, and the axis
 * controls are the thing that must not be buried behind a row-expand.
 */
export function VariantsTab({ product }: VariantsTabProps) {
  const [editing, setEditing] = useState<VariantAdmin | "new" | null>(null);
  const canDelete = useCanUse("inventory.variant.delete");
  const deleteVariant = useDeleteVariant(product.id);
  const setActive = useSetVariantActive(product.id);

  const closeModal = () => setEditing(null);

  /**
   * A published product cannot lose its last active variant, by deactivation
   * or delete (`INVENTORY_PRODUCT_PUBLISH_BLOCKED`, 1.13.0) — the only way out
   * is to take the product off the storefront first.
   */
  const openArchiveFirst = (message: string) =>
    openBlockedDialog({ title: "Archive the product first", message });

  const deactivate = async (variant: VariantAdmin) => {
    try {
      await setActive.mutateAsync({ id: variant.id, is_active: false });
    } catch (error) {
      if (productsErrorCode(error) === "INVENTORY_PRODUCT_PUBLISH_BLOCKED") {
        openArchiveFirst(VARIANT_LAST_ACTIVE_NOTE);
      }
    }
  };

  const remove = async (variant: VariantAdmin) => {
    try {
      // The images bound to the variant go with it, so the product detail —
      // which carries `images` — is refetched by the mutation's invalidation.
      await deleteVariant.mutateAsync(variant.id);
    } catch (error) {
      const code = productsErrorCode(error);
      if (code === "INVENTORY_VARIANT_DELETE_BLOCKED") {
        openBlockedDialog({
          title: "This variant is still in use",
          message: (
            <>
              <strong>{variant.sku}</strong> has stock history and cannot be
              deleted.
            </>
          ),
          note: "Deactivating removes it from the storefront and keeps the history.",
          actionLabel: "Deactivate instead",
          onAction: () => deactivate(variant),
        });
      } else if (code === "INVENTORY_PRODUCT_PUBLISH_BLOCKED") {
        openArchiveFirst(VARIANT_DELETE_PUBLISHED_NOTE);
      }
    }
  };

  const handleDelete = (variant: VariantAdmin) => {
    const imageCount = product.images.filter(
      (image) => image.variant === variant.id,
    ).length;
    modals.openConfirmModal({
      title: `Delete ${variant.sku}?`,
      children: <Text size="sm">{variantDeleteConsequence(imageCount)}</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: () => remove(variant),
    });
  };

  const actionsFor = (variant: VariantAdmin): RowAction<VariantAdmin>[] => [
    { key: "edit", label: "Edit", onClick: () => setEditing(variant) },
    {
      key: "ledger",
      label: "Ledger",
      href: () => `/catalogue/stock/${variant.id}`,
    },
    {
      key: "delete",
      label: "Delete…",
      destructive: true,
      hidden: () => !canDelete,
      onClick: () => handleDelete(variant),
    },
  ];

  return (
    <Stack gap="md">
      <Group justify="flex-end">
        <Button
          leftSection={<PlusIcon size={14} />}
          onClick={() => setEditing("new")}
          size="xs"
        >
          Add variant
        </Button>
      </Group>

      {product.variants.length === 0 ? (
        <Text c="dimmed" size="sm">
          No variants yet — add the first.
        </Text>
      ) : (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>SKU</Table.Th>
              <Table.Th>Suffix</Table.Th>
              <Table.Th>Coordinates</Table.Th>
              <Table.Th>Price</Table.Th>
              <Table.Th>On hand</Table.Th>
              <Table.Th>Default</Table.Th>
              <Table.Th>Active</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {product.variants.map((variant) => (
              <Table.Tr key={variant.id}>
                <Table.Td>
                  <Box component="span" ff="var(--font-mono)" fz="xs">
                    {variant.sku}
                  </Box>
                </Table.Td>
                <Table.Td>{variant.name_suffix || "—"}</Table.Td>
                <Table.Td>
                  {variant.coordinates.length > 0
                    ? variant.coordinates.map((c) => c.value).join(" / ")
                    : "—"}
                </Table.Td>
                <Table.Td>{formatMoney(variant.price)}</Table.Td>
                <Table.Td>{variant.stock_cached}</Table.Td>
                <Table.Td>
                  {variant.is_default ? (
                    <Badge color="gray">Default</Badge>
                  ) : (
                    "—"
                  )}
                </Table.Td>
                <Table.Td>
                  {variant.is_active ? (
                    <Badge color="gray">Active</Badge>
                  ) : (
                    <Badge color="ink" variant="light">
                      Inactive
                    </Badge>
                  )}
                </Table.Td>
                <Table.Td>
                  <RowActionsMenu
                    actions={actionsFor(variant)}
                    ariaLabel={`Actions for ${variant.sku}`}
                    linkComponent={Link}
                    record={variant}
                  />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Modal
        onClose={closeModal}
        opened={editing !== null}
        size="lg"
        title={editing === "new" ? "Add variant" : "Edit variant"}
      >
        {editing !== null ? (
          <VariantForm
            isFirstVariant={product.variants.length === 0}
            productId={product.id}
            productTypeId={product.product_type}
            variant={editing === "new" ? undefined : editing}
            onSaved={closeModal}
          />
        ) : null}
      </Modal>
    </Stack>
  );
}
