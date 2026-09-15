# API Contract — Policy Engine

> Synced from: `docs/backend/policy_engine/` · backend version **1.0.0**
> (2026-07-21) · synced 2026-09-14
> Global conventions: [`_conventions.md`](./_conventions.md) — read that first.
> Re-sync with `/sync-api mwi-admin policy_engine` when the Change History moves
> past 1.0.0.

**Base path:** `/api/v1/policy/` · **7 endpoints, all this app's, all read-only.**
Phase 7.

A registry of every endpoint in the backend: permission keys, risk levels,
dependency edges, version history, change log. Records appear only when a backend
maintainer runs `sync_policy_registry` — **nothing here is client-creatable.**

This app is also the backend's own **worked example** for the documentation
method: `policy_engine_flows.md` is the model flow file that
`FRONTEND_README.md` §7 points at.

## Deviations from the global conventions

- **Endpoints are addressed by `permission_key`, not by UUID** — and **the dots
  are part of a single URL segment**. Send `authenticate.user.delete`, not an
  escaped form and not a UUID.
- **Only `GET /apps/` and the changelog paginate.** The other five return an
  unpaginated `data` with `meta: {}`.
- **`/endpoints/<key>/dependencies/` returns an object, not an array** —
  `{ forward: [], backward: [] }`.
- **`error.details` is always `{}`** — this module accepts no input to validate.
- **Only the permission tree accepts filters:** `?app=` and
  `?include_inactive=`. **No search or ordering params exist on any endpoint.**
- All four `/endpoints/<key>/…` sub-resources **404 on an unknown key rather
  than returning an empty list.**

## Models

```ts
export interface PolicyApplication {
  id: string;
  key: string;
  display_name: string;
  description: string;
  current_version: string;
  is_active: boolean;
  is_deprecated: boolean;
  created_at: string;
  updated_at: string;
}

/** Only on GET /apps/<app_key>/ — retrieve-only extras. */
export interface PolicyApplicationDetail extends PolicyApplication {
  policy_models: PolicyModel[];
  endpoints: PolicyEndpoint[];
}

export interface PolicyEndpoint {
  id: string;
  application_key: string;
  model_key: string;
  key: string;
  permission_key: string;
  http_method: string;
  route_pattern: string;
  operation_type: OperationType;
  display_name: string;
  risk_level: RiskLevel;
  current_version: string;
  is_internal: boolean;
  is_dependency_root: boolean;
  is_active: boolean;
  is_deprecated: boolean;
  // The six retirement fields are null/empty for a fully active endpoint.
  deprecated_at: string | null;
  disabled_at: string | null;
  sunset_at: string | null;
  replaced_by_permission_key: string;
  removal_ticket: string;
  removal_reason: string;
}

/** Returned nested as data[].groups[].permissions[]. */
export interface PermissionTreeNode {
  key: string;
  label: string;
  operation: OperationType;
  description: string;
  risk_level: RiskLevel;
  is_sensitive: boolean;
  is_active: boolean;
  is_deprecated: boolean;
  deprecated_at: string | null;
  disabled_at: string | null;
  sunset_at: string | null;
  replaced_by_permission_key: string;
  removal_ticket: string;
  removal_reason: string;
  /** Forward and bidirectional required permission keys. */
  dependencies: string[];
}

export interface PermissionTreeApp {
  app: string;
  groups: { key: string; label: string; permissions: PermissionTreeNode[] }[];
}

export interface PolicyDependencyEdge {
  /** Yes, the double underscore is the real field name. */
  target_endpoint__permission_key: string;
  dependency_type: DependencyType;
  enforcement_mode: EnforcementMode;
  reason: string;
}

export interface PolicyDependencies {
  /** What THIS endpoint requires. */
  forward: PolicyDependencyEdge[];
  /** What would break if this endpoint were removed. */
  backward: PolicyDependencyEdge[];
}

export interface PolicyEndpointVersion {
  id: string;
  permission_key: string;
  version: string;
  route_pattern: string;
  http_method: string;
  operation_type: OperationType;
  /** Opaque JSON. Its internal keys are NOT contractually pinned. */
  snapshot: Record<string, unknown>;
  /** Derived, not stored: true iff version === the endpoint's current_version. */
  is_current: boolean;
  is_deprecated: boolean;
  created_at: string;
}

export interface PolicyChangeLog {
  id: string;
  application_key: string;
  permission_key: string;
  change_type: ChangeType;
  summary: string;
  reason: string;
  created_by_type: CreatedByType;
  created_by_identifier: string;
  branch_name: string;
  based_on_commit_sha: string;
  migration_reference: string;
  created_at: string;
}
```

