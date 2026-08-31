# BookmarkButton — Usage

Implementation notes: [`packages/ui/docs/BookmarkButton.md`](../../packages/ui/docs/BookmarkButton.md).

> **Provisional: the toggle is real, the storage is not.** Left uncontrolled, the flag
> lives in component state and resets on navigation and reload — deliberately, rather than
> inventing a `localStorage` contract the eventual bookmarks feature would have to honour.
> Drive it controlled and the behaviour is finished today.

```tsx
import { BookmarkButton } from "@peppermint/ui";

<BookmarkButton id="/admin/users" label="Users" />;
```

## Props

| Prop                | Type                                        | Default             | Description                                                                                       |
| ------------------- | ------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------- |
| `id`                | `string`                                    | —                   | **Required.** Stable identity of the thing bookmarked — usually a route or module name.           |
| `label`             | `string`                                    | —                   | **Required.** Human-readable name. Passed back through `onToggle` so a consumer can build a list. |
| `bookmarked`        | `boolean`                                   | —                   | Controlled state. Omit to let the button own its own on/off state.                                |
| `defaultBookmarked` | `boolean`                                   | `false`             | Initial state when uncontrolled. Ignored once `bookmarked` is supplied.                           |
| `onToggle`          | `(next: { id, label, bookmarked }) => void` | —                   | Fires in both modes, after the state flips.                                                       |
| `addTooltip`        | `string`                                    | `"Bookmark"`        | Tooltip and `aria-label` verb for the off state.                                                  |
| `removeTooltip`     | `string`                                    | `"Remove bookmark"` | Tooltip and `aria-label` verb for the on state.                                                   |

## Controlled

The mode to use once bookmarks have somewhere to live. The payload carries `label` as well
as `id`, so the store never needs its own map from one to the other.

```tsx
"use client";

import { BookmarkButton } from "@peppermint/ui";

import { useBookmarkStore } from "@/stores/bookmarks";

export function ModuleBookmark({ id, label }: { id: string; label: string }) {
  const bookmarks = useBookmarkStore((s) => s.bookmarks);
  const toggle = useBookmarkStore((s) => s.toggle);

  return (
    <BookmarkButton
      bookmarked={bookmarks.some((b) => b.id === id)}
      id={id}
      label={label}
      onToggle={toggle}
    />
  );
}
```

## Inside DataTableShell

The shell renders one in the header for you. It has no `bookmarked`/`onToggle` passthrough
yet, so it runs uncontrolled — the flag does not survive navigation. `bookmarkId` sets the
identity; it defaults to `basePath`, then `moduleInfo.name`.

```tsx
<DataTableShell bookmarkId="/admin/users" basePath="/admin/users" {...rest} />
```

## Notes

- The on state is icon **weight** (`fill` vs `regular`), not colour, so it survives a
  greyscale render. `aria-pressed` announces the toggle state.
- **Pick a mode per call site.** Switching a mounted button between controlled and
  uncontrolled leaves the internal flag stale.
- **No pending or failed state.** If `onToggle` performs a request, render your own
  in-flight and failure feedback — the button reports only the prop it is handed.
- There is no `BookmarksMenu` or `useBookmarks`; listing and navigating bookmarks belongs
  to the real feature.
