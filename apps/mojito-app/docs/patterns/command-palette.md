# Pattern — Command palette (⌘K)

Searches **objects** (watches, cases, narratives, actors, datasets) and
**actions** ("open a case", "add a source"). It is not corpus search — that is
the Evidence screen — and it offers a jump there.

## Rendering

- Mantine `Spotlight` from `@peppermint/ui` (already in the barrel), opened
  from `AdminShell`'s `search` slot and from `⌘K` / `Ctrl+K`.
- Recent objects first when the query is empty.
- Results grouped: objects, then actions, then "search the corpus for …".

## Keyboard model (app-wide)

| Scope         | Key                           | Action                                          |
| ------------- | ----------------------------- | ----------------------------------------------- |
| Global        | `⌘K`                          | palette                                         |
| Global        | `g t` `g w` `g c` `g d` `g e` | Today · Watches · Cases · Datasets · Evidence   |
| Global        | `?`                           | shortcut sheet                                  |
| Global        | `Esc`                         | close drawer / popover, focus returns to origin |
| Lists & trees | `j` `k` `Enter` `o`           | next · previous · open · expand/collapse        |
| Any item      | `e` `c`                       | evidence drawer · copy with provenance          |
| Any label     | `.`                           | correct                                         |
| Conversation  | `t` `1`–`5`                   | script toggle · set stance correction           |
| Filters       | `/`                           | focus the filter rail                           |

Single-letter keys never fire while focus is inside a text input, textarea or
contenteditable. Bind with `useHotkeys` from `@peppermint/ui`; the sheet lists
every binding so the expert path is discoverable (`DESIGN.md` Layer 6).
