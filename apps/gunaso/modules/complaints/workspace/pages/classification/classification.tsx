"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  FormWrapper,
  openReasonConfirmModal,
  useFormInstance,
} from "@peppermint/admin";
import {
  Alert,
  Box,
  Button,
  Center,
  Grid,
  Group,
  Loader,
  Paper,
  Stack,
  Text,
  modals,
} from "@peppermint/ui";
import { CheckCircleIcon, TagIcon, WarningIcon } from "@peppermint/ui/icons";

import {
  ComplaintStages,
  useComplaintStages,
} from "../../components/complaint-pipeline";
import { useComplaint } from "../../workspace.hooks";
import {
  ClassificationFormFields,
  ClassificationReferencePanel,
} from "./components";
import {
  useAssignClassification,
  useCategories,
  useClassification,
  useDistricts,
  useProvinces,
  useReviseClassification,
  useServiceTypes,
  useSubcategories,
} from "./classification.hooks";
import {
  EMPTY_CLASSIFICATION_FORM,
  MINIMUM_REASON_LENGTH,
} from "./classification.constants";
import { classificationFormSchema } from "./classification.schema";
import type {
  ClassificationFormValues,
  ClassificationRecord,
} from "./classification.types";

/**
 * The Classification tab — the form on the left, what it is classifying on
 * the right.
 *
 * **The question:** what kind of matter is this, where did it happen, and
 * how urgently and carefully must it be handled?
 *
 * Reads `useParams()` directly, matching `ModuleRegistryEdit` and
 * `WorkspaceOverview` — a route file stays a bare re-export with no prop
 * threading. `useComplaint` dedupes onto the same cache entry
 * `WorkspaceShell` already populated.
 *
 * ## A 404 here is "unclassified," not a failure
 *
 * `useClassification` throws `ClassificationNotFoundError` for a complaint
 * that has never been assigned one — a real, expected state (UC-004), not an
 * error to apologise for. This tab branches on that error's name, exactly as
 * `WorkspaceShell` branches on `ComplaintNotFoundError`, and renders the
 * **assign** form rather than a failure panel. Any other error is a genuine
 * request-failed state with a retry.
 *
 * ## Assigning is one-way
 *
 * The first submit on an unclassified complaint moves it from `registered`
 * to `under_classification` and there is no un-classify endpoint anywhere in
 * this app. `ClassificationSubmitRow` below warns before that specific call,
 * and only that call — a later edit to an already-classified record needs no
 * such warning, because it was never reversible ground to begin with.
 *
 * ## Priority and sensitivity are the only fields a reason gates
 *
 * Every other field changes freely; changing `priority` or `sensitivity` on
 * an **already-classified** record requires a reason via
 * `openReasonConfirmModal`, gathered before the mutation fires. Setting
 * either for the first time (nothing stored yet to compare against) needs
 * none — see `classification.types.ts`.
 *
 * ## Output contract
 *
 * - **Loading** — this tab's own `useClassification` read: a centred loader,
 *   since (unlike the complaint) this is a real network request that has not
 *   necessarily resolved by the time the tab mounts.
 * - **Empty** — N/A; the "empty" classification state *is* the assign form,
 *   not a blank screen — see the 404 note above.
 * - **No-results** — N/A; this is a record view, not a list.
 * - **Request-failed** — a genuine (non-404) failure renders a retry panel;
 *   a 404 never reaches this branch.
 * - **Permission-denied** — N/A until `lib/api.ts` gains auth callbacks.
 * - **Read-only** — N/A; every field here is writable by design.
 * - **Archived / conflicting edits** — N/A; a soft-deleted complaint 404s at
 *   `WorkspaceShell` before this tab mounts, and every write here is a
 *   reason-gated, server-validated mutation whose failure surfaces as that
 *   mutation's own error notification.
 * - **Unsaved changes** — `FormWrapper`'s `hasDirtCheck` tracks it; this tab
 *   has no `FormShell` banner to show it, since it does not use `FormShell`
 *   (see the module doc below) — a future revisit could surface
 *   `useFormControls().isDirty` in a lightweight banner of its own.
 */
