"use client";

import {
  Autocomplete,
  Button,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  useForm,
} from "@peppermint/ui";

import {
  EDUCATION_LEVEL_SUGGESTIONS,
  PROFICIENCY_LEVEL_LABEL,
  isProfilesPermissionDenied,
  useCreateSectionItem,
  type ProficiencyLevel,
} from "@/lib/profiles";
import type { OnboardingStepProps } from "../../Onboarding.types";
import { ONBOARDING_STEPS } from "../../onboarding.steps";

const STEP = ONBOARDING_STEPS.find((s) => s.id === "background")!;

interface BackgroundValues {
  institution_name: string;
  education_level: string;
  qualification: string;
  skill_name: string;
  language_name: string;
  language_level: ProficiencyLevel;
}

const LEVELS: ProficiencyLevel[] = [
  "basic",
  "intermediate",
  "advanced",
  "expert",
];

/**
 * The optional background step — one education record, one skill, one language.
 *
 * Three separate section resources behind a single screen, deliberately. Each
 * is a different endpoint with its own permission key, but to the person
 * filling it in they are one question: "what should colleagues be able to find
 * you for?". Splitting them into three wizard pages would triple the perceived
 * length of the optional tail, which is exactly the part people abandon.
 *
 * One entry each is the whole point: this seeds the directory so search works,
 * and the full lists belong on `/profile` where they can be managed properly.
 * Each write is independent — if the skill saves and the language is refused,
 * the skill still stands.
 */
export function StepBackground({
  profile,
  onDone,
  onDenied,
}: OnboardingStepProps) {
  const education = useCreateSectionItem(profile.id, "education", {
    notifyError: false,
  });
  const skill = useCreateSectionItem(profile.id, "skills", {
    notifyError: false,
  });
  const language = useCreateSectionItem(profile.id, "languages", {
    notifyError: false,
  });

  const form = useForm<BackgroundValues>({
    initialValues: {
      institution_name: "",
      education_level: "",
      qualification: "",
      skill_name: "",
      language_name: "",
      language_level: "advanced",
    },
  });

  const isPending =
    education.isPending || skill.isPending || language.isPending;

  const handleSubmit = form.onSubmit(async (values) => {
    const writes: Promise<unknown>[] = [];

    if (values.institution_name.trim()) {
      writes.push(
        education.mutateAsync({
          institution_name: values.institution_name.trim(),
          education_level: values.education_level.trim(),
          qualification: values.qualification.trim(),
          source_type: "self_declared",
        }),
      );
    }
    if (values.skill_name.trim()) {
      writes.push(
        skill.mutateAsync({
          skill_name: values.skill_name.trim(),
          is_active: true,
          source_type: "self_declared",
        }),
      );
    }
    if (values.language_name.trim()) {
      writes.push(
        language.mutateAsync({
          language_name: values.language_name.trim(),
          speaking_level: values.language_level,
          source_type: "self_declared",
        }),
      );
    }

    if (writes.length === 0) {
      onDone();
      return;
    }

    // `allSettled`, not `all`: these are three independent records, and one
    // being refused is no reason to discard the two that succeeded.
    const results = await Promise.allSettled(writes);
    const denied = results.some(
      (r) => r.status === "rejected" && isProfilesPermissionDenied(r.reason),
    );
    if (denied) {
      onDenied(STEP);
      return;
    }
    onDone();
  });

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="lg">
        <Stack gap="xs">
          <Text size="sm" fw={600}>
            Highest qualification
          </Text>
          <TextInput
            label="Institution"
            placeholder="Tribhuvan University"
            {...form.getInputProps("institution_name")}
          />
          <Group grow>
            <Autocomplete
              label="Level"
              placeholder="Bachelor's"
              data={[...EDUCATION_LEVEL_SUGGESTIONS]}
              {...form.getInputProps("education_level")}
            />
            <TextInput
              label="Subject"
              placeholder="Public Administration"
              {...form.getInputProps("qualification")}
            />
          </Group>
        </Stack>

        <TextInput
          label="A skill colleagues might look for you by"
          placeholder="Legal drafting"
          {...form.getInputProps("skill_name")}
        />

        <Group grow align="flex-end">
          <TextInput
            label="A language you work in"
            placeholder="Nepali"
            {...form.getInputProps("language_name")}
          />
          <Select
            label="How well you speak it"
            data={LEVELS.map((l) => ({
              value: l,
              label: PROFICIENCY_LEVEL_LABEL[l],
            }))}
            allowDeselect={false}
            {...form.getInputProps("language_level")}
          />
        </Group>

        <Text size="xs" c="dimmed">
          Leave anything blank and it&apos;s skipped. You can add the rest from
          your profile later.
        </Text>

        <Group justify="space-between">
          <Button variant="subtle" color="gray" onClick={onDone}>
            Skip for now
          </Button>
          <Button type="submit" color="brand" loading={isPending}>
            Save and finish
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
