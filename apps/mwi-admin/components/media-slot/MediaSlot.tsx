"use client";

import { useState } from "react";

import { Box, Button, FileButton, Group, Stack, Text } from "@peppermint/ui";
import { ImageIcon, TrashIcon, UploadSimpleIcon } from "@peppermint/ui/icons";

import { AuthedImage } from "../authed-image";
import classes from "./MediaSlot.module.css";
import type { MediaSlotProps } from "./MediaSlot.types";

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const FIVE_MB = 5 * 1024 * 1024;

/**
 * One image field: preview, upload or replace, remove.
 *
 * **Each action is its own request.** The backend refuses a request carrying
 * more than one file (`BAD_REQUEST`), so a form never batches images: the slot
 * hands the file to the caller, which PATCHes it alone. That is also why the
 * slot needs a saved record — on a create page it is not rendered.
 *
 * **Checked before sending.** JPEG, PNG or WEBP up to 5 MB — the server's own
 * limits (`content`, `inventory`, `company`) — so a wrong file is refused here
 * in a sentence rather than after an upload.
 *
 * **The preview is the server's copy**, fetched through `AuthedImage` (drafts'
 * images are behind the staff token). A chosen file is never previewed locally:
 * that would show an image the server has not accepted.
 */
export function MediaSlot({
  label,
  description,
  url,
  onUpload,
  onRemove,
  pending,
  error,
  disabled,
  previewWidth = 160,
  previewHeight = 100,
  fit = "cover",
  ground = "paper",
  maxBytes = FIVE_MB,
}: MediaSlotProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const limitMb = Math.round(maxBytes / (1024 * 1024));

  const pick = (file: File | null) => {
    if (!file) return;
    if (!ACCEPT.includes(file.type)) {
      setLocalError("Use a JPEG, PNG or WEBP image.");
      return;
    }
    if (file.size > maxBytes) {
      setLocalError(`That file is over ${limitMb} MB.`);
      return;
    }
    setLocalError(null);
    onUpload(file);
  };

  const shownError = localError ?? error;

  return (
    <Stack gap={6}>
      <Text fw={500} size="sm">
        {label}
      </Text>
      {description ? (
        <Text c="dimmed" size="xs">
          {description}
        </Text>
      ) : null}

      <Box
        className={`${classes.frame} ${classes[ground]}`}
        h={previewHeight}
        w={previewWidth}
      >
        {url ? (
          <AuthedImage
            alt={`${label} — current`}
            fit={fit}
            height={previewHeight}
            src={url}
            unavailableLabel="Could not load"
            width={previewWidth}
          />
        ) : (
          <Group gap={6}>
            <ImageIcon aria-hidden size={14} />
            <Text c="dimmed" size="xs">
              No image
            </Text>
          </Group>
        )}
      </Box>

      <Group gap="xs">
        <FileButton accept={ACCEPT.join(",")} onChange={pick}>
          {(props) => (
            <Button
              {...props}
              aria-label={`${url ? "Replace" : "Upload"} ${label.toLowerCase()}`}
              disabled={disabled}
              leftSection={<UploadSimpleIcon size={14} />}
              loading={pending}
              size="xs"
              variant="default"
            >
              {url ? "Replace" : "Upload"}
            </Button>
          )}
        </FileButton>

        {url && onRemove ? (
          <Button
            aria-label={`Remove ${label.toLowerCase()}`}
            color="red"
            disabled={disabled || pending}
            leftSection={<TrashIcon size={14} />}
            onClick={onRemove}
            size="xs"
            variant="subtle"
          >
            Remove
          </Button>
        ) : null}

        <Text c="dimmed" size="xs">
          JPEG, PNG or WEBP · up to {limitMb} MB
        </Text>
      </Group>

      {shownError ? (
        <Text c="red" role="alert" size="xs">
          {shownError}
        </Text>
      ) : null}
    </Stack>
  );
}
