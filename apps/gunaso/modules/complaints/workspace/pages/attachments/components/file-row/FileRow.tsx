"use client";

import Link from "next/link";

import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  Stack,
  Text,
  Tooltip,
} from "@peppermint/ui";
import {
  ArchiveIcon,
  DownloadSimpleIcon,
  EyeIcon,
  FileIcon,
  FileTextIcon,
  ImageIcon,
} from "@peppermint/ui/icons";

import {
  attachmentBadge,
  downloadUnavailableReason,
  formatBytes,
  previewUnavailableReason,
} from "../../attachments.utils";
import type { FileRowProps } from "./FileRow.types";

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "gif", "tif", "webp"]);
const TEXT_EXTENSIONS = new Set(["pdf", "txt", "csv", "docx", "pptx"]);

/**
 * Returns the rendered glyph, not the component.
 *
 * Assigning a component to a capitalised local inside a render body reads to
 * React (and to the lint rule) as creating a component per render, which
 * remounts the subtree on every update. Returning an element keeps the choice
 * a value.
 */
function fileIcon(filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  const props = {
    "aria-hidden": true,
    color: "var(--mantine-color-dimmed)",
    size: 22,
  } as const;

  if (IMAGE_EXTENSIONS.has(extension)) return <ImageIcon {...props} />;
  if (TEXT_EXTENSIONS.has(extension)) return <FileTextIcon {...props} />;
  return <FileIcon {...props} />;
}

/**
 * One file, one badge, and exactly the actions its four booleans allow.
 *
 * **The gate for every button below is `isPreviewable` / `isDownloadable` —
 * never `status`.** A missing button always carries a reason (a `Tooltip`,
 * not silence): the failure mode this row exists to avoid is a single greyed
 * control nobody can explain. See `attachments.types.ts` for why the four
 * booleans are kept separate.
 */
export function FileRow({
  attachment,
  onPreview,
  onDownload,
  onArchive,
  isPreviewing,
  isDownloading,
  isArchiving,
}: FileRowProps) {
  const badge = attachmentBadge(attachment);
  const previewReason = previewUnavailableReason(attachment);
  const downloadReason = downloadUnavailableReason(attachment);
  const canArchive = attachment.status === "available";

  return (
    <Paper withBorder p="sm" radius="sm">
      <Group align="center" justify="space-between" wrap="nowrap">
        <Group align="center" gap="sm" wrap="nowrap">
          {fileIcon(attachment.originalFilename)}
          <Stack gap={0}>
            <Link
              href={`/attachments/${attachment.id}`}
              style={{ color: "inherit", textDecoration: "none" }}
            >
              <Text fw={600} size="sm" style={{ wordBreak: "break-word" }}>
                {attachment.originalFilename}
              </Text>
            </Link>
            <Text c="dimmed" size="xs">
              {formatBytes(attachment.sizeBytes)} · uploaded{" "}
              {attachment.uploadedAt.ad} by {attachment.uploadedByName}
            </Text>
          </Stack>
        </Group>

        <Group gap="xs" wrap="nowrap">
          <Badge color={badge.color} variant="light">
            {badge.label}
          </Badge>

          <ActionButton
            disabledReason={previewReason}
            icon={EyeIcon}
            label="Preview"
            loading={isPreviewing}
            onClick={() => onPreview(attachment)}
          />
          <ActionButton
            disabledReason={downloadReason}
            icon={DownloadSimpleIcon}
            label="Download"
            loading={isDownloading}
            onClick={() => onDownload(attachment)}
          />
          {canArchive ? (
            <Tooltip label="Filing decision, not a safety one — stays downloadable.">
              <ActionIcon
                aria-label="Archive"
                loading={isArchiving}
                onClick={() => onArchive(attachment)}
                size="sm"
                variant="subtle"
              >
                <ArchiveIcon size={14} />
              </ActionIcon>
            </Tooltip>
          ) : null}
        </Group>
      </Group>
    </Paper>
  );
}

interface ActionButtonProps {
  label: string;
  icon: typeof EyeIcon;
  onClick: () => void;
  loading: boolean;
  /** `null` = available. Any string = missing, and this is why. */
  disabledReason: string | null;
}

function ActionButton({
  label,
  icon: Icon,
  onClick,
  loading,
  disabledReason,
}: ActionButtonProps) {
  if (disabledReason) {
    return (
      <Tooltip label={disabledReason} multiline w={220}>
        {/* Disabled elements don't fire pointer events, so the tooltip needs
            a non-disabled wrapper to attach its listeners to. */}
        <Box>
          <Button
            aria-label={`${label} — unavailable: ${disabledReason}`}
            disabled
            leftSection={<Icon size={14} />}
            size="xs"
            variant="subtle"
          >
            {label}
          </Button>
        </Box>
      </Tooltip>
    );
  }

  return (
    <Button
      leftSection={<Icon size={14} />}
      loading={loading}
      onClick={onClick}
      size="xs"
      variant="light"
    >
      {label}
    </Button>
  );
}
