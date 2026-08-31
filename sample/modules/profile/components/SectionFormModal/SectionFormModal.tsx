"use client";

import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
  modals,
  useForm,
} from "@peppermint/ui";
import { SealCheckIcon } from "@phosphor-icons/react/dist/csr/SealCheck";

import {
  editRevertsVerification,
  isProfilesPermissionDenied,
  useCreateSectionItem,
  useUpdateSectionItem,
  type SectionWriteMap,
  type VerificationStatus,
} from "@/lib/profiles";
import { fieldValue, recordId } from "../../profileView";
import type { SectionField } from "../../profile.sections";
import type { SectionFormModalProps } from "../../Profile.types";

type Values = Record<string, string | number | boolean>;

/** Initial value per control kind, so a switch never starts as `""`. */
function initialFor(field: SectionField, current: unknown): Values[string] {
  if (field.control.kind === "switch") return Boolean(current);
  if (current === null || current === undefined) return "";
  return String(current);
}

/**
 * Drop empty strings before sending.
 *
 * The backend distinguishes "" (a legitimately blank text field) from `null` (a
 * cleared date), and rejects `""` where it expects a date. Sending only what
 * the user actually filled in also keeps a partial edit from blanking fields
 * the form happens not to show.
 */
function toPayload(values: Values, fields: SectionField[]) {
  const payload: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.name];
    if (typeof value === "boolean") {
      payload[field.name] = value;
      continue;
    }
    const text = String(value ?? "").trim();
    if (!text) {
      // A date the user cleared must be sent as null to actually clear it;
      // everything else is simply omitted.
      if (field.control.kind === "date") payload[field.name] = null;
      continue;
    }
    payload[field.name] = text;
  }
  return payload;
}

/**
 * Add or edit one record in any of the thirteen sections.
 *
 * Entirely driven by the section definition — there is no per-section form
 * component, because every section is the same four endpoints over a different
 * field list. Adding a field is a line in `profile.sections.ts`.
 *
 * Two behaviours it owns rather than leaving to each caller: warning before an
 * edit that will silently un-verify a record, and turning a `403` into an
 * explanation instead of a red toast, since lacking the section's permission
 * key is an ordinary state here.
 */