> ### ⚠ `requires_superadmin` is **not** on any of these shapes
>
> `.todo/implementation-admin.md` Phase 7 says the policy screen should _"surface
> `requires_superadmin` and `risk_level` — this screen is where the
> superadmin-only set is discoverable, and it is the same data
> `lib/superadmin.ts` consumes."_
>
> **The first half is not available.** `PolicyEndpoint` carries `risk_level`,
> `is_internal`, `is_dependency_root` and the six retirement fields — **no
> `requires_superadmin`.** `PermissionTreeNode` carries `is_sensitive`, which is
> a different field with a different meaning.
>
> `requires_superadmin` exists **only** in the committed artifacts:
> `registry_export.json` (field `requires_superadmin`) and `openapi.json`
> (`x-requires-superadmin`) — which is exactly where `lib/superadmin.ts` reads
> it, and why it reads a file rather than calling this API.
>
> **Consequence:** the policy screen can show `risk_level` and `is_sensitive`
> from the API, and can show `requires_superadmin` only by cross-referencing the
> committed `registry_export.json`. Doing that is worth it — it is the one screen
> where the superadmin-only set becomes visible to a human — but it is a join
> against a local file, not a field on a response. Open question 29: should the
> registry API expose it?

## Enums

```ts
export type OperationType =
  "create" | "read" | "list" | "update" | "delete" | "custom";
export type RiskLevel = "low" | "medium" | "high" | "critical";

export type DependencyType =
  "requires" | "implies" | "conflicts_with" | "revokes_with" | "suggests";

export type EnforcementMode =
  "strict" | "warning" | "manual_review" | "metadata_only";

/** 14 values. */
export type ChangeType =
  | "created"
  | "updated"
  | "bug_fix"
  | "security_fix"
  | "route_changed"
  | "method_changed"
  | "dependency_added"
  | "dependency_removed"
  | "category_changed"
  | "deprecated"
  | "removed"
  | "restored"
  | "breaking_change"
  | "metadata_update";

export type CreatedByType = "human" | "ai" | "system";
```

`risk_level` has **four** values, and `critical` is the one worth a distinct
treatment — a registry is the only place in the app where an operator sees it.

## Endpoints — all seven

| Endpoint                                           | Method | Permission key                             | Paginated | Returns                   |
| -------------------------------------------------- | ------ | ------------------------------------------ | --------- | ------------------------- |
| `/policy/apps/`                                    | GET    | `policy_engine.application.list`           | **yes**   | `PolicyApplication[]`     |
| `/policy/apps/<app_key>/`                          | GET    | `policy_engine.application.read`           | no        | `PolicyApplicationDetail` |
| `/policy/permissions/tree/`                        | GET    | `policy_engine.permission.tree`            | no        | `PermissionTreeApp[]`     |
| `/policy/endpoints/<permission_key>/`              | GET    | `policy_engine.endpoint.read`              | no        | `PolicyEndpoint`          |
| `/policy/endpoints/<permission_key>/dependencies/` | GET    | `policy_engine.endpoint.read_dependencies` | no        | `PolicyDependencies`      |
| `/policy/endpoints/<permission_key>/versions/`     | GET    | `policy_engine.endpoint.read_versions`     | no        | `PolicyEndpointVersion[]` |
| `/policy/endpoints/<permission_key>/changelog/`    | GET    | `policy_engine.endpoint.read_changelog`    | **yes**   | `PolicyChangeLog[]`       |

