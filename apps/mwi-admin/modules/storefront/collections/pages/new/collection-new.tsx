"use client";

import { useRouter } from "next/navigation";

import { useQueryClient } from "@tanstack/react-query";

import { FormShell, FormWrapper, ModuleErrorBoundary } from "@peppermint/admin";
import { Box, VisuallyHidden, notifications } from "@peppermint/ui";

import { getApiErrorMessage } from "@/lib/api";

import * as api from "../../collections.api";
import { COLLECTIONS_BASE_PATH } from "../../collections.constants";
import { useServerFieldErrors } from "../../collections.hooks";
import { collectionKeys } from "../../collections.keys";
import { collectionDetailsSchema } from "../../collections.schema";
import type { CollectionDetailsFormValues } from "../../collections.types";
import { EMPTY_DETAILS, toDetailsPayload } from "../../collections.utils";
import { CollectionFormFields } from "../../components/collection-form-fields";
import { FormErrorBridge } from "../../components/form-error-bridge";

/**
 * `/storefront/collections/new` — the collection's own words and look. It is
 * created **unpublished, with no products and no images**; those, the window
 * and Publish live on the view page it lands on.
 */
export function ModuleCollectionNew() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const fieldErrors = useServerFieldErrors();

  const goToList = () => router.push(COLLECTIONS_BASE_PATH);

  return (
    <ModuleErrorBoundary moduleName="New collection">
      <VisuallyHidden component="h1">New collection</VisuallyHidden>
      {/* FormShell's fixed header / scrolling body / fixed footer needs a
          bounded flex column (`FormShell.md`). */}
      <Box
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          minHeight: 0,
        }}
      >
        <FormWrapper<CollectionDetailsFormValues>
          hasDirtCheck
          finalSubmitFn={async (values) => {
            try {
              const created = await api.createCollection(
                toDetailsPayload(values),
              );
              await queryClient.invalidateQueries({
                queryKey: collectionKeys.lists(),
              });
              notifications.show({
                color: "ink",
                title: "Collection created",
                message: `${created.card_title} is saved as a draft. Add products and images next.`,
              });
              router.push(`${COLLECTIONS_BASE_PATH}/${created.id}`);
              return { ok: true };
            } catch (error) {
              fieldErrors.apply(error);
              return { ok: false, message: getApiErrorMessage(error) };
            }
          }}
          initial={EMPTY_DETAILS}
          validation={[collectionDetailsSchema]}
        >
          <FormErrorBridge onReady={fieldErrors.register} />
          <FormShell
            description="Products, images and the schedule come after."
            submitLabel="Create collection"
            title="New collection"
            onBack={goToList}
            onCancel={goToList}
          >
            <CollectionFormFields grouped />
          </FormShell>
        </FormWrapper>
      </Box>
    </ModuleErrorBoundary>
  );
}

export default ModuleCollectionNew;
