"use client";

import { useFormControls } from "@peppermint/admin";
import { Button, Group, Text } from "@peppermint/ui";

import type { CollectionSaveBarProps } from "./CollectionSaveBar.types";

/**
 * Save for a form that lives inside a page rather than in `FormShell`'s
 * footer. Dirty-aware: nothing to save until a value differs from the one the
 * server returned (`hasDirtCheck` on the wrapper compares against `initial`).
 */
export function CollectionSaveBar({ label }: CollectionSaveBarProps) {
  const { handleSubmit, isDirty, isLoading } = useFormControls();

  return (
    <Group gap="sm" justify="flex-end">
      {isDirty ? (
        <Text c="dimmed" size="xs">
          Unsaved changes
        </Text>
      ) : null}
      <Button
        disabled={!isDirty}
        loading={isLoading}
        onClick={handleSubmit}
        size="sm"
      >
        {label}
      </Button>
    </Group>
  );
}
