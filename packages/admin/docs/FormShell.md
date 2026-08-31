# FormShell — Implementation

Consumer docs: [`usage-doc/admin/FormShell.md`](../../../usage-doc/admin/FormShell.md).
The engine underneath it: [`FormWrapper.md`](./FormWrapper.md).

```
src/shells/FormShell/
├── FormShell.tsx        the layout — header, stepper, progress, dirty banner, body, footer
├── FormShell.types.ts   props for the shell and its three sub-components, Step, StepJumpMode
├── components/
│   ├── FormShellHeader/   title, description, and the dirty-guarded Back button
│   ├── FormShellStepper/  the "Step n of m" menu trigger and its jump dropdown
│   └── FormShellFooter/   Previous / Cancel / Next / Submit
└── index.ts
```

## It is chrome, and nothing else

`FormShell` holds no state. It renders no `<form>`, owns no validation, and
carries no submit handler of its own. Every value it displays and every action it
fires comes from `useFormControls()` — `completionPct` for the progress bar,
`isDirty` for the banner and the Back guard, `current` and `stepStatus` for the
stepper, and `handleSubmit` / `handleStepNext` / `handleStepBack` /
`handleStepGo` for the footer and the jump menu.

That is what makes the placement rule absolute: **`FormShell` must be rendered
inside `FormWrapper`.** `useFormControls()` reads `FormControlsContext` through a
throwing reader, so a `FormShell` mounted outside a `FormWrapper` does not
degrade to an unwired layout — it throws
`"useFormControls must be used inside <FormWrapper>"` at mount, from
`FormShell` itself and again from `FormShellHeader`, `FormShellStepper`, and
`FormShellFooter`. There is no fallback and no partial render.

The split is deliberate. `FormWrapper` renders no chrome so a modal form can use
it alone; `FormShell` renders only chrome so the same engine drives both surfaces
without either knowing about the other.

## Four consumers of one context

`FormShell` itself reads only `completionPct` and `isDirty`. The other three
reads live in the sub-components:

| Component          | Reads                                                                      |
| ------------------ | -------------------------------------------------------------------------- |
| `FormShell`        | `completionPct`, `isDirty`                                                 |
| `FormShellHeader`  | `isDirty`                                                                  |
| `FormShellStepper` | `current`, `stepStatus`, `handleStepGo`                                    |
| `FormShellFooter`  | `current`, `isLoading`, `handleSubmit`, `handleStepNext`, `handleStepBack` |

