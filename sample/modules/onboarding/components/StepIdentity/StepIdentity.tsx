"use client";

import { Button, Group, Stack, TextInput, useForm } from "@peppermint/ui";

import {
  isProfilesPermissionDenied,
  useAddProfileName,
  type ProfileNameWrite,
} from "@/lib/profiles";
import type { OnboardingStepProps } from "../../Onboarding.types";
import { ONBOARDING_STEPS } from "../../onboarding.steps";

interface IdentityValues {
  full_name: string;
  native_script_full_name: string;
}

const STEP = ONBOARDING_STEPS.find((s) => s.id === "identity")!;

/**
 * The subject's legal name.
 *
 * Both scripts are offered and neither is required on its own, because a name
 * in this system genuinely has two forms and the backend treats them as
 * independent fields rather than translations. Requiring only the Latin form
 * would quietly make Devanagari the afterthought in a Nepali institution;
 * requiring both would block anyone whose records carry one.
 *
 * Created as `name_type: "legal"` with `is_primary: true`, which is what
 * satisfies the `identity` completion group. HR verifies it against a document
 * later, and once verified it can no longer be edited in place.
 */
export function StepIdentity({
  profile,
  onDone,
  onDenied,
}: OnboardingStepProps) {
  const mutation = useAddProfileName(profile.id);

  const form = useForm<IdentityValues>({
    initialValues: { full_name: "", native_script_full_name: "" },
    validate: {
      full_name: (value, values) =>
        !value.trim() && !values.native_script_full_name.trim()
          ? "Enter your name in at least one script"
          : null,
    },
  });

  const handleSubmit = form.onSubmit((values) => {
    const payload: ProfileNameWrite = {
      name_type: "legal",
      // `full_name` is required by the API; fall back to the Devanagari form so
      // someone who only has that is not blocked.
      full_name:
        values.full_name.trim() || values.native_script_full_name.trim(),
      native_script_full_name: values.native_script_full_name.trim(),
      is_primary: true,
      source_type: "self_declared",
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
          label="Full name"
          placeholder="Ram Bahadur Thapa"
          autoComplete="name"
          {...form.getInputProps("full_name")}
        />
        <TextInput
          label="Full name in Devanagari"
          placeholder="राम बहादुर थापा"
          {...form.getInputProps("native_script_full_name")}
        />
        <Group justify="flex-end">
          <Button type="submit" color="brand" loading={mutation.isPending}>
            Save and continue
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
