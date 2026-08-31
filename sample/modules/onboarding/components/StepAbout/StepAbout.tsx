"use client";

import {
  Button,
  Group,
  Stack,
  Text,
  TextInput,
  Textarea,
  useForm,
} from "@peppermint/ui";

import { useUpdateMyBiography } from "@/lib/profiles";
import type { OnboardingStepProps } from "../../Onboarding.types";

interface AboutValues {
  pronouns: string;
  public_biography: string;
}

/**
 * The optional "about you" step.
 *
 * This is the only write in the whole wizard that is authorized by ownership
 * rather than by a permission key, so it is the one step that always works
 * whatever role bindings the account has. It is also the least important, which
 * is why it is skippable — the ordering here is about what the organization
 * needs, not about what is easiest to save.
 *
 * `internal_biography`, date of birth, gender and marital status are all
 * writable through this same endpoint and deliberately not asked for at first
 * login: none of them is needed to start work, and collecting sensitive
 * personal facts inside a flow the user is trying to get past is how consent
 * becomes nominal.
 */
export function StepAbout({ organizationId, onDone }: OnboardingStepProps) {
  const mutation = useUpdateMyBiography(organizationId ?? undefined);

  const form = useForm<AboutValues>({
    initialValues: { pronouns: "", public_biography: "" },
  });

  const handleSubmit = form.onSubmit((values) => {
    const pronouns = values.pronouns.trim();
    const publicBiography = values.public_biography.trim();

    // Nothing entered is a valid answer to an optional step — don't spend a
    // request, and don't record an empty edit against the biography's
    // provenance.
    if (!pronouns && !publicBiography) {
      onDone();
      return;
    }

    mutation.mutate(
      { pronouns, public_biography: publicBiography },
      { onSuccess: () => onDone() },
    );
  });

  return (
    <form onSubmit={handleSubmit}>
      <Stack gap="md">
        <TextInput
          label="Pronouns"
          placeholder="she/her, he/him, they/them…"
          {...form.getInputProps("pronouns")}
        />
        <Textarea
          label="A short professional summary"
          placeholder="What you work on, and anything colleagues should know when they reach you."
          autosize
          minRows={3}
          maxRows={6}
          {...form.getInputProps("public_biography")}
        />
        <Text size="xs" c="dimmed">
          Visible to colleagues in the directory. You can change or remove it
          whenever you like.
        </Text>
        <Group justify="space-between">
          <Button variant="subtle" color="gray" onClick={onDone}>
            Skip for now
          </Button>
          <Button type="submit" color="brand" loading={mutation.isPending}>
            Save and continue
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
