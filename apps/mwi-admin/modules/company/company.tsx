"use client";

import { useState } from "react";

import {
  FormWrapper,
  ModuleErrorBoundary,
  useFormControls,
} from "@peppermint/admin";
import {
  Alert,
  Button,
  Group,
  Loader,
  Stack,
  Tabs,
  Text,
  Title,
} from "@peppermint/ui";
import { WarningIcon } from "@peppermint/ui/icons";

import { fieldMessages } from "@/lib/types";

import {
  COMPANY_LEAD,
  companyErrorCode,
  companyErrorDetails,
  companyRefusalFor,
  HOURS_SAVE_LABEL,
  PROFILE_LIVE_NOTE,
} from "./company.constants";
import {
  formToHours,
  formToProfile,
  hoursToForm,
  profileToForm,
  usePatchMedia,
  useProfile,
  useSetHours,
  useUpdateProfile,
} from "./company.hooks";
import { hoursSchema, profileSchema } from "./company.schema";
import type {
  HoursFormProps,
  HoursFormValues,
  LoadFailedProps,
  MediaField,
  ProfileFormValues,
  SaveRowProps,
} from "./company.types";
import { HoursGrid, ProfileFields } from "./components";

/**
 * `/company` — what the store looks like to the public.
 *
 * **The question:** is what a customer sees still true?
 *
 * ## Why this is `[CUSTOM]` and not a shell
 *
 * There is no list, no create and no delete, and **there can never be a second
 * row** — the profile is created server-side on first touch. Every admin shell
 * in the package is built around a collection, so all of them would be chrome
 * for a collection of one.
 *
 * ## Why two tabs and not one long form
 *
 * Two endpoints, two independent saves: `PATCH` the profile, `PUT` the whole
 * week. (One read: the week rides on the profile as `hours`.) Stacking them in one scroll would put **two primary actions in view at
 * once**, and the operator would have no way to tell which button their edit
 * belonged to. A tab set is what two parallel categories want (`forms.md` §7),
 * and it keeps exactly one save on screen.
 *
 * Both panels stay mounted (Mantine's default): switching tabs only hides the
 * other one, so an unsaved edit on one tab is still there after a look at the
 * other.
 *
 * ## The saves are not symmetrical, and the labels say so
 *
 * The profile patches a subset. The week **replaces all seven rows** — there is
 * no per-day update — so its button says "Save the week" rather than "Save".
 *
 * ## Dirty tracking compares against the response
 *
 * Both mutations write their response into the cache and both forms re-seed
 * from it. `company` warns that text is Unicode-normalised server-side, so
 * Devanagari input can come back byte-different from what was typed — a form
 * compared against the typed value would show an unsaved change that cannot be
 * saved away, and the operator would press save forever.
 *
 * ### Output contract
 *
 * Loading is a spinner per panel. Request-failed is an alert with
 * a retry. Pending is each save button's own state. Empty and no-results are
 * N/A — there is exactly one profile and always exactly seven rows.
 * Permission-denied is the refusal sentence: any `is_staff` account may read
 * *and* write here, so a 403 means something has changed about the account
 * rather than about the screen.
 */
export function ModuleCompany() {
  return (
    <ModuleErrorBoundary moduleName="Company profile">
      <Stack gap="lg" p="lg">
        <Stack gap={4}>
          <Title order={2}>Company profile</Title>
          <Text c="dimmed" size="sm">
            {COMPANY_LEAD}
          </Text>
        </Stack>

        <Tabs defaultValue="profile">
          <Tabs.List>
            <Tabs.Tab value="profile">Profile</Tabs.Tab>
            <Tabs.Tab value="hours">Opening hours</Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel pt="lg" value="profile">
            <ProfilePanel />
          </Tabs.Panel>

          <Tabs.Panel pt="lg" value="hours">
            <HoursPanel />
          </Tabs.Panel>
        </Tabs>
      </Stack>
    </ModuleErrorBoundary>
  );
}

