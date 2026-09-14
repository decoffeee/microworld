# Backend contract intake

The canonical, **tracked** copy of the backend's consumer contract. `.backend/` is a
reference clone and is gitignored, so this directory is what survives — and what both
`mwi-admin` and `mwi-web` read. There is exactly one copy; `mwi-web` reads this path and
does not duplicate it.

## Scope — what was copied, and what was deliberately not

`FRONTEND_README.md` §2 names three categories as "never read these". None of them are here:

| Not copied                                           | Why                                                           |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Backend source (`.backend/backend/**/*.py`)          | The docs are the contract.                                    |
| `backend/<app>/docs/API.md`                          | Maintainer-facing: database tables, not the consumer surface. |
| `backend/<app>/docs/DATA_CONTRACT.md`                | Maintainer-facing: internal rationale.                        |
| `backend/<app>/docs/DEBUG_HISTORY.md`, `SECURITY.md` | Maintainer-facing.                                            |
| `.backend/iterations/*.md`                           | Write-once session deltas, not current state.                 |

What **is** here, per app, is the matched triple `FRONTEND_README.md` §3 requires:
`concepts/<app>.txt` (intent) · `concepts/<app>_flows.md` (screen → endpoint binding) ·
`backend/<app>/docs/INTEGRATION.md` (how to call it).

## Source versions at intake — 2026-09-14

Drift is detected by re-reading each source file's own `Change History` / `Updated`
header and comparing against this table. A bumped version means re-run the digest for
that domain, not a blind re-copy.

| Intake path                            | Source                                                          | Version              | Updated    |
| -------------------------------------- | --------------------------------------------------------------- | -------------------- | ---------- |
| `_project/FRONTEND_README.md`          | `.backend/FRONTEND_README.md`                                   | 1.0.0                | 2026-07-22 |
| `_project/core-INTEGRATION.md`         | `.backend/backend/core/docs/INTEGRATION.md`                     | 1.6.0                | 2026-08-18 |
| `_project/project_overview.txt`        | `.backend/concepts/project_overview.txt`                        | — (untracked header) | —          |
| `_project/registry_export.json`        | `.backend/backend/core/policy_engine/docs/registry_export.json` | see file             | —          |
| `_project/openapi.json`                | `.backend/backend/core/policy_engine/docs/openapi.json`         | see file             | —          |
| `authenticate/INTEGRATION.md`          | `.backend/backend/authenticate/docs/INTEGRATION.md`             | 1.4.0                | 2026-07-22 |
| `authenticate/authenticate_flows.md`   | `.backend/concepts/authenticate_flows.md`                       | —                    | 2026-07-22 |
| `inventory/INTEGRATION.md`             | `.backend/backend/inventory/docs/INTEGRATION.md`                | 1.2.0                | 2026-08-18 |
| `inventory/inventory_flows.md`         | `.backend/concepts/inventory_flows.md`                          | —                    | 2026-08-18 |
| `orders/INTEGRATION.md`                | `.backend/backend/orders/docs/INTEGRATION.md`                   | 1.1.0                | 2026-08-18 |
| `orders/orders_flows.md`               | `.backend/concepts/orders_flows.md`                             | —                    | 2026-08-18 |
| `customers/INTEGRATION.md`             | `.backend/backend/customers/docs/INTEGRATION.md`                | 1.0.1                | 2026-08-18 |
| `customers/customers_flows.md`         | `.backend/concepts/customers_flows.md`                          | —                    | 2026-08-18 |
| `company/INTEGRATION.md`               | `.backend/backend/company/docs/INTEGRATION.md`                  | 1.0.0                | 2026-08-18 |
| `company/company_flows.md`             | `.backend/concepts/company_flows.md`                            | —                    | 2026-08-18 |
| `audit/INTEGRATION.md`                 | `.backend/backend/audit/docs/INTEGRATION.md`                    | 1.1.0                | 2026-07-22 |
| `audit/audit_flows.md`                 | `.backend/concepts/audit_flows.md`                              | —                    | 2026-07-24 |
| `policy_engine/INTEGRATION.md`         | `.backend/backend/core/policy_engine/docs/INTEGRATION.md`       | 1.0.0                | 2026-07-21 |
| `policy_engine/policy_engine_flows.md` | `.backend/concepts/policy_engine_flows.md`                      | —                    | 2026-07-22 |

Flow files carry an `Updated` date but no semantic version — that is the backend's own
convention, not a missing field. `policy_engine` has no concept file, which
`FRONTEND_README.md` §2 states is correct for a core-infrastructure app, not a defect.

## Who reads what

| Consumer               | Domains                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `mwi-admin` (staff)    | `authenticate`, `inventory`, `orders`, `customers`, `company`, `audit`, `policy_engine` |
| `mwi-web` (storefront) | `customers`, `orders`, `inventory` (public routes only), `company` (public route only)  |

The two token issuers are **not** interchangeable: `mwi-admin` uses `/api/v1/auth/*`
(staff), `mwi-web` uses `/api/v1/customers/*`. A token from one on the other's endpoints
returns `AUTHENTICATION_FAILED`.
