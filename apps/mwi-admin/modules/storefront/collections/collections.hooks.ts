"use client";

import { useCallback, useRef } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAppMutation } from "@peppermint/admin";
import { notifications } from "@peppermint/ui";

import { useMovePosition } from "@/lib/positions";

import * as api from "./collections.api";
import {
  PUBLISH_DELAY_NOTE,
  SLUG_TAKEN_MESSAGE,
  collectionsErrorCode,
  collectionsErrorDetails,
} from "./collections.constants";
import {
  collectionItemsKey,
  collectionKeys,
  collectionOrderKey,
} from "./collections.keys";
import type {
  CollectionImageField,
  CollectionRow,
  FieldErrorSetter,
} from "./collections.types";
import { collectionsRefusalFor, fieldErrorEntries } from "./collections.utils";

/**
 * Collections' data layer.
 *
 * Every `FormWrapper`-submitted write (create, Details, Schedule) calls
 * `collections.api.ts` directly inside `finalSubmitFn` — that already owns the
 * failure message, and an always-notifying `useAppMutation` inside it would
 * show the error twice. What is here is what no form owns: queries, the row and
 * header acts, the items table and the two images.
 */

/** The record changed — its detail (and so its items), and every list. */
function recordKeys(id: string) {
  return [collectionKeys.detail(id), collectionKeys.lists()];
}

// ─── Server messages on form fields ──────────────────────────────────────────

/**
 * Lets a `finalSubmitFn` — which runs outside the form — put the server's
 * answer on the field it is about. `register` goes to `FormErrorBridge`
 * (inside the `FormWrapper`); `apply(error)` is called from the catch.
 *
 * `CONTENT_COLLECTION_SLUG_TAKEN` → the slug field; `…_WINDOW_INVALID` → the
 * end of the window; `VALIDATION_ERROR` → every field `details` names.
 */
export function useServerFieldErrors() {
  const setterRef = useRef<FieldErrorSetter | null>(null);

  const register = useCallback((setter: FieldErrorSetter) => {
    setterRef.current = setter;
  }, []);

  const apply = useCallback((error: unknown) => {
    const set = setterRef.current;
    if (!set) return;
    const code = collectionsErrorCode(error);
    if (code === "CONTENT_COLLECTION_SLUG_TAKEN") {
      set("slug", SLUG_TAKEN_MESSAGE);
    } else if (code === "CONTENT_COLLECTION_WINDOW_INVALID") {
      set("shows_until", "The end must be after the start.");
    } else if (code === "VALIDATION_ERROR") {
      for (const [field, message] of fieldErrorEntries(
        collectionsErrorDetails(error),
      )) {
        set(field, message);
      }
    }
  }, []);

  return { register, apply };
}

// ─── Queries ─────────────────────────────────────────────────────────────────

/** The complete list in server order — the base the ↑/↓ moves are planned on. */
export function useAllCollections() {
  return useQuery({
    queryKey: collectionOrderKey,
    queryFn: api.listAllCollections,
  });
}

export function useCollection(id: string) {
  return useQuery({
    queryKey: collectionKeys.detail(id),
    queryFn: () => api.getCollection(id),
    // A deleted or malformed id will not come back — show "not found" at once.
    retry: (count, error) =>
      collectionsErrorCode(error) !== "NOT_FOUND" && count < 2,
  });
}

export function useCollectionItems(id: string) {
  return useQuery({
    queryKey: collectionItemsKey(id),
    queryFn: () => api.listCollectionItems(id),
  });
}

// ─── The list, and the header's acts ─────────────────────────────────────────

/** Moves one collection a place, against the full list (`lib/positions.ts`). */
export function useMoveCollection(rows: CollectionRow[]) {
  return useMovePosition({
    rows,
    patchPosition: (id, position) => api.updateCollection(id, { position }),
    invalidateKeys: [collectionKeys.lists()],
  });
}

/** Publish / Unpublish — id-per-call, so one instance serves every row. */
export function useSetCollectionPublished() {
  return useAppMutation({
    mutationFn: (input: { id: string; is_published: boolean }) =>
      api.updateCollection(input.id, { is_published: input.is_published }),
    successMessage: (_collection, input) =>
      `${input.is_published ? "Published" : "Unpublished"}. ${PUBLISH_DELAY_NOTE}`,
    errorMessage: collectionsRefusalFor,
    invalidateKeys: [collectionKeys.lists(), collectionKeys.details()],
  });
}

export function useDeleteCollection() {
  return useAppMutation({
    mutationFn: (id: string) => api.removeCollection(id),
    successMessage: "Collection deleted.",
    errorMessage: collectionsRefusalFor,
    invalidateKeys: [collectionKeys.lists()],
  });
}

// ─── Items ───────────────────────────────────────────────────────────────────

/**
 * Adds one product. A duplicate (409) is **not** a toast — the picker says
 * "Already in this collection" inline — so this is a plain mutation that
 * notifies for every other failure itself.
 */
export function useAddCollectionItem(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (product: string) => api.addCollectionItem(id, product),
    onSuccess: async () => {
      await Promise.all(
        recordKeys(id).map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
    onError: (error) => {
      if (collectionsErrorCode(error) === "CONTENT_COLLECTION_ITEM_DUPLICATE") {
        // Someone else added it first — show them the list as it is now.
        void queryClient.invalidateQueries({
          queryKey: collectionItemsKey(id),
        });
        return;
      }
      notifications.show({
        color: "red",
        title: "Couldn't add the product",
        message: collectionsRefusalFor(error),
      });
    },
  });
}

export function useRemoveCollectionItem(id: string) {
  return useAppMutation({
    mutationFn: (itemId: string) => api.removeCollectionItem(id, itemId),
    successMessage: "Removed from the collection.",
    errorMessage: collectionsRefusalFor,
    invalidateKeys: recordKeys(id),
  });
}

/**
 * One `PUT` carrying every id. The answer is the renumbered list, so it goes
 * straight into the cache; on any failure — `ORDER_INVALID` included — the
 * list is refetched so the screen shows what the server holds.
 */
export function useReorderCollectionItems(id: string) {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (ids: string[]) => api.reorderCollectionItems(id, ids),
    errorMessage: collectionsRefusalFor,
    onSuccess: (items) => {
      queryClient.setQueryData(collectionItemsKey(id), items);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: collectionItemsKey(id) });
    },
  });
}

// ─── Images — one file per request ───────────────────────────────────────────

export function useUploadCollectionImage(id: string) {
  return useAppMutation({
    mutationFn: (input: { field: CollectionImageField; file: File }) =>
      api.uploadCollectionImage(id, input.field, input.file),
    successMessage: "Image saved.",
    errorMessage: collectionsRefusalFor,
    invalidateKeys: recordKeys(id),
  });
}

export function useRemoveCollectionImage(id: string) {
  return useAppMutation({
    mutationFn: (field: CollectionImageField) =>
      api.removeCollectionImage(id, field),
    successMessage: "Image removed.",
    errorMessage: collectionsRefusalFor,
    invalidateKeys: recordKeys(id),
  });
}
