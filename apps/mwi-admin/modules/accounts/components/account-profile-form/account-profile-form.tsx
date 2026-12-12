"use client";

import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { Badge, Button, Group, Stack, Text, TextInput } from "@peppermint/ui";

import { AUTHORITY_TONES, EMAIL_PENDING_HELP } from "../../accounts.constants";
import { useUpdateAccount } from "../../accounts.hooks";
import { updateAccountSchema } from "../../accounts.schema";
import type { UpdateAccountValues } from "../../accounts.types";
import type { AccountProfileFormProps } from "./account-profile-form.types";

/**
 * The account's profile — four editable fields, two facts.
 *
 * `authenticate` §4/§7/§9: `username` and `authority_type` are immutable
 * after create, and there is no "change tier" action. `decisions.md`'s
 * `/accounts/[id]` note is explicit about how to render that: **as facts, not
 * disabled inputs** — a greyed-out field implies a save that does not exist,
 * the same reasoning `/security`'s own read-only profile is built on. So the
 * two immutable fields are plain text above the form, and the form below them
 * has no field for either.
 *
 * `FormWrapper` reads `initial` once at mount, so this component has to be
 * remounted whenever `account.id` changes rather than merely re-rendered
 * with new props — `pages/view/account-view.tsx` does that by keying the
 * whole detail subtree (`AccountDetail`) by `id`, one level up from here.
 *
 * ### Output contract
 *
 * Loading and request-failed belong to the page (`useAccount`, above this
 * component). Pending-mutation is the Save button's own. Read-only is the
 * two fact rows. Empty, no-results, permission-denied and archived are N/A.
 */
export function AccountProfileForm({ account }: AccountProfileFormProps) {
  const update = useUpdateAccount(account.id);

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <FactRow label="Username" value={account.username} />
        <FactRow
          label="Tier"
          value={
            AUTHORITY_TONES[account.authority_type]?.label ??
            account.authority_type
          }
        />
      </Stack>

      <FormWrapper<UpdateAccountValues>
        formClearOnSuccess={false}
        initial={{
          display_name: account.display_name,
          full_name: account.full_name,
          email: account.email,
          phone: account.phone,
        }}
        validation={[updateAccountSchema]}
        finalSubmitFn={async (values) => {
          try {
            await update.mutateAsync(values);
            return { ok: true };
          } catch {
            // `useUpdateAccount`'s own `errorMessage` already notified —
            // nothing further to say here.
            return { ok: false, reported: true };
          }
        }}
      >
        <Fields />
      </FormWrapper>

      <EmailState account={account} />
    </Stack>
  );
}

/**
 * Whether the current address is proven, and any change waiting on its link.
 * A superadmin cannot verify an address for someone (1.6.0) — only show it.
 */
function EmailState({ account }: AccountProfileFormProps) {
  if (!account.email && !account.pending_email) return null;

  return (
    <Stack gap={4}>
      {account.email ? (
        <Group gap={6}>
          <Text c="dimmed" fz="xs">
            {account.email}
          </Text>
          <Badge
            color={account.email_verified ? "ink" : "orange"}
            size="xs"
            variant="light"
          >
            {account.email_verified ? "Verified" : "Not verified"}
          </Badge>
        </Group>
      ) : null}
      {account.pending_email ? (
        <Text c="dimmed" fz="xs">
          Changing to {account.pending_email} once the link sent there is
          opened.
        </Text>
      ) : null}
    </Stack>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <Group gap={6} justify="space-between" wrap="wrap">
      <Text c="dimmed" fz="xs">
        {label}
      </Text>
      <Text fz="xs">{value || "—"}</Text>
    </Group>
  );
}

function Fields() {
  const { form } = useFormInstance<UpdateAccountValues>();
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Stack gap="sm">
      <TextInput
        label="Display name"
        size="xs"
        {...form.getInputProps("display_name")}
      />
      <TextInput
        label="Full name"
        size="xs"
        {...form.getInputProps("full_name")}
      />
      <TextInput
        description={EMAIL_PENDING_HELP}
        label="Email"
        size="xs"
        type="email"
        {...form.getInputProps("email")}
      />
      <TextInput label="Phone" size="xs" {...form.getInputProps("phone")} />

      <Group justify="flex-end">
        <Button
          loading={isLoading}
          onClick={() => handleSubmit()}
          size="xs"
          type="button"
        >
          Save profile
        </Button>
      </Group>
    </Stack>
  );
}
