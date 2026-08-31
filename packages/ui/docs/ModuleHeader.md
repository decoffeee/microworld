# ModuleHeader — Implementation

Consumer docs: [`usage-doc/ui/ModuleHeader.md`](../../../usage-doc/ui/ModuleHeader.md).

```
src/components/ModuleHeader/
├── ModuleHeader.tsx        the three-column composition
├── ModuleHeader.types.ts   public contract — slots and flags
└── index.ts
```

## The second of three navigation levels

`.claude/DESIGN.md` Layer 1 asks that navigation levels stop competing for the same
attention. The repo gives each level one home:

- **`AdminShell` navbar** — what can I do (product areas)
- **`AdminShell` header** — where am I (the breadcrumb trail, global search, the account)
- **`ModuleHeader`** — what is this page, and what do I do here

This component owns the third line and nothing above it. It therefore renders **no
breadcrumb of its own**, deliberately: a trail here would restate the one already in the
shell header a few pixels above, and two trails on one screen means neither is the trail.
What it does carry is the entity, how much of it there is, the question the page exists to
answer, and the primary action.

## The count is text, not a badge

`count` renders as dimmed 11px text beside the title. A badge would be the obvious
reach and is the wrong one: in this design system a badge is the shape reserved for
**status** (DESIGN.md 1.9 — the line between state and action), and a record count is not
a status. Spending the badge shape on a number means that later, when a real status pill
appears on the same row, the two read as the same kind of claim.

The same reasoning is why the count is quiet rather than emphasised. Attention is
zero-sum (DESIGN.md 1.1); the title is the thing being weighted, and a bolded number
beside it would split that weight for a fact the operator rarely acts on.

### The number is hidden from screen readers

```tsx
<span aria-hidden>{count.toLocaleString()}</span>
<VisuallyHidden>{countLabel ?? `${count.toLocaleString()} records`}</VisuallyHidden>
```

Read aloud, a bare `248` sitting after a heading is ambiguous — it could be a version, an
ID, a page number. The visible glyphs are hidden and a full phrase is announced in their
place, so the screen reader says "Users, 248 users" rather than "Users, 248". The default
phrase is `"<count> records"`; `countLabel` exists because "records" is vague on a page
whose rows are grants, tickets, or invoices. `DataTableShell` always passes it, built from
the module's own label.

`toLocaleString()` is applied in both branches, so the spoken number carries the same
grouping separators as the printed one.

## `center` is centred by flex, not by position

The two side columns each carry `flex: 1 1 auto`, and `center` sits between them with
`flexShrink: 0`. Content-basis columns size to what they hold and then split the leftover
space evenly, which puts the centre slot on the page midline as long as the sides are
balanced, and — crucially — lets it move when they are not.

**A zero basis was the earlier rule, and it was wrong.** `flex: 1 1 0` centred `center`
unconditionally, but it also pinned both sides to exactly half the row regardless of what
they held. A `right` slot wider than half — a search field plus a filter bar, not just a
primary action — overflowed its box, and because that column is `justify="flex-end"` the
overflow spilled leftward straight across the title. Sizing from content costs nothing in
the balanced case and removes that collision entirely.

Absolute positioning was the other alternative and is worse than either. An absolutely
centred slot is out of flow, so a long title runs underneath it instead of pushing it
aside; the failure mode is overlapping text at exactly the widths where the title matters
most. With flex, the title column shrinks (it carries `miw={0}` and `truncate`) and the
centre slot yields ground before anything collides.

`wrap="nowrap"` on the outer `Group` keeps the three columns on one line at every width.
This is a header, not a responsive grid: the slots truncate rather than stack, because a
header that reflows changes the position of the primary action between pages.

## Truncation needs `miw={0}`

Both the title `Stack` and the right-hand `Group` set `miw={0}`. A flex item's default
`min-width: auto` refuses to shrink below its content, so `truncate` on the title `Text`
would never engage and the row would overflow instead. The zero minimum is what makes
the ellipsis possible.

## `sticky` paints its own background

```tsx
{ position: "sticky", top: 0, zIndex: 2, backgroundColor: "var(--mantine-color-body)" }
```

A sticky element with a transparent background lets scrolled rows show through it. The
body colour is used rather than a tinted surface because the shell paints no background
either — the whole admin frame is body colour with borders for boundaries, and a tinted
header here would be the only painted region on the screen.

`zIndex: 2` is a local stacking value, above the table rows it overlays and well below
Mantine's overlay layers, so a dropdown or modal opened from the header still renders over
it.

The flag is off by default. Sticky is right for long list and detail pages, where keeping
the entity and its primary action reachable during a scroll is the interface doing the
operator's remembering (DESIGN.md 1.3); it is noise on a short page that never scrolls.

## `withDivider` is opt-in

The rule is the only boundary the component draws, and it is off by default because the
surface below the header usually draws its own — `DataTableShell` puts a toolbar
immediately beneath and does not ask for one. Turn it on when the header sits directly
above unbounded content.

## No CSS module

Consistent with the rest of `@peppermint/ui`: `tsc` emits no CSS and the package ships
only `dist`, so a `.module.css` import would resolve at compile time and fail at the
consumer's bundler. Everything here is Mantine props plus the `style` prop for the flex
bases and the sticky block.

## Known limits

- **No responsive stacking.** All three slots stay on one line at every width; a crowded
  header truncates the title and description rather than reflowing. A page that genuinely
  needs a stacked mobile header composes it itself.
- **`center` does not shrink.** It carries `flexShrink: 0`, so an oversized centre slot
  (a wide segmented control, many tabs) squeezes the title and action columns instead of
  itself. Keep the slot narrow.
- **`count` is a `number`, not a `ReactNode`.** There is no way to render "248+" or a
  pending-state placeholder through it; pass `undefined` while the total is unknown.
- **The header has no heading element.** The title renders as `Text`, not `Title`/`h1`,
  because the surrounding page owns its document outline. A page relying on this as its
  H1 must supply one itself.
