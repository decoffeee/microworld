# ModalTableShell

```tsx
import {
  ModalTableShell,
  ShellModalHeader,
  useModalTableShellContext,
  type ModalTableShellProps,
  type ModalFormComponentProps,
  type ModalTableShellContextValue,
} from "@peppermint/admin";

// Required in the route that renders the shell:
import "@peppermint/ui/styles/datatable.css";
```

Implementation notes: [`packages/admin/docs/ModalTableShell.md`](../../packages/admin/docs/ModalTableShell.md).
The list surface underneath it: [`DataTableShell.md`](./DataTableShell.md).

A `DataTableShell` whose Add, Edit, and Delete happen in modals instead of on
their own routes. You supply the columns, the fetch, a create form, an edit form,
and three API functions; the shell owns the modal state, the delete
confirmation, the mutations, the notifications, and the cache invalidation.

Everything the table itself does — paging, sorting, filtering, search, column
visibility, density, selection, tabs, the header — is `DataTableShell`'s and is
documented in [`DataTableShell.md`](./DataTableShell.md). This page covers only
what `ModalTableShell` adds on top.

**Use it when create and edit are short forms.** A form with real validation
depth, its own table, or branching steps belongs on a route with
[`FormShell`](./FormShell.md) — see `.claude/DESIGN.md` Part 5F for the
modal-versus-page doctrine.

## Import the stylesheet

The shell renders a `DataTableShell`, so the same requirement applies: the route
must `import "@peppermint/ui/styles/datatable.css"` itself. Without it the table
renders as unstyled rows.

## Three generics, and why they matter

```ts
ModalTableShell<TRow, TCreate = TRow, TEdit = TCreate>;
```

- `TRow` — the table row. What `columns` render and what the list endpoint returns.
- `TCreate` — the **create form's value shape**. What that form's `onSubmit`
  emits and what `onCreateApi` receives.
- `TEdit` — the **edit form's value shape**, defaulting to `TCreate`.

The form's values are a separate type from the row on purpose. A row carries
fields a form never edits (`id`, `createdAt`, a nested `owner` object) and a form
carries shapes a row does not (a `Date` where the row has an ISO string, a
`File`, a confirm field). Specify the generics at the call site and type the form
as `ModalFormComponentProps<TRow, TFormValues>`, and the boundary type-checks
end to end:

```tsx
<ModalTableShell<Grant, GrantFormValues> … />

const GrantForm = ({
  initialValues,   // Partial<Grant>
  onSubmit,        // (values: GrantFormValues) => void
  isLoading,
}: ModalFormComponentProps<Grant, GrantFormValues>) => …
```

**Never write `values as unknown as Grant`.** That cast exists only when the
generics are left at their defaults while the form emits something else; naming
`TCreate`/`TEdit` removes the need for it. It is listed as an anti-pattern in
`CLAUDE.md`.

Where the form's values genuinely match the row, the defaults apply and
`<ModalTableShell<Grant>>` is enough.

Row types stay plain interfaces — do **not** add
`extends Record<string, unknown>` to satisfy the shell. It constrains
`TRow extends object`.

## Usage

A staff list with create and edit in a modal. `TCreate` is named separately
because the form does not edit `id` or `createdAt`.

