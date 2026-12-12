"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Anchor, Button, Group, Stack, Text, Title } from "@peppermint/ui";
import { ArrowLeftIcon } from "@peppermint/ui/icons";

import { LiveState } from "@/components";

import {
  COLLECTIONS_BASE_PATH,
  NOT_SHOWN_REASON,
  SLUG_PREFIX,
} from "../../collections.constants";
import { useUnsavedSections } from "../../collections.context";
import {
  useDeleteCollection,
  useSetCollectionPublished,
} from "../../collections.hooks";
import {
  openDeleteCollectionModal,
  openPublishCollectionModal,
} from "../../collections.modals";
import { liveStateInput, publishWindowSentence } from "../../collections.utils";
import type { CollectionHeaderProps } from "./CollectionHeader.types";

/**
 * Title, where it stands with shoppers, and the two acts on the whole record:
 * Publish / Unpublish (the primary one) and a quiet Delete.
 *
 * Publishing confirms with what the **saved** window will do, and waits while
 * Details or Schedule hold unsaved edits — publishing then would put the saved
 * version live, not the one on screen. Unpublishing is one press: it only ever
 * takes something off the storefront. Delete is permanent, so it confirms with
 * what goes with it, then returns to the list.
 */
export function CollectionHeader({ collection }: CollectionHeaderProps) {
  const router = useRouter();
  const setPublished = useSetCollectionPublished();
  const remove = useDeleteCollection();
  const { names: unsavedSections } = useUnsavedSections();
  const publishBlocked = !collection.is_published && unsavedSections.length > 0;

  const handlePublishToggle = () => {
    if (collection.is_published) {
      setPublished.mutate({ id: collection.id, is_published: false });
      return;
    }
    openPublishCollectionModal({
      name: collection.card_title,
      windowSentence: publishWindowSentence(collection),
      onConfirm: () =>
        setPublished.mutate({ id: collection.id, is_published: true }),
    });
  };

  const handleDelete = () =>
    openDeleteCollectionModal({
      name: collection.card_title,
      onConfirm: async () => {
        try {
          await remove.mutateAsync(collection.id);
          router.push(COLLECTIONS_BASE_PATH);
        } catch {
          // `useAppMutation` has already shown the failure; stay on the page.
        }
      },
    });

  return (
    <Stack gap="xs">
      <Anchor
        component={Link}
        href={COLLECTIONS_BASE_PATH}
        size="xs"
        style={{ alignItems: "center", display: "inline-flex", gap: 4 }}
      >
        <ArrowLeftIcon aria-hidden size={12} />
        All collections
      </Anchor>
      <Group justify="space-between" wrap="wrap">
        <Stack gap={2}>
          <Group gap="sm">
            <Title order={2} size="h3">
              {collection.card_title}
            </Title>
            <LiveState
              notShownReason={NOT_SHOWN_REASON}
              record={liveStateInput(collection)}
            />
          </Group>
          <Text c="dimmed" ff="var(--font-mono)" size="xs">
            {SLUG_PREFIX}
            {collection.slug}
          </Text>
        </Stack>
        <Group gap="xs">
          {publishBlocked ? (
            <Text c="dimmed" id="collection-publish-blocked" size="xs">
              Save or discard {unsavedSections.join(" and ")} first.
            </Text>
          ) : null}
          <Button
            aria-describedby={
              publishBlocked ? "collection-publish-blocked" : undefined
            }
            disabled={publishBlocked}
            loading={setPublished.isPending}
            onClick={handlePublishToggle}
            size="xs"
            variant={collection.is_published ? "light" : "filled"}
          >
            {collection.is_published ? "Unpublish" : "Publish"}
          </Button>
          <Button
            color="red"
            loading={remove.isPending}
            onClick={handleDelete}
            size="xs"
            variant="subtle"
          >
            Delete…
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}
