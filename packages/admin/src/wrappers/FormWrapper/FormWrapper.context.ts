"use client";

import { createContext, useContext } from "react";
import type {
  FormInstanceContextValue,
  FormControlsContextValue,
  FormValues,
} from "./FormWrapper.types.js";

// Held at the base FormValues instantiation — FormWrapper widens its own
// typed instance to this on the way in, useFormInstance<T>() narrows on the way out.
export const FormInstanceContext =
  createContext<FormInstanceContextValue<FormValues> | null>(null);
FormInstanceContext.displayName = "FormInstanceContext";

export const FormControlsContext =
  createContext<FormControlsContextValue | null>(null);
FormControlsContext.displayName = "FormControlsContext";

export function useFormInstanceContext<
  T extends FormValues,
>(): FormInstanceContextValue<T> {
  const ctx = useContext(FormInstanceContext);
  if (!ctx)
    throw new Error("useFormInstance must be used inside <FormWrapper>");
  return ctx as FormInstanceContextValue<T>;
}

export function useFormControlsContext(): FormControlsContextValue {
  const ctx = useContext(FormControlsContext);
  if (!ctx)
    throw new Error("useFormControls must be used inside <FormWrapper>");
  return ctx;
}
