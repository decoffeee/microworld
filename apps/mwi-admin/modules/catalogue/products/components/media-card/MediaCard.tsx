"use client";

import { useState } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Image as PreviewImage,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
  notifications,
} from "@peppermint/ui";
import { Dropzone, IMAGE_MIME_TYPE } from "@peppermint/ui/dropzone";
import "@peppermint/ui/styles/dropzone.css";
import { StarIcon, UploadSimpleIcon, XIcon } from "@peppermint/ui/icons";

import { AuthedImage, MoveButtons } from "@/components";

import {
  IMAGE_DROPZONE_NOTE,
  IMAGE_NO_REPLACE_NOTE,
} from "../../products.constants";
import type {
  ImageDraft,
  ProductEditorValues,
  VariantDraft,
} from "../../products.types";
import { EditorCard } from "../editor-card";
import { useProductEditor } from "../product-editor/ProductEditor.context";
import { toUploadableImage } from "../quick-fill-card/QuickFillCard.utils";
import {
  defaultAltText,
  liveVariants,
  newKey,
} from "../product-editor/ProductEditor.utils";

const THUMB = 112;
const PREVIEW_HEIGHT = 360;
const WHOLE_PRODUCT = "whole";

/** What a variant is called where there is room for one line. */
function variantName(variant: VariantDraft): string {
  return variant.sku.trim() || variant.name_suffix.trim() || "New variant";
}

/** Why a dropped file could not be made uploadable, as a sentence. */
function refusalReason(reason: unknown): string {
  return reason instanceof Error
    ? reason.message
    : "It could not be prepared for upload.";
}

/** After a change, exactly one surviving image is primary — the first, if none claims it. */
function withOnePrimary(images: ImageDraft[]): ImageDraft[] {
  const kept = images.filter((image) => !image.removed);
  const primary = kept.find((image) => image.is_primary) ?? kept[0];
  return images.map((image) => ({
    ...image,
    is_primary: !image.removed && image.key === primary?.key,
  }));
}

/**
 * The product's photos, on the page they belong to.
 *
 * A dropped file appears at once as a tile — **staged**, shown from the local
 * file, uploaded on Save. There is no "describe these images" step in the
 * way: the backend requires alt text, so a tile left undescribed is sent with
 * `"<product name> — image n"`, and anyone who wants better opens the tile.
 *
 * Removing a saved image strikes it out until Save; the file is immutable
 * server-side, so replacing one is remove-and-add, and both halves happen in
 * the same save (uploads first — a published product never passes through
 * zero images).
 */
