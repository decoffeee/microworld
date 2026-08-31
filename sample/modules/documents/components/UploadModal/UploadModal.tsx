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
  Textarea,
} from "@peppermint/ui";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { WarningIcon } from "@phosphor-icons/react/dist/csr/Warning";

import { tokens } from "@/config/design";
import {
  CLASSIFICATION_DESCRIPTION,
  CLASSIFICATION_LABEL,
  checkUploadable,
  describeExpectedAvailability,
  fileAvailability,
  formatFileSize,
  getAllowedMimeTypes,
  getDocumentsErrorMessage,
  isElevatedClassification,
  useUploadDocument,
  type Classification,
  type DocumentDetail,
} from "@/lib/documents";
import type { UploadModalProps } from "../../Documents.types";

/**
 * Add a document to the organization's library.
 *
 * The success state is the interesting part. Uploading returns `201` for both
 * an image that is already downloadable and a PDF that will sit in quarantine
 * for an unbounded time, so this stays open afterwards and reports which
 * actually happened rather than closing on a `201` and letting the user
 * discover the difference on the detail screen.
 */
export function UploadModal({
  organizationId,
  opened,
  onClose,
}: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [titleNp, setTitleNp] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [description, setDescription] = useState("");
  const [classification, setClassification] =
    useState<Classification>("internal");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [allowed, setAllowed] = useState<string[] | null>(null);
  const [uploaded, setUploaded] = useState<DocumentDetail | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const upload = useUploadDocument(organizationId ?? "", {
    notifyError: false,
  });

  const reset = () => {
    setFile(null);
    setTitleNp("");
    setTitleEn("");
    setDescription("");
    setClassification("internal");
    setProgress(0);
    setError(null);
    setAllowed(null);
    setUploaded(null);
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
    if (!titleNp && !titleEn) setTitleEn(selected.name);
  };

  const handleUpload = () => {
    if (!file || !organizationId) return;
    setError(null);
    setProgress(0);
    abortRef.current = new AbortController();

    upload.mutate(
      {
        payload: {
          file,
          title_np: titleNp.trim() || undefined,
          title_en: titleEn.trim() || undefined,
          description: description.trim() || undefined,
          classification,
        },
        signal: abortRef.current.signal,
        onProgress: setProgress,
      },
      {
        onSuccess: (document) => setUploaded(document),
        onError: (caught) => {
          if ((caught as { code?: string })?.code === "ERR_CANCELED") return;
          setAllowed(getAllowedMimeTypes(caught));
          setError(getDocumentsErrorMessage(caught));
        },
      },
    );
  };

  if (uploaded) {
    const availability = fileAvailability(
      uploaded.current_version,
      uploaded.document_status,
    );
    return (
      <Modal opened={opened} onClose={handleClose} title="File added" size="lg">
        <Box p="md">
          <Stack gap="md">
            <Alert
              variant="light"
              color={availability.canDownload ? "green" : "blue"}
            >
              <Stack gap={4}>
                <Text size="sm" fw={600}>
                  {availability.label}
                </Text>
                <Text size="sm">{availability.description}</Text>
              </Stack>
            </Alert>
            <Group justify="flex-end" gap="sm">
              <Button variant="subtle" color="gray" onClick={reset}>
                Add another
              </Button>
              <Button color="brand" onClick={handleClose}>
                Done
              </Button>
            </Group>
          </Stack>
        </Box>
      </Modal>
    );
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title="Add a document"
      size="lg"
    >
      <Box p="md">
        <Stack gap="md">
          <Group gap="sm" align="center">
            <FileButton onChange={handleSelect}>
              {(props) => (
                <Button
                  {...props}
                  variant="light"
                  color="brand"
                  leftSection={<UploadSimpleIcon size={15} aria-hidden />}
                  disabled={upload.isPending}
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

          <Group grow>
            <TextInput
              label="Title (Devanagari)"
              value={titleNp}
              onChange={(event) => setTitleNp(event.currentTarget.value)}
              disabled={upload.isPending}
            />
            <TextInput
              label="Title (English)"
              description="An independent title, not a translation."
              value={titleEn}
              onChange={(event) => setTitleEn(event.currentTarget.value)}
              disabled={upload.isPending}
            />
          </Group>

          <Textarea
            label="Description"
            autosize
            minRows={2}
            value={description}
            onChange={(event) => setDescription(event.currentTarget.value)}
            disabled={upload.isPending}
          />

          <Select
            label="Sensitivity"
            description={CLASSIFICATION_DESCRIPTION[classification]}
            data={Object.entries(CLASSIFICATION_LABEL).map(
              ([value, label]) => ({
                value,
                label,
              }),
            )}
            value={classification}
            onChange={(value) =>
              value && setClassification(value as Classification)
            }
            allowDeselect={false}
            disabled={upload.isPending}
          />

          {isElevatedClassification(classification) ? (
            <Alert
              variant="light"
              color="orange"
              icon={<WarningIcon size={16} aria-hidden />}
            >
              Nobody but you and a system administrator will be able to see this
              document — not records staff, not your supervisor, whatever
              permissions they hold.
            </Alert>
          ) : null}

          <Text size="xs" c="dimmed">
            Titles and sensitivity can only be set now — there is no way to edit
            them afterwards.
          </Text>

          {upload.isPending ? (
            <Progress value={progress} size="sm" color="brand" />
          ) : null}

          <Group justify="flex-end" gap="sm">
            <Button variant="subtle" color="gray" onClick={handleClose}>
              {upload.isPending ? "Cancel upload" : "Cancel"}
            </Button>
            <Button
              color="brand"
              onClick={handleUpload}
              disabled={!file || !organizationId}
              loading={upload.isPending}
            >
              Add document
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  );
}