`app_key` is the slug (`authenticate`), not a UUID. The apps **list** is
paginated; the apps **detail** is not.

### The permission tree

`?app=<app_key>` restricts to one application. `?include_inactive=true` adds
endpoints with `is_active: false` and deprecated categories, **so a UI can show
retired permissions distinctly**. Default is `false`, in which case **every
returned node has `is_active: true`** — so the field is a constant unless the
flag is on, and a "status" column is only meaningful with `include_inactive`.

> ### The tree is not the whole registry
>
> §7: _"Endpoints only appear here if they have a category mapping with
> `is_visible_in_ui = true` and an active category — **a registered endpoint with
> no category mapping is silently absent from this tree**, though it still exists
> in the registry."_
>
> So the tree is a _curated_ surface, and its count can legitimately be lower
> than `registry_export.json`'s 130. Never present the tree as the endpoint
> inventory; the registry export is the inventory (and CI guarantees _that_ is
> complete). If the screen shows a total, take it from the export.

Each node's `dependencies` array lists forward **and bidirectional** required
keys — a role editor would require those to be selected alongside. There is no
role editor here, but the same idea drives the endpoint-detail view.

### Dependencies — the direction matters

- **`forward`** = what this endpoint **requires**.
- **`backward`** = what would **break if this endpoint were removed**.

§7: _"A UI revoking a permission should warn using `backward`."_ Label the two
halves in those words rather than as "forward/backward", which tells the reader
nothing.

### Versions and the changelog

Versions are **most-recent-first, never deleted, and exactly one has
`is_current: true`** — which is derived, not stored. The changelog is
**append-only** and the only paginated sub-resource.

`snapshot` is **opaque** — its internal keys are not contractually pinned. Render
it as a raw JSON block, not as a typed diff.

## Error codes

| Code                      | HTTP | Where                                                                        |
| ------------------------- | ---: | ---------------------------------------------------------------------------- |
| `NOT_FOUND`               |  404 | unknown `app_key`, or unknown `permission_key` on **all four** sub-resources |
| `AUTHENTICATION_REQUIRED` |  401 | no or invalid token                                                          |
| `PERMISSION_DENIED`       |  403 | authenticated but not staff                                                  |

Nothing else. This module accepts no input, so there is no `VALIDATION_ERROR`
path at all — and `error.details` is always `{}`.

## Gaps & assumptions

Echoed into `docs/backend/_project/OPEN-QUESTIONS.md`.

1. **`requires_superadmin` is not exposed by this API** — only by the committed
   `registry_export.json` / `openapi.json`. See the warning above.
2. **`snapshot` keys are not contractually pinned.**
3. **No endpoint exposes `PolicyModel` directly** — models are visible only
   nested inside the application-detail response.
4. **The tree omits endpoints with no category mapping**, so it is not the
   inventory.
5. `error.details` is always `{}` here.
6. Rate limits are the project defaults and are not surfaced in headers.

And the project-level fact this screen exists to make visible:

7. **Every one of the 130 endpoints carries a permission key, and no view
   consults one.** The registry _describes_ the permission surface; it does not
   yet gate requests. That is open question 1, and this screen is where it is
   most conspicuous — a reader looking at a tree of enforced-looking permissions
   needs telling that none of them is enforced yet.

## The typed layer

Generated in **Phase 7** (`modules/policy`). Fixtures-first; Phase 10 is the
cutover.

Three things for the module:

- **The route param is a `permission_key` with dots in it.** Next's dynamic
  segment handles it, but it must not be `encodeURIComponent`'d into the API
  path — §7 says to send the raw dotted form.
- **`dependencies` is an object**, so its query returns `{ forward, backward }`
  and the two render as separately-labelled sections, never as one list.
- **The `requires_superadmin` join** against `registry_export.json` belongs in
  `lib/superadmin.ts`, which already loads that file — the policy module reads it
  from there rather than parsing the JSON a second time.
