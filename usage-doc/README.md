# Usage Docs

Consumer-facing API reference: **how do I use this export?** Props, signatures,
examples, states.

One file per exported component or primitive:

```
usage-doc/<pkg>/<Name>.md
```

## Current contents

| Package      | Document                                                  |
| ------------ | --------------------------------------------------------- |
| `ui`         | [AppWrapper.md](ui/AppWrapper.md) — the app provider tree |
| `ui`         | [theme.md](ui/theme.md) — the shared design system        |
| `ui`         | [QueryClientWrapper.md](ui/QueryClientWrapper.md)         |
| `admin`      | [primitives.md](admin/primitives.md) — the data layer     |
| `admin`      | [ModuleErrorBoundary.md](admin/ModuleErrorBoundary.md)    |
| `admin`      | [FormWrapper.md](admin/FormWrapper.md) — the form engine  |
| `admin`      | [DataTableWrapper.md](admin/DataTableWrapper.md)          |
| `api-client` | [configureApiClient.md](api-client/configureApiClient.md) |

Everything else `@peppermint/ui` exports is re-exported Mantine, covered by
Mantine's own docs. `@peppermint/utils` exports plain functions documented at
[docs/packages/utils.md](../docs/packages/utils.md).

## Which doc goes where

| File                            | Answers                   | Reader     |
| ------------------------------- | ------------------------- | ---------- |
| `usage-doc/<pkg>/<Name>.md`     | how do I use it?          | consumer   |
| `packages/<pkg>/docs/<Name>.md` | how does it work inside?  | maintainer |
| `docs/packages/<pkg>.md`        | what is this package for? | everyone   |

A prop's meaning goes in the usage doc. Why the prop exists and what breaks if
you change it goes in the implementation doc.

## Lifecycle

Both package docs move together with the code, in the same commit:

| Event                  | `packages/<pkg>/docs/` | `usage-doc/<pkg>/` |
| ---------------------- | ---------------------- | ------------------ |
| Component created      | create                 | create             |
| Public API changed     | update                 | update             |
| Internal refactor only | no change              | no change          |
| Component deleted      | delete                 | delete             |

A prop added without a doc update is an incomplete change, not a follow-up.

## Note on paths

`packages/<pkg>/docs/<Name>.md` is the canonical location for implementation
docs. Colocated `src/<group>/<Name>/docs/README.md` files are a legacy pattern —
CLAUDE.md names `FormShell` and `ModalTableShell` as the two outliers, to migrate
on their next substantive edit. Do not create new ones.
