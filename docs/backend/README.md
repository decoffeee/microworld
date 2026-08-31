# Backend Contracts — Intake

Canonical landing place for backend documentation. This folder is an **input**,
not hand-maintained prose: material arrives from the backend team and is consumed
by `/sync-api`.

## Layout

One folder per domain:

```
docs/backend/<domain>/
├── API.md             endpoints, methods, params, responses
├── DATA_CONTRACT.md   DTO shapes, field types, nullability, enums
├── INTEGRATION.md     auth, pagination, error envelope, rate limits
└── SECURITY.md        permissions, roles, what each endpoint requires
```

No domain has been **received** yet. One folder exists —
[`public-portal/`](./public-portal/) — and it is the exception that proves the
rule: it holds a contract the _frontend_ wrote, for a backend surface that does
not exist, because `apps/gunaso-public` had to be built against something. Read
its `README.md` before treating anything in it as authoritative, and replace it
wholesale when the backend team sends the real thing.

## Workflow

**When backend docs arrive or change:**

```
/sync-api <app> <domain>
```

That produces the frontend-facing contract digest and the typed API layer. On a
re-run it performs a drift check against the backend's Change History rather than
blindly overwriting — so keep the Change History section intact when updating a
file here.

**Never guess a DTO shape that a contract digest answers.** If a field's
nullability is unclear, that is a question for the backend team, not an
`?` added on a hunch. A wrong `string` where the API sends `string | null`
produces a crash three screens away from the mistake.

## Relationship to the code

`docs/backend/` describes what the API _is_. `createResourceApi` in
`@peppermint/admin` is how the frontend talks to it, and the app's `lib/api.ts`
is where the base URL and auth live. Neither is edited by hand to match a
contract change — `/sync-api` regenerates the typed layer.
