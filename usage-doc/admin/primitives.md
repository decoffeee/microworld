# Admin Framework Primitives

```ts
import {
  createResourceApi,
  createQueryKeys,
  useAppMutation,
  configureAppMutations,
} from "@peppermint/admin";
```

Reach for these before hand-rolling a paginated fetch, a query key, or a
`useMutation` + notification + invalidate trio.

> This page covers the **data layer**. The rest of the package has its own
> references:
>
> | Area                                                                           | Doc                                                                                                                                                       |
> | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | Column builders — `statusColumn`, `dateColumn`, `booleanColumn`, `StatusBadge` | [columns.md](./columns.md)                                                                                                                                |
> | Row actions and confirmations — `rowActionsColumn`, `openReasonConfirmModal`   | [actions.md](./actions.md)                                                                                                                                |
> | Shells                                                                         | [AdminShell.md](./AdminShell.md) · [DataTableShell.md](./DataTableShell.md) · [ModalTableShell.md](./ModalTableShell.md) · [FormShell.md](./FormShell.md) |
> | Wrappers                                                                       | [FormWrapper.md](./FormWrapper.md) · [DataTableWrapper.md](./DataTableWrapper.md)                                                                         |
> | Feedback                                                                       | [ModuleErrorBoundary.md](./ModuleErrorBoundary.md)                                                                                                        |
>
> The rule holds across all of them: add the primitive to the package rather
> than hand-rolling it in a module.

---

## createResourceApi

A typed CRUD surface over one REST resource.

```ts
import { api } from "@/lib/api";

export const grantApi = createResourceApi<Grant, GrantCreate, GrantUpdate>({
  client: api,
  basePath: "/grants",
});
```

Generics: `<TRow, TCreate = TRow, TUpdate = Partial<TCreate>>`.

### Methods

| Method                  | Request                     | Returns                           |
| ----------------------- | --------------------------- | --------------------------------- |
| `list(params?)`         | `GET /grants/`              | `{ rows: TRow[], total: number }` |
| `get(id)`               | `GET /grants/{id}/`         | `TRow`                            |
| `create(payload)`       | `POST /grants/`             | `TRow`                            |
| `update(id, payload)`   | `PATCH /grants/{id}/`       | `TRow`                            |
| `remove(id)`            | `DELETE /grants/{id}/`      | `void`                            |
| `action(verb)(id, ...)` | `POST /grants/{id}/{verb}/` | `TResult`                         |

### List params

```ts
grantApi.list({
  page: 2,
  pageSize: 25,
  search: "energy",
  ordering: "-created", // DRF ordering; "-" prefix descends
  filters: { status: "active" }, // resource-specific filters
});
// → GET /grants/?page=2&pageSize=25&search=energy&ordering=-created&status=active
```

`filters` is flattened into the query string, and `null` / `undefined` values are
dropped throughout — an unset filter never reaches the API as `?status=undefined`.

Framework params (`page`, `ordering`, …) are separate from resource params
(`filters`) on purpose: it is obvious at the call site which is which.

### total

`total` comes from the envelope's `meta.count`, falling back to `rows.length`
when the endpoint sends no meta. That is the remap every list module used to
write by hand.

### Custom verbs

```ts
const archive = grantApi.action<{ reason: string }>("archive");
await archive(grantId, { reason: "Superseded" });
```

---

## createQueryKeys

```ts
export const grantKeys = createQueryKeys("grants");
```

| Call                       | Key                            |
| -------------------------- | ------------------------------ |
| `grantKeys.all`            | `["grants"]`                   |
| `grantKeys.lists()`        | `["grants", "list"]`           |
| `grantKeys.list({page:2})` | `["grants", "list", {page:2}]` |
| `grantKeys.details()`      | `["grants", "detail"]`         |
| `grantKeys.detail(7)`      | `["grants", "detail", 7]`      |

```ts
useQuery({
  queryKey: grantKeys.list({ page }),
  queryFn: () => grantApi.list({ page }),
});

// invalidates every list variant, whatever its params
queryClient.invalidateQueries({ queryKey: grantKeys.lists() });
```

Array form is the point: React Query matches by prefix, so `lists()` invalidates
all paginated and filtered variants at once. A stringly-typed `"grants.list"`
cannot do that, and it is why `.split(".")` never appears in this codebase.

Keys live next to their query function — in the component's `.hooks.ts`, or in a
`queries/` folder at the module root when shared.

---

## useAppMutation

`useMutation` + notification + invalidation in one call.

```ts
const { mutate, isPending } = useAppMutation({
  mutationFn: (values: GrantFormValues) => grantApi.create(values),
  successMessage: "Grant created.",
  invalidateKeys: [grantKeys.lists()],
});
```

| Option           | Type                                | Notes                        |
| ---------------- | ----------------------------------- | ---------------------------- |
| `mutationFn`     | `(vars) => Promise<TData>`          | required                     |
| `successMessage` | `string \| (data, vars) => string`  | omit for a silent success    |
| `errorMessage`   | `string \| (error, vars) => string` | omit to use the app resolver |
| `invalidateKeys` | `QueryKey[]`                        | invalidated on success       |

Plus every `useMutation` option — `onSuccess`, `onError`, `onSettled`,
`onMutate`, `retry`. Your callbacks run _after_ the notification and
invalidation, and receive every argument React Query passes.

Failures always notify. There is no silent-error mode: swallowing an error is an
anti-pattern in this codebase, so `errorMessage` changes the wording, never
whether the user is told.

### App-wide defaults

Once at boot, next to `configureApiClient`:

```ts
configureAppMutations({
  getErrorMessage: (error) => myResolver(error),
  errorTitle: "Couldn't save",
  successTitle: "Saved",
});
```

Defaults: `getApiErrorMessage` from `@peppermint/api-client`, titles
`"Something went wrong"` and `"Done"`.

---

## Putting it together

A complete list-module data layer:

```ts
// modules/admin/grants/queries/grants.ts
import { createQueryKeys, createResourceApi } from "@peppermint/admin";
import { api } from "@/lib/api";

export const grantKeys = createQueryKeys("grants");
export const grantApi = createResourceApi<Grant, GrantFormValues>({
  client: api,
  basePath: "/grants",
});
```

```ts
// modules/admin/grants/GrantsTable.hooks.ts
export function useGrants(page: number) {
  return useQuery({
    queryKey: grantKeys.list({ page }),
    queryFn: () => grantApi.list({ page }),
  });
}

export function useCreateGrant() {
  return useAppMutation({
    mutationFn: (values: GrantFormValues) => grantApi.create(values),
    successMessage: "Grant created.",
    invalidateKeys: [grantKeys.lists()],
  });
}
```

That is the whole plumbing layer — no Axios call, no manual cache write, no
hand-built key.
