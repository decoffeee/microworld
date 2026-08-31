# ModuleHeader — Usage

Implementation notes: [`packages/ui/docs/ModuleHeader.md`](../../packages/ui/docs/ModuleHeader.md).

The page-level header: the entity this page is about, how much of it there is, the
question the page answers, and the primary action.

It renders **no breadcrumb**. `AdminShell`'s header already carries the trail, and two
trails on one screen means neither is the trail. Use this for the level below that —
"what is this page, and what do I do here".

```tsx
import { Button, ModuleHeader } from "@peppermint/ui";
import { PlusIcon } from "@peppermint/ui/icons";

<ModuleHeader
  title="Users"
  count={248}
  countLabel="248 users"
  description="Who needs attention?"
  right={
    <Button color="brand" leftSection={<PlusIcon size={14} />} size="xs">
      Invite user
    </Button>
  }
  withDivider
/>;
```

## Props

| Prop          | Type        | Default | Description                                                                                                                                  |
| ------------- | ----------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`       | `ReactNode` | —       | **Required.** The page's primary entity, in the operator's vocabulary — "Users", not "user_accounts". Truncates rather than wrapping.        |
| `count`       | `number`    | —       | Total records behind the title. Renders as quiet dimmed text beside it, never as a badge. Omit while the total is unknown.                   |
| `countLabel`  | `string`    | —       | Screen-reader phrasing for `count`. Defaults to `"<count> records"` — pass the entity noun where "records" would be vague.                   |
| `description` | `ReactNode` | —       | The operational question the page answers, or any one-line orientation. Renders dimmed beneath the title.                                    |
| `center`      | `ReactNode` | —       | Centred slot — tabs, a segmented control, a step indicator. Does not shrink, so keep it narrow.                                              |
| `right`       | `ReactNode` | —       | Right-aligned action slot. The page's primary action belongs here.                                                                           |
| `withDivider` | `boolean`   | `false` | Draws a rule beneath the header. Leave off when the surface below draws its own boundary.                                                    |
| `sticky`      | `boolean`   | `false` | Pins the header to the top of its scroll container, painting a body-coloured background. Use on long pages; noise on one that never scrolls. |

## Slot layout

The two side columns share `flex: 1 1 auto`: each sizes to its own content and then takes
an equal share of what is left. `center` therefore sits on the page midline whenever the
sides are balanced, and yields ground when the title runs long instead of overlapping it.

A wide `right` slot — a search field and a filter bar, say, not just a primary action —
takes the width it needs rather than being capped at half the row. It is only when the
three slots together exceed the row that anything shrinks, so give the contents of a wide
`right` slot `flexShrink: 0` and `whiteSpace: nowrap` if their labels must stay readable.

```
┌──────────────────────────────────────────────────────────────────┐
│  Users  248                  [center]              [right slot]  │
│  Who needs attention?                                            │
└──────────────────────────────────────────────────────────────────┘
──────────────────────────────────────────────────────  withDivider
```

All three slots stay on one line at every width — the title and description truncate
rather than reflowing, so the primary action keeps the same position on every page.

## With a centred control

```tsx
import { ModuleHeader, SegmentedControl } from "@peppermint/ui";

<ModuleHeader
  center={
    <SegmentedControl
      data={["Open", "Resolved", "Archived"]}
      size="xs"
      value={view}
      onChange={setView}
    />
  }
  description="Which tickets are stuck, risky, or urgent?"
  sticky
  title="Tickets"
/>;
```

## Notes

- The title renders as `Text`, not `Title` — the surrounding page owns its document
  outline. A page relying on this as its `h1` must supply the heading itself.
- `count` is a `number`, not a `ReactNode`: there is no way to render "248+" through it.
- `DataTableShell` renders this header for you from `moduleInfo`; you do not compose it
  yourself inside that shell.
