"use client";

import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { FormSection, FormWrapper, useFormControls } from "@peppermint/admin";
import { Stack, notifications } from "@peppermint/ui";

import { WindowFields } from "@/components";

import * as api from "../../collections.api";
import { SCHEDULE_HELP } from "../../collections.constants";
import { useServerFieldErrors } from "../../collections.hooks";
import { collectionKeys } from "../../collections.keys";
import { collectionScheduleSchema } from "../../collections.schema";
import type {
  CollectionRow,
  CollectionScheduleFormValues,
} from "../../collections.types";
import {
  collectionsRefusalFor,
  toSchedulePayload,
  toScheduleValues,
} from "../../collections.utils";
import { CollectionSaveBar } from "../collection-save-bar";
import { DirtyReporter } from "../dirty-reporter";
import { FormErrorBridge } from "../form-error-bridge";
import type { CollectionScheduleSectionProps } from "./CollectionScheduleSection.types";

/**
 * The window — when the storefront may show this collection. Both ends are
 * optional; `null` clears one. Picked and sent as Nepal time (`+05:45`).
 * Keyed like the Details form: remounted when the server's window changes or
 * after a save, never by an unrelated refetch.
 */
export function CollectionScheduleSection({
  collection,
}: CollectionScheduleSectionProps) {
  const initial = toScheduleValues(collection);
  const [saves, setSaves] = useState(0);
  const fieldErrors = useServerFieldErrors();
  const save = useSaveSchedule(collection, fieldErrors.apply, () =>
    setSaves((count) => count + 1),
  );

  return (
    <FormSection description={SCHEDULE_HELP} title="Schedule">
      <FormWrapper<CollectionScheduleFormValues>
        key={`${JSON.stringify(initial)}:${saves}`}
        hasDirtCheck
        finalSubmitFn={save}
        initial={initial}
        validation={[collectionScheduleSchema]}
      >
        <FormErrorBridge onReady={fieldErrors.register} />
        <DirtyReporter section="Schedule" />
        <Stack gap="md">
          <ScheduleFields />
          <CollectionSaveBar label="Save schedule" />
        </Stack>
      </FormWrapper>
    </FormSection>
  );
}

function ScheduleFields() {
  const { isLoading } = useFormControls();
  return <WindowFields disabled={isLoading} />;
}

function useSaveSchedule(
  collection: CollectionRow,
  applyError: (error: unknown) => void,
  onSaved: () => void,
) {
  const queryClient = useQueryClient();

  return async (values: CollectionScheduleFormValues) => {
    try {
      await api.updateCollection(collection.id, toSchedulePayload(values));
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: collectionKeys.detail(collection.id),
        }),
        queryClient.invalidateQueries({ queryKey: collectionKeys.lists() }),
      ]);
      notifications.show({
        color: "ink",
        title: "Saved",
        message: "Schedule saved.",
      });
      onSaved();
      return { ok: true };
    } catch (error) {
      applyError(error);
      return { ok: false, message: collectionsRefusalFor(error) };
    }
  };
}
