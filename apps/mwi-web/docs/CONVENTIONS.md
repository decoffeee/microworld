# `mwi-web` is deliberately outside the Peppermint conventions

**Do not "fix" this app to match `.claude/CLAUDE.md`.** It is a standalone Next.js
storefront by an explicit, locked decision (`.todo/implementation-web.md` decision #1).
The repo's `.claude/hooks/anti-pattern-gate.sh` carries a matching
`EXEMPT_STANDALONE_APP` clause scoped to `apps/mwi-web/`; this file is the reason
that clause exists.

## What this app does NOT use

| Repo convention             | Why `mwi-web` opts out                                                                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@peppermint/ui`            | Imports `@mantine/*` directly. It has its own theme (`config/theme/`), its own Tailwind/PostCSS pipeline, and its own component vocabulary.                                                                              |
| `@peppermint/ui/icons`      | Imports `@phosphor-icons/react` directly.                                                                                                                                                                                |
| `@peppermint/api-client`    | Has its own axios instance at `lib/api.ts` — same responsibilities (envelope unwrap, bearer injection, single-flight 401 refresh), but against the **customer** token issuer (`/api/v1/customers/*`), not the staff one. |
| `@peppermint/admin`         | No admin shells, no `FormWrapper`. Forms are `@mantine/form` + `zod` directly.                                                                                                                                           |
| Re-export-only `app/` files | Route groups and `Suspense` boundaries live in `app/`.                                                                                                                                                                   |
| `tsconfig.base.json`        | Has its own `tsconfig.json` and does not extend the base.                                                                                                                                                                |

It imports **no `@peppermint/*` package at all**, so it also shares no code with
`mwi-admin`. Types are duplicated across the two apps deliberately. If that ever
becomes painful, the fix is to bring `mwi-web` _into_ `@peppermint/*` — reversing
decision #1 — never to reach across app boundaries: packages must never import from
apps, and apps must never import from each other.

## What still applies in full

Everything that is about correctness rather than about the wrapper:

- **No fetching in `useEffect`** — React Query only.
- **No inline axios** — `lib/api.ts` is the only file that touches axios; everything
  else goes through `useQuery` / `useMutation`.
- **No `sx` prop** — Mantine props, then the `style` prop, then a CSS Module.
- **No `extends Record<string, unknown>`** on a domain row type.
- All UI states handled: loading, empty, error, success, disabled, pending mutation.
- Design tokens from `config/theme/tokens.ts` — no raw hex, no arbitrary spacing.
- Prettier defaults via `pnpm format`, then
  `pnpm --filter mwi-web check-types && pnpm --filter mwi-web lint && pnpm --filter mwi-web build`.

## Local conventions this app does follow

- `@/*` maps to the app root; there is no `src/`.
- Modules live in `modules/<name>/`, export `Module<Name>`, and own their
  `*.api.ts` / `*.types.ts` / `*.hooks.ts` / `*.fixtures.ts`.
- Layouts live in `layouts/<name>/` and export `Layout<Name>`.
- Shared, cross-module client state lives in `stores/` at the app root.
