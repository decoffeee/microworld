"use client";

import { useState } from "react";
import { Button, FileButton, Group, Image, Stack, Text } from "@peppermint/ui";
import { CameraIcon } from "@phosphor-icons/react/dist/csr/Camera";

import {
  isProfilesPermissionDenied,
  useUploadProfilePhoto,
} from "@/lib/profiles";
import { tokens } from "@/config/design";
import type { OnboardingStepProps } from "../../Onboarding.types";
import { ONBOARDING_STEPS } from "../../onboarding.steps";

const STEP = ONBOARDING_STEPS.find((s) => s.id === "photo")!;

/** Advisory only — the backend sniffs the real type and enforces its own caps. */
const ACCEPTED = "image/jpeg,image/png,image/webp";

/**
 * A profile photo.
 *
 * Unlike a document upload, this is available the moment it finishes: images
 * take the sanitized release path — re-encoded, EXIF stripped — so there is no
 * scan wait to explain. The preview is a local object URL of the chosen file,
 * not a fetch of the stored bytes, so nothing here depends on the photo
 * download permission the user may not have.
 */
export function StepPhoto({ profile, onDone, onDenied }: OnboardingStepProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const mutation = useUploadProfilePhoto(profile.id);

  const handleSelect = (selected: File | null) => {
    setFile(selected);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return selected ? URL.createObjectURL(selected) : null;
    });
  };

  const handleUpload = () => {
    if (!file) return;
    mutation.mutate(
      { image: file, photo_type: "official", make_current: true },
      {
        onSuccess: () => {
          if (previewUrl) URL.revokeObjectURL(previewUrl);
          onDone();
        },
        onError: (error) => {
          if (isProfilesPermissionDenied(error)) onDenied(STEP);
        },
      },
    );
  };

  return (
    <Stack gap="md" align="center">
      {previewUrl ? (
        <Image
          src={previewUrl}
          alt="The photo you selected"
          w={140}
          h={140}
          radius="50%"
          fit="cover"
        />
      ) : (
        <Stack
          align="center"
          justify="center"
          w={140}
          h={140}
          style={{
            borderRadius: "50%",
            border: `1px dashed ${tokens.line}`,
            color: tokens.muted,
          }}
        >
          <CameraIcon size={28} aria-hidden />
        </Stack>
      )}

      <Text size="xs" c="dimmed" ta="center">
        A JPEG, PNG or WebP. Face clearly visible, as on an ID photo.
      </Text>

      <Group gap="sm">
        <FileButton onChange={handleSelect} accept={ACCEPTED}>
          {(props) => (
            <Button {...props} variant="light" color="brand">
              {file ? "Choose a different photo" : "Choose a photo"}
            </Button>
          )}
        </FileButton>
        <Button
          color="brand"
          onClick={handleUpload}
          disabled={!file}
          loading={mutation.isPending}
        >
          Save and continue
        </Button>
      </Group>
    </Stack>
  );
}
