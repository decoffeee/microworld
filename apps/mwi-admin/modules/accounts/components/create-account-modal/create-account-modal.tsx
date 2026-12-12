"use client";

import { useState } from "react";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Button,
  Modal,
  notifications,
  PasswordInput,
  Select,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";

import { RefusalAlert } from "@/modules/core/auth";
import { fieldMessages } from "@/lib/types";

import {
  CREATE_ACCOUNT_PASSWORD_HELP,
  CREATE_ACCOUNT_TITLE,
  EMAIL_PENDING_HELP,
  EMAIL_TAKEN_MESSAGE,
  NO_REVEAL_NOTE,
  TEMP_PASSWORD_TITLE,
  accountsErrorCode,
  accountsErrorDetails,
} from "../../accounts.constants";
import { useCreateAccount } from "../../accounts.hooks";
import { accountKeys } from "../../accounts.keys";
import { createAccountSchema } from "../../accounts.schema";
import type { CreateAccountValues } from "../../accounts.types";
import { OneTimeReveal } from "../one-time-reveal";
import type { CreateAccountModalProps } from "./create-account-modal.types";

const EMPTY: CreateAccountValues = {
  username: "",
  authority_type: "admin",
  display_name: "",
  full_name: "",
  email: "",
  phone: "",
  password: "",
};

/**
 * `POST /auth/users/`, and the reveal that follows it.
 *
 * ## Two stages, one modal
 *
 * `authenticate` §4: `temporary_password` is present only when the server
 * generated it. So this modal has a second stage that only some submissions
 * reach — the form runs, and on success either the reveal takes over (a
 * generated password exists) or the modal closes outright (the operator
 * supplied their own, so there is nothing to show). The list does not
 * navigate away in either case: `finalSubmitFn` never routes, and closing is
 * the operator's own act, not a redirect.
 *
 * ## Why the reveal stage cannot be dismissed the ordinary way
 *
 * `closeOnClickOutside`/`closeOnEscape` are off and there is no header close
 * button once the reveal is showing — the same "backdrop click and escape do
 * not dismiss" rule `openReasonConfirmModal` uses for a consequential act,
 * borrowed here for a different reason: this is the *only* place the
 * temporary password will ever be visible, and an accidental Escape would
 * throw it away with no way back.
 *
 * ## Tier is shown, not chosen
 *
 * §4/§7: the only tier a superadmin may create is `"admin"`. The `Select`
 * below is disabled with that value pre-set — visible so the operator can
 * confirm what is about to be created, but not a control, because there is
 * nothing to choose.
 *
 * ### Output contract
 *
 * Loading is the submit button's own. Request-failed is `AUTH_USERNAME_TAKEN`
 * inline on `username`, `AUTH_PASSWORD_WEAK` as the server's list under
 * `password`, and everything else as `RefusalAlert`. Pending-mutation is the
 * submit button. Empty, no-results, permission-denied and archived are N/A —
 * this is a create form.
 */
export function CreateAccountModal({
  opened,
  onClose,
}: CreateAccountModalProps) {
  /**
   * Unmounted while closed, which is how the state resets.
   *
   * Every stage of this modal is local state — which stage is showing, the
   * revealed password, and three kinds of refusal — and reopening it must not
   * carry any of that over from the last account. The obvious way to write
   * that is an effect on `opened` that clears four `useState`s, and it is
   * wrong: `setState` inside an effect is what the cascading-renders rule
   * forbids, and React's own answer to "reset state when a prop changes" is to
   * let the component unmount instead.
   *
   * A closed Mantine `Modal` renders nothing anyway, so the only thing given
   * up here is the exit transition — on a panel that is dismissed by an
   * explicit acknowledgement, not by a stray click.
   *
   * The stage state cannot live below the `Modal` instead: the reveal stage
   * changes the `Modal`'s own props (no close button, no escape), so it has to
   * be known above it.
   */
  if (!opened) return null;

  return <CreateAccountForm onClose={onClose} />;
}

