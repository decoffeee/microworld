# Data Primitives — Implementation

Consumer docs: [`usage-doc/admin/primitives.md`](../../../usage-doc/admin/primitives.md).

```
src/data/queryKeys.ts      createQueryKeys
src/data/resourceApi.ts    createResourceApi
src/data/useAppMutation.ts useAppMutation, configureAppMutations
```

## createQueryKeys

Thin by design — a closure returning five key builders, each with `as const` so
the tuple types survive. The value is entirely in the _shape_ it enforces:
array-form, resource-first, prefix-matchable.

No runtime behaviour to speak of. If it ever grows any, that is a signal
something belongs elsewhere.

## createResourceApi

### joinPath

Strips trailing slashes from the base, leading and trailing slashes from each
segment, joins with `/`, and appends a trailing slash. The trailing slash is not
cosmetic — DRF issues a redirect without it, which turns every POST into a
GET-after-redirect on some clients.

### toQuery

Pulls `filters` out of the params, spreads it into the rest, and runs the result
through `compact` from `@peppermint/utils` to drop `null` / `undefined`.

**Why `filters` is a nested bag** rather than an index signature on `ListParams`:
the repo's anti-pattern gate blocks `extends Record<string, unknown>` on
interfaces, and it is right to — an index signature disables every typo check on
the type. The nested bag also separates framework params from resource params at
the call site. Flattening happens here, in one place.

Note the collision hazard: a filter named `page` would overwrite the framework
`page`, since `filters` spreads last. Not currently guarded; it would be a
runtime warning if it ever bites.

### list and the meta remap

```ts
const response = (await client.get<TRow[]>(...)) as ApiResponse<TRow[]>;
return { rows, total: response.meta?.count ?? rows.length };
```

The cast is the containment point for the `meta` field that
`@peppermint/api-client` attaches at runtime — see that package's
[implementation doc](../../api-client/docs/configureApiClient.md#response-interceptor--envelope-unwrap)
for why it is not a declaration merge. Every module gets `{ rows, total }` and
never touches `meta`.

`?? rows.length` covers endpoints that return an unpaginated array with no meta.

### Generic defaults

`<TRow, TCreate = TRow, TUpdate = Partial<TCreate>>`. The create shape defaults
to the row shape because that is the common case; `TUpdate` defaults to a partial
because `update` issues a PATCH.

## useAppMutation

### Module-level `setup`

App-wide defaults live in a module-level `let`, set once by
`configureAppMutations`. A module-level mutable is a smell in general; here the
alternative — a React context — would force every consumer to wrap in a provider
for what is boot-time configuration that never changes.

Consequence: it is process-global. Tests that call `configureAppMutations` must
reset it, and two apps in one process would share it. Neither is a real scenario
today.

### Callback forwarding

```ts
onSuccess: (...args) => { const [data, variables] = args; …; return onSuccess?.(...args) }
```

Spread forwarding, not a fixed parameter list. React Query 5.100+ passes four
arguments to mutation callbacks where earlier 5.x passed three — a fixed list
broke the build on the version in use here, and a merely-widened one would have
silently dropped the new argument. Spread is immune to the next change.

Order inside the wrapper: invalidate → notify → call the user's handler. The
user's `onSuccess` therefore runs after the cache is already marked stale, so a
handler that reads a query sees the refetch coming rather than a stale value.

### Errors always notify

`errorMessage` overrides the wording; there is no option to suppress the
notification. Silently swallowing an error is an anti-pattern in this codebase,
and an option to do it would be the path of least resistance in a hurry.

## Editing constraints

- Depends on `ui`, `utils`, `api-client` — nothing from `apps/`.
- `useAppMutation` is `"use client"`. The other two are plain modules and must
  stay usable from a Server Component.
- Public API changes update `usage-doc/admin/primitives.md` in the same commit.
