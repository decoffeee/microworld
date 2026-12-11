# Backend contract intake

**Taken:** 2026-09-14 · **Phase 1a** of `.todo/implementation-admin.md`

The backend lives in its own repository, cloned into this monorepo at `.backend/`
— which is **gitignored**. So the consumer contract is copied in here, tracked,
and this file records which version of each source the copy was taken from. That
is what makes drift detectable later: re-run the intake, diff the `Change
History` version against the row below, and read only what moved.

## What was copied, and what was not

Copied: the **consumer contract only** — each app's `INTEGRATION.md` (the
endpoint contract), `concepts/<app>.txt` (the product intent) and
`concepts/<app>_flows.md` (the screen → action → endpoint binding), plus the
project-level conventions and the machine-readable endpoint inventory.

**Deliberately not copied** — `FRONTEND_README.md` §2 names these as misleading:

- `backend/<app>/docs/API.md` and `DATA_CONTRACT.md` — maintainer-facing. They
  describe database tables and internal rationale, not the consumer surface.
- `/iterations/*.md` — write-once session deltas. Reconstructing the present
  from N deltas is exactly what `INTEGRATION.md` exists to spare us.
- Backend source. There is no access to it, and the docs are the contract.

`core/docs/INTEGRATION.md` is filed as **`core-INTEGRATION.md`** rather than
`INTEGRATION.md`, so that a path ending `_project/INTEGRATION.md` cannot be
mistaken for a domain's own contract. It is the project-level document: the
response envelope, the error codes, pagination, auth, the app inventory and the
cross-app dependency graph.

## Versions at intake

Re-taken **2026-12-10** for the rebuild (`.todo/mwi-admin-rebuild-todo.md`),
against backend **0.4.0 + Unreleased** (`.backend` HEAD `5a2e002`). The
`orders`, `customers` and `policy_engine` copies were **removed**: this admin no
longer has those screens. `content`, `promotions` and `backups` were added.

| File                            | Source                                     | Version | Was   |
| ------------------------------- | ------------------------------------------ | ------- | ----- |
| `_project/core-INTEGRATION.md`  | `backend/core/docs/INTEGRATION.md`         | 1.32.0  | 1.31.0 |
| `_project/FRONTEND_README.md`   | `FRONTEND_README.md`                       | 1.0.0   | 1.0.0 |
| `_project/project_overview.txt` | `concepts/project_overview.txt`            | —       | —     |
| `_project/registry_export.json` | `backend/core/policy_engine/docs/…`        | 254 eps | 130   |
| `_project/openapi.json`         | `backend/core/policy_engine/docs/…`        | —       | —     |
| `authenticate/INTEGRATION.md`   | `backend/authenticate/docs/INTEGRATION.md` | 1.7.2   | 1.4.0 |
| `inventory/INTEGRATION.md`      | `backend/inventory/docs/INTEGRATION.md`    | 1.16.1  | 1.2.0 |
| `company/INTEGRATION.md`        | `backend/company/docs/INTEGRATION.md`      | 1.4.1   | 1.0.0 |
| `audit/INTEGRATION.md`          | `backend/audit/docs/INTEGRATION.md`        | 1.2.2   | 1.1.0 |
| `content/INTEGRATION.md`        | `backend/content/docs/INTEGRATION.md`      | 1.4.0   | 1.3.0 |
| `promotions/INTEGRATION.md`     | `backend/promotions/docs/INTEGRATION.md`   | 1.1.1   | new   |
| `backups/INTEGRATION.md`        | `backend/backups/docs/INTEGRATION.md`      | 1.0.0   | new   |

Each domain folder also carries `concepts/<app>.txt` and `concepts/<app>_flows.md`
as of the same date. **2026-12-12:** `content` (1.4.0, home Browse sections) and
`core` (1.32.0) re-taken at `.backend` HEAD `07e97e1`, with content's concepts.
`promotions` is consumed for **campaigns only** — coupons
work through the cart, which no app uses.

The version in the `**Version:**` header is the authority, not the last row of
the `Change History` table — several of those tables are **not** in date order
(`core-INTEGRATION.md` runs 1.0.0, 1.1.0, 1.6.0, 1.5.0, …). Read the header.

`registry_export.json` reports **254 endpoints across 11 applications** (2026-12-10), and CI
rejects any routed endpoint missing from it. It is therefore the authority on
_which endpoints exist_. It is **not** the authority on payload shapes.

## Staleness flags — `FRONTEND_README.md` §6

None at the 2026-12-10 intake. Every flow file was updated with or after its
contract (`authenticate_flows.md` is dated 2026-09-27; the 2026-07-22 copy that
predated the English-only rename is gone). Where a flow file and an
`INTEGRATION.md` still disagree about a field name, the `INTEGRATION.md` wins.

## Two rules that come from this intake and hold everywhere

1. **Never type a payload from `openapi.json`.** Its response _body_ schemas are
   generic by design — the limitation is stated in `core-INTEGRATION.md` §8.
   Field-level shapes come from each app's `INTEGRATION.md` §4, always.
2. **Never write one global error handler and assume it fires.** An app may
   replace a global error code (`core-INTEGRATION.md` §3), so `error.code` is
   resolved **per app**. `lib/api.ts` registers the default and each domain
   narrows it.

## Re-running the intake

```
# from the repo root, with .backend present
apps/mwi-admin/docs/backend/  ←  .backend/{FRONTEND_README.md,concepts/*,backend/*/docs/INTEGRATION.md}
```

Copy again, diff the `**Version:**` headers against the table above, and read
only the `Change History` rows that are new. Then update this file's table in the
same commit — an intake record that lags the copy is worse than none, because the
next session will trust it.
