"use client";

import { useState } from "react";

import {
  Badge,
  Box,
  Card,
  Center,
  Group,
  Modal,
  Radio,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
  modals,
  notifications,
} from "@peppermint/ui";
import { Dropzone, IMAGE_MIME_TYPE } from "@peppermint/ui/dropzone";
import { EyeIcon, TrashIcon } from "@peppermint/ui/icons";
import "@peppermint/ui/styles/dropzone.css";
import { useQueryClient } from "@tanstack/react-query";

import { AuthedImage } from "@/components";
import { getApiErrorMessage } from "@/lib/api";

import { openBlockedDialog } from "../blocked-dialog";
import { ImageDescribeForm } from "../image-describe-form";
import * as api from "../../products.api";
import { productKeys } from "../../products.keys";
import { productsErrorCode } from "../../products.constants";
import {
  IMAGE_DESCRIBE_TITLE,
  IMAGE_DROPZONE_NOTE,
  IMAGE_LAST_ON_PUBLISHED_NOTE,
  IMAGE_MAX_BYTES,
  IMAGE_NO_REPLACE_NOTE,
} from "../../products.constants";
import { useDeleteImage, useUpdateImage } from "../../products.hooks";
import type { Image } from "../../products.types";
import type { ImagesTabProps } from "./ImagesTab.types";

/** The gallery thumbnail's frame; the 320-wide WebP copy is requested for it. */
const THUMBNAIL_SIZE = 140;
/** The larger preview's frame height; the 1024-wide copy is requested for it. */
const PREVIEW_HEIGHT = 480;

/**
 * Images — the three rules from `forms.md` §2e:
 *
 * 1. The file is immutable — controls are Remove and Upload, never Replace.
 * 2. `alt_text` is required, so a drop opens the describe step before any
 *    upload call fires.
 * 3. Every image renders through `AuthedImage` with the URL as the API
 *    returned it: thumbnails ask for the `?w=320` WebP copy, the preview for
 *    `?w=1024`. A bare `<img src>` cannot send the bearer token a draft's
 *    bytes need.
 *
 * `is_primary` is a `Radio` across the set, not a `Switch` per card — exactly
 * one image is primary, and a radio group says that where a row of switches
 * would invite two.
 */
export function ImagesTab({ product }: ImagesTabProps) {
  const queryClient = useQueryClient();
  const [pendingFiles, setPendingFiles] = useState<File[] | null>(null);
  const [previewing, setPreviewing] = useState<Image | null>(null);
  const updateImage = useUpdateImage(product.id);
  const deleteImage = useDeleteImage(product.id);

  const primary = product.images.find((image) => image.is_primary)?.id ?? "";

  const handleDrop = (files: File[]) => setPendingFiles(files);

  const handleUpload = async (altTexts: string[]) => {
    if (!pendingFiles) return;
    try {
      for (let index = 0; index < pendingFiles.length; index += 1) {
        // Sequential, not `Promise.all` — the first upload decides "is this
        // the first image", and a race would make that ambiguous.
        await api.uploadImage(product.id, {
          file: pendingFiles[index]!,
          alt_text: altTexts[index]!,
        });
      }
      await queryClient.invalidateQueries({
        queryKey: productKeys.detail(product.id),
      });
      // The list row's thumbnail is the primary image.
      await queryClient.invalidateQueries({ queryKey: productKeys.lists() });
      notifications.show({
        color: "ink",
        title: "Uploaded",
        message: "Images uploaded.",
      });
      setPendingFiles(null);
    } catch (error) {
      notifications.show({
        color: "red",
        title: "Couldn't upload",
        message: getApiErrorMessage(error),
      });
    }
  };

  const handleRemove = (image: Image) => {
    modals.openConfirmModal({
      title: "Remove this image?",
      children: <Text size="sm">{IMAGE_NO_REPLACE_NOTE}</Text>,
      labels: { confirm: "Remove", cancel: "Cancel" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: 16 } },
      onConfirm: async () => {
        try {
          await deleteImage.mutateAsync(image.id);
        } catch (error) {
          if (
            productsErrorCode(error) === "INVENTORY_PRODUCT_PUBLISH_BLOCKED"
          ) {
            openBlockedDialog({
              title: "Can't remove this image",
              message: IMAGE_LAST_ON_PUBLISHED_NOTE,
            });
          }
        }
      },
    });
  };

  return (
    <Stack gap="md">
      <Dropzone
        accept={IMAGE_MIME_TYPE}
        maxSize={IMAGE_MAX_BYTES}
        onDrop={handleDrop}
      >
        <Text size="sm" ta="center">
          Drop images here, or click to choose files.
        </Text>
        <Text c="dimmed" size="xs" ta="center">
          {IMAGE_DROPZONE_NOTE}
        </Text>
      </Dropzone>

      {product.images.length === 0 ? (
        <Text c="dimmed" size="sm">
          No images yet — drop some above.
        </Text>
      ) : (
        <Radio.Group
          label="Primary image"
          value={primary}
          onChange={(value) =>
            updateImage.mutate({ id: value, values: { is_primary: true } })
          }
        >
          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} mt="sm">
            {product.images.map((image) => (
              <ImageCard
                image={image}
                key={image.id}
                product={product}
                onAltTextBlur={(altText) =>
                  updateImage.mutate({
                    id: image.id,
                    values: { alt_text: altText },
                  })
                }
                onPreview={() => setPreviewing(image)}
                onRemove={() => handleRemove(image)}
              />
            ))}
          </SimpleGrid>
        </Radio.Group>
      )}

      <Modal
        onClose={() => setPendingFiles(null)}
        opened={pendingFiles !== null}
        title={IMAGE_DESCRIBE_TITLE}
      >
        {pendingFiles ? (
          <ImageDescribeForm files={pendingFiles} onSubmit={handleUpload} />
        ) : null}
      </Modal>

      <Modal
        onClose={() => setPreviewing(null)}
        opened={previewing !== null}
        size="xl"
        title={previewing?.alt_text || "Product image"}
      >
        {previewing ? (
          <Box p="md">
            <AuthedImage
              alt={previewing.alt_text || "Product image"}
              height={PREVIEW_HEIGHT}
              productWidth={1024}
              src={previewing.url}
              unavailableLabel="Image unavailable"
              width="100%"
            />
          </Box>
        ) : null}
      </Modal>
    </Stack>
  );
}

