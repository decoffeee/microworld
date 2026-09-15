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

| File                                   | Source                                           | Version | Dated      |
| -------------------------------------- | ------------------------------------------------ | ------- | ---------- |
| `_project/core-INTEGRATION.md`         | `backend/core/docs/INTEGRATION.md`               | 1.6.0   | 2026-08-18 |
| `_project/FRONTEND_README.md`          | `FRONTEND_README.md`                             | 1.0.0   | 2026-07-22 |
| `_project/project_overview.txt`        | `concepts/project_overview.txt`                  | —       | —          |
| `_project/registry_export.json`        | `backend/core/policy_engine/docs/…`              | 1.0.0   | —          |
| `_project/openapi.json`                | `backend/core/policy_engine/docs/…`              | 3.1.0   | —          |
| `authenticate/INTEGRATION.md`          | `backend/authenticate/docs/INTEGRATION.md`       | 1.4.0   | 2026-08-18 |
| `authenticate/authenticate_flows.md`   | `concepts/authenticate_flows.md`                 | —       | 2026-07-22 |
| `inventory/INTEGRATION.md`             | `backend/inventory/docs/INTEGRATION.md`          | 1.2.0   | 2026-08-18 |
| `inventory/inventory_flows.md`         | `concepts/inventory_flows.md`                    | —       | 2026-08-18 |
| `orders/INTEGRATION.md`                | `backend/orders/docs/INTEGRATION.md`             | 1.1.0   | 2026-08-18 |
| `orders/orders_flows.md`               | `concepts/orders_flows.md`                       | —       | 2026-08-18 |
| `customers/INTEGRATION.md`             | `backend/customers/docs/INTEGRATION.md`          | 1.0.1   | 2026-08-18 |
| `customers/customers_flows.md`         | `concepts/customers_flows.md`                    | —       | 2026-08-18 |
| `company/INTEGRATION.md`               | `backend/company/docs/INTEGRATION.md`            | 1.0.0   | 2026-08-18 |
| `company/company_flows.md`             | `concepts/company_flows.md`                      | —       | 2026-08-18 |
| `audit/INTEGRATION.md`                 | `backend/audit/docs/INTEGRATION.md`              | 1.1.0   | 2026-07-24 |
| `audit/audit_flows.md`                 | `concepts/audit_flows.md`                        | —       | 2026-07-24 |
| `policy_engine/INTEGRATION.md`         | `backend/core/policy_engine/docs/INTEGRATION.md` | 1.0.0   | 2026-07-21 |
| `policy_engine/policy_engine_flows.md` | `concepts/policy_engine_flows.md`                | —       | 2026-07-22 |

The version in the `**Version:**` header is the authority, not the last row of
the `Change History` table — several of those tables are **not** in date order
(`core-INTEGRATION.md` runs 1.0.0, 1.1.0, 1.6.0, 1.5.0, …). Read the header.

`registry_export.json` reports **130 endpoints across 7 applications**, and CI
rejects any routed endpoint missing from it. It is therefore the authority on
_which endpoints exist_. It is **not** the authority on payload shapes.

## Staleness flags — `FRONTEND_README.md` §6

### ⚠ `authenticate_flows.md` predates its own contract by four weeks

The flow file is dated **2026-07-22**; `authenticate/INTEGRATION.md` reached
**1.4.0 on 2026-08-18**. Two changes landed inside that window, and one is
breaking:

- **1.3.0 (2026-07-25) — "Breaking: English-only names."** The `_np` /
  `_romanized` columns were dropped and the `_en` fields renamed to bare, so
  `User.full_name_en` became `User.full_name`. Any field name the flow file
  spells is from **before** that rename.
- 1.4.0 (2026-08-18) — the remainder.

**Consequence for Phase 2:** read the flow file for the _sequence of screens and
the order of calls_ — which is what a flow file is for, and which the rename did
not touch — and take **every field name and every payload shape** from
`authenticate/INTEGRATION.md` §4. Where the two disagree about a name, the
`INTEGRATION.md` wins and the flow file is stale.

### The rest are in step

`audit` and `policy_engine` flow files are same-day or newer than their
contracts. `inventory`, `orders`, `customers` and `company` were all published
on 2026-08-18 alongside their contracts.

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
