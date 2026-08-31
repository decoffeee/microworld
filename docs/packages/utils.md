# @peppermint/utils

Framework-agnostic helpers. No React, no Mantine, no HTTP — anything that needs
one of those belongs in `ui`, `admin`, or `api-client` instead.

**Status:** base.

## Exports

### Guards — `src/guards.ts`

```ts
isDefined(value); // narrows out null | undefined — good as a .filter() predicate
isRecord(value); // non-array, non-null object
isNonEmptyString(value); // string with at least one non-whitespace character
isEmpty(value); // null, blank string, empty array, or object with no keys
```

`isEmpty` treats `0` and `false` as values, not emptiness. That distinction is
the whole reason it exists rather than `!value`.

### Strings — `src/string.ts`

```ts
slugify("Crème Brûlée"); // "creme-brulee"  — strips diacritics rather than dropping them
truncate(text, 40); // suffix counts toward the limit, so the result never exceeds it
capitalize("hello"); // "Hello"             — first character only, rest untouched
initials("Ada Lovelace"); // "AL"           — falls back to first N chars for one word
```

### Objects — `src/object.ts`

```ts
pick(source, ["id", "name"]); // absent keys are omitted, not set to undefined
omit(source, ["secret"]);
compact({ a: 1, b: null }); // { a: 1 } — drops null/undefined
groupBy(items, (i) => i.status);
uniqueBy(items, (i) => i.id);
```

`compact` is what keeps an unset filter from reaching the API as
`?status=undefined`; `createResourceApi` runs every list query through it.

### Timing — `src/async.ts`

```ts
sleep(200);
const run = debounce(fn, 300);
run.cancel();
```

Inside a component, prefer Mantine's `useDebouncedValue` — it handles cleanup on
unmount. `debounce` is for non-React call sites: stores, plain modules.

## Constraints

- Imports nothing internal. It is a base of the dependency graph alongside
  `@peppermint/ui`.
- No React and no DOM assumptions beyond timers, so it works in a Server
  Component, a route handler, or a test without a DOM.

## What belongs here

A helper earns a place when it is used in more than one package or app and has no
framework dependency. A helper used in one module stays in that module's
`.utils.ts` — CLAUDE.md's extraction thresholds apply here too, and a utils
package that accumulates single-caller functions becomes a junk drawer nobody
greps.