/** Only ever rendered while open, so the `Modal`s below are unconditionally so. */
function CreateAccountForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const createAccount = useCreateAccount();
  const [temporaryPassword, setTemporaryPassword] = useState<string>();
  const [usernameTaken, setUsernameTaken] = useState<string>();
  const [emailTaken, setEmailTaken] = useState<string>();
  const [passwordErrors, setPasswordErrors] = useState<string[]>();
  const [refusal, setRefusal] = useState<string>();

  const finishAndClose = () => {
    setTemporaryPassword(undefined);
    onClose();
  };

  if (temporaryPassword) {
    return (
      <Modal
        closeOnClickOutside={false}
        closeOnEscape={false}
        // Every ordinary way out is switched off above — this secret is shown
        // once and has to be acknowledged, not dismissed by a stray click. So
        // `onClose` should be unreachable; it is wired to `finishAndClose`
        // anyway, because Mantine requires it and because if anything ever does
        // close this modal, clearing the password is the one safe response.
        onClose={finishAndClose}
        opened
        title={TEMP_PASSWORD_TITLE}
        withCloseButton={false}
      >
        <Stack gap="md" p="md">
          <Text size="sm">
            The account was created. Give this password to them yourself.
          </Text>
          <OneTimeReveal onDone={finishAndClose} password={temporaryPassword} />
        </Stack>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} opened title={CREATE_ACCOUNT_TITLE}>
      <Stack gap="md" p="md">
        <FormWrapper<CreateAccountValues>
          formClearOnSuccess={false}
          initial={EMPTY}
          validation={[createAccountSchema]}
          finalSubmitFn={async (values) => {
            setUsernameTaken(undefined);
            setEmailTaken(undefined);
            setPasswordErrors(undefined);
            setRefusal(undefined);
            try {
              const result = await createAccount.mutateAsync(values);
              await queryClient.invalidateQueries({
                queryKey: accountKeys.lists(),
              });
              if (result.temporary_password) {
                setTemporaryPassword(result.temporary_password);
              } else {
                // The operator supplied their own password — nothing to
                // reveal, but still worth a word, per `NO_REVEAL_NOTE`.
                notifications.show({
                  color: "ink",
                  title: "Account created",
                  message: NO_REVEAL_NOTE,
                });
                onClose();
              }
              return { ok: true };
            } catch (error) {
              const code = accountsErrorCode(error);
              if (code === "AUTH_USERNAME_TAKEN") {
                // Inline on the field only — no separate banner for the same fact.
                setUsernameTaken("That username is already taken.");
                return { ok: false, reported: true };
              }
              if (code === "AUTH_EMAIL_TAKEN") {
                setEmailTaken(EMAIL_TAKEN_MESSAGE);
                return { ok: false, reported: true };
              }
              if (code === "AUTH_PASSWORD_WEAK") {
                setPasswordErrors(
                  fieldMessages(accountsErrorDetails(error), "password"),
                );
                return { ok: false, reported: true };
              }
              const message = "That account could not be created.";
              setRefusal(message);
              return { ok: false, reported: true };
            }
          }}
        >
          <Fields
            emailTaken={emailTaken}
            passwordErrors={passwordErrors}
            refusal={refusal}
            usernameTaken={usernameTaken}
          />
        </FormWrapper>
      </Stack>
    </Modal>
  );
}

function Fields({
  emailTaken,
  passwordErrors,
  refusal,
  usernameTaken,
}: {
  emailTaken?: string;
  passwordErrors?: string[];
  refusal?: string;
  usernameTaken?: string;
}) {
  const { form } = useFormInstance<CreateAccountValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="md">
      <TextInput
        autoFocus
        label="Username"
        withAsterisk
        {...form.getInputProps("username")}
        error={usernameTaken ?? form.getInputProps("username").error}
      />

      <Select
        data={[{ value: "admin", label: "Admin" }]}
        description="Only admin accounts can be created here. There is no other tier to pick."
        disabled
        label="Tier"
        value="admin"
      />

      <TextInput label="Display name" {...form.getInputProps("display_name")} />
      <TextInput label="Full name" {...form.getInputProps("full_name")} />
      <TextInput
        description={EMAIL_PENDING_HELP}
        label="Email"
        type="email"
        {...form.getInputProps("email")}
        error={emailTaken ?? form.getInputProps("email").error}
      />
      <TextInput label="Phone" {...form.getInputProps("phone")} />

      <Stack gap={4}>
        <PasswordInput
          autoComplete="new-password"
          description={CREATE_ACCOUNT_PASSWORD_HELP}
          label="Password"
          {...form.getInputProps("password")}
          error={
            passwordErrors?.length
              ? undefined
              : form.getInputProps("password").error
          }
        />
        {passwordErrors?.length ? (
          <Text c="red" size="xs">
            {passwordErrors.join(" ")}
          </Text>
        ) : null}
      </Stack>

      <RefusalAlert message={refusal} />

      <Text c="dimmed" size="xs">
        The account will need to change its password the first time it signs in.
      </Text>

      <Stack align="flex-end">
        <Button
          loading={isLoading}
          onClick={() => handleSubmit()}
          type="button"
        >
          Add the account
        </Button>
      </Stack>
    </Stack>
  );
}