export function WorkspaceClassification() {
  const { id: complaintId } = useParams<{ id: string }>();
  const { data: complaint } = useComplaint(complaintId);

  const {
    data: existing,
    isLoading: isLoadingClassification,
    isError,
    error,
    refetch,
  } = useClassification(complaintId);

  // Before the guards below, because it is a hook. It tolerates an absent
  // complaint and returns no stages rather than inventing any.
  const { stages, nextStep } = useComplaintStages(complaint);

  const categories = useCategories();
  const subcategories = useSubcategories();
  const provinces = useProvinces();
  const districts = useDistricts();
  const serviceTypes = useServiceTypes();

  const isLoadingVocabulary =
    categories.isLoading ||
    subcategories.isLoading ||
    provinces.isLoading ||
    districts.isLoading ||
    serviceTypes.isLoading;

  // Defensive only, same reasoning as `WorkspaceOverview` — `WorkspaceShell`
  // never mounts this panel before the complaint is in cache.
  if (!complaint) {
    return (
      <Center mih={160}>
        <Loader aria-label="Loading the complaint" size="sm" />
      </Center>
    );
  }

  if (isLoadingClassification) {
    return (
      <Center mih={160}>
        <Loader aria-label="Loading the classification" size="sm" />
      </Center>
    );
  }

  // A 404 is "unclassified" — a real state, not a failure. Any other error
  // is a genuine request-failed state.
  const isUnclassified =
    isError && error?.name === "ClassificationNotFoundError";
  if (isError && !isUnclassified) {
    return (
      <Stack gap="md" maw={520}>
        <Alert
          color="red"
          icon={<WarningIcon aria-hidden size={16} />}
          title="Could not load the classification"
          variant="light"
        >
          <Stack gap="sm">
            <Text size="sm">
              The request did not complete. Nothing has changed.
            </Text>
            <Button onClick={() => void refetch()} size="xs">
              Try again
            </Button>
          </Stack>
        </Alert>
      </Stack>
    );
  }

  const record: ClassificationRecord | null = isUnclassified
    ? null
    : (existing ?? null);
  const initial: ClassificationFormValues = record
    ? {
        categoryId: record.categoryId,
        subcategoryId: record.subcategoryId,
        provinceId: record.provinceId,
        districtId: record.districtId,
        municipality: record.municipality,
        ward: record.ward,
        serviceTypeId: record.serviceTypeId,
        incidentDateBs: record.incidentDateBs,
        incidentDateAd: record.incidentDateAd,
        priority: record.priority,
        sensitivity: record.sensitivity,
        incidentLocation: record.incidentLocation,
      }
    : EMPTY_CLASSIFICATION_FORM;

  return (
    <Grid gap="md">
      {/* Two of three: the settings themselves. */}
      <Grid.Col span={{ base: 12, lg: 8 }}>
        <Stack gap="md">
          {/* Remounted on the record's own id (or "unassigned"), so a
              successful first assignment picks up the freshly-saved values
              as its new `initial` — `FormWrapper` reads `initial` once at
              mount and never again (see usage-doc/admin/FormWrapper.md). */}
          <FormWrapper<ClassificationFormValues>
            key={record?.id ?? "unassigned"}
            hasDirtCheck
            initial={initial}
            validation={[classificationFormSchema]}
          >
            <ClassificationFormFields
              categories={categories.data ?? []}
              districts={districts.data ?? []}
              isLoadingVocabulary={isLoadingVocabulary}
              provinces={provinces.data ?? []}
              serviceTypes={serviceTypes.data ?? []}
              subcategories={subcategories.data ?? []}
            />
            <ClassificationSubmitRow
              complaintId={complaintId}
              existing={record}
            />
          </FormWrapper>
        </Stack>
      </Grid.Col>

      {/* One of three: everything you read while deciding, and nothing you
          press. The stages appear here **without their move buttons** — on this
          tab the lever that advances the stage is the form on the left, and a
          second one in the rail would be two ways to do one thing. */}
      <Grid.Col span={{ base: 12, lg: 4 }}>
        <Stack gap="md">
          <WhereThisStands isAssigned={Boolean(record)} />

          <Paper p="md" radius="sm" withBorder>
            <Text c="dimmed" fz="xs" tt="uppercase">
              Stage
            </Text>
            <Box mt="sm">
              <ComplaintStages
                caption={nextStep ?? undefined}
                stages={stages}
              />
            </Box>
          </Paper>

          <ClassificationReferencePanel
            complaintId={complaintId}
            narrative={complaint.description}
            revisions={record?.revisions ?? []}
          />
        </Stack>
      </Grid.Col>
    </Grid>
  );
}

/**
 * What this screen is for, before the fields for doing it.
 *
 * **The question:** is this complaint classified, and what does submitting
 * actually change?
 *
 * The tab used to open on a field. An operator arriving from the unclassified
 * queue could fill the whole form without ever being told that the first
 * submit moves the complaint's status and cannot be undone — that sentence
 * lived only under the button, after the decision was already made.
 */
function WhereThisStands({ isAssigned }: { isAssigned: boolean }) {
  return (
    <Alert
      color={isAssigned ? "teal" : "yellow"}
      icon={
        isAssigned ? (
          <CheckCircleIcon aria-hidden size={16} />
        ) : (
          <TagIcon aria-hidden size={16} />
        )
      }
      title={isAssigned ? "Classified" : "Not yet classified"}
      variant="light"
    >
      <Text size="sm">
        {isAssigned
          ? "A category and a location are on record. Editing them is written to the revision trail on the right; changing priority or sensitivity asks for a reason first."
          : "Nothing can be forwarded until a category and a location are on record. Assigning also moves this complaint from registered to under classification — that step is one-way."}
      </Text>
    </Alert>
  );
}

