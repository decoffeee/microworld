# FormShell

```tsx
import {
  FormShell,
  FormWrapper,
  useFormInstance,
  type FormShellProps,
  type Step,
  type StepJumpMode,
} from "@peppermint/admin";
```

Implementation notes: [`packages/admin/docs/FormShell.md`](../../packages/admin/docs/FormShell.md).
The engine underneath it: [`FormWrapper.md`](./FormWrapper.md).

The chrome for a full-page form route: a header with the title and a
dirty-guarded Back button, a collapsed stepper with a progress bar, an
unsaved-changes banner, a scrolling body for the fields, and a footer carrying
Previous / Cancel / Next / Submit.

`FormShell` holds no state. It renders no `<form>` and owns no validation — every
value it shows and every action it fires comes from the surrounding
`FormWrapper`.

## It must be inside `FormWrapper`

```tsx
<FormWrapper initial={…} validation={…}>
  <FormShell title="…" onBack={…}>
    {/* fields */}
  </FormShell>
</FormWrapper>
```

`FormShell` and all three of its sub-components call `useFormControls()`, which
throws outside a provider. **A `FormShell` rendered outside a `FormWrapper` does
not render an unwired layout — it throws at mount** with
`"useFormControls must be used inside <FormWrapper>"`. There is no fallback.

The division of labour:

| Surface                               | What to use                              |
| ------------------------------------- | ---------------------------------------- |
| Full-page / multi-step form route     | `FormWrapper` + `FormShell`              |
| Modal form (inside `ModalTableShell`) | `FormWrapper` **alone** — no `FormShell` |

`FormShell` is route chrome. Do not put it in a modal; see
[`ModalTableShell.md`](./ModalTableShell.md).

Before building the fields themselves, run `/form-builder` — it decides which
controls, in what order, and what stays behind disclosure. `FormWrapper` and
`FormShell` are the plumbing for that decision, not the decision.

## Give it a flex column parent

The shell returns a fragment whose header and footer are `flex-shrink: 0` and
whose body is `flex: 1; overflow-y: auto`. The fixed-header / scrolling-body /
fixed-footer layout only happens when the parent is a **flex column with a
bounded height**:

```tsx
<Box style={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0 }}>
  <FormWrapper … >
    <FormShell … >{fields}</FormShell>
  </FormWrapper>
</Box>
```

`flex: 1`, not `height: 100%`. Inside `AdminShell` the parent is
`AppShell.Main`, which Mantine gives a `min-height` rather than a height — a
percentage has nothing definite to resolve against there and collapses to
content height.

In an ordinary block parent the four bands stack and the whole page scrolls,
which is a working page rather than a broken one.

## Usage

### A single-step form

No `steps`, so there is no stepper and no progress bar — the footer renders
Cancel and Submit, and the shell is the header/body/footer frame around the
fields.

```tsx
"use client";

import { useRouter } from "next/navigation";
import {
  FormShell,
  FormWrapper,
  createQueryKeys,
  createResourceApi,
  useFormInstance,
} from "@peppermint/admin";
import { Box, Stack, TextInput, Textarea, Select } from "@peppermint/ui";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api";

interface Values extends Record<string, unknown> {
  name: string;
  email: string;
  role: "admin" | "staff";
  notes: string;
}

const userKeys = createQueryKeys("users");
const userApi = createResourceApi<unknown, Values, Values>({
  client: api,
  basePath: "/users",
});

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
  role: z.enum(["admin", "staff"]),
  notes: z.string().max(500, "Keep notes under 500 characters"),
});

function Fields() {
  const { form } = useFormInstance<Values>();

  return (
    <Stack gap="md">
      <TextInput label="Name" withAsterisk {...form.getInputProps("name")} />
      <TextInput label="Email" withAsterisk {...form.getInputProps("email")} />
      <Select
        label="Role"
        withAsterisk
        data={[
          { value: "staff", label: "Staff" },
          { value: "admin", label: "Admin" },
        ]}
        {...form.getInputProps("role")}
      />
      <Textarea
        label="Notes"
        autosize
        minRows={3}
        {...form.getInputProps("notes")}
      />
    </Stack>
  );
}

export function ModuleUserCreate() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <Box style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <FormWrapper<Values>
        hasDirtCheck
        initial={{ name: "", email: "", role: "staff", notes: "" }}
        validation={[schema]}
        finalSubmitFn={async (values) => {
          await userApi.create(values);
          await queryClient.invalidateQueries({ queryKey: userKeys.lists() });
          router.push("/admin/users");
          return { ok: true };
        }}
      >
        <FormShell
          title="New user"
          description="Grant someone access to the admin."
          onBack={() => router.push("/admin/users")}
          onCancel={() => router.push("/admin/users")}
        >
          <Fields />
        </FormShell>
      </FormWrapper>
    </Box>
  );
}
```

