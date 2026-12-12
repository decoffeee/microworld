"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import {
  Badge,
  Button,
  Group,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import {
  EnvelopeSimpleIcon,
  IdentificationCardIcon,
} from "@peppermint/ui/icons";

import {
  PROFILE_EMAIL_NOTE,
  profileSchema,
  useUpdateMe,
} from "@/modules/core/auth";
import type { ProfileValues } from "@/modules/core/auth";

import { PROFILE_EMAIL_NOTE_SUPERADMIN } from "../../security.constants";
import type {
  EmailHintProps,
  ProfileCardProps,
  ReadOnlyFieldProps,
} from "./profile-card.types";

const ICON_SIZE = 13;

/**
 * Who you are — and the three things about it you can change yourself.
 *
 * `authenticate` 1.6.0 added `PATCH me` for `display_name`, `full_name` and
 * `phone`. `username` and the tier stay immutable for everyone, and the email
 * is not changed here (owner decision): a staff member's email is changed by
 * the owner from Accounts, and only takes effect once its link is opened.
 *
 * Read-only values are text, never disabled inputs — a disabled input implies
 * a state in which it would be enabled, and there is none.
 *
 * The form is keyed by the saved values, so a save (or a change from another
 * tab) reseeds it and clears the dirty state.
 *
 * ### Output contract
 *
 * Pending is the Save button's. Request-failed is `useUpdateMe`'s notification,
 * with the typed values kept. Success is its notification plus a clean form.
 * Loading and empty belong to the page that fetched the user.
 */
export function ProfileCard({ user }: ProfileCardProps) {
  const update = useUpdateMe();
  const initial: ProfileValues = {
    display_name: user.display_name,
    full_name: user.full_name,
    phone: user.phone,
  };

  return (
    <Stack gap="md">
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm" verticalSpacing="xs">
        <ReadOnlyField
          icon={<IdentificationCardIcon aria-hidden size={ICON_SIZE} />}
          label="Username"
          value={user.username}
          // Mono: a credential that gets typed and read aloud.
          variant="mono"
        />
        <ReadOnlyField
          hint={<EmailHint user={user} />}
          icon={<EnvelopeSimpleIcon aria-hidden size={ICON_SIZE} />}
          label="Email"
          value={user.email}
        />
      </SimpleGrid>

      <FormWrapper<ProfileValues>
        formClearOnSuccess={false}
        hasDirtCheck
        initial={initial}
        key={JSON.stringify(initial)}
        validation={[profileSchema]}
        finalSubmitFn={async (values) => {
          try {
            await update.mutateAsync(values);
            return { ok: true };
          } catch {
            // `useUpdateMe` notified.
            return { ok: false, reported: true };
          }
        }}
      >
        <ProfileFields />
      </FormWrapper>
    </Stack>
  );
}

function ProfileFields() {
  const { form } = useFormInstance<ProfileValues>();
  const { handleSubmit, isLoading, isDirty } = useFormControls();

  return (
    <Stack gap="sm">
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
        <TextInput
          autoComplete="nickname"
          description="Shown across the admin and in the audit log."
          label="Display name"
          maxLength={255}
          {...form.getInputProps("display_name")}
        />
        <TextInput
          autoComplete="name"
          label="Full name"
          maxLength={255}
          {...form.getInputProps("full_name")}
        />
        <TextInput
          autoComplete="tel"
          label="Phone"
          maxLength={32}
          type="tel"
          {...form.getInputProps("phone")}
        />
      </SimpleGrid>
      <Group>
        <Button
          disabled={!isDirty}
          loading={isLoading}
          onClick={() => handleSubmit()}
          size="sm"
          type="button"
        >
          Save my details
        </Button>
      </Group>
    </Stack>
  );
}

/** Verified or not, any pending change, and who can change it. */
function EmailHint({ user }: EmailHintProps) {
  const isSuperadmin = user.authority_type === "superadmin";

  return (
    <Stack gap={4}>
      {user.email ? (
        <Group gap={6}>
          <Badge
            color={user.email_verified ? "ink" : "orange"}
            size="xs"
            variant="light"
          >
            {user.email_verified ? "Verified" : "Not verified"}
          </Badge>
        </Group>
      ) : null}
      {user.pending_email ? (
        <Text c="dimmed" size="xs">
          Changing to {user.pending_email} once the link sent there is opened.
        </Text>
      ) : null}
      <Text c="dimmed" size="xs">
        {isSuperadmin ? PROFILE_EMAIL_NOTE_SUPERADMIN : PROFILE_EMAIL_NOTE}
      </Text>
    </Stack>
  );
}

/**
 * One label and its value. An em dash for an empty value: an empty cell reads
 * as a rendering fault where a dash reads as "nothing here".
 */
function ReadOnlyField({
  icon,
  label,
  value,
  variant,
  hint,
}: ReadOnlyFieldProps) {
  return (
    <Stack gap={2}>
      <Group gap={4} wrap="nowrap">
        <Text c="dimmed" span style={{ lineHeight: 0 }}>
          {icon}
        </Text>
        <Text c="dimmed" size="xs" tt="uppercase">
          {label}
        </Text>
      </Group>
      <Text
        ff={variant === "mono" ? "var(--font-mono)" : undefined}
        size="sm"
        style={{ overflowWrap: "anywhere" }}
      >
        {value || "—"}
      </Text>
      {hint}
    </Stack>
  );
}
