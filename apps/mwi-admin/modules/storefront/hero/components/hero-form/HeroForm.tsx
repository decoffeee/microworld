"use client";

import { FormWrapper, type ModalFormComponentProps } from "@peppermint/admin";

import { heroSchema } from "../../hero.schema";
import type { HeroFormValues, HeroSlideAdmin } from "../../hero.types";
import { toHeroFormValues } from "../../hero.utils";
import { HeroFormFields } from "./HeroFormFields";

/**
 * The modal form for a hero slide — create and edit are the same form.
 *
 * Module scope, never an inline arrow: the shell remounts a form whose component
 * identity changes, and would lose what was typed.
 *
 * The shell owns the request, so `finalSubmitFn` only hands the values over.
 * What the server refuses comes back through `HeroContext.serverErrors`.
 */
export function HeroForm({
  initialValues,
  onSubmit,
  isLoading,
}: ModalFormComponentProps<HeroSlideAdmin, HeroFormValues>) {
  return (
    <FormWrapper<HeroFormValues>
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
      initial={toHeroFormValues(initialValues)}
      validation={[heroSchema]}
    >
      <HeroFormFields
        isLoading={isLoading}
        productName={initialValues?.product?.name}
      />
    </FormWrapper>
  );
}
