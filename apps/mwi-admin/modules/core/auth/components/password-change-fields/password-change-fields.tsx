"use client";

import type { KeyboardEvent } from "react";

import { useFormControls, useFormInstance } from "@peppermint/admin";
import { Button, List, PasswordInput, Stack } from "@peppermint/ui";

import type { PasswordChangeValues } from "../../auth.types";
import { RefusalAlert } from "../refusal-alert";
import type { PasswordChangeFieldsProps } from "./password-change-fields.types";

const FIELD_SIZE = "md";

/**
 * Change a password — the same three fields on the forced gate and on
 * `/security`.
 *
 * ## The third field is not a redundancy
 *
 * The endpoint takes two. `confirm_password` is **never sent**, and it exists
 * because of what success does: §7 says a successful change **revokes every
 * session, including the current one**. So the next thing that happens is a
 * redirect to the door — where a mistyped new password, which the person cannot
 * see and never typed twice, has locked them out of their own account with no
 * way back except asking the owner.
 *
 * The server cannot catch that; it has nothing to compare against. This is the
 * only place it can be caught, which is why the field is here rather than
 * trimmed as duplication.
 *
 * ## No strength meter
 *
 * The rules are Django's — min length 12, common-password, numeric-similarity —
 * and §9 says the message text *"is returned in `error.details.new_password`
 * rather than enumerated"*. A meter would have to guess at them, and a meter
 * that says "strong" about a password the server then rejects is worse than no
 * meter. The server's own messages are rendered instead, as a list, because a
 * password can fail several validators at once.
 *
 * `autoComplete="new-password"` on both new-password fields is what makes a
 * password manager offer to generate one — which is a better answer to strength
 * than anything this component could draw.
 *
 * ### Output contract
 *
 * Loading is the submit button's. Request-failed is the alert plus, for a weak
 * password, the server's list under the field. Every other state is N/A.
 */
export function PasswordChangeFields({
  refusal,
  strengthErrors,
  submitLabel = "Change password",
}: PasswordChangeFieldsProps) {
  const { form } = useFormInstance<PasswordChangeValues>();
  const { handleSubmit, isLoading } = useFormControls();

  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") handleSubmit();
  };

  return (
    <Stack gap="md">
      <PasswordInput
        autoComplete="current-password"
        autoFocus
        label="Current password"
        onKeyDown={submitOnEnter}
        size={FIELD_SIZE}
        {...form.getInputProps("current_password")}
      />

      <Stack gap={4}>
        <PasswordInput
          autoComplete="new-password"
          label="New password"
          onKeyDown={submitOnEnter}
          size={FIELD_SIZE}
          {...form.getInputProps("new_password")}
          // The server's list replaces the field's own error when present: two
          // messages about one field, in two places, is one too many.
          error={
            strengthErrors?.length
              ? undefined
              : form.getInputProps("new_password").error
          }
        />

        {/* The server's words, unedited. A list because several validators can
            fail at once, and a joined sentence would read as one long rule. */}
        {strengthErrors?.length ? (
          <List c="red" size="xs" spacing={2} withPadding>
            {strengthErrors.map((message) => (
              <List.Item key={message}>{message}</List.Item>
            ))}
          </List>
        ) : null}
      </Stack>

      <PasswordInput
        autoComplete="new-password"
        label="New password again"
        onKeyDown={submitOnEnter}
        size={FIELD_SIZE}
        {...form.getInputProps("confirm_password")}
      />

      <Button
        fullWidth
        loading={isLoading}
        onClick={() => handleSubmit()}
        size={FIELD_SIZE}
        type="button"
      >
        {submitLabel}
      </Button>

      <RefusalAlert message={refusal} />
    </Stack>
  );
}
