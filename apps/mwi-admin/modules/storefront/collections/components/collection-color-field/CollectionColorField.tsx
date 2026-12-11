"use client";

import { useFormInstance } from "@peppermint/admin";
import { CloseButton, ColorInput } from "@peppermint/ui";

import type { CollectionDetailsFormValues } from "../../collections.types";
import type { CollectionColorFieldProps } from "./CollectionColorField.types";

/**
 * A `#RRGGBB` colour that can also be nothing.
 *
 * `""` means "the storefront default", and the API wants exactly that — `null`
 * on a colour is a 400. `ColorInput` has no clear control of its own, so the
 * right slot carries one while a colour is set. `fixOnBlur` is off: with it on,
 * clearing the text snaps back to the last colour, which makes "no colour"
 * impossible to type; the schema catches a half-typed value instead.
 */
export function CollectionColorField({
  name,
  label,
  description,
  disabled,
}: CollectionColorFieldProps) {
  const { form } = useFormInstance<CollectionDetailsFormValues>();
  const value = form.values[name];

  return (
    <ColorInput
      description={description}
      disabled={disabled}
      fixOnBlur={false}
      format="hex"
      label={label}
      placeholder="Storefront default"
      rightSection={
        value ? (
          <CloseButton
            aria-label={`Clear ${label.toLowerCase()}`}
            onClick={() => form.setFieldValue(name, "")}
            size="sm"
          />
        ) : undefined
      }
      withEyeDropper={false}
      {...form.getInputProps(name)}
    />
  );
}
