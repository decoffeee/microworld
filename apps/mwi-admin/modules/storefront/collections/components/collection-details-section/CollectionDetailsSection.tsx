"use client";

import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { FormSection, FormWrapper } from "@peppermint/admin";
import { Stack, notifications } from "@peppermint/ui";

import * as api from "../../collections.api";
import { useServerFieldErrors } from "../../collections.hooks";
import { collectionKeys } from "../../collections.keys";
import { confirmLiveSlugChange } from "../../collections.modals";
import { collectionDetailsSchema } from "../../collections.schema";
import type {
  CollectionDetailsFormValues,
  CollectionRow,
} from "../../collections.types";
import {
  collectionsRefusalFor,
  isSlugChangedWhilePublished,
  toDetailsPayload,
  toDetailsValues,
} from "../../collections.utils";
import { CollectionFormFields } from "../collection-form-fields";
import { CollectionSaveBar } from "../collection-save-bar";
import { DirtyReporter } from "../dirty-reporter";
import { FormErrorBridge } from "../form-error-bridge";
import type { CollectionDetailsSectionProps } from "./CollectionDetailsSection.types";

/**
 * The `/new` fields, editable on the saved record.
 *
 * **The form is keyed on the server's values plus a save counter.** `initial` is
 * read once at mount, so a save must remount it for the response to become the
 * new baseline — and an image upload, which also moves `updated_at`, must *not*
 * remount it and throw away what is being typed. Keying on the values (not the
 * timestamp) does both; the counter covers a save the server normalised back to
 * the same text.
 */
export function CollectionDetailsSection({
  collection,
}: CollectionDetailsSectionProps) {
  const initial = toDetailsValues(collection);
  const [saves, setSaves] = useState(0);
  const fieldErrors = useServerFieldErrors();
  const save = useSaveDetails(collection, fieldErrors.apply, () =>
    setSaves((count) => count + 1),
  );

  return (
    <FormSection
      description="Words and colours on the home card and the collection's page."
      title="Details"
    >
      <FormWrapper<CollectionDetailsFormValues>
        key={`${JSON.stringify(initial)}:${saves}`}
        hasDirtCheck
        finalSubmitFn={save}
        initial={initial}
        validation={[collectionDetailsSchema]}
      >
        <FormErrorBridge onReady={fieldErrors.register} />
        <DirtyReporter section="Details" />
        <Stack gap="md">
          <CollectionFormFields
            published={collection.is_published}
            savedSlug={collection.slug}
          />
          <CollectionSaveBar label="Save details" />
        </Stack>
      </FormWrapper>
    </FormSection>
  );
}

/**
 * The submit: confirm a live slug change, `PATCH`, refresh, say so. Calls the
 * API directly — `FormWrapper` already owns the failure notification.
 */
function useSaveDetails(
  collection: CollectionRow,
  applyError: (error: unknown) => void,
  onSaved: () => void,
) {
  const queryClient = useQueryClient();

  return async (values: CollectionDetailsFormValues) => {
    if (isSlugChangedWhilePublished(collection, values)) {
      const confirmed = await confirmLiveSlugChange({
        from: collection.slug,
        to: values.slug.trim().toLowerCase(),
      });
      if (!confirmed) {
        return {
          ok: false,
          message: "Nothing was saved — the slug is unchanged.",
        };
      }
    }

    try {
      await api.updateCollection(collection.id, toDetailsPayload(values));
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: collectionKeys.detail(collection.id),
        }),
        queryClient.invalidateQueries({ queryKey: collectionKeys.lists() }),
      ]);
      notifications.show({
        color: "ink",
        title: "Saved",
        message: "Details saved.",
      });
      onSaved();
      return { ok: true };
    } catch (error) {
      applyError(error);
      return { ok: false, message: collectionsRefusalFor(error) };
    }
  };
}
