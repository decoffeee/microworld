# Naming

| Thing               | Convention            | Example                          |
| ------------------- | --------------------- | -------------------------------- |
| Folders             | `kebab-case`          | `root-layout/`, `api-client/`    |
| Component files     | `PascalCase`          | `UserProfileCard.tsx`            |
| Non-component files | `camelCase`           | `queryKeys.ts`, `resourceApi.ts` |
| Packages            | `@peppermint/<kebab>` | `@peppermint/api-client`         |

## Layouts and modules

The folder is `kebab-case`; the export is `PascalCase` with a prefix that says
what kind of thing it is:

| Folder                           | Export            |
| -------------------------------- | ----------------- |
| `layouts/root-layout/`           | `LayoutRoot`      |
| `layouts/settings-layout/`       | `LayoutSettings`  |
| `modules/dashboard/`             | `ModuleDashboard` |
| `modules/organization/accounts/` | `ModuleAccounts`  |

The prefix leads: `LayoutRoot`, not `RootLayout`. It sorts every layout together
in an import list and in an editor's symbol search.

## Component file suffixes

Within a component folder, the suffix states the file's job:

```
UserCard.tsx          the component
UserCard.types.ts     props + component-specific types  (required)
UserCard.module.css   styles
UserCard.hooks.ts     extracted hooks
UserCard.utils.ts     one-off helpers
UserCard.store.ts     Zustand store
UserCard.context.ts   React context
UserCard.test.tsx     tests
index.ts              barrel  (required)
```

`.tsx`, `.types.ts`, and `index.ts` are always present. The rest appear only when
CLAUDE.md's extraction thresholds are met — a `.hooks.ts` holding one four-line
hook used once is noise.

## Sub-modules

Sub-modules nest inside their parent module folder:

```
modules/admin/organization/accounts/     ✅
modules/admin/organization-accounts/     ❌ sibling — never
```

If a parent module already has sub-modules, new work goes in a sub-module folder,
not at the parent level.

## Query keys

Array-form, resource-first, built by `createQueryKeys`:

```text
keys.all            ->  ["grants"]
keys.lists()        ->  ["grants", "list"]
keys.list({page:2}) ->  ["grants", "list", { page: 2 }]
keys.detail(7)      ->  ["grants", "detail", 7]
```

Never a stringly-typed `"grants.list"`. Array form is what lets
`invalidateQueries` match a whole family by prefix.
