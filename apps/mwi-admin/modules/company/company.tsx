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
  MEDIA_SLOTS,
  PROFILE_LIVE_NOTE,
} from "./company.constants";
import {
  formToHours,
  formToProfile,
  hoursToForm,
  profileToForm,
  useHours,
  useProfile,
  useSetHours,
  useUpdateProfile,
} from "./company.hooks";
import { hoursSchema, profileSchema } from "./company.schema";
import type {
  HoursFormValues,
  MediaField,
  ProfileFormValues,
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
 * week. Stacking them in one scroll would put **two primary actions in view at
 * once**, and the operator would have no way to tell which button their edit
 * belonged to. A tab set is what two parallel categories want (`forms.md` §7),
 * and it keeps exactly one save on screen.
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
 * Loading is a spinner per panel, because the two resources load independently
 * and one being slow should not hide the other. Request-failed is an alert with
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

        <Tabs defaultValue="profile" keepMounted={false}>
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

  /**
   * Files chosen but not yet sent.
   *
   * Held here rather than in the form, because `FormWrapper`'s values are the
   * JSON body and a `File` is not part of it — the files ride as multipart
   * parts on the same request. Cleared on success, so a second save does not
   * re-upload bytes the server already has.
   */
  const [files, setFiles] = useState<Partial<Record<MediaField, File>>>({});

  if (profile.isPending) return <Loader size="sm" />;

  if (profile.isError || !profile.data) {
    return (
      <Alert
        color="red"
        icon={<WarningIcon size={16} />}
        title="The profile did not load"
      >
        <Stack align="flex-start" gap="sm">
          <Text size="sm">{companyRefusalFor(profile.error)}</Text>
          <Button onClick={() => void profile.refetch()} size="xs">
            Try again
          </Button>
        </Stack>
      </Alert>
    );
  }

  const record = profile.data;

  // Image refusals come back per field in `VALIDATION_ERROR`'s `details`, and
  // there is no form field to hang them on — the slots are not form values.
  const details = companyErrorDetails(update.error);
  const mediaErrors = Object.fromEntries(
    MEDIA_SLOTS.map((slot) => [slot.field, fieldMessages(details, slot.field)]),
  ) as Partial<Record<MediaField, string>>;

  return (
    <FormWrapper<ProfileFormValues>
      /**
       * Remounted whenever the cached profile changes — which is what makes
       * the dirty tracking actually work.
       *
       * `FormWrapper` captures `initial` **once at mount** and never re-reads
       * the prop (`initialRef`). So writing the save's response into the cache
       * updates `record` and changes nothing about the form: it keeps the
       * values that were typed and the baseline it started with. Text is
       * Unicode-normalised server-side, so Devanagari or accented input comes
       * back byte-different — and the panel would sit there dirty, with a save
       * button that cannot clear it however many times it is pressed.
       *
       * `dataUpdatedAt` is React Query's own stamp for "the data in this cache
       * entry changed", which is exactly when this form has to re-seed. The
       * cost is that focus is lost after a save; the save is finished, so that
       * is the right moment to lose it.
       */
      key={profile.dataUpdatedAt}
      formClearOnSuccess={false}
      initial={profileToForm(record)}
      validation={[profileSchema]}
      finalSubmitFn={async (values) => {
        try {
          await update.mutateAsync({
            fields: formToProfile(values),
            files: Object.keys(files).length > 0 ? files : undefined,
          });
          setFiles({});
          return { ok: true };
        } catch (error) {
          // `VALIDATION_ERROR` is already on the fields and the slots; a
          // second copy of it in the panel's alert would say it twice.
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
          onPick={(field, file) =>
            setFiles((current) => {
              if (!file) {
                const { [field]: _removed, ...rest } = current;
                return rest;
              }
              return { ...current, [field]: file };
            })
          }
          pendingFiles={files}
          updatedAt={record.updated_at}
        />

        <SaveRow label="Save the profile" note={PROFILE_LIVE_NOTE} />
      </Stack>
    </FormWrapper>
  );
}

function HoursPanel() {
  const hours = useHours();
  const save = useSetHours();

  if (hours.isPending) return <Loader size="sm" />;

  if (hours.isError || !hours.data) {
    return (
      <Alert
        color="red"
        icon={<WarningIcon size={16} />}
        title="The week did not load"
      >
        <Stack align="flex-start" gap="sm">
          <Text size="sm">{companyRefusalFor(hours.error)}</Text>
          <Button onClick={() => void hours.refetch()} size="xs">
            Try again
          </Button>
        </Stack>
      </Alert>
    );
  }

  return (
    <FormWrapper<HoursFormValues>
      // Re-seeded on every cache change, for the same reason as the profile
      // panel above: `initial` is captured once at mount. A closed row's times
      // are nulled server-side, so the week that comes back is genuinely not
      // the week that was sent, and a form still holding the sent one would
      // read as unsaved.
      key={hours.dataUpdatedAt}
      formClearOnSuccess={false}
      initial={hoursToForm(hours.data)}
      validation={[hoursSchema]}
      finalSubmitFn={async (values) => {
        try {
          await save.mutateAsync(formToHours(values));
          return { ok: true };
        } catch (error) {
          // Passed through verbatim: the contract guarantees this message
          // names the weekday, which is the only thing that makes it
          // actionable in a seven-row grid.
          return { ok: false, message: companyRefusalFor(error) };
        }
      }}
    >
      <Stack gap="lg">
        <HoursGrid disabled={save.isPending} />
        <SaveRow label={HOURS_SAVE_LABEL} />
      </Stack>
    </FormWrapper>
  );
}

/**
 * One panel's save.
 *
 * A component rather than two copies, because the two panels differ only in the
 * label and the note — and because `useFormControls` has to be called inside
 * the `FormWrapper` it belongs to, which rules out lifting the button out.
 */
function SaveRow({ label, note }: { label: string; note?: string }) {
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
