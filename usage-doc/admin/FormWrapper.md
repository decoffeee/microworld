# FormWrapper

```tsx
import {
  FormWrapper,
  useFormInstance,
  useFormControls,
} from "@peppermint/admin";
```

The form engine every module form is built on — state, Zod validation, dirty
tracking, multi-step navigation, and submit. Never hand-roll `useForm`.

`FormWrapper` renders no chrome. It owns the state and hands it to descendants
through two contexts, so fields re-render on keystrokes while steppers and
footers do not. [`FormShell`](./FormShell.md) — the full-page
header/stepper/footer chrome — mounts inside it; a modal form uses `FormWrapper`
alone.

## Usage

```tsx
"use client";

import {
  FormWrapper,
  useFormInstance,
  useFormControls,
} from "@peppermint/admin";
import { Button, Stack, TextInput } from "@peppermint/ui";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
});

interface Values extends Record<string, unknown> {
  name: string;
  email: string;
}

function Fields() {
  const { form } = useFormInstance<Values>();
  return (
    <Stack gap="md">
      <TextInput label="Name" {...form.getInputProps("name")} />
      <TextInput label="Email" {...form.getInputProps("email")} />
    </Stack>
  );
}

function Submit() {
  const { handleSubmit, isLoading } = useFormControls();
  return (
    <Button onClick={handleSubmit} loading={isLoading}>
      Save
    </Button>
  );
}

export function UserForm() {
  return (
    <FormWrapper<Values>
      initial={{ name: "", email: "" }}
      validation={[schema]}
      finalSubmitFn={async (values) => {
        const res = await createUser(values);
        return res.ok ? { ok: true } : { ok: false, message: res.error };
      }}
      formClearOnSuccess
    >
      <Stack p="md">
        <Fields />
        <Submit />
      </Stack>
    </FormWrapper>
  );
}
```

## Props

| Prop                 | Type                                           | Default | Notes                                                                            |
| -------------------- | ---------------------------------------------- | ------- | -------------------------------------------------------------------------------- |
| `initial`            | `T`                                            | —       | initial values, **read once at mount**; later changes are ignored                |
| `validation`         | `ZodType[]`                                    | —       | one schema per step; all are merged for full-form validation, first error wins   |
| `stepFields`         | `string[][]`                                   | —       | field dot-paths per step; its length defines the step count                      |
| `stepApiConfigs`     | `(StepApiConfig<T> \| undefined)[]`            | —       | sparse, indexed by step; a step with no entry is validation-only                 |
| `finalSubmitFn`      | `(values: T, stepIds) => Promise<ApiResponse>` | —       | runs after every `on-submit` step API                                            |
| `onStepSuccess`      | `(stepIndex, id, responseData) => void`        | —       | fires after any step API resolves `{ ok: true }`                                 |
| `disabledSteps`      | `number[]`                                     | —       | step indices skipped when navigating next/back                                   |
| `formClearOnSuccess` | `boolean`                                      | `false` | resets the form after a successful submit                                        |
| `hasDirtCheck`       | `boolean`                                      | `false` | computes `isDirty` for `FormShell`'s unsaved-changes banner; **mount-time only** |
| `children`           | `ReactNode`                                    | —       | fields and controls                                                              |

`T` must extend `Record<string, unknown>`.

### `StepApiConfig`

| Field      | Type                                                              | Notes                                                     |
| ---------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| `mode`     | `"on-next" \| "on-submit"`                                        | when the call fires                                       |
| `createFn` | `(data: Partial<T>, stepIds) => Promise<ApiResponse<{id?}>>`      | used while no ID is stored for the step; return `data.id` |
| `patchFn`  | `(id: string, data: Partial<T>, stepIds) => Promise<ApiResponse>` | used once an ID exists; without it `createFn` always runs |

`createFn`/`patchFn` receive only the fields listed in `stepFields[i]` (all
values when the step has no field list), plus the IDs collected so far.

Every API function returns `ApiResponse`: `{ ok, data?, message?, reported? }`.
A `false` `ok` shows a red notification with `message`, marks the step
`"error"`, and halts navigation or submission. Return `reported: true` with it
when the screen has already said what went wrong (an inline refusal, field
errors, a dialogue, or the mutation's own `errorMessage` notification): the step
is still marked and submission still halts, but no second notification
appears. A rejected promise is caught and treated the
same way, so the form never latches into a loading state.

## Hooks

Both throw when called outside `<FormWrapper>`.

### `useFormInstance<T>() → { form }`

The Mantine form instance. Subscribe here for fields — this context does not
change when navigation or submit state does.

```tsx
const { form } = useFormInstance<Values>();
<TextInput {...form.getInputProps("email")} />;
```

### `useFormControls()`

Navigation and submission state. Subscribe here for steppers, footers, and
submit buttons — it does not re-render on keystrokes unless `hasDirtCheck` is on.

| Field                                                | Type                            | Notes                                    |
| ---------------------------------------------------- | ------------------------------- | ---------------------------------------- |
| `current`                                            | `number`                        | active step index                        |
| `isLoading`                                          | `boolean`                       | an API call is in flight                 |
| `stepStatus`                                         | `Record<number, StepStatus>`    | `"pending" \| "complete" \| "error"`     |
| `stepIds`                                            | `Record<number, string>`        | IDs returned by step APIs                |
| `completionPct`                                      | `number`                        | 0–100; always `0` for single-step forms  |
| `isDirty`                                            | `boolean`                       | always `false` without `hasDirtCheck`    |
| `handleSubmit`                                       | `() => Promise<void>`           | validates everything, then runs the APIs |
| `handleStepNext` / `handleStepBack` / `handleStepGo` | `() => void` / `(step) => void` | navigation                               |

## Multi-step

```tsx
<FormWrapper<Values>
  initial={initial}
  stepFields={[
    ["name", "email"],
    ["role", "team"],
  ]}
  validation={[identitySchema, accessSchema]}
  stepApiConfigs={[
    { mode: "on-next", createFn: createDraft, patchFn: patchDraft },
    undefined,
  ]}
  finalSubmitFn={finalise}
  hasDirtCheck
>
  <FormShell steps={[{ label: "Identity" }, { label: "Access" }]}>…</FormShell>
</FormWrapper>
```

`stepFields.length` is the step count. `handleStepNext` validates only the
current step's fields, then fires that step's `on-next` API and stores the
returned `id` — so a later step can reference an earlier step's record through
the `stepIds` argument.

## Utilities

Exported for shells and tests: `validateStep(form, fieldKeys, schema?)`,
`shallowEqual(a, b)`, `draftSerialize(values)`.

## Gotchas

- `initial`, `validation`, and `hasDirtCheck` are captured at mount. To reset a
  form to new values, remount it with a `key`.
- Validation runs **on blur**, never on change.
- All state lives in context. Fields must be in a child component that calls
  `useFormInstance()` — reading `form` in the same component that renders
  `<FormWrapper>` is not possible.