function ImageCard({
  image,
  product,
  onAltTextBlur,
  onPreview,
  onRemove,
}: {
  image: Image;
  product: ImagesTabProps["product"];
  onAltTextBlur: (altText: string) => void;
  onPreview: () => void;
  onRemove: () => void;
}) {
  const [altText, setAltText] = useState(image.alt_text);

  return (
    <Card padding="sm" withBorder>
      <Stack gap="xs">
        {/*
          `AuthedImage`, not an `<img src>`: an `is_staff` bearer token may
          fetch a draft's or archived product's bytes (`inventory` media
          routes), and a plain `<img>` is fetched by the browser outside the
          app's Axios instance, so it cannot send it — and this tab exists to
          work on drafts. The URL is passed exactly as the API returned it;
          `productWidth` asks for the 320-wide WebP copy.
        */}
        <Center>
          <AuthedImage
            alt={image.alt_text || "Product image"}
            productWidth={320}
            size={THUMBNAIL_SIZE}
            src={image.url}
            unavailableLabel="Image unavailable"
          />
        </Center>
        <Group justify="space-between" wrap="nowrap">
          <Radio label="Primary" value={image.id} />
          <Group gap="xs" wrap="nowrap">
            <UnstyledButton
              aria-label="Preview image"
              onClick={onPreview}
              type="button"
            >
              <EyeIcon size={16} />
            </UnstyledButton>
            <UnstyledButton
              aria-label="Remove image"
              onClick={onRemove}
              type="button"
            >
              <TrashIcon size={16} />
            </UnstyledButton>
          </Group>
        </Group>
        <TextInput
          label="Alt text"
          onBlur={(event) => onAltTextBlur(event.currentTarget.value)}
          required
          size="xs"
          value={altText}
          onChange={(event) => setAltText(event.currentTarget.value)}
        />
        {/* `variant` is set only at upload (`inventory` §7 — PATCH is
            metadata only: alt_text, display_order, is_primary). Read-only
            here, never a Select an operator could "change". */}
        <Text c="dimmed" size="xs">
          {variantLabel(product, image)}
        </Text>
        {image.is_primary ? <Badge color="gray">Primary</Badge> : null}
      </Stack>
    </Card>
  );
}

function variantLabel(
  product: ImagesTabProps["product"],
  image: Image,
): string {
  if (!image.variant) return "Whole product";
  const variant = product.variants.find((row) => row.id === image.variant);
  return variant ? `Variant: ${variant.sku}` : "Whole product";
}
