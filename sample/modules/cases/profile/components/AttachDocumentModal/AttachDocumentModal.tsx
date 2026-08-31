"use client";

import { useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FileButton,
  Group,
  Modal,
  Progress,
  Select,
  Stack,
  Text,
  TextInput,
} from "@peppermint/ui";
import { PaperclipIcon } from "@phosphor-icons/react/dist/csr/Paperclip";
import { WarningIcon } from "@phosphor-icons/react/dist/csr/Warning";

import { tokens } from "@/config/design";
import {
  CLASSIFICATION_DESCRIPTION,
  CLASSIFICATION_LABEL,
  checkUploadable,
  describeExpectedAvailability,
  formatFileSize,
  getAllowedMimeTypes,
  getDocumentsErrorMessage,
  isElevatedClassification,
  uploadDocument,
  type Classification,
} from "@/lib/documents";
import {
  ATTACHMENT_ROLE,
  getWorkErrorMessage,
  useAttachDocument,
  type AttachmentRole,
} from "@/lib/work";
import type { AttachDocumentModalProps } from "./AttachDocumentModal.types";

const ROLE_LABEL: Record<AttachmentRole, string> = {
  primary_supporting: "Primary supporting document",
  supplementary: "Supplementary",
  reference: "Reference",
  submission: "Submission",
  review_artifact: "Review artifact",
  closure_artifact: "Closure artifact",
};

/**
 * Attach a file to a case.
 *
 * This is two operations the user experiences as one: the bytes go to
 * `documents`, then the resulting id is attached to the work item. `work` never
 * receives a file — it stores an opaque `document_id` plus a provenance
 * snapshot frozen at that moment.
 *
 * The screen has to be honest about two things the API makes easy to get wrong:
 *
 * - **Uploading successfully does not mean downloadable.** Anything but an
 *   image is quarantined pending a malware scan with no completion signal, so
 *   the expectation is set before the upload rather than explained after it.
 * - **A confidential or restricted classification hides the file from
 *   colleagues entirely** — the backend shows those only to their owner and to
 *   superusers, whatever permissions anyone else holds. Choosing one on a case
 *   attachment usually means nobody else on the case can open it, which is
 *   said plainly at the point of choosing.
 */
