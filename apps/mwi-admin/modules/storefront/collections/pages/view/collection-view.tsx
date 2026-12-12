"use client";

import { useParams } from "next/navigation";

import { ModuleErrorBoundary } from "@peppermint/admin";
import { Stack, VisuallyHidden } from "@peppermint/ui";

import { useRefetchAtWindowEdges } from "@/components";
import { getApiErrorMessage } from "@/lib/api";

import { collectionsErrorCode } from "../../collections.constants";
import {
  UnsavedSectionsContext,
  useUnsavedSectionsRegistry,
} from "../../collections.context";
import { useCollection } from "../../collections.hooks";
import { collectionKeys } from "../../collections.keys";
import { liveStateInput } from "../../collections.utils";
import { CollectionDetailsSection } from "../../components/collection-details-section";
import { CollectionHeader } from "../../components/collection-header";
import { CollectionImagesSection } from "../../components/collection-images-section";
import { CollectionItemsSection } from "../../components/collection-items-section";
import { CollectionScheduleSection } from "../../components/collection-schedule-section";
import {
  CollectionFailure,
  CollectionLoading,
  CollectionNotFound,
} from "../../components/collection-states";

/**
 * `/storefront/collections/[id]` — the collection's workbench. No `FormShell`:
 * Details and Schedule each save their own `PATCH`, the products table writes
 * per action and the images per file, so one footer would promise a single save
 * the API cannot honour.
 *
 * Sections run in the order the work happens: products first, then the words,
 * the window, the images.
 */
export function ModuleCollectionView() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const {
    data: collection,
    isLoading,
    isError,
    error,
    refetch,
  } = useCollection(id);
  const unsaved = useUnsavedSectionsRegistry();
  useRefetchAtWindowEdges(
    collection ? [liveStateInput(collection)] : [],
    collectionKeys.detail(id),
  );

  // A failed *background* refetch keeps the page on screen; only a record that
  // never arrived gets a state of its own.
  if (!collection) {
    if (isLoading) return <CollectionLoading />;
    if (isError && collectionsErrorCode(error) !== "NOT_FOUND") {
      return (
        <CollectionFailure
          message={getApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      );
    }
    return <CollectionNotFound />;
  }

  return (
    <ModuleErrorBoundary moduleName="Collection" resetKeys={[id]}>
      <UnsavedSectionsContext value={unsaved}>
        <VisuallyHidden component="h1">{collection.card_title}</VisuallyHidden>
        <Stack gap="xl" p="lg">
          <CollectionHeader collection={collection} />
          <CollectionItemsSection collectionId={collection.id} />
          <CollectionDetailsSection collection={collection} />
          <CollectionScheduleSection collection={collection} />
          <CollectionImagesSection collection={collection} />
        </Stack>
      </UnsavedSectionsContext>
    </ModuleErrorBoundary>
  );
}

export default ModuleCollectionView;
