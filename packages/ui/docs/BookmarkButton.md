# BookmarkButton — Implementation

Consumer docs: [`usage-doc/ui/BookmarkButton.md`](../../../usage-doc/ui/BookmarkButton.md).

```
src/components/BookmarkButton/
├── BookmarkButton.tsx        controlled/uncontrolled toggle
├── BookmarkButton.types.ts   public contract
└── index.ts
```

## Provisional: the toggle is real, the storage is not

Left uncontrolled, the flag lives in `useState` and dies with the page. That is the whole
of the provisional part, and it is a choice rather than an omission.

The obvious alternative was to reach for `localStorage` — one `useEffect`, a key, done.
Doing that would have invented a persistence contract: a storage key format, a
serialisation shape, a scope (per user? per workspace?), and a merge rule for the day the
same bookmarks arrive from a server. Every one of those is a decision the real bookmarks
feature has to make, and each one made here in passing is a decision that feature would
inherit or have to migrate away from. A flag that visibly does not persist is easier to
finish than a persistence format that quietly does the wrong thing.

An app that already has somewhere to put bookmarks does not pay this cost: drive
`bookmarked` and `onToggle` and the behaviour is finished today.

## Controlled and uncontrolled in one component

```tsx
const isControlled = bookmarked !== undefined;
const isOn = isControlled ? bookmarked : internal;
```

The standard React pattern, with the standard consequence: `internal` is seeded once from
`defaultBookmarked` and never resynced, so switching a mounted button between modes is
unsupported. `onToggle` fires in both modes — a controlled consumer needs it to drive
state, and an uncontrolled one may still want to record the event.

The payload is `{ id, label, bookmarked }` rather than a bare boolean so a consumer can
accumulate a bookmark list from the callback alone, without holding its own map from `id`
to `label`. That is the shape the eventual bookmarks menu wants to consume.

## `aria-pressed`, not a checkbox

The button is a toggle, and `aria-pressed` is what announces a toggle's state on a
`button` element. The `aria-label` carries the _action_ and the target — "Remove
bookmark: Users" — so the announcement says what pressing it will do rather than naming a
generic icon.

The visual state is icon **weight**, not colour: `fill` when on, `regular` when off. A
colour-only on-state would fail the same contrast test `.claude/DESIGN.md` Layer 4 applies
to status, and weight survives a greyscale render.

## Known limits

- **No persistence when uncontrolled.** The flag resets on navigation and reload. This is
  the provisional part; drive it controlled to avoid it.
- **Mode switching is unsupported.** `bookmarked` going from `undefined` to a boolean on a
  mounted button leaves `internal` stale. Pick a mode per call site.
- **No pending or failed state.** A controlled consumer whose `onToggle` performs a
  request must render its own in-flight and failure feedback; the button reports only the
  `bookmarked` prop it is handed.
- **No `BookmarksMenu` or `useBookmarks`.** The button is the whole surface. Listing and
  navigating bookmarks belongs to the real feature.
