# FormWrapper — Implementation

Consumer docs: [`usage-doc/admin/FormWrapper.md`](../../../usage-doc/admin/FormWrapper.md).

```
src/wrappers/FormWrapper/
├── FormWrapper.tsx          the engine
├── FormWrapper.types.ts     props, context values, derived Mantine types
├── FormWrapper.context.ts   the two contexts + throwing readers
├── FormWrapper.hooks.ts     useFormInstance / useFormControls
├── FormWrapper.utils.ts     validateStep, shallowEqual, draftSerialize
└── index.ts
```

## Two contexts, not one

`FormInstanceContext` carries the Mantine form; `FormControlsContext` carries
navigation and submit state. They are split because their update frequencies are
opposite: in Mantine's `controlled` mode the form object is a new reference on
every keystroke, while `current`/`isLoading`/`stepStatus` change only on
navigation. One context would re-render every stepper and footer on every
character typed.

`isDirty` is the one deliberate leak across that line: with `hasDirtCheck` on,
the controls context does re-render per keystroke, which is the cost of the
unsaved-changes banner. Off by default for that reason.

## Refs everywhere

Nearly every prop is mirrored into a ref that is written during render, and
every public callback (`handleSubmit`, `handleStepNext`, …) has an empty
dependency array. The point is that consumers of `useFormControls()` get
callbacks whose identity never changes, so a footer never re-renders because a
parent re-rendered.

This assigns `ref.current` during render, which `react-hooks/refs` forbids.
The rule is turned off for `src/wrappers/**` in
`packages/admin/eslint.config.mjs` — the pattern is the reason these engines
exist, not an accident.

`isLoadingRef` is not an optimisation but a correctness guard: `setIsLoading` is
batched, so re-reading the state value inside the same callback would still see
`false` and let a double-click fire two submissions.

`stepIdsRef` mirrors `stepIds` for the same reason — `callStepApi` for step 2
must see the ID step 1 just stored, within the same interaction.

## Validation

`zodResolver` returns a Proxy, so schemas cannot be merged by spreading. Instead
`validateFn` composes a plain function that runs every schema's `safeParse` and
keeps the **first** error per path — earlier steps win, which matters when two
step schemas both constrain a shared field.

Step navigation does not use that merged validator. `validateStep` runs only the
current step's schema and writes the result through `form.setErrors`, so nested
list paths (`breadcrumbs.0.label`) land on the right input. Without a schema for
the step it falls back to a full `form.validate()` filtered by field prefix.

Validation is blur-only (`validateInputOnChange: false`) — validating a required
field while the user is still typing the first character is hostile.

## Step API flow

`callStepApi` picks `patchFn` when an ID is already stored for that step and
`createFn` otherwise, which makes a wizard resumable: step 1 creates a draft,
returns `{ id }`, and every later visit to step 1 patches instead of creating a
duplicate.

Both `handleStepNext` and `handleSubmit` wrap the call in `try/finally`. A
resolved `{ ok: false }` and a rejected promise are handled identically —
notification, step marked `"error"`, loading released. Without the `finally`, a
thrown error would latch the form disabled forever.

A resolved `{ ok: false, reported: true }` skips the notification and nothing
else. The screens that already show the failure — an inline refusal, field
errors, an explanation dialogue, a `useAppMutation` `errorMessage` toast — use
it, so one failure is said once rather than twice.

`handleSubmit` clones values with `structuredClone` before handing them to
`finalSubmitFn` so a consumer mutating the payload cannot corrupt live form
state.

## Mount-time props

`initial`, `validation`, and `hasDirtCheck` are captured into refs once and never
re-read. Re-deriving `validateFn` from a changing `validation` prop would swap
the validator under a half-filled form. Callers reset by remounting with a `key`.

## Derived Mantine types

`FormInstance` and `FormValidate` are derived from `typeof useForm` rather than
imported as `UseFormReturnType` / `FormValidateInput`. `@mantine/form`'s ESM type
entry (`index.d.mts`) re-exports its type module without a file extension, which
NodeNext resolution cannot follow — the value exports resolve, the type exports
do not. `skipLibCheck` hides the error inside Mantine; importing those names
across the package boundary surfaces it as `has no exported member`.

If Mantine fixes its declaration emit, these aliases can go back to direct
imports from `@peppermint/ui`.

## Known limits

- `extractStepData` reads `values[key]` flat, so `stepFields` entries that are
  dot-paths (`address.city`) are extracted as a literal `"address.city"` key.
  Step _validation_ handles nested paths; step _API payloads_ do not.
- `completionPct` counts completed steps, not filled fields.
- `shallowEqual` and `draftSerialize` are exported but not used by the engine —
  they exist for the draft-persistence work `FormShell` will need.