`hasDirtCheck` is what turns on both the unsaved-changes banner and the Back
confirmation. Without it `isDirty` is always `false` and both are inert.

### A multi-step form with per-step APIs

`steps` (on `FormShell`) and `stepFields` (on `FormWrapper`) describe the same
steps from two sides — **they must be the same length**. `stepFields` is what
scopes validation on Next and what `FormWrapper` counts to compute the step
total; `steps` is what the stepper labels.

```tsx
"use client";

import { useRouter } from "next/navigation";
import {
  FormShell,
  FormWrapper,
  createQueryKeys,
  useFormControls,
  useFormInstance,
  type Step,
} from "@peppermint/admin";
import { Box, Stack, NumberInput, TextInput, Textarea } from "@peppermint/ui";
import {
  CheckCircleIcon,
  CircleDashedIcon,
  CircleNotchIcon,
} from "@peppermint/ui/icons";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api";

interface Values extends Record<string, unknown> {
  title: string;
  summary: string;
  amount: number;
  contactName: string;
  contactEmail: string;
}

const grantKeys = createQueryKeys("grants");

const STEPS: Step[] = [
  { label: "Basics" },
  { label: "Funding" },
  { label: "Contact" },
];

const STEP_FIELDS = [
  ["title", "summary"],
  ["amount"],
  ["contactName", "contactEmail"],
];

const VALIDATION = [
  z.object({
    title: z.string().min(1, "Title is required"),
    summary: z.string().min(20, "Give at least a sentence or two"),
  }),
  z.object({ amount: z.number().positive("Enter an amount above zero") }),
  z.object({
    contactName: z.string().min(1, "Contact name is required"),
    contactEmail: z.string().email("Enter a valid email"),
  }),
];

function StepFields({ step }: { step: number }) {
  const { form } = useFormInstance<Values>();

  if (step === 0)
    return (
      <Stack gap="md">
        <TextInput
          label="Title"
          withAsterisk
          {...form.getInputProps("title")}
        />
        <Textarea
          label="Summary"
          autosize
          minRows={4}
          withAsterisk
          {...form.getInputProps("summary")}
        />
      </Stack>
    );

  if (step === 1)
    return (
      <NumberInput
        label="Amount"
        prefix="$"
        thousandSeparator
        withAsterisk
        {...form.getInputProps("amount")}
      />
    );

  return (
    <Stack gap="md">
      <TextInput
        label="Contact name"
        withAsterisk
        {...form.getInputProps("contactName")}
      />
      <TextInput
        label="Contact email"
        withAsterisk
        {...form.getInputProps("contactEmail")}
      />
    </Stack>
  );
}

export function ModuleGrantCreate() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <Box style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <FormWrapper<Values>
        hasDirtCheck
        initial={{
          title: "",
          summary: "",
          amount: 0,
          contactName: "",
          contactEmail: "",
        }}
        stepFields={STEP_FIELDS}
        validation={VALIDATION}
        // Step 0 creates the draft on Next; steps 1 and 2 are validation-only.
        stepApiConfigs={[
          {
            mode: "on-next",
            createFn: async (data) => {
              const { data: created } = await api.post("/grants/", data);
              return { ok: true, data: { id: created.id } };
            },
            patchFn: async (id, data) => {
              await api.patch(`/grants/${id}/`, data);
              return { ok: true };
            },
          },
        ]}
        finalSubmitFn={async (values, stepIds) => {
          await api.patch(`/grants/${stepIds[0]}/`, values);
          await queryClient.invalidateQueries({ queryKey: grantKeys.lists() });
          router.push("/admin/grants");
          return { ok: true };
        }}
      >
        <GrantShell />
      </FormWrapper>
    </Box>
  );
}

// A child, so it can read `current` from the wrapper's context.
function GrantShell() {
  const router = useRouter();
  const { current } = useFormControls();

  return (
    <FormShell
      allowStepJump="completed-only"
      description="Three steps. Your progress is saved after the first."
      iconActive={<CircleNotchIcon size={14} />}
      iconComplete={<CheckCircleIcon size={14} weight="fill" />}
      iconIncomplete={<CircleDashedIcon size={14} />}
      steps={STEPS}
      title="New grant"
      onBack={() => router.push("/admin/grants")}
      onCancel={() => router.push("/admin/grants")}
    >
      <StepFields step={current} />
    </FormShell>
  );
}
```

`FormShell` does not render the current step's fields for you — it renders
`children`. Read `current` from `useFormControls()` and switch on it, as
`GrantShell` does. That has to happen in a component _inside_ `FormWrapper`,
which is why the shell is extracted from the module component.

