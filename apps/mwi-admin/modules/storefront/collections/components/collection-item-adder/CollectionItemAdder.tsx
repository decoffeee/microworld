"use client";

import { useState } from "react";

import { Text } from "@peppermint/ui";

import { ProductPicker } from "@/components";

import {
  ALREADY_IN_MESSAGE,
  ITEMS_CAP,
  collectionsErrorCode,
} from "../../collections.constants";
import { useAddCollectionItem } from "../../collections.hooks";
import type { CollectionItemAdderProps } from "./CollectionItemAdder.types";

/**
 * Add one product, inline — picking it **is** adding it; there is no second
 * button. A product is in a collection once: a 409 from a race (someone added
 * it a moment ago) reads "Already in this collection" under the picker, not as
 * a toast. Every other failure toasts from the hook.
 *
 * The picker is keyed so it empties after each add, and already-added products
 * are left out of its hits.
 */
export function CollectionItemAdder({
  collectionId,
  excludeIds,
  full,
}: CollectionItemAdderProps) {
  const add = useAddCollectionItem(collectionId);
  const [pickerKey, setPickerKey] = useState(0);
  const [duplicate, setDuplicate] = useState(false);

  const handleChange = (id: string | null) => {
    setDuplicate(false);
    if (!id) return;
    add.mutate(id, {
      onError: (error) =>
        setDuplicate(
          collectionsErrorCode(error) === "CONTENT_COLLECTION_ITEM_DUPLICATE",
        ),
      onSettled: () => setPickerKey((key) => key + 1),
    });
  };

  if (full) {
    return (
      <Text c="dimmed" size="sm">
        This collection holds {ITEMS_CAP} products, the most it can. Remove one
        to add another.
      </Text>
    );
  }

  return (
    <ProductPicker
      key={pickerKey}
      description="Any status — a draft stays hidden on the storefront until it is published."
      disabled={add.isPending}
      error={duplicate ? ALREADY_IN_MESSAGE : undefined}
      excludeIds={excludeIds}
      label="Add a product"
      onChange={handleChange}
      value={null}
    />
  );
}
