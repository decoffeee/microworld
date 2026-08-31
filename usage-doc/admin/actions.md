# Action primitives

```ts
import {
  RowActionsMenu,
  rowActionsColumn,
  openReasonConfirmModal,
  openTypedConfirmModal,
} from "@peppermint/admin";
import type { RowAction } from "@peppermint/admin";
```

The row menu, and the two shapes a consequential act may take.

---

## `rowActionsColumn` / `RowActionsMenu`

```tsx
const actions: RowAction<Complaint>[] = [
  {
    key: "open",
    label: "Open the complaint",
    icon: <ArrowSquareOutIcon size={14} />,
    href: (row) => `/complaints/${row.id}`,
  },
  {
    key: "classify",
    label: "Classify",
    href: (row) => `/complaints/${row.id}/classification`,
    // Removed, not greyed, once it has been classified.
    hidden: (row) => row.status !== "registered",
  },
  {
    key: "close",
    label: "Close…",
    destructive: true,
    onClick: (row) => openCloseDialogue(row),
  },
];

const columns = [
  ...registryColumns,
  rowActionsColumn<Complaint>({ actions, linkComponent: Link }),
];
```

### `RowAction<T>`

| Field              | Notes                                                             |
| ------------------ | ----------------------------------------------------------------- |
| `key`              | required, unique within the menu                                  |
| `label`            | string, or `(record) => string` when the wording depends on state |
| `icon`             | a rendered element, e.g. `<TrashIcon size={14} />`                |
| `onClick` / `href` | pick one; `href` may be a function of the row                     |
| `hidden(record)`   | **prefer this** — removes the item entirely                       |
| `disabled(record)` | only for "could do this later"; requires `disabledReason`         |
| `disabledReason`   | rendered as a tooltip                                             |
| `destructive`      | red, below a divider, at the end of the menu                      |

### Two rules this enforces

1. **Hidden beats disabled.** A greyed action invites a click and teaches
   nothing. Where the operator lacks the permission entirely, use `hidden` —
   probing a control is itself recorded in this system.
2. **Destructive is last and separated**, so the pointer has to travel.

The menu renders **nothing** when every action is hidden for a row.

### `RowActionsMenu` props

| Prop            | Default                                                     |
| --------------- | ----------------------------------------------------------- |
| `record`        | required — the row the actions act on                       |
| `actions`       | required                                                    |
| `ariaLabel`     | `"Row actions"`                                             |
| `triggerLabel`  | unset — dots icon. Set it for a labelled button (see below) |
| `linkComponent` | `"a"` — **pass `next/link`**                                |

### Choosing the trigger

In a table, leave `triggerLabel` unset: the column of dots teaches itself, and
the same word repeated down every row is noise.

Outside a table — a card, a detail panel — pass it. A lone dots icon in open
space is a control the operator has to guess at.

```tsx
<RowActionsMenu
  actions={actions}
  ariaLabel="Candidate actions"
  record={candidate}
  triggerLabel="Actions"
/>
```

### `rowActionsColumn` options

| Option          | Default                                                        |
| --------------- | -------------------------------------------------------------- |
| `actions`       | required                                                       |
| `title`         | `""` — a header over a dots menu labels a control, not a field |
| `width`         | `56`                                                           |
| `ariaLabel`     | `"Row actions"`                                                |
| `linkComponent` | `"a"` — **pass `next/link`**                                   |

---

## `openReasonConfirmModal`

The standard consequential-act dialogue. Roughly thirty call sites use it: close,
reopen, unlink, reject, cancel, override, archive.

```ts
openReasonConfirmModal({
  title: "Close this complaint",
  consequence:
    "The complaint stops accepting work. Reopening it later is a separate, recorded act.",
  confirmLabel: "Close the complaint",
  onConfirm: (reason) => closeComplaint.mutateAsync({ id, reason }),
});
```

| Option              | Default                               | Notes                                         |
| ------------------- | ------------------------------------- | --------------------------------------------- |
| `title`             | —                                     | names the act                                 |
| `consequence`       | —                                     | **what happens, and what cannot be undone**   |
| `confirmLabel`      | —                                     | name the act; never "Confirm" or "OK"         |
| `reasonLabel`       | `"Reason"`                            |                                               |
| `reasonPlaceholder` | —                                     |                                               |
| `reasonDescription` | a sentence about the permanent record |                                               |
| `minLength`         | `10`                                  |                                               |
| `cancelLabel`       | `"Cancel"`                            |                                               |
| `destructive`       | `false`                               | red confirm button                            |
| `onConfirm(reason)` | —                                     | may return a promise                          |
| `onCancel`          | —                                     | fires exactly once, however the dialogue ends |

### Behaviour worth knowing

- The confirm button is disabled until the reason clears the minimum. The
  shortfall appears **on blur**, not while typing.
- **Backdrop click and escape do not dismiss.** The close button does.
- A **rejected** `onConfirm` keeps the dialogue open with the reason intact —
  the button stops loading and the operator can retry. Show the error yourself;
  `useAppMutation` already notifies.
- A **resolved** `onConfirm` closes the dialogue.

### When a reason is required

In Gunaso the rule is easy to get backwards: a reason is required whenever the
complaint's **current** status is `closed` or `resolved` — not whenever the
target is.

---

## `openTypedConfirmModal`

Type the record's identifier to proceed. For acts that are irreversible **and**
whose likeliest failure is acting on the wrong record.

```ts
openTypedConfirmModal({
  title: "Delete this complaint",
  consequence: "There is no restore. Staff will see a 404 from this point on.",
  phrase: complaint.publicId,
  phraseLabel: "Complaint ID",
  confirmLabel: "Delete permanently",
  withReason: true,
  onConfirm: ({ reason }) => softDelete.mutateAsync({ id, reason }),
});
```

| Option            | Default                                                    |
| ----------------- | ---------------------------------------------------------- |
| `phrase`          | required — the exact string, matched **case-sensitively**  |
| `phraseLabel`     | `"identifier"`                                             |
| `withReason`      | `false` — adds a textarea with the same 10-character floor |
| `reasonLabel`     | `"Reason"`                                                 |
| `reasonMinLength` | `10`                                                       |

**Do not use this as the default dangerous-act dialogue.** If everything demands
typing, operators copy-paste and the defence is gone.

---

## Gotchas

- Both modal helpers need `ModalsProvider` mounted — `AppWrapper` does it.
- Modal body padding is `0` app-wide; these dialogues restore their own on an
  inner `Box`. If you build a third, do the same — never via the modal's
  `styles`.
- `RowActionsMenu` stops click propagation on its trigger, so it is safe inside a
  clickable row.
