"use client";

import {
  Button,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  useForm,
} from "@peppermint/ui";

import {
  CONTACT_TYPE_LABEL,
  isProfilesPermissionDenied,
  useCreateSectionItem,
  type ContactType,
  type ProfileContactWrite,
} from "@/lib/profiles";
import type { OnboardingStepProps } from "../../Onboarding.types";
import { ONBOARDING_STEPS } from "../../onboarding.steps";

const STEP = ONBOARDING_STEPS.find((s) => s.id === "work_contact")!;

interface WorkContactValues {
  contact_type: ContactType;
  value: string;
}

/** The contact kinds a work contact realistically is. */
const CONTACT_TYPES: ContactType[] = ["email", "mobile", "phone"];

/**
 * A work contact — what satisfies the `work_directory_contact` group.
 *
 * Two things are forced rather than offered. `usage_type` is always `work`,
 * because that is the only value the completion group counts and the only one
 * the directory searches. And `visibility_classification` is set to `directory`
 * explicitly: the backend defaults a contact point to `confidential`, so
 * accepting the default here would file the contact away from the directory
 * that is the entire reason for collecting it.
 */
export function StepWorkContact({
  profile,
  onDone,
  onDenied,
}: OnboardingStepProps) {
  const mutation = useCreateSectionItem(profile.id, "contacts");

  const form = useForm<WorkContactValues>({
    initialValues: { contact_type: "email", value: "" },
    validate: {
      value: (value, values) => {
        const trimmed = value.trim();
        if (!trimmed) return "Required";
        if (values.contact_type === "email" && !trimmed.includes("@")) {
          return "Enter a valid email address";
        }
        return null;
      },
    },
  });

  const handleSubmit = form.onSubmit((values) => {
    const payload: ProfileContactWrite = {
      contact_type: values.contact_type,
      usage_type: "work",
      value: values.value.trim(),
      is_primary: true,
      visibility_classification: "directory",
    };
    mutation.mutate(payload, {
      onSuccess: () => onDone(),
      onError: (error) => {
        if (isProfilesPermissionDenied(error)) onDenied(STEP);
      },
    });
  });

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="md">
        <Select
          label="Kind"
          data={CONTACT_TYPES.map((t) => ({
            value: t,
            label: CONTACT_TYPE_LABEL[t],
          }))}
          allowDeselect={false}
          {...form.getInputProps("contact_type")}
        />
        <TextInput
          label="Work contact"
          placeholder={
            form.values.contact_type === "email"
              ? "you@ministry.gov.np"
              : "98XXXXXXXX"
          }
          inputMode={form.values.contact_type === "email" ? "email" : "tel"}
          {...form.getInputProps("value")}
        />
        <Text size="xs" c="dimmed">
          This appears in the staff directory. Your personal phone and email are
          never shown there and are never searched.
        </Text>
        <Group justify="flex-end">
          <Button type="submit" color="brand" loading={mutation.isPending}>
            Save and continue
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
