"use client";

import { FormSection } from "@peppermint/admin";
import { Button, Group, Skeleton, Stack, Text } from "@peppermint/ui";

import { getApiErrorMessage } from "@/lib/api";

import { ITEMS_CAP } from "../../collections.constants";
import {
  useCollectionItems,
  useRemoveCollectionItem,
  useReorderCollectionItems,
} from "../../collections.hooks";
import type { CollectionItem, MoveDirection } from "../../collections.types";
import { isItemsFull, moveId } from "../../collections.utils";
import { CollectionItemAdder } from "../collection-item-adder";
import { CollectionItemsTable } from "../collection-items-table";
import type { CollectionItemsSectionProps } from "./CollectionItemsSection.types";

/**
 * The collection's products — the page's primary work, so it comes first.
 *
 * **One request per reorder.** A move builds the whole new order and sends it
 * as a single `PUT …/items/order/`; the answer replaces the cached list. If
 * another admin changed the list meanwhile the server refuses
 * (`ORDER_INVALID`), and the hook refetches and says so.
 */
export function CollectionItemsSection({
  collectionId,
}: CollectionItemsSectionProps) {
  const {
    data: items,
    isLoading,
    isError,
    error,
    refetch,
  } = useCollectionItems(collectionId);
  const reorder = useReorderCollectionItems(collectionId);
  const remove = useRemoveCollectionItem(collectionId);

  const current = items ?? [];
  const pending = reorder.isPending || remove.isPending;

  const handleMove = (index: number, direction: MoveDirection) => {
    reorder.mutate(
      moveId(
        current.map((item) => item.id),
        index,
        direction,
      ),
    );
  };

  const handleRemove = (item: CollectionItem) => remove.mutate(item.id);

  const renderList = () => {
    if (isLoading) return <Skeleton aria-busy height={140} />;
    if (isError) {
      return (
        <Stack align="flex-start" gap="xs">
          <Text size="sm">
            Couldn&apos;t load the products. {getApiErrorMessage(error)}
          </Text>
          <Button onClick={() => refetch()} size="xs">
            Retry
          </Button>
        </Stack>
      );
    }
    if (current.length === 0) {
      return (
        <Text c="dimmed" size="sm">
          No products yet. Add the first one below — the collection stays off
          the home page until it has a product the storefront shows.
        </Text>
      );
    }
    return (
      <CollectionItemsTable
        items={current}
        onMove={handleMove}
        onRemove={handleRemove}
        pending={pending}
      />
    );
  };

  return (
    <FormSection
      action={
        <Text c="dimmed" size="sm">
          {current.length} / {ITEMS_CAP}
        </Text>
      }
      description="Shoppers see these in this order. Draft products stay hidden until they are published."
      title="Products"
    >
      <Stack gap="md">
        {renderList()}

        <Group>
          <CollectionItemAdder
            collectionId={collectionId}
            excludeIds={current.map((item) => item.product.id)}
            full={isItemsFull(current.length)}
          />
        </Group>
      </Stack>
    </FormSection>
  );
}
