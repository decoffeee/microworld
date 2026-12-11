"use client";

import { useEffect } from "react";

import { useFormInstance } from "@peppermint/admin";

import type { FormErrorBridgeProps } from "./FormErrorBridge.types";

/**
 * Hands the surrounding form's `setFieldError` to the page.
 *
 * A `finalSubmitFn` is written on the page, outside the `FormWrapper`, so it
 * cannot reach the form to say "that slug is taken" on the slug field. This
 * renders nothing; it only reports the setter after each render, and the page
 * calls it from its catch (`useServerFieldErrors`).
 */
export function FormErrorBridge({ onReady }: FormErrorBridgeProps) {
  const { form } = useFormInstance<Record<string, unknown>>();

  useEffect(() => {
    onReady((field, message) => form.setFieldError(field, message));
  });

  return null;
}
