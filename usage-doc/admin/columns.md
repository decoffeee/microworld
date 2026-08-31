# Column primitives

```ts
import {
  StatusBadge,
  statusColumn,
  statusOptions,
  dateColumn,
  booleanColumn,
} from "@peppermint/admin";
import type { StatusToneMap } from "@peppermint/admin";
```

Three cells, generated from your resource's vocabulary instead of hand-written.
Each returns a `DataTableShellColumn<T>`, so they sit in the same array as your
own columns.

**Reach for these before writing a `render` that produces a `<Badge>`.**

---

## The status vocabulary

Write it once per resource. The badge, the column, the filter picker, and any tab
strip all read it, so a label and its colour can only change in one place.

```ts
// registry.constants.ts
export const COMPLAINT_TONES = {
  draft: { label: "Draft", color: "gray", description: "Not registered yet." },
  registered: { label: "Registered", color: "blue" },
  under_classification: { label: "Under classification", color: "indigo" },
  resolved: { label: "Resolved", color: "teal" },
  closed: { label: "Closed", color: "dark" },
} satisfies StatusToneMap<ComplaintStatus>;
```

Keys are the **raw API enum values**, not frontend slugs. `description` becomes
the badge's `title` attribute.

---

## `statusColumn`

```ts
statusColumn<Complaint, ComplaintStatus>({
  accessor: "status",
  tones: COMPLAINT_TONES,
  filterable: true,
});
```

| Option       | Default    | Notes                                               |
| ------------ | ---------- | --------------------------------------------------- |
| `accessor`   | —          | required; also becomes the server filter param name |
| `title`      | `"Status"` |                                                     |
| `tones`      | —          | required                                            |
| `width`      | `170`      |                                                     |
| `filterable` | `false`    | adds a single-value select built from `tones`       |
| `emptyLabel` | `"—"`      | shown when the value is null                        |

The filter takes **one value**. Two statuses are two requests merged by you,
never one request with a repeated parameter.

## `statusOptions`

The same map projected as `{ label, value }[]` — for a `Select`, or for
`DataTableShellTab` labels.

```ts
const tabs = statusOptions(COMPLAINT_TONES).map((o) => ({
  label: o.label,
  filter: { status: o.value },
}));
```

## `StatusBadge`

The badge on its own, for detail pages and cards.

```tsx
<StatusBadge tones={COMPLAINT_TONES} value={complaint.status} />
```

An unrecognised value renders verbatim in grey rather than disappearing — that is
how you find out the backend grew a status.

---

## `dateColumn`

```ts
dateColumn<Complaint>({
  accessor: "registeredAtAd",
  bsAccessor: "registeredAtBs",
  title: "Registered",
  emptyLabel: "Not registered",
  filterable: true,
});
```

| Option       | Default     | Notes                                                 |
| ------------ | ----------- | ----------------------------------------------------- |
| `accessor`   | —           | the Gregorian value                                   |
| `title`      | —           | required                                              |
| `bsAccessor` | —           | set it and the cell becomes two lines, **BS on top**  |
| `width`      | `130`       |                                                       |
| `filterable` | `false`     | adds a date picker                                    |
| `emptyLabel` | `"No date"` | name the absence: "Not registered", "Never signed in" |
| `format`     | identity    | only needed for a genuinely raw value                 |

**The value is rendered as given.** This API sends dates pre-formatted with their
BS companion; re-parsing an ISO string in the browser silently re-times it into
the viewer's timezone. Pass `format` only when your row really holds raw data.

## `booleanColumn`

```ts
booleanColumn<Attachment>({
  accessor: "isCertifiedClean",
  title: "Certified clean",
  trueLabel: "Clean",
  falseLabel: "Not certified",
  withIcon: true,
});
```

| Option                     | Default          | Notes                                                      |
| -------------------------- | ---------------- | ---------------------------------------------------------- |
| `trueLabel` / `falseLabel` | `"Yes"` / `"No"` | say the real words                                         |
| `unknownLabel`             | `"—"`            | `null` is _not known_, which is not "no"                   |
| `withIcon`                 | `false`          | adds a tick/cross **beside** the word, never instead of it |
| `filterable`               | `false`          | select with `"true"` / `"false"` values                    |

---

## Gotchas

- **`key` is not configurable** — it is forced to the accessor, because
  `DataTableShell` sends filter keys verbatim as request parameters in server
  mode.
- **Memoise or module-scope your column array**, as with any `DataTableShell`
  columns. These factories return a new object each call.
- **A status badge is never a control.** If a row needs a lifecycle action, that
  is `rowActionsColumn` — see `usage-doc/admin/actions.md`.
