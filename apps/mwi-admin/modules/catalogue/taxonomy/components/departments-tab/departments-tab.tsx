"use client";

import Link from "next/link";

import {
  booleanColumn,
  FormWrapper,
  ModalTableShell,
  useFormControls,
  useFormInstance,
  type DataTableShellColumn,
  type ModalFormComponentProps,
} from "@peppermint/admin";
import {
  Box,
  Button,
  Group,
  NumberInput,
  Stack,
  Switch,
  Textarea,
  TextInput,
} from "@peppermint/ui";
import {
  CheckCircleIcon,
  HashIcon,
  SquaresFourIcon,
} from "@peppermint/ui/icons";
import { z } from "zod";

import { useCanUse } from "@/lib/superadmin";

import {
  createDepartment,
  listDepartments,
  removeDepartment,
  updateDepartment,
} from "../../taxonomy.api";
import {
  IN_USE_BLOCKERS,
  taxonomyErrorCode,
  taxonomyRefusalFor,
} from "../../taxonomy.constants";
import { departmentKeys } from "../../taxonomy.keys";
import type { Department, DepartmentFormValues } from "../../taxonomy.types";
import { openDeleteBlockedDialog } from "../delete-blocked-dialog";
import { SlugField } from "../slug-field";

import "@peppermint/ui/styles/datatable.css";

/**
 * Departments — the top-level split the storefront navigation is built from.
 *
 * The simplest of the four tabs, and the one the other flat tab (brands) is
 * modelled on: five fields, an unpaginated list, create and edit in a modal.
 * `ModalTableShell` owns the query, all three mutations, the delete
 * confirmation, the notifications and the invalidation.
 *
 * ## Why there is no `get`
 *
 * §9: *"Taxonomy resources have no single-record GET — read from the list."* So
 * `onEditTrigger` is **absent** and the edit modal is populated from the row
 * already in hand. Adding an enrichment fetch here would call an endpoint that
 * does not exist.
 *
 * ## The delete is hidden, not disabled
 *
 * All six taxonomy deletes are superadmin-only, and §3 asks that an admin
 * *"should not be shown the control at all"*. `useCanUse` decides, and omitting
 * `onDeleteApi` is what removes the button — a disabled one would invite a press
 * and then have to explain a 403 the operator can do nothing about.
 *
 * ## Deactivating is the softer alternative, and it is on the form
 *
 * `is_active: false` removes a department **and its whole subtree** from the
 * public navigation without deleting anything. For an admin — who has no delete
 * at all — it is the only way to take a department off the shop, so the switch
 * says what it does rather than just carrying a field name.
 *
 * ### Output contract
 *
 * Loading, empty, no-results, request-failed, selection and the delete
 * confirmation are all `DataTableShell`'s. Pending-mutation is the modal's
 * submit. **Permission-denied is the absent delete button.** Read-only and
 * conflicting-edits are N/A — six unpaginated rows and a last-write-wins PATCH.
 */
export function DepartmentsTab() {
  const canDelete = useCanUse("inventory.department.delete");

  return (
    <ModalTableShell<Department, DepartmentFormValues>
      columns={COLUMNS}
      createFormComponent={DepartmentForm}
      createModalTitle="New department"
      dataKey="data"
      editFormComponent={DepartmentForm}
      editModalTitle="Edit department"
      getErrorMessage={taxonomyRefusalFor}
      linkComponent={Link}
      moduleInfo={{
        name: "department",
        label: "Departments",
        description:
          "The top level of the shop's navigation. Categories sit inside one.",
      }}
      queryGetFn={async () => ({ data: await listDepartments() })}
      queryKey={departmentKeys.lists()}
      onCreateApi={(values) => createDepartment(values)}
      onEditApi={(values, record) => updateDepartment(record.id, values)}
      // Omitted entirely for an admin — that is what removes the button.
      {...(canDelete
        ? { onDeleteApi: (id: string | number) => deleteOne(String(id)) }
        : {})}
    />
  );
}

