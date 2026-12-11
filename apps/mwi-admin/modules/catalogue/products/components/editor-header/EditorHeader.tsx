"use client";

import { useRouter } from "next/navigation";

import {
  StatusBadge,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Anchor,
  Button,
  Group,
  Stack,
  Text,
  Title,
  modals,
} from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import { useCanUse } from "@/lib/superadmin";

import {
  PRODUCT_DELETE_CONSEQUENCE,
  PRODUCT_STATUS_TONES,
  PUBLISH_CONSEQUENCE,
  productsErrorCode,
} from "../../products.constants";
import {
  useArchiveProduct,
  useDeleteProduct,
  usePublishProduct,
} from "../../products.hooks";
import type { ProductEditorValues } from "../../products.types";
import { openBlockedDialog } from "../blocked-dialog";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import {
  readinessOf,
  scrollToAnchor,
  type EditorAnchor,
} from "../product-editor/ProductEditor.utils";
import { reportInvalid } from "../save-bar";

const LIST = "/catalogue/products";

/**
 * The page's title row: the way back, what this is, and the three things that
 * change a product's standing — Publish, Archive, Delete. They sit here, apart
 * from Save, because they are not edits: each acts on the saved record at once.
 *
 * Publish on a page with unsaved work saves first. Publishing the record as
 * the server holds it, while the screen shows something else, is how a wrong
 * price goes live.
 */
export function EditorHeader() {
  const router = useRouter();
  const { form } = useFormInstance<ProductEditorValues>();
  const { handleSubmit, isDirty, isLoading } = useFormControls();
  const { product, lastSaveSucceeded } = useProductEditor();
  const canDelete = useCanUse("inventory.product.delete");

  const id = product?.id ?? "";
  const publish = usePublishProduct(id);
  const archive = useArchiveProduct(id);
  const deleteProduct = useDeleteProduct();

  const handleBack = () => {
    if (!isDirty) {
      router.push(LIST);
      return;
    }
    modals.openConfirmModal({
      title: "Leave without saving?",
      children: <Text size="sm">Your unsaved changes will be lost.</Text>,
      labels: { confirm: "Leave", cancel: "Keep editing" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: () => router.push(LIST),
    });
  };

  const showBlockers = () => {
    const { hasActiveVariant, hasImage } = readinessOf(form.values);
    const missing: { anchor: EditorAnchor; label: string }[] = [];
    if (!hasActiveVariant) {
      missing.push({
        anchor: "variants",
        label: "A price — one active variant",
      });
    }
    if (!hasImage) missing.push({ anchor: "media", label: "One image" });

    openBlockedDialog({
      title: "Not ready to publish",
      message: (
        <Stack gap={4}>
          <Text size="sm">This product still needs:</Text>
          {missing.map((item) => (
            <Anchor
              component="button"
              key={item.anchor}
              onClick={() => {
                modals.closeAll();
                scrollToAnchor(item.anchor);
              }}
              size="sm"
              ta="left"
              type="button"
            >
              {item.label}
            </Anchor>
          ))}
        </Stack>
      ),
      note: PUBLISH_CONSEQUENCE,
    });
  };

  const handlePublish = async () => {
    if (isDirty) {
      const result = form.validate();
      if (result.hasErrors) {
        reportInvalid(result.errors);
        return;
      }
      await handleSubmit();
      if (!lastSaveSucceeded()) return;
    }
    try {
      await publish.mutateAsync();
    } catch (error) {
      if (productsErrorCode(error) === "INVENTORY_PRODUCT_PUBLISH_BLOCKED") {
        showBlockers();
      }
    }
  };

  const handleDelete = () => {
    modals.openConfirmModal({
      title: "Delete this product?",
      children: <Text size="sm">{PRODUCT_DELETE_CONSEQUENCE}</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: async () => {
        try {
          await deleteProduct.mutateAsync(id);
          router.push(LIST);
        } catch (error) {
          if (productsErrorCode(error) === "INVENTORY_PRODUCT_DELETE_BLOCKED") {
            openBlockedDialog({
              title: "Can't delete this product",
              message:
                "It isn't a never-published draft, or it has stock movements, orders or reviews.",
            });
          }
        }
      },
    });
  };

  return (
    <Stack gap={4}>
      <Anchor
        c="dimmed"
        component="button"
        onClick={handleBack}
        size="xs"
        ta="left"
        type="button"
        w="fit-content"
      >
        <Group component="span" gap={4} wrap="nowrap">
          <ArrowLeftIcon aria-hidden size={12} />
          Products
        </Group>
      </Anchor>
      <Group justify="space-between" wrap="wrap">
        <Group gap="sm" wrap="nowrap">
          <Title lineClamp={2} order={2} size="h3">
            {form.values.name.trim() || "New product"}
          </Title>
          {product ? (
            <StatusBadge tones={PRODUCT_STATUS_TONES} value={product.status} />
          ) : null}
        </Group>
        {product ? (
          <Group gap="xs">
            {canDelete ? (
              <Button
                color="red"
                disabled={isLoading}
                onClick={handleDelete}
                size="xs"
                variant="subtle"
              >
                Delete…
              </Button>
            ) : null}
            {product.status === "published" ? (
              <Button
                disabled={isLoading}
                loading={archive.isPending}
                onClick={() => archive.mutate()}
                size="xs"
                variant="default"
              >
                Archive
              </Button>
            ) : (
              <Button
                disabled={isLoading}
                loading={publish.isPending}
                onClick={() => void handlePublish()}
                size="xs"
                variant="default"
              >
                {isDirty ? "Save and publish" : "Publish"}
              </Button>
            )}
          </Group>
        ) : null}
      </Group>
    </Stack>
  );
}