## Props

| Prop              | Type                 | Default    | Description                                                                                                                                                                          |
| ----------------- | -------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`           | `string`             | —          | **Required.** Shown in the header, beside Back.                                                                                                                                      |
| `description`     | `string`             | —          | Dimmed text after the title. One short line.                                                                                                                                         |
| `submitLabel`     | `string`             | `"Submit"` | Label for the footer's submit button. Name the consequence — "Save draft", "Publish". Especially where the page also carries a riskier action the operator must not confuse it with. |
| `headerHint`      | `ReactNode`          | —          | Optional guidance in the header's top-right, from `lg` up. No default: a standing instruction is wrong on most forms.                                                                |
| `onBack`          | `() => void`         | —          | **Required.** The Back button's destination. When the form is dirty, a "Leave page?" confirmation runs first.                                                                        |
| `steps`           | `(string \| Step)[]` | `[]`       | Step labels. A non-empty array turns on the stepper, the progress bar, and the Previous/Next footer.                                                                                 |
| `disabledSteps`   | `number[]`           | `[]`       | Step indices that cannot be clicked in the jump menu.                                                                                                                                |
| `showStepper`     | `boolean`            | `true`     | `false` hides the stepper row **and** the progress bar, keeping the multi-step footer.                                                                                               |
| `showDirtyBanner` | `boolean`            | `true`     | The "You have unsaved changes" band. Needs `hasDirtCheck` on `FormWrapper` to ever appear.                                                                                           |
| `allowStepJump`   | `StepJumpMode`       | `"never"`  | `"always"` · `"completed-only"` (index ≤ current) · `"never"`. `disabledSteps` overrides all three.                                                                                  |
| `onStepBack`      | `() => void`         | —          | **Replaces** the context's `handleStepBack` on the Previous button.                                                                                                                  |
| `onStepNext`      | `() => void`         | —          | **Replaces** the context's `handleStepNext` on the Next button — including its per-step validation and step API call.                                                                |
| `onCancel`        | `() => void`         | —          | Omitted removes the Cancel button. Not dirty-guarded.                                                                                                                                |
| `iconActive`      | `ReactNode`          | —          | Glyph beside the current step in the jump menu.                                                                                                                                      |
| `iconComplete`    | `ReactNode`          | —          | Glyph for steps whose `stepStatus` is `"complete"`.                                                                                                                                  |
| `iconIncomplete`  | `ReactNode`          | —          | Glyph for every other step.                                                                                                                                                          |
| `children`        | `ReactNode`          | —          | **Required.** The fields. For a stepped form, switch on `current` yourself.                                                                                                          |

Submit always calls the context's `handleSubmit`, which runs the on-submit step
APIs and then `finalSubmitFn` — configure that on `FormWrapper`. `submitLabel`
changes only the word on the button, never what it does.

The icon props take **elements**, not components: `iconComplete={<CheckIcon size={14} />}`.

### `Step`

```ts
type Step = { label: string; description?: string };
```

A step may be a plain string instead. `description` is accepted by the type but
**nothing renders it** — treat the string and `{ label }` forms as equivalent.

### `StepJumpMode`

```ts
type StepJumpMode = "always" | "completed-only" | "never";
```

`"completed-only"` is positional — it allows any index at or before `current`,
including a step that is currently in error. That is what lets an operator go
back and fix one. Jumping runs no validation either way; `handleSubmit`
validates the whole form regardless of which steps were visited.

## What the shell renders

```
Back  Title  Description                                          {headerHint}
────────────────────────────────────────────────────────────────────────────────
Step 2 of 3: Funding                              Next: Contact          ⌄
▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
⚠ You have unsaved changes
────────────────────────────────────────────────────────────────────────────────

                              {children}                         ← scrolls

