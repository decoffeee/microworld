"use client";

import { useState } from "react";
import {
  Button,
  FileButton,
  Group,
  Menu,
  Stack,
  Text,
  modals,
} from "@peppermint/ui";
import { DotsThreeIcon } from "@phosphor-icons/react/dist/csr/DotsThree";
import { ArchiveIcon } from "@phosphor-icons/react/dist/csr/Archive";

import { ProfileAvatar } from "@/components";
import {
  isProfilesPermissionDenied,
  resolveProfileName,
  useRetireProfilePhoto,
  useUploadProfilePhoto,
} from "@/lib/profiles";
import type { PhotoManagerProps } from "../../Profile.types";

const ACCEPTED = "image/jpeg,image/png,image/webp";

/**
 * The profile photo, and the two things you can do to it.
 *
 * "Retire" is not a rename of "delete" — the backend keeps both the row and the
 * stored file and only clears the current flag, so calling it deletion would
 * promise an erasure that does not happen. The confirmation says what actually
 * occurs.
 *
 * A `403` on either action means the account holds no `profiles.profile_photo`
 * binding. That is an administrator's to grant, so the controls hide rather
 * than sitting there failing.
 */
export function PhotoManager({
  profile,
  organizationId,
  readOnly,
}: PhotoManagerProps) {
  const [denied, setDenied] = useState(false);
  const upload = useUploadProfilePhoto(profile.id, organizationId ?? undefined);
  const retire = useRetireProfilePhoto(profile.id, organizationId ?? undefined);

  const photo = profile.current_photo;
  const name = resolveProfileName(profile);

  const handleSelect = (file: File | null) => {
    if (!file) return;
    upload.mutate(
      { image: file, photo_type: "official", make_current: true },
      {
        onError: (error) => {
          if (isProfilesPermissionDenied(error)) setDenied(true);
        },
      },
    );
  };

  const confirmRetire = () => {
    if (!photo) return;
    modals.openConfirmModal({
      title: "Retire this photo?",
      children: (
        <Text size="sm">
          It stops being your current photo. The image itself is kept — this
          doesn&apos;t delete anything, and you can upload a new one at any
          time.
        </Text>
      ),
      labels: { confirm: "Retire photo", cancel: "Keep it" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () =>
        retire.mutate(photo.id, {
          onError: (error) => {
            if (isProfilesPermissionDenied(error)) setDenied(true);
          },
        }),
    });
  };

  return (
    <Stack gap="xs" align="center">
      <ProfileAvatar
        profileId={profile.id}
        photoId={photo?.id ?? null}
        name={name}
        size={96}
      />

      {readOnly ? null : denied ? (
        <Text size="xs" c="dimmed" ta="center" maw={180}>
          Your account can&apos;t change the photo. An administrator has to
          grant that.
        </Text>
      ) : (
        <Group gap={4}>
          <FileButton onChange={handleSelect} accept={ACCEPTED}>
            {(props) => (
              <Button
                {...props}
                variant="subtle"
                size="compact-xs"
                color="brand"
                loading={upload.isPending}
              >
                {photo ? "Change photo" : "Add a photo"}
              </Button>
            )}
          </FileButton>

          {photo ? (
            <Menu position="bottom-end" withinPortal>
              <Menu.Target>
                <Button
                  variant="subtle"
                  size="compact-xs"
                  color="gray"
                  aria-label="More photo actions"
                  px={6}
                >
                  <DotsThreeIcon size={16} aria-hidden />
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  color="red"
                  leftSection={<ArchiveIcon size={14} aria-hidden />}
                  onClick={confirmRetire}
                >
                  Retire photo
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          ) : null}
        </Group>
      )}
    </Stack>
  );
}
