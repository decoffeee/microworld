"use client";

import { Group, Text } from "@peppermint/ui";
import { EyeSlashIcon } from "@peppermint/ui/icons";

import type { RedactedFieldProps } from "./redacted-field.types";

/**
 * One field of a complainant's identity, which may be redacted.
 *
 * **The question:** is this blank because there is nothing, or because I am not
 * allowed to see it?
 *
 * Those two are completely different facts and the wireframes are emphatic that
 * conflating them is the failure mode. A confidential complainant with a phone
 * number on file and a genuinely anonymous one both render an empty value; only
 * this component's wording tells them apart.
 *
 * ## "Redacted" is not "you lack permission"
 *
 * The tone here is deliberately flat. A confidential identity is redacted **on
 * every read, for administrators too** — it is the system working as designed,
 * not this operator being distrusted. So the treatment is a dimmed line with a
 * quiet icon, not a red warning: nothing has gone wrong, and dressing it as a
 * denial teaches operators that half the records are broken.
 *
 * Revealing is an administrator act, taken in the console, and it is recorded.
 * There is no control here — not a disabled one either, because probing an
 * identity reveal is itself an audited event.
 */
export function RedactedField({
  label,
  value,
  isRedacted,
  emptyLabel = "Not recorded",
  render,
}: RedactedFieldProps) {
  const body = (() => {
    if (isRedacted) {
      return (
        <Group gap={6} wrap="nowrap">
          <EyeSlashIcon aria-hidden size={13} />
          <Text c="dimmed" fs="italic" size="sm">
            Redacted
          </Text>
        </Group>
      );
    }

    if (!value) {
      return (
        <Text c="dimmed" size="sm">
          {emptyLabel}
        </Text>
      );
    }

    return render ? render(value) : <Text size="sm">{value}</Text>;
  })();

  return (
    <div>
      <Text c="dimmed" size="xs">
        {label}
      </Text>
      {body}
    </div>
  );
}