────────────────────────────────────────────────────────────────────────────────
[← Previous Step]                                    [Cancel]  [Next Step →]
```

- **Header** — Back, title, description, and `headerHint` from `lg` up. The hint
  slot is empty unless you fill it.
- **Stepper** — one row, not a rail. Click it to open a menu of every step. A red
  count badge on the row reports how many steps are in error, so errors are
  visible without opening the menu.
- **Progress bar** — driven by `completionPct`, which is the fraction of steps
  marked `"complete"`. It sits at a 5% sliver rather than zero width on the first
  step, so it reads as empty rather than absent.
- **Dirty banner** — appears whenever `isDirty` and `showDirtyBanner`.
- **Body** — `Container size="md"` with `py="lg"`, scrolling independently of the
  header and footer. The shell adds no surface of its own around `children`:
  group fields with [`FormSection`](#formsection) rather than nesting a `Paper`
  or `Fieldset`, which stacks padding inside padding.
- **Footer** — Previous appears from step 2 on; Cancel appears when `onCancel` is
  given; Next and Submit are mutually exclusive, Submit showing on the last step
  (which for a form with no `steps` is the only step). `isLoading` disables
  Previous and Cancel and puts the loading state on Next / Submit.

## Steps: two props, one truth

`FormShell`'s `steps` and `FormWrapper`'s `stepFields` are separate lists and
nothing reconciles them.

**Give them the same length.** `FormWrapper` derives its step count from
`stepFields?.length ?? 1`, so a `FormShell` with three `steps` over a
`FormWrapper` with no `stepFields` renders a three-step stepper on a form that
believes it has one step: Next marks the step complete but never advances, and
the progress bar never moves off its floor.

`disabledSteps` is also accepted by both, for different jobs — on `FormShell` it
blocks the jump menu, on `FormWrapper` it makes Next and Previous skip over the
step. Usually you want both.

## Back, Cancel, and unsaved work

Back is guarded: when the form is dirty it opens a "Leave page?" confirmation and
calls `onBack` only if the operator confirms. That guard depends on
`hasDirtCheck={true}` on `FormWrapper` — without it `isDirty` is permanently
`false`, and Back leaves immediately with no prompt and no banner.

**Cancel is not guarded.** `onCancel` is called directly. Add your own
confirmation if Cancel discards work.

Neither intercepts browser navigation, a router push from elsewhere, or a tab
close. The guard is on this button only.

## `FormSection`

```tsx
import { FormSection } from "@peppermint/admin";
```

One titled group of fields, separated by a rule rather than boxed in.

`Fieldset` is the obvious reach and the wrong one for a form of any length: a box
around every group spends the attention budget on chrome and stacks its own
padding inside the shell's. Proximity and alignment already group these fields
without drawing anything (DESIGN.md §1.2 — remove a border before you add one).

```tsx
<Stack gap="xl">
  <FormSection
    description="The complaint itself, in the complainant's words and then in yours."
    title="What was reported"
  >
    <TextInput label="Title" required {...form.getInputProps("title")} />
    <Textarea
      autosize
      label="Description"
      {...form.getInputProps("description")}
    />
  </FormSection>

  <FormSection title="Where it came from">
    <Select
      data={CHANNELS}
      label="Source channel"
      {...form.getInputProps("channel")}
    />
  </FormSection>
</Stack>
```

| Prop          | Type               | Default | Description                                                     |
| ------------- | ------------------ | ------- | --------------------------------------------------------------- |
| `title`       | `ReactNode`        | —       | **Required.** Names the group in the operator's words.          |
| `description` | `ReactNode`        | —       | One line of orientation, when the title leaves a question open. |
| `action`      | `ReactNode`        | —       | Right-aligned slot on the title row — a count, a quiet action.  |
| `gap`         | `string \| number` | `"md"`  | Vertical gap between the fields inside this section.            |
| `children`    | `ReactNode`        | —       | **Required.** The fields.                                       |

Sections are siblings in a `Stack`. **Give that `Stack` a larger gap than the
sections use internally** (`gap="xl"` against the default `"md"`) — the space
between groups is what makes them read as separate, since nothing encloses them.

## Gotchas

- **`FormShell` outside `FormWrapper` throws at mount.** It is not an unwired
  layout with a degraded mode.
- **`steps.length` must equal `stepFields.length`.** Mismatched, the form cannot
  advance. Nothing warns.
- **`hasDirtCheck` is what powers both the banner and the Back guard.** Off by
  default, because it re-renders the chrome on every keystroke.
- **The parent must be a bounded flex column** or the sticky header/footer layout
  does not happen.
- **`children` is not step-aware.** Switch on `current` from `useFormControls()`
  in a component inside `FormWrapper`.
- **`onStepNext` replaces, it does not wrap.** An override skips the per-step
  validation and the `on-next` step API unless it calls `handleStepNext` itself.
- **`Step.description` renders nowhere.**
- **Icon props take elements**, not components — `<CheckIcon size={14} />`, not
  `CheckIcon`.
- **`showStepper={false}` also hides the progress bar**, but keeps the
  Previous/Next footer.
- **`allowStepJump="completed-only"` is positional**, so an errored earlier step
  is still reachable — by design.
- **Submit cannot be overridden.** Configure `finalSubmitFn` on `FormWrapper`.
- **`breadcrumbItems` no longer exists.** It and an unused `ModuleHeader` render
  were removed — neither produced any output. Delete the prop; the header's
  `title`, `description`, and `onBack` cover it.
