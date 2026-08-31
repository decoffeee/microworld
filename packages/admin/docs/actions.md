# Action primitives — implementation notes

`src/actions/` — `RowActionsMenu`, `rowActionsColumn`, `openReasonConfirmModal`,
`openTypedConfirmModal`.

Two ideas: one row menu, and the two shapes a consequential act may take.

## `RowActionsMenu` / `rowActionsColumn`

Config in, menu out. Centralising it is not about the markup — it is about the
two rules it applies to every caller at once.

**Hidden beats disabled.** `hidden` removes an item; `disabled` is for something
the operator could do _later_, and it requires `disabledReason`. A greyed row
action invites a click, teaches nothing, and in a system where probing a control
(an identity reveal, say) is itself an audited act, rendering it at all is a
leak. `.claude/DESIGN.md` calls this "absent, not disabled".

**Destructive is last and separated.** Anything irreversible sits below a divider
at the end of the menu in red, so the pointer has to travel to reach it —
Fitts's law used in reverse (§1.5).

The menu returns `null` when every action is hidden for a row. An empty dots
button is a promise the row cannot keep.

**The trigger has two forms.** Default is the dots `ActionIcon` — correct in a
table, where a column of identical buttons teaches what it is and a repeated
word down every row would be noise. `triggerLabel` swaps it for a labelled
`Button` with a caret, for the menu that sits alone on a card or a detail panel:
there is no column there, and a lone dots icon in open space is a control the
operator has to guess at. Both forms take `ariaLabel`.

`renderRoot` rather than `component={linkComponent}`: Mantine's polymorphic
inference cannot resolve a variable `ElementType`, exactly as in
`admin-shell-nav.tsx`. The disabled tooltip hangs off a `Box` wrapper because
Mantine strips pointer events from a disabled item.

`rowActionsColumn` pins the column right at 56px with an empty title — a header
over a dots menu would label a control, not a field.

## `openReasonConfirmModal`

The shared primitive behind roughly thirty call sites: close, reopen, unlink,
reject, cancel, override, archive.

**Why a component and not `modals.openConfirmModal`.** The textarea is stateful
and the confirm button's availability depends on it. The imperative confirm modal
takes static `children` and cannot express either.

**Ten characters.** Short enough that a real reason ("wrong ward", "duplicate of
GN-…") passes first try; long enough that "ok", "n/a" and a single keystroke do
not. The reason lands in an append-only trail nobody can edit afterwards, so this
is the only moment it can be kept meaningful.

**The shortfall appears on blur, not while typing.** Counting down at someone
mid-sentence is nagging, not feedback (§1.7).

**Backdrop and escape do not dismiss.** An irreversible act reached by accident
must be _declined_ by choice, not lost by a stray click — and the typed reason
should not evaporate because the pointer drifted. The close button stays, so the
dialogue is never a trap.

**A rejected `onConfirm` leaves the dialogue open with the reason intact.** A
failed request must never cost the operator their words. Error messaging belongs
to the caller — `useAppMutation` has already notified by then.

**`onCancel` fires exactly once.** Cancel button, close button, and programmatic
close all funnel through one `settled` latch owned by the opener, not the
component, so the three paths cannot double-fire it.

Padding lives on a structural `Box` inside the modal because the shared theme
sets modal body padding to `0` app-wide. It never goes on the modal's `styles`.

## `openTypedConfirmModal`

The strongest confirmation available: type the record's own identifier.

Reserved for acts that are irreversible **and** whose likeliest failure is being
performed on the wrong record — the _slip_, not the _mistake_ (§1.10). Copying
the phrase off the screen forces the operator to look at what they are acting on.

The comparison is exact, including case. A dictation-safe public ID is uppercase
by construction; quietly accepting a lowercase match would defeat the point of
making them read it.

**Do not reach for this by default.** If every dangerous act demands typing,
operators learn to copy-paste and the defence is gone. Everything else takes the
reason dialogue.

## Related

- Consumer reference: `usage-doc/admin/actions.md`
- Columns: `packages/admin/docs/columns.md`