/**
 * The submit row — built by hand rather than `FormShell`'s footer, because
 * this tab does not use `FormShell` (a second full-page header/footer would
 * be wrong under a workspace that already has one — see the assignment
 * prompt this module was built from). Lives inside `FormWrapper` so it can
 * read live field values through `useFormInstance`.
 *
 * Owns three pieces of gating logic, in order:
 *
 * 1. Field-level validation (`form.validate()`), same as `FormWrapper`'s own
 *    `handleSubmit` would run.
 * 2. The one-way warning, only on a first assignment.
 * 3. The reason requirement, only when `priority` or `sensitivity` differs
 *    from the stored value on an already-classified record.
 *
 * Deliberately does not go through `finalSubmitFn` — `useAssignClassification`
 * / `useReviseClassification` already show their own success/error
 * notifications via `useAppMutation`, and `FormWrapper`'s own `{ ok: false }`
 * path would show a second, generic one on top of it. Calling the mutations
 * directly (the same shape `WorkspaceOverview`'s `handleMove` uses for
 * `changeStatus`) keeps it to one notification per outcome.
 */
function ClassificationSubmitRow({
  complaintId,
  existing,
}: {
  complaintId: string;
  existing: ClassificationRecord | null;
}) {
  const { form } = useFormInstance<ClassificationFormValues>();
  const assignMutation = useAssignClassification(complaintId);
  const reviseMutation = useReviseClassification(complaintId);
  const isPending = assignMutation.isPending || reviseMutation.isPending;

  const handleSubmit = async () => {
    const { hasErrors } = form.validate();
    if (hasErrors) return;

    const values = form.values;

    if (!existing) {
      const confirmed = await confirmFirstAssignment();
      if (!confirmed) return;
      await assignMutation.mutateAsync(values);
      return;
    }

    const priorityChanged = existing.priority !== values.priority;
    const sensitivityChanged = existing.sensitivity !== values.sensitivity;

    if (priorityChanged || sensitivityChanged) {
      const changed = [
        priorityChanged ? "priority" : null,
        sensitivityChanged ? "sensitivity" : null,
      ]
        .filter((label): label is string => label !== null)
        .join(" and ");

      const reason = await requireChangeReason(changed);
      if (reason == null) return; // Cancelled — nothing was saved.
      await reviseMutation.mutateAsync({ values, reason });
      return;
    }

    await reviseMutation.mutateAsync({ values, reason: "" });
  };

  return (
    <Stack gap="xs" mt="md">
      <Group gap="sm">
        {/* One label either way. The first submit is still the one-way act it
            always was — the confirmation below spells that out, and the line
            under the button says so before it is pressed — but the button names
            what the operator is doing, not which of two endpoints it hits. */}
        <Button loading={isPending} onClick={() => void handleSubmit()}>
          Update classification
        </Button>
        <Button component={Link} href="/queues/unclassified" variant="default">
          Skip to the next in queue
        </Button>
      </Group>
      {!existing && (
        <Text c="dimmed" size="xs">
          Assigning moves this complaint from <strong>registered</strong> to{" "}
          <strong>under classification</strong>. That step is one-way — there is
          no un-classify.
        </Text>
      )}
    </Stack>
  );
}

/** The one-way warning, asked once, before the first assignment only. */
function confirmFirstAssignment(): Promise<boolean> {
  return new Promise((resolve) => {
    modals.openConfirmModal({
      title: "Assign classification",
      children: (
        <Text size="sm">
          Assigning moves this complaint from <strong>registered</strong> to{" "}
          <strong>under classification</strong>. That step is one-way — there is
          no un-classify endpoint for it.
        </Text>
      ),
      labels: { confirm: "Assign classification", cancel: "Cancel" },
      // The theme zeroes modal body padding app-wide; a confirm modal
      // restores its own through `styles.inner`, per CLAUDE.md's Modals
      // rule — the same line `WorkspaceOverview`'s `handleMove` uses.
      styles: { inner: { padding: "var(--mantine-spacing-md)" } },
      onCancel: () => resolve(false),
      onConfirm: () => resolve(true),
    });
  });
}

/** The reason required to change priority or sensitivity on a classified record. */
function requireChangeReason(changedFields: string): Promise<string | null> {
  return new Promise((resolve) => {
    let settled = false;
    openReasonConfirmModal({
      title: "Confirm the change",
      consequence: `Changing ${changedFields} on an already-classified record is written to the record with the reason given.`,
      confirmLabel: "Save the change",
      minLength: MINIMUM_REASON_LENGTH,
      onConfirm: (reason) => {
        settled = true;
        resolve(reason);
      },
      onCancel: () => {
        if (!settled) resolve(null);
      },
    });
  });
}