export function SectionFormModal({
  definition,
  profileId,
  organizationId,
  opened,
  onClose,
  record,
}: SectionFormModalProps) {
  const isEdit = Boolean(record);

  const create = useCreateSectionItem(profileId, definition.segment, {
    organization: organizationId ?? undefined,
    notifyError: false,
  });
  const update = useUpdateSectionItem(profileId, definition.segment, {
    organization: organizationId ?? undefined,
    notifyError: false,
  });

  const form = useForm<Values>({
    initialValues: Object.fromEntries(
      definition.fields.map((field) => [
        field.name,
        initialFor(field, record ? fieldValue(record, field.name) : undefined),
      ]),
    ),
    // Required for `isDirty()` to mean anything.
    validateInputOnBlur: true,
    validate: Object.fromEntries(
      definition.fields
        .filter((field) => field.required)
        .map((field) => [
          field.name,
          (value: unknown) => (String(value ?? "").trim() ? null : "Required"),
        ]),
    ),
  });

  const status = record
    ? (fieldValue(record, "verification_status") as VerificationStatus)
    : undefined;
  const willRevert =
    definition.verifiable && status ? editRevertsVerification(status) : false;

  const mutation = isEdit ? update : create;
  const denied = mutation.isError && isProfilesPermissionDenied(mutation.error);

  /**
   * Closing with unsaved edits asks first. These forms are long — career
   * history and addresses run to nine fields — and losing them to a stray
   * click on the overlay is the kind of thing people don't come back from.
   */
  const requestClose = () => {
    if (!form.isDirty()) {
      onClose();
      return;
    }
    modals.openConfirmModal({
      title: "Discard your changes?",
      children: (
        <Text size="sm">
          You&apos;ve edited this {definition.singular} without saving. Closing
          now loses those changes.
        </Text>
      ),
      labels: { confirm: "Discard", cancel: "Keep editing" },
      confirmProps: { color: "red" },
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onConfirm: () => {
        form.reset();
        onClose();
      },
    });
  };

  const handleSubmit = form.onSubmit((values) => {
    const payload = toPayload(values, definition.fields);
    const done = () => {
      form.reset();
      onClose();
    };

    /**
     * This is where structural typing runs out, and it does so honestly.
     *
     * The form is generated from a runtime table, so its output is a
     * `Record<string, unknown>` that TypeScript cannot relate to thirteen
     * distinct write shapes. What guarantees correctness instead is the table
     * itself: field names come from the `*Write` types, and every field marked
     * `required` is enforced by the validator above before this runs.
     *
     * The `lib` layer's correlated `(segment, payload)` tuple still protects
     * every hand-written call site — this is the one place a generic form
     * crosses the boundary, and it is contained to these two lines.
     */
    type Write = SectionWriteMap[typeof definition.segment];

    if (isEdit && record) {
      update.mutate(
        {
          itemId: recordId(record),
          payload: payload as unknown as Partial<Write>,
        },
        { onSuccess: done },
      );
      return;
    }
    create.mutate(payload as unknown as Write, { onSuccess: done });
  });

  const renderField = (field: SectionField) => {
    const props = form.getInputProps(
      field.name,
      field.control.kind === "switch" ? { type: "checkbox" } : undefined,
    );
    const common = {
      label: field.label,
      description: field.help,
      withAsterisk: field.required,
    };

    switch (field.control.kind) {
      case "textarea":
        return (
          <Textarea
            key={field.name}
            {...common}
            autosize
            minRows={field.control.rows ?? 2}
            placeholder={field.control.placeholder}
            {...props}
          />
        );
      case "number":
        return (
          <NumberInput
            key={field.name}
            {...common}
            placeholder={field.control.placeholder}
            {...props}
          />
        );
      case "date":
        return (
          <TextInput key={field.name} {...common} type="date" {...props} />
        );
      case "switch":
        return (
          <Switch
            key={field.name}
            label={field.label}
            description={field.help}
            color="brand"
            {...props}
          />
        );
      case "select":
        return (
          <Select
            key={field.name}
            {...common}
            data={Object.entries(field.control.options).map(
              ([value, label]) => ({ value, label }),
            )}
            clearable={!field.required}
            {...props}
          />
        );
      case "autocomplete":
        return (
          <Autocomplete
            key={field.name}
            {...common}
            data={[...field.control.options]}
            placeholder={field.control.placeholder}
            {...props}
          />
        );
      default:
        return (
          <TextInput
            key={field.name}
            {...common}
            placeholder={field.control.placeholder}
            {...props}
          />
        );
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={requestClose}
      title={
        isEdit ? `Edit ${definition.singular}` : `Add a ${definition.singular}`
      }
      size="lg"
    >
      {/* The app theme zeroes modal body padding, so it is restored on a
          container here rather than through the modal's own styles. */}
      <Box p="md">
        <form onSubmit={handleSubmit}>
          <Stack gap="sm">
            {willRevert ? (
              <Alert
                variant="light"
                color="orange"
                icon={<SealCheckIcon size={16} aria-hidden />}
              >
                This record has been verified. Saving a change marks it
                unverified again until someone in HR re-checks it.
              </Alert>
            ) : null}

            {denied ? (
              <Alert variant="light" color="gray" title="You can't save this">
                Your account isn&apos;t authorised to change {definition.title}.
                An administrator has to grant that permission.
              </Alert>
            ) : null}

            {definition.fields.map(renderField)}

            <Group justify="flex-end" gap="sm" mt="xs">
              <Button variant="subtle" color="gray" onClick={requestClose}>
                Cancel
              </Button>
              <Button type="submit" color="brand" loading={mutation.isPending}>
                {isEdit ? "Save changes" : `Add ${definition.singular}`}
              </Button>
            </Group>

            {definition.verifiable ? (
              <Text size="xs" c="dimmed">
                Records here can&apos;t be deleted — the system keeps a history.
                Correct a mistake by editing it.
              </Text>
            ) : null}
          </Stack>
        </form>
      </Box>
    </Modal>
  );
}