export function MediaCard() {
  const { form } = useFormInstance<ProductEditorValues>();
  const { isLoading } = useFormControls();
  const { holdFile, releaseFile } = useProductEditor();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  const images = form.values.images;
  const setImages = (next: ImageDraft[]) =>
    form.setFieldValue("images", withOnePrimary(next));
  const patch = (key: string, change: Partial<ImageDraft>) =>
    form.setFieldValue(
      "images",
      images.map((image) =>
        image.key === key ? { ...image, ...change } : image,
      ),
    );

  /**
   * The backend takes JPEG, PNG and WEBP up to 5 MB. Anything else the browser
   * can read — HEIC on Safari, AVIF, GIF, a large camera JPEG — is converted
   * here rather than staged and refused on Save. What cannot be read is named.
   */
  const handleDrop = async (dropped: File[]) => {
    setPreparing(true);
    const results = await Promise.allSettled(
      dropped.map((file) =>
        toUploadableImage(file, file.name.replace(/\.[^.]+$/, "") || "image"),
      ),
    );
    setPreparing(false);
    const files = results.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    );
    const refusals = results.flatMap((result, index) =>
      result.status === "rejected"
        ? [`${dropped[index]?.name}: ${refusalReason(result.reason)}`]
        : [],
    );
    if (refusals.length > 0) {
      notifications.show({
        color: "red",
        title: "Not added",
        message: refusals.join(" "),
      });
    }
    // Read the images afresh: the conversion is async, and the operator may
    // have changed the list meanwhile.
    form.setFieldValue(
      "images",
      withOnePrimary([...form.getValues().images, ...files.map(stage)]),
    );
  };

  const stage = (file: File): ImageDraft => {
    const key = newKey("image");
    holdFile(key, file);
    return {
      key,
      id: null,
      url: "",
      previewUrl: URL.createObjectURL(file),
      fileName: file.name,
      alt_text: "",
      is_primary: false,
      variantKey: null,
      removed: false,
    };
  };

  const handleRemove = (image: ImageDraft) => {
    if (image.id === null) {
      URL.revokeObjectURL(image.previewUrl);
      releaseFile(image.key);
      setImages(images.filter((row) => row.key !== image.key));
      return;
    }
    setImages(
      images.map((row) =>
        row.key === image.key ? { ...row, removed: true } : row,
      ),
    );
  };

  const move = (index: number, by: -1 | 1) => {
    const target = index + by;
    const a = images[index];
    const b = images[target];
    if (!a || !b) return;
    const next = [...images];
    next[index] = b;
    next[target] = a;
    form.setFieldValue("images", next);
  };

  const open = images.find((image) => image.key === openKey) ?? null;
  const position = (image: ImageDraft) =>
    images.filter((row) => !row.removed).indexOf(image) + 1;
  const variants = liveVariants(form.values.variants);
  const removedVariantKeys = form.values.variants
    .filter((variant) => variant.removed)
    .map((variant) => variant.key);

  return (
    <EditorCard
      action={
        images.length > 0 ? (
          <Text c="dimmed" size="xs">
            {images.filter((image) => !image.removed).length} images
          </Text>
        ) : undefined
      }
      anchor="media"
      section="media"
      title="Media"
    >
      <Dropzone
        accept={IMAGE_MIME_TYPE}
        disabled={isLoading}
        loading={preparing}
        p="md"
        onDrop={(files) => void handleDrop(files)}
        onReject={(rejections) =>
          notifications.show({
            color: "red",
            title: "Not added",
            message: `${rejections.length === 1 ? "One file was" : `${rejections.length} files were`} left out. ${IMAGE_DROPZONE_NOTE}`,
          })
        }
      >
        <Group gap="sm" justify="center" wrap="nowrap">
          <UploadSimpleIcon aria-hidden size={20} />
          <Stack gap={0}>
            <Text size="sm">Drop images here, or click to choose files.</Text>
            <Text c="dimmed" size="xs">
              {IMAGE_DROPZONE_NOTE}
            </Text>
          </Stack>
        </Group>
      </Dropzone>

      {images.length === 0 ? (
        <Text c="dimmed" size="sm">
          No images yet. A product needs one before it can be published.
        </Text>
      ) : (
        <SimpleGrid cols={{ base: 2, xs: 3, md: 4 }} spacing="sm">
          {images.map((image, index) => (
            <ImageTile
              disabled={isLoading}
              goesWithVariant={
                image.variantKey !== null &&
                removedVariantKeys.includes(image.variantKey)
              }
              image={image}
              isFirst={index === 0}
              isLast={index === images.length - 1}
              key={image.key}
              label={`image ${index + 1}`}
              onMove={(by) => move(index, by)}
              onOpen={() => setOpenKey(image.key)}
              onPrimary={() =>
                setImages(
                  images.map((row) => ({
                    ...row,
                    is_primary: row.key === image.key,
                  })),
                )
              }
              onRemove={() => handleRemove(image)}
              onRestore={() =>
                setImages(
                  images.map((row) =>
                    row.key === image.key ? { ...row, removed: false } : row,
                  ),
                )
              }
            />
          ))}
        </SimpleGrid>
      )}

      <Modal
        onClose={() => setOpenKey(null)}
        opened={open !== null}
        size="lg"
        title="Image"
      >
        {open ? (
          <Stack gap="md" p="md">
            <Picture height={PREVIEW_HEIGHT} image={open} width={1024} />
            <TextInput
              description="What the image shows, for screen readers and when it fails to load."
              label="Description"
              placeholder={defaultAltText(form.values.name, position(open))}
              value={open.alt_text}
              onChange={(event) =>
                patch(open.key, { alt_text: event.currentTarget.value })
              }
            />
            {open.id === null && variants.length > 1 ? (
              <Select
                allowDeselect={false}
                data={[
                  { value: WHOLE_PRODUCT, label: "The whole product" },
                  ...variants.map((variant) => ({
                    value: variant.key,
                    label: variantName(variant),
                  })),
                ]}
                description="Fixed once uploaded — to change it later, remove the image and add it again."
                label="Shows for"
                value={open.variantKey ?? WHOLE_PRODUCT}
                onChange={(value) =>
                  patch(open.key, {
                    variantKey: value && value !== WHOLE_PRODUCT ? value : null,
                  })
                }
              />
            ) : null}
            {open.id !== null ? (
              <Text c="dimmed" size="xs">
                {IMAGE_NO_REPLACE_NOTE}
              </Text>
            ) : null}
            <Group justify="flex-end">
              <Button onClick={() => setOpenKey(null)} size="sm">
                Done
              </Button>
            </Group>
          </Stack>
        ) : null}
      </Modal>
    </EditorCard>
  );
}

