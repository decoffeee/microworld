"use client";

import { Button, Group, Stack, Text, TextInput, useForm } from "@peppermint/ui";

import {
  isProfilesPermissionDenied,
  useCreateSectionItem,
  type ProfileEmergencyContactWrite,
} from "@/lib/profiles";
import type { OnboardingStepProps } from "../../Onboarding.types";
import { ONBOARDING_STEPS } from "../../onboarding.steps";

const STEP = ONBOARDING_STEPS.find((s) => s.id === "emergency_contact")!;

interface EmergencyValues {
  full_name: string;
  relationship: string;
  primary_phone: string;
}

/**
 * An emergency contact.
 *
 * Only `full_name` is required by the backend, but a name with no phone number
 * is not an emergency contact in any useful sense, so the form requires a
 * number too rather than letting someone satisfy the completion group with
 * something unusable.
 *
 * The privacy note is not boilerplate: this is the one section whose *reads*
 * are audited — every listing writes a `restricted_view` event naming the
 * viewer — and telling the person that up front is the point of collecting it
 * under a confidentiality promise.
 */
export function StepEmergencyContact({
  profile,
  onDone,
  onDenied,
}: OnboardingStepProps) {
  const mutation = useCreateSectionItem(profile.id, "emergency-contacts");

  const form = useForm<EmergencyValues>({
    initialValues: { full_name: "", relationship: "", primary_phone: "" },
    validate: {
      full_name: (value) => (!value.trim() ? "Required" : null),
      primary_phone: (value) => (!value.trim() ? "Required" : null),
    },
  });

  const handleSubmit = form.onSubmit((values) => {
    const payload: ProfileEmergencyContactWrite = {
      full_name: values.full_name.trim(),
      relationship: values.relationship.trim(),
      primary_phone: values.primary_phone.trim(),
      priority: 1,
      is_active: true,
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
        <TextInput
          label="Their name"
          placeholder="Sita Thapa"
          {...form.getInputProps("full_name")}
        />
        <TextInput
          label="Relationship to you"
          placeholder="Spouse, parent, sibling…"
          {...form.getInputProps("relationship")}
        />
        <TextInput
          label="Phone number"
          placeholder="98XXXXXXXX"
          inputMode="tel"
          {...form.getInputProps("primary_phone")}
        />
        <Text size="xs" c="dimmed">
          Kept confidential. It is never shown in the directory, and every time
          someone looks at it the system records who did.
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