```tsx
"use client";

import Link from "next/link";
import {
  ModalTableShell,
  FormWrapper,
  createQueryKeys,
  createResourceApi,
  useFormControls,
  useFormInstance,
  type DataTableShellColumn,
  type ModalFormComponentProps,
} from "@peppermint/admin";
import { Box, Button, Group, Stack, TextInput, Select } from "@peppermint/ui";
import { z } from "zod";
import { api } from "@/lib/api";

import "@peppermint/ui/styles/datatable.css";

interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff";
  createdAt: string;
}

interface UserFormValues extends Record<string, unknown> {
  name: string;
  email: string;
  role: "admin" | "staff";
}

const userKeys = createQueryKeys("users");
const userApi = createResourceApi<User, UserFormValues, UserFormValues>({
  client: api,
  basePath: "/users",
});

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
  role: z.enum(["admin", "staff"]),
});

const COLUMNS: DataTableShellColumn<User>[] = [
  { accessor: "name", title: "Name", sortable: true },
  { accessor: "email", title: "Email", sortable: true },
  { accessor: "role", title: "Role" },
];

// The shell restores no padding inside the modal — the form owns it.
function UserForm({
  initialValues,
  onSubmit,
  isLoading,
}: ModalFormComponentProps<User, UserFormValues>) {
  return (
    <FormWrapper<UserFormValues>
      initial={{
        name: initialValues?.name ?? "",
        email: initialValues?.email ?? "",
        role: initialValues?.role ?? "staff",
      }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        onSubmit(values);
        return { ok: true };
      }}
    >
      <UserFormFields isLoading={isLoading} />
    </FormWrapper>
  );
}

function UserFormFields({ isLoading }: { isLoading: boolean }) {
  const { form } = useFormInstance<UserFormValues>();
  const { handleSubmit } = useFormControls();

  return (
    <Box p="md">
      <Stack gap="sm">
        <TextInput
          label="Name"
          disabled={isLoading}
          {...form.getInputProps("name")}
        />
        <TextInput
          label="Email"
          disabled={isLoading}
          {...form.getInputProps("email")}
        />
        <Select
          label="Role"
          data={[
            { value: "staff", label: "Staff" },
            { value: "admin", label: "Admin" },
          ]}
          disabled={isLoading}
          {...form.getInputProps("role")}
        />
        <Group justify="flex-end">
          <Button size="xs" loading={isLoading} onClick={handleSubmit}>
            Save
          </Button>
        </Group>
      </Stack>
    </Box>
  );
}

export function ModuleUsers() {
  return (
    <ModalTableShell<User, UserFormValues>
      columns={COLUMNS}
      createFormComponent={UserForm}
      dataKey="data"
      editFormComponent={UserForm}
      linkComponent={Link}
      moduleInfo={{
        name: "user",
        label: "Users",
        description: "Who can sign in, and what they may do.",
      }}
      queryGetFn={() => api.get<User[]>("/users/")}
      queryKey={userKeys.lists()}
      onCreateApi={(values) => userApi.create(values)}
      onDeleteApi={(id) => userApi.remove(id)}
      onEditApi={(values, record) => userApi.update(record.id, values)}
    />
  );
}
```

`moduleInfo.name` is doing three jobs here: the `localStorage` key, the CSV
export filename, and the noun in every modal title and notification
("New user", "Delete user", "Users created successfully" uses `label`). Keep it
a stable singular identifier and put the display plural in `label`.

### Enriching the record before the edit modal opens

A list endpoint usually returns a thin row. When the edit form needs fields the
list does not carry, `onEditTrigger` fetches them: the modal opens immediately
with a spinner and swaps in the form when the promise resolves.

This example also uses `useAppMutation` for a side action outside the shell's own
CRUD, and `transformOnEdit` to reshape the form's values before they reach the
API.

```tsx
"use client";

import Link from "next/link";
import {
  ModalTableShell,
  createQueryKeys,
  createResourceApi,
  useAppMutation,
  statusColumn,
  dateColumn,
  type DataTableShellColumn,
  type ModalFormComponentProps,
} from "@peppermint/admin";
import { api } from "@/lib/api";
import { GrantForm } from "./GrantForm";

import "@peppermint/ui/styles/datatable.css";

interface Grant {
  id: string;
  title: string;
  status: "draft" | "active" | "archived";
  amountCents: number;
  deadline: string;
  createdAt: string;
}

interface GrantFormValues extends Record<string, unknown> {
  title: string;
  amount: number; // whole currency units in the form, cents on the wire
  deadline: Date | null; // a Date in the form, an ISO string on the wire
}

const grantKeys = createQueryKeys("grants");
const grantApi = createResourceApi<Grant, GrantFormValues>({
  client: api,
  basePath: "/grants",
});

const COLUMNS: DataTableShellColumn<Grant>[] = [
  { accessor: "title", title: "Title", sortable: true },
  statusColumn<Grant>({ accessor: "status" }),
  dateColumn<Grant>({ accessor: "deadline", title: "Deadline" }),
];

export function ModuleGrants() {
  const archive = useAppMutation({
    mutationFn: (id: string) => grantApi.action("archive")(id),
    successMessage: "Grant archived",
    invalidateKeys: [grantKeys.lists()],
  });

  return (
    <ModalTableShell<Grant, GrantFormValues>
      enableServerQuery
      columns={COLUMNS}
      createFormComponent={GrantForm}
      createModalTitle="Create a grant"
      dataKey="rows"
      editFormComponent={GrantForm}
      editModalTitle="Edit grant"
      linkComponent={Link}
      modalWidth="lg"
      moduleInfo={{ name: "grant", label: "Grants" }}
      paginationKey="meta"
      queryGetFn={async (params) => {
        const { rows, total } = await grantApi.list({
          page: params?.page,
          pageSize: params?.pageSize,
          search: params?.search,
          filters: params?.filters,
        });
        return { rows, meta: { total } };
      }}
      queryKey={grantKeys.lists()}
      // The list row is thin — fetch the full record before the form renders.
      onEditTrigger={(record) => grantApi.get(record.id)}
      onCreateApi={(values) => grantApi.create(values)}
      onDeleteApi={(id) => grantApi.remove(id)}
      onEditApi={(values, record) => grantApi.update(record.id, values)}
      transformOnCreate={(values) => ({ ...values, source: "admin" })}
      transformOnEdit={(values, record) => ({ ...values, id: record.id })}
      onEditSuccess={() => archive.reset()}
      getErrorMessage={(error) =>
        error instanceof Error ? error.message : "Request failed."
      }
    />
  );
}
```

