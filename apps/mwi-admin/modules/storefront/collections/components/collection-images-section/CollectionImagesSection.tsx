"use client";

import { FormSection } from "@peppermint/admin";
import { Group } from "@peppermint/ui";

import { MediaSlot } from "@/components";

import {
  CARD_IMAGE_NOTE,
  HEADER_IMAGE_NOTE,
} from "../../collections.constants";
import {
  useRemoveCollectionImage,
  useUploadCollectionImage,
} from "../../collections.hooks";
import type { CollectionImageField } from "../../collections.types";
import type { CollectionImagesSectionProps } from "./CollectionImagesSection.types";

/**
 * Header and card images. **Each upload or removal is its own `PATCH`** — the
 * API refuses two files in one request — and images are only ever set here, on
 * the saved record, never on `/new`.
 */
export function CollectionImagesSection({
  collection,
}: CollectionImagesSectionProps) {
  const upload = useUploadCollectionImage(collection.id);
  const remove = useRemoveCollectionImage(collection.id);

  const anyPending = upload.isPending || remove.isPending;
  const pendingField: CollectionImageField | undefined = upload.isPending
    ? upload.variables?.field
    : remove.variables;

  const slotProps = (field: CollectionImageField) => ({
    disabled: anyPending,
    pending: anyPending && pendingField === field,
    onUpload: (file: File) => upload.mutate({ field, file }),
    onRemove: () => remove.mutate(field),
  });

  return (
    <FormSection
      description="Shoppers see these on the home card and at the top of the collection's page."
      title="Images"
    >
      <Group align="flex-start" gap="xl">
        <MediaSlot
          description={HEADER_IMAGE_NOTE}
          fit="cover"
          label="Header image"
          previewHeight={80}
          previewWidth={320}
          url={collection.header_image_url}
          {...slotProps("header_image")}
        />
        <MediaSlot
          description={CARD_IMAGE_NOTE}
          fit="cover"
          label="Card image"
          previewHeight={150}
          previewWidth={240}
          url={collection.card_image_url}
          {...slotProps("card_image")}
        />
      </Group>
    </FormSection>
  );
}