export function AttachDocumentModal({
  workId,
  organizationId,
  opened,
  onClose,
}: AttachDocumentModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [classification, setClassification] =
    useState<Classification>("internal");
  const [role, setRole] = useState<AttachmentRole>("primary_supporting");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allowed, setAllowed] = useState<string[] | null>(null);

  // A fresh controller per attempt: an AbortSignal is one-shot, so reusing one
  // would make every upload after the first cancel fail instantly.
  const abortRef = useRef<AbortController | null>(null);
  const attach = useAttachDocument(workId);

  const reset = () => {
    setFile(null);
    setTitle("");
    setProgress(0);
    setBusy(false);
    setError(null);
    setAllowed(null);
  };

  const handleClose = () => {
    abortRef.current?.abort();
    reset();
    onClose();
  };

  const handleSelect = (selected: File | null) => {
    setError(null);
    setAllowed(null);
    if (!selected) {
      setFile(null);
      return;
    }
    const rejection = checkUploadable(selected);
    if (rejection) {
      setFile(null);
      setError(rejection.message);
      return;
    }
    setFile(selected);
    if (!title) setTitle(selected.name);
  };

  const handleSubmit = async () => {
    if (!file || !organizationId) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    abortRef.current = new AbortController();

    try {
      const document = await uploadDocument(
        organizationId,
        {
          file,
          title_np: title.trim() || file.name,
          classification,
        },
        {
          signal: abortRef.current.signal,
          onProgress: setProgress,
        },
      );

      // The attach succeeds even while the file is still being scanned — the
      // link is valid, only the bytes are not yet servable.
      await attach.mutateAsync({
        document_id: document.id,
        attachment_role: role,
        is_primary: role === "primary_supporting",
      });

      reset();
      onClose();
    } catch (caught) {
      if ((caught as { code?: string })?.code === "ERR_CANCELED") {
        setBusy(false);
        return;
      }
      setAllowed(getAllowedMimeTypes(caught));
      // The failure can come from either module, so try both message maps
      // rather than showing a generic error for a perfectly specific refusal.
      const documentsMessage = getDocumentsErrorMessage(caught);
      setError(
        documentsMessage === "Something went wrong. Please try again."
          ? getWorkErrorMessage(caught)
          : documentsMessage,
      );
      setBusy(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title="Attach a file to this case"
      size="lg"
    >
      {/* Modal body padding is zeroed by the app theme; restored here. */}
      <Box p="md">
        <Stack gap="md">
          {!organizationId ? (
            <Alert variant="light" color="gray">
              We can&apos;t tell which organization this case belongs to yet.
              Try again in a moment.
            </Alert>
          ) : null}

          <Group gap="sm" align="center">
            <FileButton onChange={handleSelect}>
              {(props) => (
                <Button
                  {...props}
                  variant="light"
                  color="brand"
                  leftSection={<PaperclipIcon size={15} aria-hidden />}
                  disabled={busy}
                >
                  {file ? "Choose a different file" : "Choose a file"}
                </Button>
              )}
            </FileButton>
            {file ? (
              <Text size="sm" c="dimmed">
                {file.name} · {formatFileSize(file.size)}
              </Text>
            ) : null}
          </Group>

          {file ? (
            <Text size="xs" c={tokens.muted}>
              {describeExpectedAvailability(file)}
            </Text>
          ) : null}

          {error ? (
            <Alert
              variant="light"
              color="red"
              icon={<WarningIcon size={16} aria-hidden />}
            >
              <Stack gap={4}>
                <Text size="sm">{error}</Text>
                {allowed ? (
                  <Text size="xs" c="dimmed">
                    Accepted types: {allowed.join(", ")}
                  </Text>
                ) : null}
              </Stack>
            </Alert>
          ) : null}

          <TextInput
            label="Title"
            placeholder="What this document is"
            value={title}
            onChange={(event) => setTitle(event.currentTarget.value)}
            disabled={busy}
          />

          <Select
            label="Role on this case"
            data={ATTACHMENT_ROLE.map((value) => ({
              value,
              label: ROLE_LABEL[value],
            }))}
            value={role}
            onChange={(value) => value && setRole(value as AttachmentRole)}
            allowDeselect={false}
            disabled={busy}
          />

          <Select
            label="Who can see the file"
            description={CLASSIFICATION_DESCRIPTION[classification]}
            data={Object.entries(CLASSIFICATION_LABEL).map(
              ([value, label]) => ({ value, label }),
            )}
            value={classification}
            onChange={(value) =>
              value && setClassification(value as Classification)
            }
            allowDeselect={false}
            disabled={busy}
          />

          {isElevatedClassification(classification) ? (
            <Alert
              variant="light"
              color="orange"
              icon={<WarningIcon size={16} aria-hidden />}
            >
              Nobody else working on this case will be able to open this file —
              not their supervisor, not records staff. Only you and a system
              administrator can. Use “Internal” unless the contents genuinely
              need that.
            </Alert>
          ) : null}

          {busy ? (
            <Stack gap={4}>
              <Progress value={progress} size="sm" color="brand" />
              <Text size="xs" c="dimmed">
                {progress < 100
                  ? `Uploading… ${progress}%`
                  : "Uploaded — attaching to the case…"}
              </Text>
            </Stack>
          ) : null}

          <Group justify="flex-end" gap="sm">
            <Button variant="subtle" color="gray" onClick={handleClose}>
              {busy ? "Cancel upload" : "Cancel"}
            </Button>
            <Button
              color="brand"
              onClick={handleSubmit}
              disabled={!file || !organizationId}
              loading={busy}
            >
              Attach file
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  );
}
