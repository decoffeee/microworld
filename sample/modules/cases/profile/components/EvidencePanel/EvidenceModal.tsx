"use client";

import {
  Button,
  Group,
  Modal,
  Select,
  Stack,
  Textarea,
  TextInput,
  useQuery,
} from "@peppermint/ui";
import {
  FormWrapper,
  useFormControls,
  useFormInstance,
} from "@peppermint/admin";
import { z } from "zod";

import { documentKeys, listDocuments } from "@/lib/documents";

import {
  getWorkErrorMessage,
  FILE_BACKED_EVIDENCE_TYPES,
  TEXT_EVIDENCE_TYPES,
  isFileBackedEvidenceType,
  useSubmitEvidence,
  type EvidenceType,
} from "@/lib/work";
import type {
  EvidenceFormValues,
  EvidenceModalProps,
} from "./EvidenceModal.types";

function humanize(value: string): string {
  const spaced = value.replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * Every evidence type the backend accepts. The two file-backed ones were
 * refused with a 503 until the document gate opened; they now require a
 * `document_id`, and declaring one without it is `WORK_EVIDENCE_INVALID`.
 */
const EVIDENCE_TYPE_OPTIONS = [
  ...TEXT_EVIDENCE_TYPES,
  ...FILE_BACKED_EVIDENCE_TYPES,
].map((v) => ({ value: v, label: humanize(v) }));

const schema = z
  .object({
    evidence_type: z.string().min(1, "Pick an evidence type"),
    title: z.string().trim().min(1, "A title is required"),
    text_payload: z.string(),
    external_reference: z.string(),
    document_id: z.string(),
    purpose: z.string(),
  })
  // A file-backed type is a claim that a file exists; the backend refuses one
  // without a document, so the form does too rather than sending a guaranteed
  // 422.
  .refine(
    (values) =>
      !isFileBackedEvidenceType(values.evidence_type as EvidenceType) ||
      Boolean(values.document_id),
    {
      path: ["document_id"],
      message: "Choose the file this evidence refers to",
    },
  );

function EvidenceFields({
  onCancel,
  organizationId,
}: {
  onCancel: () => void;
  organizationId: string | null;
}) {
  const { form } = useFormInstance<EvidenceFormValues>();
  const { handleSubmit, isLoading } = useFormControls();
  const isExternal = form.values.evidence_type === "external_reference";
  const isFileBacked = isFileBackedEvidenceType(
    form.values.evidence_type as EvidenceType,
  );

  // Only fetched once a file-backed type is chosen — most evidence isn't, and
  // this is a full document list for the organization.
  const documents = useQuery({
    queryKey: documentKeys.documentList({
      organization_id: organizationId ?? "",
      page_size: 100,
    }),
    queryFn: () =>
      listDocuments({
        organization_id: organizationId as string,
        page_size: 100,
      }),
    enabled: isFileBacked && Boolean(organizationId),
    retry: false,
  });

  return (
    <Stack gap="md">
      <Select
        label="Evidence type"
        placeholder="What kind of evidence?"
        data={EVIDENCE_TYPE_OPTIONS}
        required
        {...form.getInputProps("evidence_type")}
      />
      <TextInput
        label="Title"
        placeholder="Short label for this evidence"
        required
        {...form.getInputProps("title")}
      />
      {isFileBacked ? (
        <Select
          label="Which file"
          placeholder={
            documents.isLoading ? "Loading files…" : "Choose a document"
          }
          data={(documents.data?.items ?? []).map((doc) => ({
            value: doc.id,
            label:
              doc.title_en || doc.title_np || doc.title_romanized || doc.id,
          }))}
          description="The file must already be uploaded to this organization. Attach it under Files first if it isn't."
          searchable
          required
          {...form.getInputProps("document_id")}
        />
      ) : null}
      {isExternal ? (
        <TextInput
          label="External reference"
          placeholder="A URL or reference id"
          {...form.getInputProps("external_reference")}
        />
      ) : (
        <Textarea
          label="Content"
          placeholder="The evidence text"
          autosize
          minRows={3}
          {...form.getInputProps("text_payload")}
        />
      )}
      <Textarea
        label="Purpose"
        description="Optional — why this supports the work"
        autosize
        minRows={2}
        {...form.getInputProps("purpose")}
      />
      <Group justify="flex-end" gap="sm" mt="xs">
        <Button variant="default" onClick={onCancel}>
          Cancel
        </Button>
        <Button loading={isLoading} onClick={handleSubmit}>
          Submit evidence
        </Button>
      </Group>
    </Stack>
  );
}

export function EvidenceModal({
  workId,
  organizationId = null,
  opened,
  onClose,
}: EvidenceModalProps) {
  const submit = useSubmitEvidence(workId);

  async function onSubmit(values: EvidenceFormValues) {
    const isExternal = values.evidence_type === "external_reference";
    const isFileBacked = isFileBackedEvidenceType(
      values.evidence_type as EvidenceType,
    );
    try {
      await submit.mutateAsync({
        evidence_type: values.evidence_type as EvidenceType,
        title: values.title.trim(),
        text_payload: isExternal
          ? undefined
          : values.text_payload.trim() || undefined,
        external_reference: isExternal
          ? values.external_reference.trim() || undefined
          : undefined,
        document_id: isFileBacked ? values.document_id : undefined,
        purpose: values.purpose.trim() || undefined,
      });
      onClose();
      return { ok: true };
    } catch (e) {
      return { ok: false, message: getWorkErrorMessage(e) };
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Submit evidence"
      centered
      radius="md"
      size={520}
      closeOnClickOutside={false}
    >
      <FormWrapper<EvidenceFormValues>
        key={opened ? "open" : "closed"}
        initial={{
          evidence_type: "",
          document_id: "",
          title: "",
          text_payload: "",
          external_reference: "",
          purpose: "",
        }}
        validation={[schema]}
        finalSubmitFn={onSubmit}
      >
        <EvidenceFields organizationId={organizationId} onCancel={onClose} />
      </FormWrapper>
    </Modal>
  );
}
