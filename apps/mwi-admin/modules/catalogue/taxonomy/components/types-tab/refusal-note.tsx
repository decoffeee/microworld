"use client";

import { Alert } from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

/**
 * A failed write, said once, where the form is.
 *
 * `ModalTableShell` would carry this through `getErrorMessage`. The product-type
 * form is hand-rolled — because the list beside it is cards, not a table — so it
 * renders its own, and this keeps the two visually identical.
 */
export function RefusalNote({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <Alert
      color="red"
      icon={<WarningIcon size={16} />}
      p="xs"
      radius="sm"
      role="alert"
      styles={{ message: { fontSize: "var(--mantine-font-size-xs)" } }}
      variant="light"
    >
      {message}
    </Alert>
  );
}