/**
 * The delete, with the 409 turned into a dialogue.
 *
 * `ModalTableShell` does not consult `getErrorMessage` on delete, so a
 * `*_IN_USE` would otherwise surface as the app-wide fallback — a one-line toast
 * for a problem whose fix is elsewhere. Catching it here raises the blocking
 * dialogue and **rethrows**, so the shell still treats the delete as failed and
 * does not close as though it had worked.
 */
async function deleteOne(id: string): Promise<void> {
  try {
    await removeDepartment(id);
  } catch (error) {
    if (taxonomyErrorCode(error) === "INVENTORY_DEPARTMENT_IN_USE") {
      openDeleteBlockedDialog({
        resource: "Department",
        name: "This department",
        blocker: IN_USE_BLOCKERS.INVENTORY_DEPARTMENT_IN_USE ?? "it is in use",
      });
    }
    throw error;
  }
}

const COLUMNS: DataTableShellColumn<Department>[] = [
  {
    accessor: "name",
    title: "Department",
    icon: SquaresFourIcon,
    sortable: true,
  },
  {
    accessor: "slug",
    title: "Slug",
    icon: HashIcon,
    // Mono, because a slug is read character by character when somebody is
    // checking a URL against it.
    render: (row) => (
      <Box component="span" ff="var(--font-mono)" fz="xs">
        {row.slug}
      </Box>
    ),
  },
  { accessor: "display_order", title: "Order", icon: HashIcon },
  {
    // The column builders do not take an `icon` — `DataTableShellColumn` does,
    // so the builder's output is spread and the icon added. Every column
    // carries one (a framework rule), and a builder that owned the icon too
    // would have to know about Phosphor.
    ...booleanColumn<Department>({
      accessor: "is_active",
      title: "On the shop",
      // The real words. "Yes/No" would leave the reader deciding what the
      // question was.
      trueLabel: "Showing",
      falseLabel: "Hidden",
      withIcon: true,
    }),
    icon: CheckCircleIcon,
  },
];

const schema = z.object({
  name: z.string().trim().min(1, "Give the department a name."),
  slug: z
    .string()
    .trim()
    .min(1, "Give the department a slug.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Lowercase letters, numbers and hyphens only.",
    ),
  description: z.string(),
  display_order: z.number().int().min(0),
  is_active: z.boolean(),
});

function DepartmentForm({
  initialValues,
  onSubmit,
  isLoading,
}: ModalFormComponentProps<Department, DepartmentFormValues>) {
  return (
    <FormWrapper<DepartmentFormValues>
      initial={{
        name: initialValues?.name ?? "",
        slug: initialValues?.slug ?? "",
        description: initialValues?.description ?? "",
        display_order: initialValues?.display_order ?? 0,
        // A new department shows on the shop unless the operator says
        // otherwise. The alternative — created hidden — means every department
        // needs a second act before it does anything.
        is_active: initialValues?.is_active ?? true,
      }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
    >
      <DepartmentFields isLoading={isLoading} />
    </FormWrapper>
  );
}

function DepartmentFields({ isLoading }: { isLoading: boolean }) {
  const { form } = useFormInstance<DepartmentFormValues>();
  const { handleSubmit } = useFormControls();

  return (
    // The shell restores no padding inside the modal — the form owns it.
    <Box p="md">
      <Stack gap="sm">
        <TextInput
          autoFocus
          disabled={isLoading}
          label="Name"
          placeholder="Computing"
          {...form.getInputProps("name")}
        />

        <SlugField disabled={isLoading} sourceField="name" />

        <Textarea
          autosize
          disabled={isLoading}
          label="Description"
          minRows={2}
          {...form.getInputProps("description")}
        />

        <NumberInput
          description="Lower numbers come first in the shop's navigation."
          disabled={isLoading}
          label="Order"
          min={0}
          // Narrow: it is a small integer, and a full-width box for `0` invites
          // something longer.
          w={140}
          {...form.getInputProps("display_order")}
        />

        <Switch
          checked={Boolean(form.values.is_active)}
          description="Hiding a department also hides every category inside it from the shop. Nothing is deleted."
          disabled={isLoading}
          label="Show on the shop"
          onChange={(event) =>
            form.setFieldValue("is_active", event.currentTarget.checked)
          }
        />

        <Group justify="flex-end">
          <Button loading={isLoading} onClick={handleSubmit} size="xs">
            Save
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}
