"use client";

import { Alert, Anchor, Box, Center, Stack, Text } from "@peppermint/ui";
import { ArrowSquareOutIcon, ProhibitIcon } from "@peppermint/ui/icons";

import { adminConsoleAttachmentUrl } from "../../attachment-detail.constants";
import { usePreviewToken } from "../../attachment-detail.hooks";
import { isHeld } from "../../attachment-detail.utils";
import type { ViewerPanelProps } from "./viewer-panel.types";

const VIEWER_HEIGHT = 330;

/**
 * The main viewer region — three real states, never blended.
 *
 * **The question:** can I look at this file right now, and if not, why not?
 *
 * - **Held** — `isSafe` is false and the file is not archived. Nothing is
 *   wrong with the upload; there is simply no verdict yet, because this
 *   deployment has no scanner and nothing clears a file on its own. The
 *   "Open in console →" escalation is **absent**, not disabled, for anyone
 *   who is not an administrator — see `.claude/DESIGN.md` on hidden-beats-
 *   disabled for a control nobody but an administrator may use.
 * - **Archived** — a distinct state from held, not a variant of it. The file
 *   was fine; it was hidden from use for its own reason, and the bytes are
 *   still kept.
 * - **Usable** — the real viewer. Modelled, not implemented: an image
 *   requests a blob URL and a PDF loads in an iframe carrying the minted
 *   preview token as a query param, both gated on `isPreviewable` alone —
 *   never on `isCertifiedClean`, which a released-over-infected file never
 *   sets.
 */
export function ViewerPanel({
  attachment,
  integrity,
  isAdministrator,
}: ViewerPanelProps) {
  if (attachment.isArchived) return <ArchivedViewer />;
  if (isHeld(attachment)) {
    return (
      <HeldViewer
        attachmentId={attachment.id}
        filename={attachment.filename}
        isAdministrator={isAdministrator}
      />
    );
  }
  return <UsableViewer attachment={attachment} integrity={integrity} />;
}

function HeldViewer({
  attachmentId,
  filename,
  isAdministrator,
}: {
  attachmentId: string;
  filename: string;
  isAdministrator: boolean;
}) {
  return (
    <Stack gap="sm">
      <Center
        h={VIEWER_HEIGHT}
        style={{
          border: "1px solid var(--mantine-color-default-border)",
          borderRadius: "var(--mantine-radius-sm)",
        }}
      >
        <Stack align="center" gap={6} maw={420} p="lg">
          <ProhibitIcon
            aria-hidden
            color="var(--mantine-color-orange-6)"
            size={28}
          />
          <Text c="orange.8" fw={600} size="sm">
            Awaiting inspection
          </Text>
          <Text c="dimmed" size="xs" ta="center">
            {`This file cannot be opened, downloaded, or attached to a handoff until an administrator records an inspection verdict for ${filename}. Nothing is wrong with your upload.`}
          </Text>
        </Stack>
      </Center>

      <Alert color="orange" title={null} variant="light">
        <Stack gap={6}>
          <Text size="xs">
            No malware scanner is configured in this deployment, so no file
            clears itself. A person decides.
          </Text>
          {isAdministrator ? (
            <Anchor
              fw={600}
              href={adminConsoleAttachmentUrl(attachmentId)}
              rel="noreferrer"
              size="xs"
              target="_blank"
            >
              <Box component="span" style={{ display: "inline-flex", gap: 4 }}>
                Open in console
                <ArrowSquareOutIcon aria-hidden size={12} />
              </Box>
            </Anchor>
          ) : null}
        </Stack>
      </Alert>
    </Stack>
  );
}

function ArchivedViewer() {
  return (
    <Center
      h={VIEWER_HEIGHT}
      style={{
        border: "1px solid var(--mantine-color-default-border)",
        borderRadius: "var(--mantine-radius-sm)",
      }}
    >
      <Stack align="center" gap={6} maw={420} p="lg">
        <Text c="dimmed" fw={600} size="sm">
          Archived
        </Text>
        <Text c="dimmed" size="xs" ta="center">
          This file was hidden from use by an administrator. Its bytes are kept
          — there is no preview because there is no restore, not because
          anything was destroyed.
        </Text>
      </Stack>
    </Center>
  );
}

function UsableViewer({
  attachment,
  integrity,
}: Pick<ViewerPanelProps, "attachment" | "integrity">) {
  // The preview token is only worth minting once the region is actually
  // going to render something with it — `isPreviewable` gates it, not
  // `isCertifiedClean`, which a released-over-infected file never sets.
  const { data: token, isLoading } = usePreviewToken(
    attachment.id,
    attachment.isPreviewable,
  );

  if (!attachment.isPreviewable) {
    return (
      <Center h={VIEWER_HEIGHT}>
        <Text c="dimmed" size="xs">
          No preview is available for this file.
        </Text>
      </Center>
    );
  }

  if (isLoading || !token) {
    return (
      <Center h={VIEWER_HEIGHT}>
        <Text c="dimmed" size="xs">
          Preparing the preview…
        </Text>
      </Center>
    );
  }

  const isImage = (integrity?.detectedType ?? "").startsWith("image/");

  // Stubbed rather than rendered: there is no bytes endpoint behind this
  // fixture. In the live app, an image resolves a blob URL from a fetch
  // carrying `token.token` as a bearer/query credential and revokes it on
  // unmount; a PDF loads directly in an iframe whose `src` carries the token
  // as a query param, because a PDF viewer needs a URL it can issue its own
  // range requests against — a blob URL can't do that.
  const previewSrc = isImage
    ? `blob:stub-for-${attachment.id}` // real: URL.createObjectURL(await fetchBytes(token))
    : `/api/v1/attachments/attachments/${attachment.id}/render/?token=${token.token}`;

  return (
    <Center
      h={VIEWER_HEIGHT}
      style={{
        border: "1px solid var(--mantine-color-default-border)",
        borderRadius: "var(--mantine-radius-sm)",
      }}
    >
      <Stack align="center" gap={4}>
        <Text c="dimmed" size="xs">
          {isImage ? "Image preview" : "Document preview"} — stubbed for this
          build.
        </Text>
        <Text c="dimmed" ff="monospace" fz={10}>
          {previewSrc}
        </Text>
      </Stack>
    </Center>
  );
}
