"use client";

import "@peppermint/ui/styles/dropzone.css";

import { Dropzone } from "@peppermint/ui/dropzone";
import { Group, Loader, Stack, Text } from "@peppermint/ui";
import { CloudArrowUpIcon, WarningIcon } from "@peppermint/ui/icons";

import type { UploadZoneProps } from "./UploadZone.types";

/**
 * The one-at-a-time picker.
 *
 * `maxFiles={1}` is the enforcement, not just the copy: Mantine's Dropzone
 * refuses a multi-file drop outright rather than silently taking the first
 * file and discarding the rest, so "one at a time" is true even for an
 * operator who drags in a folder's worth of evidence photos.
 *
 * The actual accept/size/quota refusal always comes from the server
 * (`attachments.api.ts` → `uploadAttachment`) — this control does not
 * duplicate that validation, because the live policy is the only source of
 * truth for it (`attachments.types.ts`).
 */
export function UploadZone({
  onUpload,
  isUploading,
  isOverBudget,
}: UploadZoneProps) {
  if (isOverBudget) {
    return (
      <Group
        gap="xs"
        p="md"
        style={{
          border: "1px dashed var(--mantine-color-orange-4)",
          borderRadius: "var(--mantine-radius-sm)",
        }}
        wrap="nowrap"
      >
        <WarningIcon
          aria-hidden
          color="var(--mantine-color-orange-6)"
          size={20}
        />
        <Text size="sm">
          This complaint is out of room. Archive a file you no longer need the
          original of, or free space before uploading another.
        </Text>
      </Group>
    );
  }

  return (
    <Dropzone
      disabled={isUploading}
      loading={isUploading}
      maxFiles={1}
      multiple={false}
      onDrop={(files) => {
        const file = files[0];
        if (file) onUpload(file);
      }}
    >
      <Group
        gap="sm"
        justify="center"
        mih={96}
        style={{ pointerEvents: "none" }}
      >
        {isUploading ? (
          <Loader size="sm" />
        ) : (
          <CloudArrowUpIcon
            aria-hidden
            color="var(--mantine-color-dimmed)"
            size={28}
          />
        )}
        <Stack gap={2}>
          <Text size="sm">
            Drop a file here, or choose one — one at a time.
          </Text>
          <Text c="dimmed" size="xs">
            There is no bulk upload.
          </Text>
        </Stack>
      </Group>
    </Dropzone>
  );
}
