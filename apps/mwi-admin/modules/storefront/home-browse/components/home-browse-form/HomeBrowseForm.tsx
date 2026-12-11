"use client";

import { FormWrapper, type ModalFormComponentProps } from "@peppermint/admin";

import { homeSectionSchema } from "../../home-browse.schema";
import type {
  HomeSectionAdmin,
  HomeSectionFormValues,
} from "../../home-browse.types";
import { toHomeSectionFormValues } from "../../home-browse.utils";
import { HomeBrowseFormFields } from "./HomeBrowseFormFields";

/**
 * The modal form for a Browse section — pin and edit are the same form.
 *
 * Module scope, never an inline arrow: the shell remounts a form whose
 * component identity changes. The shell owns the request, so `finalSubmitFn`
 * only hands the values over; refusals come back through the context.
 */
export function HomeBrowseForm({
  initialValues,
  onSubmit,
  isLoading,
}: ModalFormComponentProps<HomeSectionAdmin, HomeSectionFormValues>) {
  return (
    <FormWrapper<HomeSectionFormValues>
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
      initial={toHomeSectionFormValues(initialValues)}
      validation={[homeSectionSchema]}
    >
      <HomeBrowseFormFields
        editingId={initialValues?.id}
        isLoading={isLoading}
      />
    </FormWrapper>
  );
}