function ProfilePanel() {
  const profile = useProfile();
  const update = useUpdateProfile();
  const media = usePatchMedia();

  /**
   * Re-seeds the form after a **text** save, and only then.
   *
   * `FormWrapper` captures `initial` once at mount, so the form has to remount
   * to take the server's normalised text (Devanagari and accented input come
   * back byte-different, and a form still holding what was typed would sit
   * dirty forever). Keying on React Query's `dataUpdatedAt` would also remount
   * on an image save — the cache moves then too — and throw away text typed
   * but not yet saved. A counter bumped by the text save alone avoids that.
   */
  const [formKey, setFormKey] = useState(0);

  if (profile.isPending) return <Loader size="sm" />;

  if (profile.isError || !profile.data) {
    return (
      <LoadFailed
        error={profile.error}
        onRetry={() => void profile.refetch()}
        title="The profile did not load"
      />
    );
  }

  const record = profile.data;
  const mediaErrors = mediaErrorsFor(media.error, media.variables?.field);

  return (
    <FormWrapper<ProfileFormValues>
      key={formKey}
      formClearOnSuccess={false}
      initial={profileToForm(record)}
      validation={[profileSchema]}
      finalSubmitFn={async (values) => {
        try {
          await update.mutateAsync(formToProfile(values));
          setFormKey((key) => key + 1);
          return { ok: true };
        } catch (error) {
          // `VALIDATION_ERROR` is already on the fields; a second copy of it
          // in the panel's alert would say it twice.
          return companyErrorCode(error) === "VALIDATION_ERROR"
            ? { ok: false }
            : { ok: false, message: companyRefusalFor(error) };
        }
      }}
    >
      <Stack gap="lg">
        <ProfileFields
          disabled={update.isPending}
          media={record.media}
          mediaErrors={mediaErrors}
          onRemove={(field) => media.mutate({ field, file: null })}
          onUpload={(field, file) => media.mutate({ field, file })}
          pendingField={
            media.isPending ? (media.variables?.field ?? null) : null
          }
        />

        <SaveRow label="Save the profile" note={PROFILE_LIVE_NOTE} />
      </Stack>
    </FormWrapper>
  );
}

/**
 * The last refused image save's message, on the slot it was for.
 *
 * `VALIDATION_ERROR` names the field in `details`; anything else (a
 * `BAD_REQUEST`, a network failure) has no field, so it goes on the slot that
 * was being saved.
 */
function mediaErrorsFor(
  error: unknown,
  field: MediaField | undefined,
): Partial<Record<MediaField, string>> {
  if (!error || !field) return {};
  const fromDetails = fieldMessages(companyErrorDetails(error), field);
  return { [field]: fromDetails?.join(" ") ?? companyRefusalFor(error) };
}

function HoursPanel() {
  const profile = useProfile();
  const save = useSetHours();

  if (profile.isPending) return <Loader size="sm" />;

  if (profile.isError || !profile.data) {
    return (
      <LoadFailed
        error={profile.error}
        onRetry={() => void profile.refetch()}
        title="The week did not load"
      />
    );
  }

  return (
    <HoursForm
      hours={profile.data.hours}
      onSave={(rows) => save.mutateAsync(rows)}
      pending={save.isPending}
    />
  );
}

/**
 * The week's form, re-seeded only when the stored week changes.
 *
 * `initial` is captured once at mount. A closed row's times are nulled
 * server-side, so the week that comes back is not the week that was sent —
 * keying on the stored rows remounts the form on the response and nothing
 * else (a profile text or image save leaves `hours` as it was).
 */
function HoursForm({ hours, onSave, pending }: HoursFormProps) {
  return (
    <FormWrapper<HoursFormValues>
      key={JSON.stringify(hours)}
      formClearOnSuccess={false}
      initial={hoursToForm(hours)}
      validation={[hoursSchema]}
      finalSubmitFn={async (values) => {
        try {
          await onSave(formToHours(values));
          return { ok: true };
        } catch (error) {
          // Passed through verbatim: the contract guarantees this message
          // names the weekday.
          return { ok: false, message: companyRefusalFor(error) };
        }
      }}
    >
      <Stack gap="lg">
        <HoursGrid disabled={pending} />
        <SaveRow label={HOURS_SAVE_LABEL} />
      </Stack>
    </FormWrapper>
  );
}

/** A panel's read failed: the refusal sentence and a retry. */
function LoadFailed({ title, error, onRetry }: LoadFailedProps) {
  return (
    <Alert color="red" icon={<WarningIcon size={16} />} title={title}>
      <Stack align="flex-start" gap="sm">
        <Text size="sm">{companyRefusalFor(error)}</Text>
        <Button onClick={onRetry} size="xs">
          Try again
        </Button>
      </Stack>
    </Alert>
  );
}

/**
 * One panel's save.
 *
 * A component rather than two copies, because the two panels differ only in the
 * label and the note — and because `useFormControls` has to be called inside
 * the `FormWrapper` it belongs to, which rules out lifting the button out.
 */
function SaveRow({ label, note }: SaveRowProps) {
  const { handleSubmit, isLoading } = useFormControls();

  return (
    <Group gap="md" justify="space-between" wrap="wrap">
      <Button loading={isLoading} onClick={() => handleSubmit()} type="button">
        {label}
      </Button>

      {note ? (
        <Text c="dimmed" size="xs">
          {note}
        </Text>
      ) : null}
    </Group>
  );
}