`onEditApi` receives both the form values and the row, which is how it gets the
id — the form does not need to carry one.

## Props

`ModalTableShellProps<TRow, TCreate, TEdit>` is
`DataTableShellProps<TRow>` minus seven keys, plus the modal props below.

**Removed from `DataTableShellProps` — you cannot pass these.** The shell supplies
all of them:

`sustained` · `onNewClick` · `onEditClick` · `onDeleteClick` ·
`disableCreateButton` · `disableEditButton` · `disableDeleteButton`

Everything else on `DataTableShellProps` is accepted and forwarded unchanged —
`columns`, `moduleInfo`, `queryKey`, `queryGetFn`, `dataKey`, `paginationKey`,
`enableServerQuery`, `tabs`, `idAccessor`, `basePath`, `linkComponent`,
`headerRight`, `hideToolbar`, `disableActions`, and the rest. See
[`DataTableShell.md → Props`](./DataTableShell.md#props).

### Modals and forms

| Prop                  | Type                                                    | Default                   | Notes                                                                                       |
| --------------------- | ------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------- |
| `createFormComponent` | `ComponentType<ModalFormComponentProps<TRow, TCreate>>` | —                         | Omitted removes the Add button entirely. Receives no `initialValues`.                       |
| `editFormComponent`   | `ComponentType<ModalFormComponentProps<TRow, TEdit>>`   | —                         | Omitted removes the Edit button. Receives the row (or the enriched row) as `initialValues`. |
| `modalWidth`          | `number \| string`                                      | `"lg"`                    | Passed to `Modal`'s `size` — a Mantine size token or an explicit width.                     |
| `createModalTitle`    | `string`                                                | `New ${moduleInfo.name}`  | The current segment of the modal's breadcrumb strip.                                        |
| `editModalTitle`      | `string`                                                | `Edit ${moduleInfo.name}` | Same.                                                                                       |

### CRUD

| Prop          | Type                                                | Default | Notes                                                                  |
| ------------- | --------------------------------------------------- | ------- | ---------------------------------------------------------------------- |
| `onCreateApi` | `(values: TCreate) => Promise<unknown>`             | —       | Receives the create form's values, after `transformOnCreate`.          |
| `onEditApi`   | `(values: TEdit, record: TRow) => Promise<unknown>` | —       | Receives the edit form's values and the row — that is where the id is. |
| `onDeleteApi` | `(id: string \| number) => Promise<unknown>`        | —       | Called once per selected id. Omitted removes the Delete button.        |

Create and edit modals only mount when at least one of `onCreateApi` /
`onEditApi` is supplied.

### Transforms

| Prop                | Type                                     | Default | Notes                                                              |
| ------------------- | ---------------------------------------- | ------- | ------------------------------------------------------------------ |
| `transformOnCreate` | `(values: TCreate) => TCreate`           | —       | Runs before `onCreateApi`. Returns the same type.                  |
| `transformOnEdit`   | `(values: TEdit, record: TRow) => TEdit` | —       | Runs before `onEditApi`.                                           |
| `transformOnDelete` | `(id: string \| number) => unknown`      | —       | Runs before `onDeleteApi`. Its result is cast back to the id type. |

### Callbacks

| Prop              | Type                              | Default | Notes                                                                         |
| ----------------- | --------------------------------- | ------- | ----------------------------------------------------------------------------- |
| `onCreateSuccess` | `(result: unknown) => void`       | —       | Fires after the modal closes and the cache is invalidated.                    |
| `onEditSuccess`   | `(result: unknown) => void`       | —       | Same.                                                                         |
| `onDeleteSuccess` | `() => void`                      | —       | Fires on a fully successful bulk delete only.                                 |
| `onEditTrigger`   | `(record: TRow) => Promise<TRow>` | —       | Fetch/enrich before the edit form renders. Modal opens first, with a spinner. |
| `getErrorMessage` | `(error: unknown) => string`      | —       | Error text for the create and edit failures. **Not consulted on delete.**     |

`onReviewClick` and `disableReviewButton` are accepted and forwarded to
`DataTableShell` unchanged.

## The form contract

```ts
interface ModalFormComponentProps<TRecord, TFormValues = TRecord> {
  initialValues?: Partial<TRecord>;
  onSubmit: (values: TFormValues) => void;
  isLoading: boolean;
}
```

- **`initialValues`** — the row for edit, `undefined` for create. Even on edit it
  is `Partial<TRecord>`, so read every field defensively.
- **`onSubmit`** — call it when the form is valid and confirmed. The shell owns
  the request, the notification, the modal close, and the invalidation.
- **`isLoading`** — the mutation is in flight. Disable the inputs and put it on
  the submit button.

Build the form on `FormWrapper`, not a hand-rolled `useForm` — see
[`FormWrapper.md`](./FormWrapper.md). A modal form uses `FormWrapper` **alone**;
`FormShell` is the full-page chrome and does not belong inside a modal. Hand the
shell's `onSubmit` to `FormWrapper`'s `finalSubmitFn`.

**The form owns its padding.** The app theme zeroes modal body padding globally,
and this shell restores none around the form — it renders your component in a
`Box` with zero padding, immediately below the modal header. Wrap your fields in
a `Box`/`Stack` with a `p` prop, as in the example above. Do not reach for
`styles` on the modal; you do not have access to it, and padding belongs on the
content wrapper. Confirm the theme's `Modal.extend → styles.body.padding` value
in `apps/<app>/config/theme/` before assuming anything different.

## Delete

Delete is driven from `DataTableShell`'s bulk bar, so it is always potentially
multi-record. Selecting rows and pressing Delete opens a confirmation dialog
naming the module and the count; confirming deletes each id and shows one
notification for the batch.

A partial failure is reported, not hidden: every request is allowed to finish,
and if any rejected the notification reads `"N deletions failed"`. The cache is
invalidated either way, so the rows that _were_ deleted leave the table.

**Selection clears as soon as the confirmation dialog opens** — before the
operator has confirmed, and regardless of whether the delete then succeeds. Do
not rely on the selection surviving a cancelled or failed delete.

## Context

`useModalTableShellContext<TRow>()` reaches the modal state from anything
rendered inside the shell — a custom `headerRight`, a row action, a cell:

```tsx
"use client";

import { useModalTableShellContext } from "@peppermint/admin";
import { Button } from "@peppermint/ui";

export function AddUserButton() {
  const { openCreateModal } = useModalTableShellContext<User>();
  return (
    <Button size="xs" onClick={openCreateModal}>
      Add user
    </Button>
  );
}
```

| Member                | Type                             | Notes                                                |
| --------------------- | -------------------------------- | ---------------------------------------------------- |
| `isCreateModalOpen`   | `boolean`                        |                                                      |
| `isEditModalOpen`     | `boolean`                        |                                                      |
| `activeEditRecord`    | `TRow \| null`                   | The row the edit modal is bound to, post-enrichment. |
| `editLoading`         | `boolean`                        | `onEditTrigger` is in flight.                        |
| `openCreateModal`     | `() => void`                     |                                                      |
| `closeCreateModal`    | `() => void`                     |                                                      |
| `openEditModal`       | `(record: TRow) => void`         | Runs `onEditTrigger` if one is configured.           |
| `closeEditModal`      | `() => void`                     | Does not clear `activeEditRecord` on its own.        |
| `setEditLoading`      | `(loading: boolean) => void`     |                                                      |
| `setActiveEditRecord` | `(record: TRow \| null) => void` |                                                      |

**Pass the generic.** `useModalTableShellContext()` without `<TRow>` gives you
the base `object`. It throws outside `<ModalTableShell>`.

`ShellModalHeader` is exported too, for a custom modal elsewhere in a module that
should match these — it takes `parentLabel`, `currentLabel`, and `onClose`.

## Gotchas

- **Import `@peppermint/ui/styles/datatable.css` in the route.** Same
  requirement as `DataTableShell`.
- **Pad the form yourself.** The shell adds none. A form without a padded
  wrapper sits flush against the modal edges.
- **Specify `TCreate`/`TEdit` rather than casting.** `as unknown as Row` at the
  `onSubmit` boundary means the generics were left at their defaults.
- **`moduleInfo.name` is a singular identifier.** It is the noun in
  "New user" / "Delete user" and the `localStorage` key. `label` carries the
  display form used in notifications.
- **Delete clears the selection when the dialog opens**, not when it succeeds.
- **`getErrorMessage` does not apply to delete.** The delete notification uses
  the thrown error's own message.
- **The create form gets no `initialValues`.** Seed its defaults itself.
- **Keep `createFormComponent` and `editFormComponent` stable** — module scope,
  not an inline arrow. A fresh component identity per render remounts the form
  and loses whatever was typed.
- **Omitting a form or an API prop hides the matching button.** There is no
  separate `disableCreateButton`; the capability is the switch.
- **Keep the forms short.** A form that needs branching, a table, or deep
  validation is a page — use `FormShell` on a route.
