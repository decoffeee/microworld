"use client";

import { useFormInstance } from "@peppermint/admin";
import { Anchor, Group, TextInput } from "@peppermint/ui";

import { slugify } from "@/modules/catalogue/taxonomy";

import { SLUG_DESCRIPTION } from "../../products.constants";
import type { SlugFieldProps } from "./SlugField.types";

/**
 * A slug, with a one-press derivation from the name — the same control as
 * taxonomy's `SlugField`, reusing its exported `slugify` rather than
 * reimplementing it. See that component's docblock for the full "why a
 * button, not an `onChange`" reasoning; `inventory` §3 is the same rule here
 * (`slug` is client-supplied, never generated).
 */
export function SlugField({
  sourceField,
  name = "slug",
  disabled,
}: SlugFieldProps) {
  const { form } = useFormInstance<Record<string, unknown>>();

  const source = form.values[sourceField];
  const current = form.values[name];
  const suggestion = typeof source === "string" ? slugify(source) : "";
  const canDerive = Boolean(suggestion) && suggestion !== current;

  return (
    <TextInput
      description={SLUG_DESCRIPTION}
      disabled={disabled}
      label={
        <Group gap="xs" justify="space-between" w="100%" wrap="nowrap">
          <span>Slug</span>
          {canDerive && !disabled ? (
            <Anchor
              component="button"
              fw={400}
              onClick={(event) => {
                event.preventDefault();
                form.setFieldValue(name, suggestion);
              }}
              size="xs"
              type="button"
            >
              Derive from name
            </Anchor>
          ) : null}
        </Group>
      }
      placeholder={suggestion || "gaming-laptops"}
      {...form.getInputProps(name)}
    />
  );
}
