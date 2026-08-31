"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Group,
  Paper,
  Select,
  Stack,
  Text,
  TextInput,
  Textarea,
  useForm,
} from "@peppermint/ui";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { SealCheckIcon } from "@phosphor-icons/react/dist/csr/SealCheck";

import {
  GENDER_LABEL,
  MARITAL_STATUS_LABEL,
  editRevertsVerification,
  useUpdateMyBiography,
  type Gender,
  type MaritalStatus,
} from "@/lib/profiles";
import { VerificationBadge } from "../VerificationBadge";
import type { BiographyPanelProps } from "../../Profile.types";

interface BiographyValues {
  pronouns: string;
  public_biography: string;
  professional_interests: string;
  areas_of_expertise: string;
  date_of_birth: string;
  place_of_birth: string;
  nationality_text: string;
  gender_value: string;
  marital_status: string;
}

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/**
 * The biography — and the one part of this page that always works.
 *
 * Every other section goes through the permission engine with an administrative
 * key. `PATCH /me/biography/` is authorized by ownership alone, so this is the
 * only editor an unprovisioned account can actually use.
 *
 * It is also the only place the confidential fields live: date of birth,
 * gender, marital status. There is no administrative write path for them at
 * all — an HR administrator genuinely cannot enter someone's date of birth —
 * which makes this panel the sole route for facts the organization may well
 * need.
 *
 * Editing a *verified* biography silently reverts it to unverified, so the
 * warning goes above the form rather than appearing after the save.
 */
export function BiographyPanel({
  profile,
  organizationId,
  readOnly,
}: BiographyPanelProps) {
  const [editing, setEditing] = useState(false);
  const mutation = useUpdateMyBiography(organizationId ?? undefined);
  const bio = profile.biography;

  const form = useForm<BiographyValues>({
    initialValues: {
      pronouns: bio.pronouns ?? "",
      public_biography: bio.public_biography ?? "",
      professional_interests: bio.professional_interests ?? "",
      areas_of_expertise: bio.areas_of_expertise ?? "",
      date_of_birth: bio.date_of_birth ?? "",
      place_of_birth: bio.place_of_birth ?? "",
      nationality_text: bio.nationality_text ?? "",
      gender_value: bio.gender_value ?? "",
      marital_status: bio.marital_status ?? "",
    },
  });

  const willRevert = editRevertsVerification(bio.verification_status);

  const handleSubmit = form.onSubmit((values) => {
    mutation.mutate(
      {
        pronouns: values.pronouns.trim(),
        public_biography: values.public_biography.trim(),
        professional_interests: values.professional_interests.trim(),
        areas_of_expertise: values.areas_of_expertise.trim(),
        // An empty date field must clear the value, not send "".
        date_of_birth: values.date_of_birth || null,
        place_of_birth: values.place_of_birth.trim(),
        nationality_text: values.nationality_text.trim(),
        gender_value: values.gender_value as Gender | "",
        marital_status: values.marital_status as MaritalStatus | "",
      },
      { onSuccess: () => setEditing(false) },
    );
  });

  const rows: [string, string][] = [
    ["Pronouns", bio.pronouns],
    ["About", bio.public_biography],
    ["Professional interests", bio.professional_interests],
    ["Areas of expertise", bio.areas_of_expertise],
    ["Date of birth", bio.date_of_birth ?? ""],
    ["Place of birth", bio.place_of_birth],
    ["Nationality", bio.nationality_text],
    ["Gender", bio.gender_value ? GENDER_LABEL[bio.gender_value] : ""],
    [
      "Marital status",
      bio.marital_status ? MARITAL_STATUS_LABEL[bio.marital_status] : "",
    ],
  ];
  const filled = rows.filter(([, value]) => value);

  return (
    <Paper withBorder radius="md" p="md">
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <Group gap="sm">
            <Text fw={600} size="sm">
              About you
            </Text>
            <VerificationBadge status={bio.verification_status} compact />
          </Group>
          {!readOnly && !editing ? (
            <Button
              variant="subtle"
              size="compact-xs"
              color="brand"
              leftSection={<PencilSimpleIcon size={13} aria-hidden />}
              onClick={() => setEditing(true)}
            >
              Edit
            </Button>
          ) : null}
        </Group>

        {editing ? (
          <form onSubmit={handleSubmit}>
            <Stack gap="sm">
              {willRevert ? (
                <Alert
                  variant="light"
                  color="orange"
                  icon={<SealCheckIcon size={16} aria-hidden />}
                >
                  This biography has been verified. Saving a change marks it
                  unverified again until someone in HR re-checks it.
                </Alert>
              ) : null}

              <TextInput
                label="Pronouns"
                placeholder="she/her, he/him, they/them…"
                {...form.getInputProps("pronouns")}
              />
              <Textarea
                label="About"
                autosize
                minRows={3}
                {...form.getInputProps("public_biography")}
              />
              <Textarea
                label="Professional interests"
                autosize
                minRows={2}
                {...form.getInputProps("professional_interests")}
              />
              <Textarea
                label="Areas of expertise"
                autosize
                minRows={2}
                {...form.getInputProps("areas_of_expertise")}
              />

              <Text size="xs" c="dimmed" mt="xs">
                The fields below are confidential and never appear in the
                directory. Only you can enter them — not even HR can.
              </Text>

              <Group grow>
                <TextInput
                  type="date"
                  label="Date of birth"
                  {...form.getInputProps("date_of_birth")}
                />
                <TextInput
                  label="Place of birth"
                  {...form.getInputProps("place_of_birth")}
                />
              </Group>
              <Group grow>
                <Select
                  label="Gender"
                  data={toOptions(GENDER_LABEL)}
                  clearable
                  {...form.getInputProps("gender_value")}
                />
                <Select
                  label="Marital status"
                  data={toOptions(MARITAL_STATUS_LABEL)}
                  clearable
                  {...form.getInputProps("marital_status")}
                />
              </Group>
              <TextInput
                label="Nationality"
                {...form.getInputProps("nationality_text")}
              />

              <Group justify="flex-end" gap="sm" mt="xs">
                <Button
                  variant="subtle"
                  color="gray"
                  onClick={() => {
                    form.reset();
                    setEditing(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  color="brand"
                  loading={mutation.isPending}
                >
                  Save
                </Button>
              </Group>
            </Stack>
          </form>
        ) : filled.length === 0 ? (
          <Text size="sm" c="dimmed">
            Nothing here yet. This is the one part of your profile you can
            always fill in yourself.
          </Text>
        ) : (
          <Stack gap={8}>
            {filled.map(([label, value]) => (
              <Stack key={label} gap={2}>
                <Text size="xs" c="dimmed">
                  {label}
                </Text>
                <Text size="sm">{value}</Text>
              </Stack>
            ))}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
