"use client";

import { AuthedImage } from "@/components/authed-image";
import { Box, Button, FileButton, Group, Stack, Text } from "@peppermint/ui";
import { ImageIcon } from "@peppermint/ui/icons";

import { mediaSrc } from "../../company.constants";
import type { MediaSlotProps } from "./media-slot.types";
import classes from "./media-slot.module.css";

const PREVIEW_SIZE = 72;

/**
 * One of the three write-only image slots.
 *
 * ## Why there is no remove button
 *
 * `company`: *"Images can be replaced, never cleared. `null` is rejected, and
 * there is no delete endpoint."* A remove control would be a button for an
 * operation the API does not have — it would either fail or, worse, be wired to
 * something that looks like it worked. So the only action is **Replace**, and
 * the section says so in words rather than leaving the absence to be noticed.
 *
 * ## Why the preview sits on a coloured ground
 *
 * The two logo fields are named the opposite of how they read (`logo_light` is
 * *for* dark backgrounds). Labelling by use fixes half the problem; the other
 * half is that a white-on-transparent logo is invisible against a white card,
 * so an operator cannot tell they uploaded the wrong one. Each preview sits on
 * the ground the image is **for**, and the mistake becomes visible here instead
 * of on the live storefront.
 *
 * ## Why `AuthedImage` and not an `<img>`
 *
 * `/company/media/<field>/` is behind the staff bearer token, and an `<img src>`
 * cannot carry a header. `AuthedImage` fetches the bytes through the configured
 * client and revokes its own object URL.
 *
 * ### Output contract
 *
 * Loading and request-failed belong to `AuthedImage` — a slot whose bytes
 * cannot be fetched says so under the frame. Empty is the "Nothing uploaded
 * yet" ground. Pending is the chosen-file line, which is deliberately *not* a
 * preview: rendering the local file would show the operator an image the server
 * has not accepted, and the size and type checks happen on save.
 */
export function MediaSlot({
  field,
  label,
  description,
  preview,
  maxBytes,
  path,
  updatedAt,
  pending,
  onPick,
  error,
  disabled,
}: MediaSlotProps) {
  const limitMb = Math.round(maxBytes / (1024 * 1024));

  return (
    <Stack gap={6}>
      <Text component="label" fw={500} size="sm">
        {label}
      </Text>

      <Text c="dimmed" size="xs">
        {description}
      </Text>

      <Box className={`${classes.frame} ${classes[preview]}`}>
        {path ? (
          <AuthedImage
            alt={`${label} — current`}
            size={PREVIEW_SIZE}
            src={mediaSrc(path, updatedAt)}
            unavailableLabel="Could not load"
          />
        ) : (
          <Group gap={6}>
            <ImageIcon aria-hidden size={14} />
            <Text c="dimmed" size="xs">
              Nothing uploaded yet
            </Text>
          </Group>
        )}
      </Box>

      <Group gap="xs">
        <FileButton
          accept="image/jpeg,image/png,image/webp"
          onChange={(file) => onPick(field, file)}
        >
          {(props) => (
            <Button {...props} disabled={disabled} size="xs" variant="default">
              {path ? "Replace" : "Upload"}
            </Button>
          )}
        </FileButton>

        <Text c="dimmed" size="xs">
          Up to {limitMb} MB
        </Text>
      </Group>

      {pending ? (
        <Text size="xs">{pending.name} — saved when you save the profile.</Text>
      ) : null}

      {error ? (
        <Text c="red" size="xs">
          {error}
        </Text>
      ) : null}
    </Stack>
  );
}
