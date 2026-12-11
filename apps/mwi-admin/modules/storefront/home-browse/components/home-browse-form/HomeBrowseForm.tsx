"use client";

import { useEffect } from "react";

import { FormWrapper, type ModalFormComponentProps } from "@peppermint/admin";

import { useHomeBrowseContext } from "../../home-browse.context";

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
 * only hands the values over; refusals come back through the context. A form
 * opening clears the last refusal, so it never greets a new form or another
 * record's edit; a refused form stays mounted and keeps showing it.
 */
export function HomeBrowseForm({
  initialValues,
  onSubmit,
  isLoading,
}: ModalFormComponentProps<HomeSectionAdmin, HomeSectionFormValues>) {
  const { clearServerErrors } = useHomeBrowseContext();
  useEffect(() => clearServerErrors(), [clearServerErrors]);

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
        currentCategory={initialValues?.category}
        editingId={initialValues?.id}
        isLoading={isLoading}
      />
    </FormWrapper>
  );
}