Subscribing at the leaf rather than reading once at the top and prop-drilling
keeps the re-render surface honest — `FormControlsContext` is deliberately
separate from `FormInstanceContext` precisely so this chrome does not re-render
on keystrokes (see [`FormWrapper.md`](./FormWrapper.md) → "Two contexts, not
one"). With `hasDirtCheck` on, that guarantee is traded away for the dirty
banner, which is why the flag is off by default.

## `steps` and `stepFields` are two different lists

`FormShell` takes `steps` — the labels — while `FormWrapper` derives its step
count from `stepFields?.length ?? 1`. Nothing reconciles the two.

The practical consequence is that `steps` alone does not make a form multi-step.
Passing three labels to `FormShell` while `FormWrapper` has no `stepFields`
renders the stepper and a Next button, but `handleStepNext` clamps with
`Math.min(next, totalSteps - 1)` where `totalSteps` is 1 — so Next marks step 0
complete and leaves `current` at 0. The two props must be given the same length.

`completionPct` comes from the same source: it is `0` whenever
`totalSteps <= 1`, so a form with `steps` but no `stepFields` shows a progress
bar permanently at its floor.

That floor is the `completionPct == 0 ? 5 : completionPct` expression in
`FormShell.tsx`. A zero-width `Progress` reads as a missing element rather than
as an empty one, so the first step shows a 5% sliver. (The comparison is `==`
where the rest of the file is strict; `completionPct` is always a number, so the
behaviour is the same.)

`disabledSteps` is likewise duplicated across the two components. `FormShell`'s
copy governs only whether a step is _clickable in the jump menu_;
`FormWrapper`'s copy governs which steps `handleStepNext`/`handleStepBack`
_skip over_. They serve different purposes and are not required to match, but
passing to only one is usually a mistake.

## Steps are strings or objects, and the object's `description` is unused

`Step` is `{ label: string; description?: string }` and `steps` is
`(string | Step)[]`. `getLabel` in `FormShellStepper` normalises both forms, and
`FormShellFooter` only ever needs `steps.length`. **Nothing reads
`Step.description`** — it is declared on the type and not rendered by the trigger
or the dropdown.

## The stepper is a menu, not a rail

Multi-step admin forms with a horizontal stepper rail spend a whole band of
vertical space on navigation that is read once per step. `FormShellStepper` is a
single row instead — `Step n of m: <label>` on the left, `Next: <label>` and a
caret on the right — that opens a `Menu` listing every step.

The trigger is wrapped in an `Indicator` whose label is the count of
`stepStatus` entries equal to `"error"`, disabled when that count is zero. Errors
are therefore visible from the collapsed row without opening it, which is the
condition for a collapsed stepper being acceptable at all.

`isItemClickable` implements `allowStepJump`: `"always"` allows every step,
`"completed-only"` allows `index <= current`, `"never"` allows none — and
`disabledSteps` vetoes first in all three cases. The name `"completed-only"` is
loose: the check is positional (at or before the current step), not a read of
`stepStatus`, so a visited-but-errored step is still reachable. That is the
intended behaviour — going back to fix an error is the reason to allow the jump.

`handleStepGo` performs no validation. Jumping forward with `"always"` leaves the
skipped steps `"pending"`, and `handleSubmit` validates the whole form regardless
of which steps were visited, so nothing is silently accepted; the operator simply
sees the errors at submit rather than at the jump.

## The footer's three states

`FormShellFooter` derives everything from `steps.length` and `current`:

- `withStepper` — `steps.length > 0`.
- `isFirstStep` — `current === 0`. Previous is replaced by an empty `<div />`
  rather than hidden, so `justify="space-between"` keeps the right-hand group
  pinned right.
- `isLastStep` — `!withStepper || current + 1 === steps.length`. A single-step
  form is _always_ on its last step, which is how the same footer renders a
  bare Submit for a non-stepped form with no branching.

Next and Submit are mutually exclusive; Cancel renders between them only when
`onCancel` is supplied. `onStepBack`/`onStepNext` replace the context handlers
outright (`onStepNext ?? handleStepNext`) rather than wrapping them — an override
that still wants per-step validation and the step API call must call
`handleStepNext` itself.

Submit always calls the context's `handleSubmit`. There is no prop to override
it, because the submit path owns the on-submit step APIs and `finalSubmitFn`, and
a form that needs different submit behaviour configures `FormWrapper`, not the
shell.

`isLoading` disables Previous and Cancel and shows the loading state on Next and
Submit — so an in-flight step API cannot be navigated away from, but the form is
not itself frozen.

## Back is guarded, Cancel is not

`FormShellHeader` wraps `onBack`: when `isDirty`, it opens a
`modals.openConfirmModal` ("Leave page?" / Leave / Stay) and calls `onBack` only
on confirm; when clean, it calls straight through. `onBack` is required, since a
full-page form route always has somewhere to return to.

`onCancel` gets no such guard — the footer calls it directly. A caller that wants
symmetric protection adds its own confirmation there.

The confirm modal restores its padding through `styles.body`. CLAUDE.md →
Styling → Modals specifies `inner` for `openConfirmModal`; this is the one place
in the shell that deviates.

## Layout assumes a flex column parent

The shell returns a fragment, not a container. The header, the stepper band, and
the footer band are `flexShrink: 0`; the body is `flex: 1` with
`overflowY: "auto"`. That produces a fixed header and footer with a scrolling
middle **only if the parent is a flex column with a bounded height** — an
`AppShell.Main` or a `Box` with `display: flex; flexDirection: column; height: 100%`.
In an ordinary block parent the fragment renders as four stacked blocks and the
page scrolls as a whole.

The body and the stepper are both constrained to `Container size="md"`, so the
form column and the step navigation align; the header spans the full width
because it is chrome for the route rather than for the form.

Colours are Mantine tokens throughout: `gray.0` behind the header and the stepper
band, `brand.3` behind the dirty banner.

## Removed: `breadcrumbItems` and the `ModuleHeader` render

An earlier version of `FormShellProps` carried a `breadcrumbItems` prop and
rendered a `<ModuleHeader />` above `FormShellHeader`. Both were vestigial — the
`ModuleHeader` was rendered with no props at all, and `breadcrumbItems` was never
threaded into it or anywhere else, so neither had any effect on output.
`FormShellHeader` already carries the title, description, and Back control that a
route header would provide. Both were removed; a consumer still passing
`breadcrumbItems` will now get a type error and can delete the prop.

## The body adds no surface

The scrolling body is a `Container size="md"` with `py="lg"` and nothing else
around `children`. It previously wrapped them in a `Paper` carrying no border,
background, radius or padding — a DOM node that rendered nothing — inside a
`py="xl"` band. Both are gone: the shell supplies the gutter and the scroll, and
the form supplies its own rhythm through `FormSection`.

The stepper's tinted band is likewise conditional on `hasSteps`. It used to
render on every form, so a single-step form carried an empty grey strip between
its header and its fields.

## Known limits

- **`steps` and `FormWrapper`'s `stepFields` must be kept in sync by hand.**
  Mismatched lengths produce a stepper that cannot advance or a progress bar that
  cannot fill. Nothing warns.
- **`Step.description` is never rendered.** The field exists on the type only.
- **The stepper cannot be interacted with by keyboard beyond the Mantine `Menu`
  defaults**, and the trigger is a `Paper` with `cursor: pointer` rather than a
  button element, so it is not in the tab order.
- **The progress bar is `animated` unconditionally.** It does not consult
  `useReducedMotion()`.
- **No prop overrides Submit.** `onStepNext`/`onStepBack` exist; there is no
  `onSubmit`.
- **No CSS module.** `tsc` emits no CSS and the package ships only `dist`, so
  everything here is Mantine props and the `style` prop.