/**
 * A saved image goes through `AuthedImage` — a draft's bytes need the bearer
 * token a bare `<img>` cannot send, and the URL is passed exactly as the API
 * returned it. A staged one is a local object URL, which no server serves.
 */
function Picture({
  image,
  size,
  height,
  width,
}: {
  image: ImageDraft;
  size?: number;
  height?: number;
  width?: 320 | 1024;
}) {
  const alt = image.alt_text || "Product image";
  if (image.id !== null) {
    return (
      <AuthedImage
        alt={alt}
        height={height}
        productWidth={width ?? 320}
        size={size}
        src={image.url}
        unavailableLabel="Image unavailable"
        width={height ? "100%" : undefined}
      />
    );
  }
  return (
    <PreviewImage
      alt={alt}
      fit="contain"
      h={height ?? size}
      src={image.previewUrl}
      w={height ? "100%" : size}
    />
  );
}

interface ImageTileProps {
  image: ImageDraft;
  label: string;
  isFirst: boolean;
  isLast: boolean;
  goesWithVariant: boolean;
  disabled: boolean;
  onOpen: () => void;
  onPrimary: () => void;
  onRemove: () => void;
  onRestore: () => void;
  onMove: (by: -1 | 1) => void;
}

function ImageTile({
  image,
  label,
  isFirst,
  isLast,
  goesWithVariant,
  disabled,
  onOpen,
  onPrimary,
  onRemove,
  onRestore,
  onMove,
}: ImageTileProps) {
  if (image.removed) {
    return (
      <Card p="xs" radius="sm" withBorder>
        <Stack align="center" gap={6}>
          <Box opacity={0.35}>
            <Picture image={image} size={THUMB} />
          </Box>
          <Text c="dimmed" size="xs" ta="center">
            Removed when you save
          </Text>
          <Button
            disabled={disabled}
            onClick={onRestore}
            size="compact-xs"
            variant="default"
          >
            Undo
          </Button>
        </Stack>
      </Card>
    );
  }

  return (
    <Card p="xs" radius="sm" withBorder>
      <Stack align="center" gap={6}>
        <UnstyledButton
          aria-label={`Open ${label}`}
          disabled={disabled}
          onClick={onOpen}
        >
          <Picture image={image} size={THUMB} />
        </UnstyledButton>
        <Group gap={4} justify="center" mih={20}>
          {image.is_primary ? <Badge color="gray">Primary</Badge> : null}
          {image.id === null ? (
            <Badge color="ink" variant="light">
              Not uploaded
            </Badge>
          ) : null}
        </Group>
        {goesWithVariant ? (
          <Text c="dimmed" size="xs" ta="center">
            Deleted with its variant
          </Text>
        ) : null}
        <Group gap={2} justify="center" wrap="nowrap">
          <ActionIcon
            aria-label={`Make ${label} the primary image`}
            aria-pressed={image.is_primary}
            color="gray"
            disabled={disabled || image.is_primary}
            onClick={onPrimary}
            size="sm"
            variant="subtle"
          >
            <StarIcon
              size={14}
              weight={image.is_primary ? "fill" : "regular"}
            />
          </ActionIcon>
          <MoveButtons
            disableDown={isLast}
            disableUp={isFirst}
            itemLabel={label}
            pending={disabled}
            onDown={() => onMove(1)}
            onUp={() => onMove(-1)}
          />
          <ActionIcon
            aria-label={`Remove ${label}`}
            color="gray"
            disabled={disabled}
            onClick={onRemove}
            size="sm"
            variant="subtle"
          >
            <XIcon size={14} />
          </ActionIcon>
        </Group>
      </Stack>
    </Card>
  );
}
